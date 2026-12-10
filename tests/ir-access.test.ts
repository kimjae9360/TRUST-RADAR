import { it, expect, vi, afterEach } from "vitest";
import { authorizeIr } from "../src/lib/server/ir-access";
import { authorize } from "../src/lib/server/auth";
import { deckGenerationEnabled } from "../src/lib/server/deck-ai";
afterEach(() => vi.unstubAllEnvs());
it("allows explicitly configured public IR work without opening general management", async () => {
  vi.stubEnv("RADAR_LOCAL_PREVIEW", "false");
  vi.stubEnv("RADAR_PUBLIC_ACCESS", "true");
  vi.stubEnv("RADAR_PUBLIC_IR", "true");
  const request = new Request("https://radar.example/api/decks");
  expect(await authorizeIr(request, true)).toMatchObject({
    role: "analyst",
    public: true,
    id: "public-ir-operator",
  });
  await expect(authorize(request, true, true)).rejects.toThrow();
  vi.stubEnv("RADAR_PUBLIC_IR", "");
  await expect(authorizeIr(request, true)).rejects.toThrow();
});
it("hides IR from public visitors by default, reading included", async () => {
  vi.stubEnv("RADAR_LOCAL_PREVIEW", "false");
  vi.stubEnv("RADAR_PUBLIC_ACCESS", "true");
  vi.stubEnv("RADAR_PUBLIC_IR", "");
  const request = new Request("https://radar.example/api/decks");
  await expect(authorizeIr(request)).rejects.toThrow();
});
it("enables connected generation unless explicitly disabled, without making a paid call", () => {
  vi.stubEnv("OPENAI_API_KEY", "test-only-key");
  vi.stubEnv("IR_DECK_AI_ENABLED", "");
  expect(deckGenerationEnabled()).toBe(true);
  vi.stubEnv("IR_DECK_AI_ENABLED", "false");
  expect(deckGenerationEnabled()).toBe(false);
});
