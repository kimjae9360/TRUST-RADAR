import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { safePublicUrl } from "../domain";
import { Agent, fetch as pinnedFetch } from "undici";
export function publicAddress(address: string) {
  if (isIP(address) === 4) {
    const p = address.split(".").map(Number);
    return !(
      p[0] === 0 ||
      p[0] === 10 ||
      p[0] === 127 ||
      p[0] >= 224 ||
      (p[0] === 169 && p[1] === 254) ||
      (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
      (p[0] === 192 && p[1] === 168) ||
      (p[0] === 100 && p[1] >= 64 && p[1] <= 127)
    );
  }
  return !/^(::|fc|fd|fe[89ab]|::ffff:)/i.test(address);
}
export async function boundedFetch(
  url: string,
  init: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  } = {},
  maxBytes = 2_000_000,
) {
  if (!safePublicUrl(url)) throw new Error("허용되지 않은 URL");
  const addresses = await lookup(new URL(url).hostname, { all: true });
  if (!addresses.length || addresses.some((a) => !publicAddress(a.address)))
    throw new Error("비공개 네트워크 접근 차단");
  const pinned = addresses[0];
  const agent = new Agent({
    connect: {
      autoSelectFamily: false,
      lookup: (_host, _options, callback) =>
        callback(null, pinned.address, pinned.family),
    },
  });
  let last: unknown;
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await pinnedFetch(url, {
          ...init,
          redirect: "error",
          cache: "no-store",
          signal: AbortSignal.timeout(12000),
          headers: {
            "User-Agent":
              "TrustRadar/0.1 (internal research; manual contact via operator)",
            Accept: "*/*",
            ...init.headers,
          },
          dispatcher: agent,
        });
        if (res.status === 304)
          return {
            text: "",
            notModified: true,
            etag: res.headers.get("etag"),
            modified: res.headers.get("last-modified"),
          };
        if (!res.ok) {
          await res.body?.cancel();
          if (res.status !== 429 && res.status < 500)
            throw new Error(`HTTP ${res.status}`);
          throw new Error(`RETRY HTTP ${res.status}`);
        }
        if (Number(res.headers.get("content-length") ?? 0) > maxBytes) {
          await res.body?.cancel();
          throw new Error("응답 크기 제한 초과");
        }
        const reader = res.body?.getReader();
        if (!reader) throw new Error("빈 응답");
        let size = 0;
        const chunks: Uint8Array[] = [];
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.length;
          if (size > maxBytes) {
            await reader.cancel();
            throw new Error("응답 크기 제한 초과");
          }
          chunks.push(value);
        }
        return {
          text: Buffer.concat(chunks).toString("utf8"),
          notModified: false,
          etag: res.headers.get("etag"),
          modified: res.headers.get("last-modified"),
        };
      } catch (e) {
        last = e;
        if (
          e instanceof Error &&
          /HTTP 4(?!29)|크기|URL|네트워크/.test(e.message)
        )
          break;
        if (attempt < 2)
          await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
      }
    }
    throw last;
  } finally {
    await agent.close();
  }
}
