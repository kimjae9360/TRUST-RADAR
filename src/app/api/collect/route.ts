import { authorize, sameOrigin, errorResponse } from "@/lib/server/auth";
import { collectDue, collectSource } from "@/lib/server/collect";
export const runtime = "nodejs";
export const maxDuration = 180;
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const actor = await authorize(request, true, true);
    const body = await request.json();
    const result =
      typeof body.sourceId === "string"
        ? await collectSource(body.sourceId, actor)
        : await collectDue(actor);
    return Response.json({ result });
  } catch (e) {
    return errorResponse(e);
  }
}
