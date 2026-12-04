import { inflateRawSync } from "node:zlib";
import { XMLParser } from "fast-xml-parser";
function validateZip(bytes: Buffer) {
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--)
    if (bytes.readUInt32LE(i) === 0x06054b50) {
      end = i;
      break;
    }
  if (end < 0) throw new Error("PPTX ZIP 구조를 확인하세요.");
  const count = bytes.readUInt16LE(end + 10),
    offset = bytes.readUInt32LE(end + 16);
  if (count > 2000 || count === 65535)
    throw new Error("PPTX 내부 파일 수 한도 초과");
  let at = offset,
    total = 0;
  const entries = new Map<
    string,
    { size: number; compressed: number; method: number; offset: number }
  >();
  for (let i = 0; i < count; i++) {
    if (at + 46 > end || bytes.readUInt32LE(at) !== 0x02014b50)
      throw new Error("PPTX 중앙 디렉터리 오류");
    const size = bytes.readUInt32LE(at + 24),
      flags = bytes.readUInt16LE(at + 8),
      method = bytes.readUInt16LE(at + 10);
    const length = bytes.readUInt16LE(at + 28),
      extra = bytes.readUInt16LE(at + 30),
      comment = bytes.readUInt16LE(at + 32);
    const name = bytes.subarray(at + 46, at + 46 + length).toString("utf8");
    total += size;
    if (
      flags & 1 ||
      ![0, 8].includes(method) ||
      size > 16 * 1024 * 1024 ||
      total > 64 * 1024 * 1024 ||
      /\.\.|\\|\x00/.test(name)
    )
      throw new Error("허용되지 않는 PPTX 압축 구조");
    if (name.endsWith(".xml") && size > 2 * 1024 * 1024)
      throw new Error("PPTX XML 크기 한도 초과");
    if (entries.has(name)) throw new Error("PPTX 내부 파일명 중복");
    entries.set(name, {
      size,
      compressed: bytes.readUInt32LE(at + 20),
      method,
      offset: bytes.readUInt32LE(at + 42),
    });
    at += 46 + length + extra + comment;
  }
  if (at > end) throw new Error("PPTX 디렉터리 범위 초과");
  return entries;
}
export async function extractPptxSlides(bytes: Buffer) {
  const entries = validateZip(bytes),
    parser = new XMLParser({
      ignoreAttributes: false,
      parseTagValue: false,
      processEntities: false,
    });
  async function xml(name: string) {
    const file = entries.get(name);
    if (!file) throw new Error("PPTX 필수 파일 누락");
    const at = file.offset;
    if (at + 30 > bytes.length || bytes.readUInt32LE(at) !== 0x04034b50)
      throw new Error("PPTX 로컬 파일 구조 오류");
    const start =
      at + 30 + bytes.readUInt16LE(at + 26) + bytes.readUInt16LE(at + 28);
    if (start + file.compressed > bytes.length)
      throw new Error("PPTX 파일 범위 초과");
    const compressed = bytes.subarray(start, start + file.compressed);
    const decoded =
      file.method === 8
        ? inflateRawSync(compressed, { maxOutputLength: 2 * 1024 * 1024 })
        : compressed;
    if (decoded.length !== file.size || decoded.length > 2 * 1024 * 1024)
      throw new Error("PPTX 압축 해제 크기 불일치");
    const value = decoded.toString("utf8");
    if (/<!DOCTYPE|<!ENTITY/i.test(value))
      throw new Error("PPTX 외부 엔티티 차단");
    return parser.parse(value);
  }
  const list = (value: unknown): Record<string, unknown>[] =>
    value == null
      ? []
      : Array.isArray(value)
        ? value
        : ([value] as Record<string, unknown>[]);
  const presentation = await xml("ppt/presentation.xml"),
    rels = await xml("ppt/_rels/presentation.xml.rels");
  const targets = new Map(
    list(rels.Relationships?.Relationship)
      .filter((r) => r["@_TargetMode"] !== "External")
      .map((r) => [String(r["@_Id"]), String(r["@_Target"])]),
  );
  const slides = list(
    presentation["p:presentation"]?.["p:sldIdLst"]?.["p:sldId"],
  );
  if (slides.length > 200) throw new Error("PPTX 분석은 최대 200장입니다.");
  const collect = (node: unknown, key: string): string[] => {
    if (!node || typeof node !== "object") return [];
    if (Array.isArray(node)) return node.flatMap((n) => collect(n, key));
    return Object.entries(node).flatMap(([k, v]) =>
      k === key
        ? (Array.isArray(v) ? v : [v]).map((x) =>
            typeof x === "object" ? String(x?.["#text"] ?? "") : String(x),
          )
        : collect(v, key),
    );
  };
  return Promise.all(
    slides.map(async (s, index) => {
      const target = targets.get(String(s["@_r:id"])) ?? "";
      const path = target.startsWith("/ppt/")
        ? target.slice(1)
        : "ppt/" + target;
      if (!/^ppt\/slides\/slide\d+\.xml$/.test(path))
        throw new Error("허용되지 않는 슬라이드 참조");
      const data = await xml(path),
        paragraphs: string[] = [];
      const walk = (node: unknown) => {
        if (!node || typeof node !== "object") return;
        if (Array.isArray(node)) {
          node.forEach(walk);
          return;
        }
        for (const [k, v] of Object.entries(node)) {
          if (k === "a:p")
            for (const p of list(v)) {
              const text = collect(p, "a:t")
                .join("")
                .replace(/\x00/g, "")
                .trim();
              if (text) paragraphs.push(text);
            }
          else walk(v);
        }
      };
      walk(data);
      return {
        number: index + 1,
        title: (paragraphs[0] ?? "").slice(0, 180),
        body: paragraphs.slice(1).join("\n").slice(0, 3500),
      };
    }),
  );
}
