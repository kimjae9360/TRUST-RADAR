import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Role } from "../domain";
import { publicReadingEnabled } from "./public-reading";
import { MANAGEMENT_COOKIE, verifyManagement } from "./management-access";
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export type Actor = {
  id: string;
  email: string;
  role: Role;
  local: boolean;
  public?: boolean;
};
export function localAllowed(request: Request) {
  const u = new URL(request.url);
  const loopback = (host: string) =>
    ["127.0.0.1", "localhost", "[::1]", "::1", "::ffff:127.0.0.1"].includes(
      host,
    );
  let hostAllowed = false;
  try {
    hostAllowed = loopback(
      new URL(`http://${request.headers.get("host") ?? u.host}`).hostname,
    );
  } catch {}
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedFor = request.headers.get("x-forwarded-for");
  return (
    process.env.RADAR_LOCAL_PREVIEW === "true" &&
    !process.env.VERCEL &&
    loopback(u.hostname) &&
    hostAllowed &&
    !request.headers.has("forwarded") &&
    (!forwardedHost ||
      forwardedHost === (request.headers.get("host") ?? u.host)) &&
    (!forwardedFor || forwardedFor.split(",").every((v) => loopback(v.trim())))
  );
}
export async function supabaseSession() {
  const jar = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key)
    throw new ApiError(
      503,
      "Supabase 연결이 필요합니다. .env 설정을 확인하세요.",
    );
  return createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        values.forEach(({ name, value, options }) =>
          jar.set(name, value, options),
        );
      },
    },
  });
}
export async function authorize(
  request: Request,
  write = false,
  admin = false,
): Promise<Actor> {
  if (localAllowed(request))
    return {
      id: "local-operator",
      email: "local@localhost",
      role: "admin",
      local: true,
    };
  const token = request.headers
    .get("cookie")
    ?.split(";")
    .map((v) => v.trim())
    .find((v) => v.startsWith(MANAGEMENT_COOKIE + "="))
    ?.slice(MANAGEMENT_COOKIE.length + 1);
  if (token && verifyManagement(token, "session"))
    return {
      id: "workspace-manager",
      email: "admin",
      role: "admin",
      local: false,
    };
  if (publicReadingEnabled() && !write && !admin)
    return {
      id: "public-reader",
      email: "",
      role: "viewer",
      local: false,
      public: true,
    };
  if (process.env.RADAR_LOGIN_PROVIDER !== "supabase")
    throw new ApiError(401, "초대 링크로 접속하세요.");
  const client = await supabaseSession();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user) throw new ApiError(401, "승인된 계정으로 로그인하세요.");
  const { data: member } = await client
    .from("memberships")
    .select("role,approved")
    .eq("user_id", user.id)
    .single();
  if (!member?.approved)
    throw new ApiError(403, "접근 승인된 두 계정만 이용할 수 있습니다.");
  if (
    (admin && member.role !== "admin") ||
    (write && !["admin", "analyst"].includes(member.role))
  )
    throw new ApiError(403, "이 작업에 대한 권한이 없습니다.");
  return {
    id: user.id,
    email: user.email ?? "",
    role: member.role as Role,
    local: false,
  };
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host") ?? new URL(request.url).host;
  let valid = false;
  try {
    const parsed = new URL(origin ?? "");
    valid =
      ["http:", "https:"].includes(parsed.protocol) &&
      parsed.host === host &&
      parsed.pathname === "/" &&
      !parsed.username &&
      !parsed.password;
  } catch {}
  if (!valid) throw new ApiError(403, "동일 출처 요청만 허용합니다.");
}
export function errorResponse(error: unknown) {
  return Response.json(
    { error: error instanceof Error ? error.message : "요청 처리 실패" },
    {
      status: error instanceof ApiError ? error.status : 500,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
