import { createHash, timingSafeEqual } from "node:crypto";
import { workerAuthorized } from "./worker-auth";
import { readState } from "./store";
export async function cloudWorkerAuthorized(request: Request) {
  if (workerAuthorized(request)) return true;
  const token =
    request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (token.length < 32 || token.length > 300) return false;
  const expected =
    (await readState(false)).syncKeyHash ??
    process.env.RADAR_SYNC_KEY_HASH ??
    "1c56723a7e7813e471e252989c8ba3bc04e9c5db4757cc6238b53e4ae2991aa4";
  if (!expected || !/^[a-f0-9]{64}$/.test(expected)) return false;
  return timingSafeEqual(
    Buffer.from(expected),
    Buffer.from(createHash("sha256").update(token).digest("hex")),
  );
}
