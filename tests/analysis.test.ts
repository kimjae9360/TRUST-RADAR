import { it, expect } from "vitest";
import { analyzePublic } from "../src/lib/server/analysis";
it("denies internal material before an external provider is invoked", async () => {
  let calls = 0;
  await expect(
    analyzePublic(
      { text: "private", classification: "internal", sourceUrl: "internal" },
      {
        name: "TEST",
        async analyze() {
          calls++;
          return { summary: "bad", evidence: [] };
        },
      },
    ),
  ).rejects.toThrow();
  expect(calls).toBe(0);
});
it("does not fabricate analysis when no provider is connected", async () => {
  const result = await analyzePublic({
    text: "ZTNA",
    classification: "public",
    sourceUrl: "https://example.com",
  });
  expect(result.status).toBe("not-configured");
  expect(result.summary).toBeNull();
});
