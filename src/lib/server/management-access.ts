import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import {cookies} from 'next/headers';
export const MANAGEMENT_COOKIE = "radar-management";
export const MANAGEMENT_SESSION_SECONDS = 365 * 86400;
export async function renewManagement(request:Request) {
 const token=request.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(MANAGEMENT_COOKIE+'='))?.slice(MANAGEMENT_COOKIE.length+1);
 const session=token&&verifyManagement(token,'session');
 if(session&&session.expires-Date.now()<180*86400000)(await cookies()).set(MANAGEMENT_COOKIE,signManagement('session',MANAGEMENT_SESSION_SECONDS),{httpOnly:true,secure:true,sameSite:'strict',path:'/',maxAge:MANAGEMENT_SESSION_SECONDS});
}
export function signManagement(
  kind: "invite" | "session",
  seconds: number,
  secret = process.env.RADAR_SESSION_SECRET ??
    process.env.CRON_SECRET ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    "",
) {
  if (secret.length < 32) throw new Error("관리 연결키를 먼저 설정하세요.");
  const data = Buffer.from(
    JSON.stringify({
      kind,
      expires: Date.now() + seconds * 1000,
      nonce: randomBytes(20).toString("hex"),
    }),
  ).toString("base64url");
  return (
    data + "." + createHmac("sha256", secret).update(data).digest("base64url")
  );
}
export function verifyManagement(
  token: string,
  kind: "invite" | "session",
  secret = process.env.RADAR_SESSION_SECRET ??
    process.env.CRON_SECRET ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    "",
) {
  try {
    if (secret.length < 32 || token.length > 600) return null;
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [data, sig] = parts;
    const a = Buffer.from(sig ?? ""),
      b = Buffer.from(
        createHmac("sha256", secret).update(data).digest("base64url"),
      );
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    const value = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    return value.kind === kind &&
      typeof value.expires === "number" &&
      value.expires > Date.now() &&
      /^[a-f0-9]{40}$/.test(value.nonce)
      ? value
      : null;
  } catch {
    return null;
  }
}
