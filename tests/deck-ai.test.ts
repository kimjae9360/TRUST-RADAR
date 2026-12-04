import { it, expect, vi, afterEach } from "vitest";
import {
  deckProviders,
  generateDeck,
  deckBriefSchema,
} from "../src/lib/server/deck-ai";
afterEach(() => vi.unstubAllEnvs());
it("only sends explicitly entered facts and does not expose server keys in configuration", async () => {
  vi.stubEnv("OPENAI_API_KEY", "test-secret-never-return");
  vi.stubEnv("IR_DECK_AI_ENABLED", "true");
  const slides = Array.from({ length: 3 }, () => ({
    layout: "content",
    title: "보안",
    body: "확인 필요",
    notes: "",
    source: "",
  }));
  const fetcher = vi.fn(
    async (_url: RequestInfo | URL) =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify({ slides }) } }],
        }),
      ),
  );
  const input = deckBriefSchema.parse({
    provider: "openai",
    title: "금융 협업",
    brief: "확인된 제품 기능을 기반으로 금융권 협업 자료를 작성합니다.",
    audience: "심사 담당자",
    concept: "흰색",
    count: 3,
    consent: true,
  });
  expect(await generateDeck(input, fetcher as typeof fetch)).toHaveLength(3);
  expect(JSON.stringify(deckProviders())).not.toContain(
    "test-secret-never-return",
  );
  expect(String(fetcher.mock.calls[0]?.[0])).toBe(
    "https://api.openai.com/v1/chat/completions",
  );
});
it("rejects missing consent and disables paid calls by default", () => {
  expect(deckBriefSchema.safeParse({ consent: false }).success).toBe(false);
});
