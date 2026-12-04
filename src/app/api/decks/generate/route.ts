import { sameOrigin, ApiError, errorResponse } from "@/lib/server/auth";
import { deckBriefSchema, generateDeck } from "@/lib/server/deck-ai";
import { mutateState, audit } from "@/lib/server/store";
import { authorizeIr } from "@/lib/server/ir-access";
export const runtime = "nodejs";
export const maxDuration = 180;
export async function POST(request: Request) {
  let runId = "";
  let local = false;
  try {
    sameOrigin(request);
    const actor = await authorizeIr(request, true);
    local = actor.local;
    if (Number(request.headers.get("content-length") ?? 0) > 30000)
      throw new ApiError(413, "작성 요청 크기 초과");
    const input = deckBriefSchema.parse(await request.json());
    const id = crypto.randomUUID(),
      at = new Date().toISOString();
    runId = id;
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
          "AI 생성은 1분에 한 번, 하루 5회까지 가능합니다.",
        );
      s.irAiRuns.unshift({
        id,
        actor: actor.id,
        deckId: id,
        at,
        status: "pending",
      });
      s.irAiRuns = s.irAiRuns.slice(0, 100);
      audit(s, "ir:generate-request:" + input.provider, actor.id);
    });
    const slides = await generateDeck(input);
    const deck = {
      id,
      title: input.title,
      status: "draft" as const,
      visibility: "team" as const,
      ownerId: actor.id,
      createdAt: at,
      updatedAt: new Date().toISOString(),
      revision: 1,
      versions: [
        {
          number: 1,
          createdAt: new Date().toISOString(),
          createdBy: actor.id,
          title: input.title,
          theme: "ink" as const,
          slides,
          reason: `${input.provider} 요청 초안 · 사실 검토 필요`,
        },
      ],
      submissions: [],
    };
    await mutateState(local, (s) => {
      s.irDecks ??= [];
      s.irDecks.push(deck);
      const run = s.irAiRuns?.find((r) => r.id === id);
      if (run) run.status = "complete";
      audit(s, "ir:generated:" + id, actor.id);
    });
    return Response.json({ deck });
  } catch (e) {
    if (runId)
      await mutateState(local, (s) => {
        const run = s.irAiRuns?.find((r) => r.id === runId);
        if (run) run.status = "failed";
      }).catch(() => {});
    return errorResponse(e);
  }
}
