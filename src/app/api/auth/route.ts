import {
  supabaseSession,
  sameOrigin,
  errorResponse,
  ApiError,
} from "@/lib/server/auth";
import { z } from "zod";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const data = z
      .object({
        email: z.string().email(),
        password: z.string().min(8).max(256),
      })
      .safeParse(await request.json());
    if (!data.success)
      throw new ApiError(400, "이메일과 비밀번호를 확인하세요.");
    const client = await supabaseSession();
    const { error } = await client.auth.signInWithPassword(data.data);
    if (error) throw new ApiError(401, "로그인 정보를 확인하세요.");
    const {
      data: { user },
    } = await client.auth.getUser();
    const { data: member } = await client
      .from("memberships")
      .select("approved")
      .eq("user_id", user!.id)
      .single();
    if (!member?.approved) {
      await client.auth.signOut();
      throw new ApiError(403, "승인된 계정만 접속할 수 있습니다.");
    }
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
export async function DELETE(request: Request) {
  try {
    sameOrigin(request);
    const client = await supabaseSession();
    await client.auth.signOut();
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
