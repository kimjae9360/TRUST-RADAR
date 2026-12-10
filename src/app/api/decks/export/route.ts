import { errorResponse, ApiError } from "@/lib/server/auth";
import { authorizeIr } from "@/lib/server/ir-access";
import { readState } from "@/lib/server/store";
import { deckVisible, deckVersion } from "@/lib/decks";
import { exportDeck } from "@/lib/server/deck-export";
export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    const actor = await authorizeIr(request);
    const params = new URL(request.url).searchParams;
    const state = await readState(actor.local);
    const deck = state.irDecks?.find(
      (d) => d.id === params.get("id") && deckVisible(d, actor),
    );
    const version =
      deck &&
      deckVersion(
        deck,
        params.has("version") ? Number(params.get("version")) : undefined,
      );
    if (!version) throw new ApiError(404, "IR 덱 버전이 없습니다.");
    const bytes = await exportDeck(version);
    const name = `${version.title.replace(/[\\/:*?"<>|\x00-\x1f]/g, "_")}_v${version.number}.pptx`;
    return new Response(bytes as BodyInit, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
