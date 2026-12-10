// The host meters the bytes a function receives and sends, so large bodies travel gzipped.
// Next drops Content-Encoding from route responses, so the caller asks and unpacks itself.
import { gunzipSync, gzipSync } from "node:zlib";

export function gzipJson(
  request: Request,
  value: unknown,
  headers: Record<string, string>,
) {
  if (request.headers.get("x-accept-body") !== "gzip")
    return Response.json(value, { headers });
  return new Response(new Uint8Array(gzipSync(JSON.stringify(value))), {
    headers: { ...headers, "Content-Type": "application/gzip" },
  });
}

/** Reads a JSON request body, gzipped or plain. */
export async function readJson(request: Request): Promise<unknown> {
  const raw = Buffer.from(await request.arrayBuffer());
  const body =
    raw[0] === 0x1f && raw[1] === 0x8b
      ? gunzipSync(raw, { maxOutputLength: 8_000_000 })
      : raw;
  return JSON.parse(body.toString("utf8"));
}
