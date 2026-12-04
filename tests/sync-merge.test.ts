import { describe, it, expect } from "vitest";
import { emptyState } from "../src/lib/domain";
import {
  mergeCollectedBase,
  mergeCollectedRows,
} from "../src/lib/server/sync-merge";
describe("collection synchronization", () => {
  it("preserves cloud decisions, draft edits, consumed invitations and AI usage", () => {
    const state = emptyState();
    Object.assign(state, {
      records: [
        {
          id: "a",
          title: "old",
          saved: true,
          notes: "CEO review",
          stage: "submitted",
        },
      ],
      irDecks: [{ id: "deck", updatedAt: "2026-12-05", title: "cloud edit" }],
      managementInvites: [{ nonce: "used", expires: 1 }],
      irAiRuns: [{ id: "run" }],
    });
    mergeCollectedRows(state, "records", [
      { id: "a", title: "new source", saved: false, notes: "" } as {
        id: string;
      },
    ]);
    mergeCollectedBase(state, {
      irDecks: [{ id: "deck", updatedAt: "2026-12-04", title: "old local" }],
      irAiRuns: [],
      audit: [],
      managementInvites: [],
    });
    expect(state.records[0]).toMatchObject({
      title: "new source",
      saved: true,
      notes: "CEO review",
      stage: "submitted",
    });
    expect(state.irDecks?.[0].title).toBe("cloud edit");
    expect(state.irAiRuns).toHaveLength(1);
    expect(state.managementInvites).toHaveLength(1);
  });
});
