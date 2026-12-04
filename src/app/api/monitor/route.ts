import {
  authorize,
  sameOrigin,
  errorResponse,
  ApiError,
} from "@/lib/server/auth";
import { monitorCompany } from "@/lib/server/monitor";
export const runtime = "nodejs";
export const maxDuration = 180;
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const actor = await authorize(request, true, true);
    const body = await request.json();
    if (typeof body.companyId !== "string")
      throw new ApiError(400, "기업 ID가 필요합니다.");
    return Response.json(await monitorCompany(body.companyId, actor));
  } catch (e) {
    return errorResponse(e);
  }
}
