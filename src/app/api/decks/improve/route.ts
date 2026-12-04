import { z } from "zod";
import { sameOrigin, ApiError, errorResponse } from "@/lib/server/auth";
import { readState, mutateState, audit } from "@/lib/server/store";
import { deckVisible, deckVersion } from "@/lib/decks";
import { improveSlide } from "@/lib/server/slide-ai";
import { safePublicUrl } from "@/lib/domain";
import { authorizeIr } from "@/lib/server/ir-access";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(request: Request) {
  let runId: string | undefined;
  let local = false;
  try {
    sameOrigin(request);
    const actor = await authorizeIr(request, true);
    local = actor.local;
    if (Number(request.headers.get("content-length") ?? 0) > 10000)
      throw new ApiError(413, "본문 크기 초과");
    const input = z
      .object({
        id: z.string().uuid(),
        version: z.number().int().min(1),
        slideId: z.string().uuid(),
        publicRecordId: z.string().uuid(),
        instruction: z.string().trim().min(3).max(800),
        consent: z.literal(true),
      })
      .parse(await request.json());
    if (process.env.IR_AI_PUBLIC_ENABLED !== "true")
      throw new ApiError(403, "공개자료 AI 전송이 기본 차단되어 있습니다.");
    const state = await readState(local);
    const deck = state.irDecks?.find(
      (d) => d.id === input.id && deckVisible(d, actor),
    );
    const slide =
      deck &&
      deckVersion(deck, input.version)?.slides.find(
        (s) => s.id === input.slideId,
      );
    if (!slide)
      throw new ApiError(
        404,
        "선택한 저장 버전의 슬라이드가 없습니다. 먼저 저장하세요.",
      );
    const record = state.records.find(
      (r) => r.id === input.publicRecordId && safePublicUrl(r.url),
    );
    if (!record) throw new ApiError(422, "수집된 공개 원문 자료를 선택하세요.");
    runId = crypto.randomUUID();
    const reservedId = runId;
    const at = new Date().toISOString();
    await mutateState(local, (s) => {
      s.irAiRuns ??= [];
      const recent = s.irAiRuns.filter(
        (r) => r.actor === actor.id && r.at.slice(0, 10) === at.slice(0, 10),
      );
      if (
        recent.length >= 5 ||
        recent.some((r) => Date.now() - Date.parse(r.at) < 60000)
      )
        throw new ApiError(
          429,
          "AI 개선은 1분에 한 번, 사용자당 하루 5회까지 가능합니다.",
        );
      s.irAiRuns.unshift({
        id: reservedId,
        actor: actor.id,
        deckId: deck!.id,
        at,
        status: "pending",
      });
      s.irAiRuns = s.irAiRuns.slice(0, 100);
      audit(s, "ir:ai-consented:" + reservedId, actor.id);
    });
    // Never send the internal slide, project title, notes, source file or business profile.
    const suggestion = await improveSlide(
      {
        id: slide.id,
        layout: "content",
        title: record.title,
        body: record.summary.slice(0, 3500),
        notes: "",
        source: record.url,
      },
      input.instruction,
    );
    await mutateState(local, (s) => {
      const run = s.irAiRuns?.find((r) => r.id === reservedId);
      if (run) run.status = "complete";
      audit(s, "ir:ai-complete:" + reservedId, actor.id);
    });
    return Response.json(
      { suggestion, version: input.version, slideId: input.slideId },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    if (runId)
      await mutateState(local, (s) => {
        const run = s.irAiRuns?.find((r) => r.id === runId);
        if (run) run.status = "failed";
      }).catch(() => {});
    return errorResponse(e);
  }
}
