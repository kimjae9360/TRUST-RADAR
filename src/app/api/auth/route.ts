import { cookies } from "next/headers";
import { sameOrigin, errorResponse, ApiError } from "@/lib/server/auth";
import { MANAGEMENT_COOKIE } from "@/lib/server/management-access";
export async function POST() {
  return errorResponse(
    new ApiError(
      403,
      "초대 링크로 접속하세요. 아이디·비밀번호 로그인은 사용하지 않습니다.",
    ),
  );
}
export async function DELETE(request: Request) {
  try {
    sameOrigin(request);
    (await cookies()).delete(MANAGEMENT_COOKIE);
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
