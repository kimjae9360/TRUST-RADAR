import { z } from "zod";
import {
  authorize,
  sameOrigin,
  errorResponse,
  ApiError,
} from "@/lib/server/auth";
import { readState, mutateState, audit } from "@/lib/server/store";
import {
  deckVisible,
  deckVersion,
  editableSlide,
  buildTemplateSlides,
  slidesSchema,
  type IRDeck,
} from "@/lib/decks";
import { isCalendarDay } from "@/lib/opportunity-calendar";
import { relevantOpportunity } from "@/lib/intelligence-index";
import { deckProviders, deckGenerationEnabled } from "@/lib/server/deck-ai";
import { authorizeIr, publicIrEditingEnabled } from "@/lib/server/ir-access";
export const runtime = "nodejs";
const base = z.object({
  id: z.string().uuid(),
  revision: z.number().int().nonnegative(),
});
const inputSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    title: z.string().trim().min(1).max(180),
    visibility: z.enum(["team", "private"]).default("team"),
    template: z.enum(["blank", "accelerator-10", "ir-18"]).default("blank"),
    opportunityId: z.string().uuid().optional(),
    organization: z.string().trim().max(120).default(""),
    purpose: z.string().trim().max(200).default(""),
    documentId: z.string().uuid().optional(),
  }),
  base.extend({
    action: z.literal("metadata"),
    organization: z.string().trim().max(120),
    purpose: z.string().trim().max(200),
  }),
  base.extend({ action: z.enum(["trash", "restore"]) }),
  base.extend({
    action: z.literal("save"),
    title: z.string().trim().min(1).max(180),
    status: z.enum(["draft", "review", "ready", "archived"]),
    theme: z.enum(["ink", "teal"]),
    slides: slidesSchema,
    reason: z.string().max(500),
  }),
  base.extend({
    action: z.literal("import"),
    documentId: z.string().uuid(),
    extractText: z.boolean().default(false),
  }),
  base.extend({
    action: z.literal("submission"),
    submissionId: z.string().uuid().optional(),
    version: z.number().int().min(1),
    program: z.string().trim().min(1).max(200),
    recipient: z.string().trim().min(1).max(200),
    date: z.string().refine(isCalendarDay),
    result: z.enum(["pending", "selected", "rejected", "withdrawn"]),
    note: z.string().max(3000),
    fileDocumentId: z
      .union([z.string().uuid(), z.literal("")])
      .optional()
      .transform((v) => v || undefined),
  }),
]);
export async function GET(request: Request) {
  try {
    const actor = await authorize(request);
    const state = await readState(actor.local);
    const provider = process.env.IR_AI_PROVIDER ?? "disabled";
    const model = process.env.IR_AI_MODEL ?? "";
    return Response.json(
      {
        readOnly: Boolean(actor.public) && !publicIrEditingEnabled(),
        publicMode:Boolean(actor.public),
        generationProviders: deckProviders(),
        generationEnabled: deckGenerationEnabled(),
        photosConfigured: Boolean(process.env.PEXELS_API_KEY),
        decks: (state.irDecks ?? []).filter((d) => deckVisible(d, actor)),
        documents: state.documents
          .filter(
            (d) =>
              ["pptx", "pdf"].includes(d.kind) &&
              !d.originUrl &&
              (actor.public ||
                d.visibility === "team" ||
                d.ownerId === actor.id ||
                actor.role === "admin"),
          )
          .map((d) => ({
            id: d.id,
            name: d.name,
            kind: d.kind,
            createdAt: d.createdAt,
            extractionStatus: d.extractionStatus,
            slides: d.slides,
          })),
        ai: {
          provider,
          model,
          externalEnabled: process.env.IR_AI_PUBLIC_ENABLED === "true",
          configured: Boolean(
            model &&
            (provider === "gemini"
              ? process.env.GEMINI_API_KEY
              : provider === "openai"
                ? process.env.OPENAI_API_KEY
                : false),
          ),
        },
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const actor = await authorizeIr(request, true);
    if (Number(request.headers.get("content-length") ?? 0) > 800000)
      throw new ApiError(413, "본문 크기 초과");
    const input = inputSchema.parse(await request.json());
    const now = new Date().toISOString();
    const deck = await mutateState(actor.local, (state) => {
      state.irDecks ??= [];
      if (input.action === "create") {
        if (
          input.opportunityId &&
          !state.records.some(
            (r) => r.id === input.opportunityId && relevantOpportunity(r),
          )
        )
          throw new ApiError(422, "연결할 국내 관련 공고가 없습니다.");
        if (state.irDecks.length >= 50)
          throw new ApiError(422, "프로젝트 보관 한도 50개입니다.");
        const initialSlides = buildTemplateSlides(input.template, input.title);
        const original = input.documentId
          ? state.documents.find(
              (d) =>
                d.id === input.documentId &&
                ["pptx", "pdf"].includes(d.kind) &&
                !d.originUrl &&
                deckVisible(d, actor),
            )
          : undefined;
        if (input.documentId && !original)
          throw new ApiError(
            422,
            "접근 가능한 PPTX 또는 PDF 원본을 선택하세요.",
          );
        if (
          original &&
          input.visibility === "team" &&
          original.visibility === "private"
        )
          throw new ApiError(422, "공유 덱에는 공유 범위의 원본을 연결하세요.");
        const created: IRDeck = {
          id: crypto.randomUUID(),
          title: input.title,
          organization: input.organization,
          purpose: input.purpose,
          status: "draft",
          visibility: input.visibility,
          ownerId: actor.id,
          createdAt: now,
          updatedAt: now,
          revision: 0,
          versions: [
            {
              number: 1,
              createdAt: now,
              createdBy: actor.id,
              title: input.title,
              theme: "ink",
              slides: initialSlides,
              sourceDocumentId: original?.id,
              reason:
                input.template === "blank"
                  ? "프로젝트 생성"
                  : `템플릿으로 생성 (${input.template})`,
            },
          ],
          submissions: [],
        };
        if (input.opportunityId) created.opportunityId = input.opportunityId;
        state.irDecks.unshift(created);
        audit(state, "ir:create:" + created.id, actor.id);
        return created;
      }
      const current = state.irDecks.find((d) => d.id === input.id);
      if (!current || !deckVisible(current, actor))
        throw new ApiError(404, "IR 프로젝트를 찾을 수 없습니다.");
      if (current.revision !== input.revision)
        throw new ApiError(
          409,
          "다른 변경이 저장됐습니다. 새로고침 후 다시 확인하세요.",
        );
      const latest = deckVersion(current)!;
      if (current.deletedAt && input.action !== "restore")
        throw new ApiError(409, "휴지통에서 복원한 후 수정하세요.");
      if (input.action === "trash") current.deletedAt = now;
      if (input.action === "restore") delete current.deletedAt;
      if (input.action === "metadata") {
        current.organization = input.organization;
        current.purpose = input.purpose;
      }
      if (input.action === "save" || input.action === "import") {
        if (current.versions.length >= 50)
          throw new ApiError(422, "버전 보관 한도 50개입니다.");
        let next = {
          ...structuredClone(latest),
          number: latest.number + 1,
          createdAt: now,
          createdBy: actor.id,
        };
        if (input.action === "save") {
          next = {
            ...next,
            title: input.title,
            theme: input.theme,
            slides: input.slides,
            reason: input.reason || "내용 수정",
          };
          current.title = input.title;
          current.status = input.status;
        } else {
          const doc = state.documents.find(
            (d) =>
              d.id === input.documentId &&
              (d.kind === "pptx" || (!input.extractText && d.kind === "pdf")) &&
              !d.originUrl &&
              (actor.public ||
                d.visibility === "team" ||
                d.ownerId === actor.id ||
                actor.role === "admin"),
          );
          if (!doc)
            throw new ApiError(
              404,
              "접근 가능한 사내 PPTX 또는 PDF를 선택하세요.",
            );
          if (current.visibility === "team" && doc.visibility === "private")
            throw new ApiError(
              422,
              "팀 프로젝트에는 팀 공개 범위의 PPTX를 연결하세요.",
            );
          if (input.extractText) {
            if (!doc.slides?.length)
              throw new ApiError(
                422,
                "슬라이드 텍스트 추출 완료 후 가져올 수 있습니다.",
              );
            if (doc.slides.length > 40)
              throw new ApiError(
                422,
                "편집 초안은 최대 40장입니다. 원본 파일 연결을 이용하세요.",
              );
            next.slides = doc.slides.map((s, i) => ({
              ...editableSlide(s.title),
              layout: i === 0 ? "cover" : "content",
              body: s.body,
            }));
          }
          next.sourceDocumentId = doc.id;
          next.reason = input.extractText
            ? "PPTX 텍스트를 새 편집 초안으로 가져옴"
            : "원본/수정 PPTX 파일 연결";
        }
        current.versions.push(next);
      } else if (input.action === "submission") {
        if (
          input.fileDocumentId &&
          !state.documents.some(
            (d) =>
              d.id === input.fileDocumentId &&
              ["pptx", "pdf"].includes(d.kind) &&
              (actor.public ||
                d.visibility === "team" ||
                d.ownerId === actor.id ||
                actor.role === "admin") &&
              (current.visibility === "private" || d.visibility === "team"),
          )
        )
          throw new ApiError(422, "제출 파일의 접근 범위를 확인하세요.");
        if (!deckVersion(current, input.version))
          throw new ApiError(422, "존재하는 버전을 선택하세요.");
        if (current.submissions.length >= 100 && !input.submissionId)
          throw new ApiError(422, "제출 기록 한도 100개입니다.");
        const {
          action: _,
          revision: __,
          id: ___,
          submissionId,
          ...values
        } = input;
        void _;
        void __;
        void ___;
        const previous = submissionId
          ? current.submissions.find((s) => s.id === submissionId)
          : undefined;
        if (submissionId && !previous)
          throw new ApiError(404, "제출 기록 없음");
        if (previous) Object.assign(previous, values);
        else
          current.submissions.unshift({ id: crypto.randomUUID(), ...values });
      }
      current.updatedAt = now;
      current.revision++;
      audit(state, "ir:" + input.action + ":" + current.id, actor.id);
      return current;
    });
    return Response.json({ ok: true, deck });
  } catch (e) {
    return errorResponse(e);
  }
}
