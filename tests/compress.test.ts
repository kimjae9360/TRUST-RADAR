import { gunzipSync, gzipSync } from "node:zlib";
import { expect, test } from "vitest";
import { gzipJson, readJson } from "../src/lib/server/compress";

const value = { title: "금융 보안".repeat(500) };

test("compresses only for a caller that asks for it", async () => {
  const plain = gzipJson(new Request("http://x"), value, {});
  expect(await plain.json()).toEqual(value);
  const packed = gzipJson(
    new Request("http://x", { headers: { "X-Accept-Body": "gzip" } }),
    value,
    {},
  );
  expect(packed.headers.get("content-type")).toBe("application/gzip");
  const bytes = Buffer.from(await packed.arrayBuffer());
  expect(bytes.length).toBeLessThan(500);
  expect(JSON.parse(gunzipSync(bytes).toString("utf8"))).toEqual(value);
});

test("reads a plain or gzipped request body", async () => {
  const send = (body: BodyInit) =>
    readJson(new Request("http://x", { method: "POST", body }));
  expect(await send(JSON.stringify(value))).toEqual(value);
  expect(
    await send(new Uint8Array(gzipSync(JSON.stringify(value)))),
  ).toEqual(value);
});
