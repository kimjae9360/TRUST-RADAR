import { cookies } from "next/headers";
import {
  ApiError,
  authorize,
  sameOrigin,
  errorResponse,
  localAllowed,
} from "@/lib/server/auth";
import {
  MANAGEMENT_COOKIE,
  MANAGEMENT_SESSION_SECONDS,
  signManagement,
  verifyManagement,
} from "@/lib/server/management-access";
import { adminClient } from "@/lib/server/store";
import { cloudWorkerAuthorized } from "@/lib/server/cloud-worker-auth";
export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    if (
      localAllowed(request) &&
      process.env.RADAR_SYNC_URL === "https://trust-radar-gamma.vercel.app"
    ) {
      const response = await fetch(
        "https://trust-radar-gamma.vercel.app/api/access",
        {
          headers: { Authorization: "Bearer " + process.env.CRON_SECRET },
          redirect: "error",
          cache: "no-store",
          signal: AbortSignal.timeout(15000),
        },
      );
      if (!response.ok)
        throw new ApiError(503, "배포 사이트의 관리자 연결 준비를 확인하세요.");
      return Response.json(await response.json(), {
        headers: { "Cache-Control": "no-store" },
      });
    }
    if (!(await cloudWorkerAuthorized(request)))
      await authorize(request, true, true);
    const token = signManagement("invite", 1800);
    return Response.json(
      {
        url: "https://trust-radar-gamma.vercel.app/#manage=" + token,
        expiresIn: 1800,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const body = await request.json();
    const invite = verifyManagement(String(body.token ?? ""), "invite");
    if (!invite)
      throw new ApiError(403, "초대 링크가 만료되었거나 유효하지 않습니다.");
    // One small marker per used invite. Rewriting the whole workspace for this
    // made a phone wait ten seconds and cost megabytes of the database allowance.
    // The bucket is private and refuses a name that is already taken.
    const { error } = await adminClient()
      .storage.from("documents")
      .upload(`invites/${invite.nonce}`, Buffer.from("used"), {
        contentType: "application/octet-stream",
        upsert: false,
      });
    if (error)
      throw /already exists|duplicate/i.test(error.message)
        ? new ApiError(
            403,
            "이미 사용한 초대 링크입니다. 새 링크를 요청하세요.",
          )
        : new ApiError(503, "초대를 확인하지 못했습니다. 잠시 후 다시 시도하세요.");
    const jar = await cookies();
    jar.set(MANAGEMENT_COOKIE, signManagement("session", MANAGEMENT_SESSION_SECONDS), {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      path: "/",
      maxAge: MANAGEMENT_SESSION_SECONDS,
    });
    return Response.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
