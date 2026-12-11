import { it, expect, vi } from "vitest";

const row = { revision: 1, payload: { notifications: [] as unknown[] } };
let payloadReads = 0;
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: () => ({
      select: (columns: string) => ({
        eq: () => ({
          single: async () => {
            if (columns.includes("payload")) payloadReads++;
            return { data: structuredClone(row), error: null };
          },
        }),
      }),
      update: (next: typeof row) => ({
        eq: () => ({
          eq: (_: string, revision: number) => ({
            select: async () => {
              if (revision !== row.revision) return { data: [], error: null };
              Object.assign(row, structuredClone(next));
              return { data: [{ revision: row.revision }], error: null };
            },
          }),
        }),
      }),
    }),
  }),
}));

it("reads the whole row again only after someone else changed it", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test.invalid");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-only");
  const { readState, mutateState } = await import("../src/lib/server/store");
  const first = await readState(false);
  first.notifications.push({ id: "x" } as never);
  expect((await readState(false)).notifications).toHaveLength(0);
  await mutateState(false, (s) => {
    s.publishedAt = "2026-12-11T00:00:00Z";
  });
  expect((await readState(false)).publishedAt).toBe("2026-12-11T00:00:00Z");
  expect(payloadReads).toBe(1);
  row.revision++;
  expect((await readState(false)).revision).toBe(row.revision);
  expect(payloadReads).toBe(2);
});
