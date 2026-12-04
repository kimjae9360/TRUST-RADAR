import { it, expect, afterEach, vi } from "vitest";
import { readState, mutateState } from "../src/lib/server/store";
import { randomUUID } from "node:crypto";
import { rmSync } from "node:fs";
let file = "";
afterEach(() => {
  vi.unstubAllEnvs();
  if (file)
    for (const suffix of ["", "-wal", "-shm"])
      rmSync(file + suffix, { force: true });
});
it("preserves persistent records and concurrent changes across independent DB connections", async () => {
  file = `data/unit-${randomUUID()}.sqlite`;
  vi.stubEnv("RADAR_DB_PATH", file);
  await Promise.all(
    Array.from({ length: 4 }, (_, i) =>
      mutateState(true, (s) => {
        s.notifications.push({
          id: `test-${i}`,
          title: "TEST FIXTURE",
          read: false,
          createdAt: "2026-11-30",
        });
      }),
    ),
  );
  const state = await readState(true);
  expect(state.notifications).toHaveLength(4);
  expect(state.revision).toBe(4);
  expect((await readState(true)).notifications.map((n) => n.id).sort()).toEqual(
    ["test-0", "test-1", "test-2", "test-3"],
  );
});
