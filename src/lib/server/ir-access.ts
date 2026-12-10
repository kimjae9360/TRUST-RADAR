import { ApiError, authorize, type Actor } from "./auth";
import { publicReadingEnabled } from "./public-reading";
/** IR is hidden from public visitors unless RADAR_PUBLIC_IR=true (owner, 2026-12-10). */
export function publicIrEnabled() {
  return publicReadingEnabled() && process.env.RADAR_PUBLIC_IR === "true";
}
export async function authorizeIr(
  request: Request,
  write = false,
): Promise<Actor> {
  const actor = await authorize(request);
  if (actor.public && !publicIrEnabled())
    throw new ApiError(403, "IR 자료는 사내에서만 사용할 수 있습니다.");
  if (write && actor.public)
    return { ...actor, id: "public-ir-operator", role: "analyst" };
  return write ? authorize(request, true) : actor;
}
