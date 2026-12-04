import { authorize, type Actor } from "./auth";
import { publicReadingEnabled } from "./public-reading";
export function publicIrEditingEnabled() {
  return publicReadingEnabled() && process.env.RADAR_PUBLIC_IR_EDIT !== "false";
}
export async function authorizeIr(
  request: Request,
  write = false,
): Promise<Actor> {
  const actor = await authorize(request);
  if (write && actor.public && publicIrEditingEnabled())
    return { ...actor, id: "public-ir-operator", role: "analyst" };
  return write ? authorize(request, true) : actor;
}
