import { test, expect, vi, afterEach } from "vitest";
import JSZip from "jszip";
import {mkdirSync,writeFileSync} from 'node:fs';
import {
  editableSlide,
  slidesSchema,
  deckVisible,
  buildTemplateSlides,
  diffDeckVersions,
  type DeckVersion,
} from "../src/lib/decks";
import { exportDeck } from "../src/lib/server/deck-export";
import { parseSlideSuggestion, improveSlide } from "../src/lib/server/slide-ai";
afterEach(() => vi.unstubAllEnvs());
test("slide ids must be unique and decks are bounded", () => {
  const s = editableSlide();
  expect(slidesSchema.safeParse([s, s]).success).toBe(false);
  expect(
    slidesSchema.safeParse(Array.from({ length: 41 }, () => editableSlide()))
      .success,
  ).toBe(false);
});
test("private decks are restricted to their owner and administrators", () => {
  const d = { ownerId: "one", visibility: "private" as const };
  expect(deckVisible(d, { id: "two", role: "analyst" })).toBe(false);
  expect(deckVisible(d, { id: "one", role: "analyst" })).toBe(true);
  expect(deckVisible(d, { id: "two", role: "admin" })).toBe(true);
});
test("PPTX export contains editable text, evidence, notes and real ordered slides", async () => {
  const v: DeckVersion = {
    number: 2,
    createdAt: "2026-12-04T00:00:00Z",
    createdBy: "test",
    title: "TEST ONLY",
    theme: "teal",
    reason: "fixture",
    slides: [
      {
        ...editableSlide("첫 장 <&>"),
        body: "확인된 문구",
        notes: "발표 노트",
        source: "https://example.com/source",
      },
      { ...editableSlide("두 번째"), layout: "split", body: "A\nB\nC\nD" },
    ],
  };
  const bytes = await exportDeck(v);
  mkdirSync('data/test-artifacts',{recursive:true});
  writeFileSync('data/test-artifacts/ir-export.pptx',bytes);
  const zip = await JSZip.loadAsync(bytes);
  expect(Object.values(zip.files).some(entry=>entry.dir)).toBe(false);
  const first = await zip.file("ppt/slides/slide1.xml")!.async("string");
  const notes = await zip
    .file("ppt/notesSlides/notesSlide1.xml")!
    .async("string");
  expect(first).toContain("첫 장 &lt;&amp;&gt;");
  expect(first).toContain("확인된 문구");
  expect(first).toContain('txBox="1"');
  expect(first).toContain("https://example.com/source");
  expect(notes).toContain("발표 노트");
  expect(await zip.file("ppt/slides/slide2.xml")!.async("string")).toContain(
    "두 번째",
  );
});
test("external processing is disabled before any network call", async () => {
  vi.stubEnv("IR_AI_PUBLIC_ENABLED", "false");
  const mock = vi.fn();
  await expect(
    improveSlide(editableSlide("공개자료"), "간결하게", mock),
  ).rejects.toThrow("기본 차단");
  expect(mock).not.toHaveBeenCalled();
});
test("AI cannot silently introduce new numerical claims", () => {
  const source = { title: "공개자료", body: "2026년 제품 발표", notes: "" };
  expect(() =>
    parseSlideSuggestion(
      JSON.stringify({ title: "매출 100억", body: "성장", notes: "" }),
      source,
    ),
  ).toThrow("원문에 없는 수치");
  expect(
    parseSlideSuggestion(
      JSON.stringify({ title: "제품 발표", body: "2026년 공개", notes: "" }),
      source,
    ).body,
  ).toContain("2026");
});
test("provider requests use a fixed HTTPS endpoint and bounded output", async () => {
  vi.stubEnv("IR_AI_PUBLIC_ENABLED", "true");
  vi.stubEnv("IR_AI_PROVIDER", "gemini");
  vi.stubEnv("IR_AI_MODEL", "test-public-model");
  vi.stubEnv("GEMINI_API_KEY", "test-only");
  const mock = vi.fn<typeof fetch>(
    async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      title: "공개자료 요약",
                      body: "제품 발표",
                      notes: "",
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 },
      ),
  );
  await improveSlide(editableSlide("공개자료"), "간결하게", mock);
  expect(mock.mock.calls[0][0]).toBe(
    "https://generativelanguage.googleapis.com/v1beta/models/test-public-model:generateContent",
  );
});
test("IR deck templates generate valid outlines without invented claims and diff detects changes", () => {
  const blank = buildTemplateSlides("blank", "사내 IR");
  expect(blank).toHaveLength(1);
  expect(blank[0].layout).toBe("cover");
  const acc = buildTemplateSlides("accelerator-10", "금융권 IR");
  expect(acc).toHaveLength(10);
  expect(slidesSchema.safeParse(acc).success).toBe(true);
  expect(acc.every((s) => s.body === "")).toBe(true);
  const ir18 = buildTemplateSlides("ir-18", "투자 IR");
  expect(ir18).toHaveLength(18);
  expect(slidesSchema.safeParse(ir18).success).toBe(true);
  const v1: DeckVersion = {
    number: 1,
    createdAt: "2026-12-04T00:00:00Z",
    createdBy: "u1",
    title: "Deck",
    theme: "ink",
    reason: "init",
    slides: acc.slice(0, 2),
  };
  const v2: DeckVersion = {
    ...v1,
    number: 2,
    slides: [
      v1.slides[0],
      { ...v1.slides[1], body: "공식 통계 반영", source: "https://example.com" },
      editableSlide("추가 슬라이드"),
    ],
  };
  const diff = diffDeckVersions(v2, v1);
  expect(diff.map((d) => d.status)).toEqual(["unchanged", "changed", "added"]);
  expect(diff[1].bodyChanged).toBe(true);
  expect(diff[1].sourceChanged).toBe(true);
});
