import { addNewProgramAlerts } from "@/lib/alerts";
import { z } from "zod";
import {
  authorize,
  sameOrigin,
  errorResponse,
  ApiError,
} from "@/lib/server/auth";
import {
  readState,
  mutateState,
  audit,
  readRevision,
} from "@/lib/server/store";
import { safePublicUrl, matchTerms } from "@/lib/domain";
import { stoppedSources } from "@/lib/catalog";
import { ingest } from "@/lib/server/pipeline";
import { dailyReportDraft } from "@/lib/server/daily-report";
import { isCalendarDay } from "@/lib/opportunity-calendar";
import { certificationGuides, certificationStages } from "@/lib/certifications";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { renewManagement } from "@/lib/server/management-access";
import { publicIrEnabled } from "@/lib/server/ir-access";
import { gzipJson } from "@/lib/server/compress";
export async function GET(request: Request) {
  try {
    const actor = await authorize(request);
    if (!actor.local) await renewManagement(request);
    const incoming = request.headers.get("if-none-match");
    if (incoming) {
      const revision = await readRevision(actor.local);
      if (incoming === `"${actor.id}:${actor.role}:${revision}"`)
        return new Response(null, {
          status: 304,
          headers: { "Cache-Control": "private, no-cache", ETag: incoming },
        });
    }
    const state = await readState(actor.local);
    // IR bodies use their own access-controlled endpoint, never the general feed.
    state.irDecks = [];
    state.irAiRuns = [];
    state.managementInvites = [];
    delete state.syncKeyHash;
    state.sources = state.sources.map((s) => ({
      ...s,
      configured:
        s.connector !== "none" &&
        (s.connector !== "bizinfo" || Boolean(process.env.BIZINFO_API_KEY)),
    }));
    state.documents = state.documents
      .filter(
        (d) =>
          actor.public ||
          d.visibility === "team" ||
          d.ownerId === actor.id ||
          actor.role === "admin",
      )
      .map((d) => ({
        ...d,
        text: d.text.slice(0, actor.local ? 20000 : 500),
        storagePath: "",
        slides: actor.local ? d.slides : undefined,
      }));
    if (!actor.local) state.logs = state.logs.slice(0, 100);
    if (actor.role !== "admin") state.audit = [];
    if (actor.public) for (const record of state.records) delete record.decision;
    return gzipJson(
      request,
      {
        state,
        actor,
        permissions: {
          irWrite: actor.role !== "viewer" || publicIrEnabled(),
        },
        mode: actor.local ? "local" : actor.public ? "public" : "supabase",
      },
      {
        "Cache-Control": "private, no-cache",
        ETag: `"${actor.id}:${actor.role}:${state.revision}"`,
      },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
const action = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("document-preview"),
    id: z.string().uuid(),
    previewDocumentId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("research-register"),
    title: z.string().min(5).max(300),
    url: z.string().url(),
    summary: z.string().min(30).max(16000),
    agency: z.string().min(1).max(150),
    category: z.enum([
      "opportunity",
      "competitor",
      "policy",
      "technology",
      "investment",
      "news",
    ]),
    country: z.enum(["KR", "GLOBAL"]),
    publishedAt: z.string().datetime({ offset: true }).nullable(),
    deadline: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
    eligibility: z.string().max(3000).optional(),
    exhibition: z
      .object({
        startDate: z.string().refine(isCalendarDay),
        endDate: z.string().refine(isCalendarDay),
        venue: z.string().min(1).max(300),
      })
      .refine((e) => e.endDate >= e.startDate)
      .optional(),
    companyId: z.string().optional(),
    documents: z
      .array(z.object({ title: z.string().max(200), url: z.string().url() }))
      .max(12)
      .optional(),
    schedule: z
      .array(
        z.object({
          date: z.string().refine(isCalendarDay),
          time: z
            .string()
            .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
            .optional(),
          kind: z.enum(["deadline", "application-open", "event", "result"]),
          label: z.string().min(1).max(120),
          certainty: z.enum(["confirmed", "tentative"]),
          sourceUrl: z.string().url(),
        }),
      )
      .max(12)
      .optional(),
  }),
  z.object({ action: z.literal("daily-report") }),
  z.object({
    action: z.literal("certification-plan"),
    id: z.string().max(60),
    stage: z.enum(certificationStages),
    owner: z.string().trim().max(100),
    targetDate: z.string().refine(isCalendarDay).nullable(),
    notes: z.string().max(4000),
    checked: z.array(z.string().max(60)).max(30),
  }),
  z.object({
    action: z.literal("report-publish"),
    date: z.string().refine(isCalendarDay),
    topic: z.enum(["intelligence", "marketing", "growth"]).optional(),
    title: z.string().min(1).max(150),
    body: z.string().min(200).max(100000),
    recordIds: z.array(z.string()).max(300),
  }),
  z.object({
    action: z.literal("report-note"),
    id: z.string(),
    notes: z.string().max(6000),
  }),
  z.object({
    action: z.literal("public-document-link"),
    companyId: z.string(),
    title: z.string().min(1).max(200),
    url: z.string().url(),
  }),
  z.object({
    action: z.literal("product-evidence"),
    companyId: z.string().max(100),
    feature: z.enum([
      "identity",
      "device",
      "access",
      "deployment",
      "passwordless",
      "audit",
      "agent",
      "certification",
    ]),
    product: z.string().min(1).max(100),
    value: z.string().max(700),
    source: z.string().max(1000),
    status: z.enum(["confirmed", "planned", "unknown"]),
  }),
  z.object({
    action: z.literal("record"),
    id: z.string(),
    patch: z.object({
      saved: z.boolean().optional(),
      stage: z
        .enum(["inbox", "review", "pursuing", "submitted", "closed"])
        .optional(),
      owner: z.string().max(100).optional(),
      notes: z.string().max(10000).optional(),
      participation: z.enum(["unknown", "solo", "consortium"]).optional(),
      decision: z.enum(["applied", "skipped", "none"]).optional(),
      checklist: z
        .array(
          z.object({
            id: z.string().min(1).max(80),
            label: z.string().trim().min(1).max(160),
            done: z.boolean(),
          }),
        )
        .max(20)
        .optional(),
    }),
  }),
  z.object({
    action: z.literal("company-add"),
    name: z.string().trim().min(1).max(100),
    url: z.string().url(),
    country: z.enum(["KR", "GLOBAL"]),
  }),
  z.object({
    action: z.literal("company-update"),
    id: z.string(),
    watching: z.boolean().optional(),
    verified: z.boolean().optional(),
    pages: z.array(z.string().url()).max(3).optional(),
  }),
  z.object({ action: z.literal("company-delete"), id: z.string() }),
  z.object({
    action: z.literal("source"),
    id: z.string(),
    enabled: z.boolean(),
    intervalMinutes: z.number().int().min(5).max(10080),
  }),
  z.object({ action: z.literal("notifications-read") }),
  z.object({
    action: z.literal("report"),
    title: z.string().trim().min(1).max(150),
    recordIds: z.array(z.string()).max(200),
  }),
  z.object({ action: z.literal("report-delete"), id: z.string() }),
  z.object({
    action: z.literal("settings"),
    deadlineDays: z.number().int().min(1).max(90),
  }),
  z.object({
    action: z.literal("business-profile"),
    name: z.string().max(100),
    startedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    region: z.string().max(100),
    officeSupport: z.string().max(200),
    certificates: z.string().max(200),
    investmentStage: z.string().max(100),
  }),
]);
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const actor = await authorize(request, true);
    if (Number(request.headers.get("content-length") ?? 0) > 100000)
      throw new ApiError(413, "요청이 너무 큽니다.");
    const parsed = action.safeParse(await request.json());
    if (!parsed.success) throw new ApiError(400, "입력 값을 확인하세요.");
    const input = parsed.data;
    if (
      [
        "company-add",
        "company-update",
        "company-delete",
        "source",
        "settings",
        "business-profile",
        "product-evidence",
        "public-document-link",
        "research-register",
        "report-note",
        "certification-plan",
      ].includes(input.action) &&
      actor.role !== "admin"
    )
      throw new ApiError(403, "관리자 권한이 필요합니다.");
    const result = await mutateState(actor.local, (state) => {
      switch (input.action) {
        case "certification-plan": {
          const guide = certificationGuides.find((g) => g.id === input.id);
          if (
            !guide ||
            input.checked.some(
              (id) => !guide.documents.some((d) => d.id === id),
            )
          )
            throw new ApiError(400, "등록된 준비 항목을 확인하세요.");
          const plan = {
            id: input.id,
            stage: input.stage,
            owner: input.owner,
            targetDate: input.targetDate,
            notes: input.notes,
            checked: [...new Set(input.checked)],
            updatedAt: new Date().toISOString(),
          };
          state.certificationPlans ??= [];
          const index = state.certificationPlans.findIndex(
            (p) => p.id === input.id,
          );
          if (index < 0) state.certificationPlans.push(plan);
          else state.certificationPlans[index] = plan;
          break;
        }
        case "research-register": {
          if (
            !safePublicUrl(input.url) ||
            input.documents?.some((d) => !safePublicUrl(d.url)) ||
            input.schedule?.some((d) => !safePublicUrl(d.sourceUrl))
          )
            throw new ApiError(400, "공개 HTTPS 출처를 확인하세요.");
          if (
            (input.category === "opportunity" && input.country !== "KR") ||
            (input.category === "news" && input.country !== "KR")
          )
            throw new ApiError(422, "사업 기회와 뉴스는 국내만 등록합니다.");
          if (
            input.companyId &&
            !state.companies.some((c) => c.id === input.companyId)
          )
            throw new ApiError(400, "기업을 확인하세요.");
          const before = new Set(state.records.map((r) => r.id));
          ingest(state, [
            {
              ...input,
              sourceId: "manual-research",
              topic: "verified-research",
            },
          ]);
          addNewProgramAlerts(state, before);
          break;
        }
        case "document-preview": {
          const source = state.documents.find((d) => d.id === input.id),
            preview = state.documents.find(
              (d) => d.id === input.previewDocumentId,
            );
          if (
            !source ||
            !preview ||
            preview.kind !== "pdf" ||
            (actor.role !== "admin" &&
              (source.ownerId !== actor.id || preview.ownerId !== actor.id))
          )
            throw new ApiError(403, "미리보기 문서와 접근 범위를 확인하세요.");
          source.previewDocumentId = preview.id;
          preview.classification = "PDF Preview";
          break;
        }
        case "daily-report": {
          const draft = dailyReportDraft(state);
          const existing = state.reports.find((r) => r.id === draft.id);
          if (existing?.status === "reviewed") break;
          if (existing)
            Object.assign(existing, draft, {
              version: (existing.version ?? 1) + 1,
            });
          else state.reports.unshift(draft);
          break;
        }
        case "report-publish": {
          const topic = input.topic ?? "intelligence";
          const id =
            (topic === "intelligence" ? "daily" : topic) + ":" + input.date;
          const existing = state.reports.find((r) => r.id === id);
          const next = {
            id,
            title: input.title,
            body: input.body,
            createdAt: new Date().toISOString(),
            recordIds: input.recordIds.filter((id) =>
              state.records.some((r) => r.id === id),
            ),
            kind: "daily" as const,
            topic,
            date: input.date,
            status: "reviewed" as const,
            version: (existing?.version ?? 0) + 1,
          };
          if (existing) Object.assign(existing, next);
          else state.reports.unshift(next);
          break;
        }
        case "report-note": {
          const report = state.reports.find((r) => r.id === input.id);
          if (!report) throw new ApiError(404, "보고서를 찾을 수 없습니다.");
          report.executionNotes = input.notes;
          report.executionNotesUpdatedAt = new Date().toISOString();
          break;
        }
        case "public-document-link": {
          const company = state.companies.find((c) => c.id === input.companyId);
          if (!company || !safePublicUrl(input.url))
            throw new ApiError(
              400,
              "기업과 공개 HTTPS 문서 링크를 확인하세요.",
            );
          ingest(state, [
            {
              title: input.title,
              url: input.url,
              summary:
                "직접 확인하여 등록한 공개 문서 원문 링크. 문서 발행일은 별도 확인이 필요합니다.",
              sourceId: "registered-public-documents",
              companyId: company.id,
              agency: company.name,
              country: company.country,
              category: "competitor",
              publishedAt: null,
              deadline: null,
              documents: [{ title: input.title, url: input.url }],
              topic: "registered-public-document",
            },
          ]);
          break;
        }
        case "product-evidence": {
          if (
            input.companyId !== "syinnovation" &&
            !state.companies.some((c) => c.id === input.companyId)
          )
            throw new ApiError(404, "기업을 찾을 수 없습니다.");
          if (input.status === "confirmed" && !input.source.trim())
            throw new ApiError(400, "확인된 기능에는 근거가 필요합니다.");
          state.productEvidence = state.productEvidence ?? [];
          state.productEvidence = state.productEvidence.filter(
            (e) =>
              !(
                e.companyId === input.companyId &&
                e.feature === input.feature &&
                e.product === input.product
              ),
          );
          state.productEvidence.push({
            companyId: input.companyId,
            feature: input.feature,
            product: input.product,
            value: input.value,
            source: input.source,
            status: input.status,
            checkedAt: new Date().toISOString(),
          });
          break;
        }
        case "business-profile": {
          state.settings.businessProfile = {
            name: input.name,
            startedAt: input.startedAt,
            region: input.region,
            officeSupport: input.officeSupport,
            certificates: input.certificates,
            investmentStage: input.investmentStage,
          };
          break;
        }
        case "record": {
          const record = state.records.find((r) => r.id === input.id);
          if (!record) throw new ApiError(404, "항목을 찾을 수 없습니다.");
          Object.assign(record, input.patch);
          break;
        }
        case "company-add":
          if (!safePublicUrl(input.url))
            throw new ApiError(400, "공개 HTTPS 주소만 등록할 수 있습니다.");
          if (state.companies.some((c) => c.name === input.name))
            throw new ApiError(409, "이미 등록된 기업입니다.");
          state.companies.push({
            id: crypto.randomUUID(),
            name: input.name,
            url: input.url,
            country: input.country,
            watching: true,
            verified: false,
          });
          break;
        case "company-update": {
          const company = state.companies.find((c) => c.id === input.id);
          if (!company) throw new ApiError(404, "기업을 찾을 수 없습니다.");
          if (input.watching !== undefined) company.watching = input.watching;
          if (input.verified !== undefined) company.verified = input.verified;
          if (input.pages) {
            if (
              input.pages.some(
                (url) =>
                  !safePublicUrl(url) ||
                  new URL(url).hostname !== new URL(company.url).hostname,
              )
            )
              throw new ApiError(
                400,
                "기업 공식 홈페이지와 같은 호스트의 HTTPS 페이지만 등록할 수 있습니다.",
              );
            company.pages = input.pages;
          }
          break;
        }
        case "company-delete":
          state.companies = state.companies.filter((c) => c.id !== input.id);
          break;
        case "source": {
          const source = state.sources.find((s) => s.id === input.id);
          if (!source) throw new ApiError(404, "소스를 찾을 수 없습니다.");
          if (input.enabled && stoppedSources.includes(source.id))
            throw new ApiError(
              422,
              "국내 사업·국내 보안 뉴스 수집 범위에서 제외된 소스입니다.",
            );
          if (input.enabled && source.connector === "none")
            throw new ApiError(422, "API 연결 및 이용조건 확인이 필요합니다.");
          if (
            ["ibk", "company-page", "opportunity-board"].includes(
              source.connector,
            ) &&
            input.intervalMinutes < 60
          )
            throw new ApiError(
              422,
              "공개 페이지는 최소 60분 간격으로 확인합니다.",
            );
          if (
            source.connector === "company-profile" &&
            input.intervalMinutes < 1440
          )
            throw new ApiError(
              422,
              "기업 자료 탐색은 최소 하루 간격으로 확인합니다.",
            );
          if (
            source.connector === "discovery-rss" &&
            input.intervalMinutes < 15
          )
            throw new ApiError(
              422,
              "기업 발굴 검색 RSS는 최소 15분 간격으로 확인합니다.",
            );
          Object.assign(source, {
            enabled: input.enabled,
            intervalMinutes: input.intervalMinutes,
          });
          break;
        }
        case "notifications-read":
          state.notifications.forEach((n) => (n.read = true));
          break;
        case "report": {
          const records = state.records.filter((r) =>
            input.recordIds.includes(r.id),
          );
          if (!records.length)
            throw new ApiError(422, "보고서에 포함할 자료를 먼저 저장하세요.");
          state.reports.unshift({
            id: crypto.randomUUID(),
            title: input.title,
            createdAt: new Date().toISOString(),
            recordIds: records.map((r) => r.id),
            body: records
              .map(
                (r) =>
                  `## ${r.title}\n${r.summary}\n\n출처: ${r.url}\n발행: ${r.publishedAt ?? "미제공"}\n수집: ${r.collectedAt}\n담당자: ${r.owner || "미지정"}\n검토 메모: ${r.notes}\n기술 키워드: ${matchTerms(r.title + " " + r.summary).join(", ") || "직접 일치 없음"}`,
              )
              .join("\n\n"),
          });
          break;
        }
        case "report-delete":
          state.reports = state.reports.filter((r) => r.id !== input.id);
          break;
        case "settings":
          state.settings.deadlineDays = input.deadlineDays;
          break;
      }
      audit(state, input.action, actor.id);
      return { ok: true };
    });
    return Response.json(result);
  } catch (e) {
    return errorResponse(e);
  }
}
