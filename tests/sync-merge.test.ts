import { describe, it, expect } from "vitest";
import { emptyState } from "../src/lib/domain";
import {
  mergeCollectedBase,
  mergeCollectedRows,
  syncedTooRecently,
} from "../src/lib/server/sync-merge";
describe("collection synchronization", () => {
  it("updates a newer analysis without losing cloud feedback or allowing draft rollback", () => {
    const state = emptyState();
    state.reports = [
      {
        id: "marketing:2026-12-09",
        topic: "marketing",
        title: "original",
        body: "verified",
        createdAt: "2026-12-09",
        recordIds: [],
        status: "reviewed",
        version: 2,
        executionNotes: "actual customer feedback",
      },
    ];
    const update = (version: number, status: string) =>
      mergeCollectedBase(state, {
        reports: [
          {
            ...state.reports[0],
            title: "incoming",
            body: "new evidence",
            version,
            status,
            executionNotes: "stale PC note",
          },
        ],
      });
    update(3, "draft");
    expect(state.reports[0].body).toBe("verified");
    update(1, "reviewed");
    expect(state.reports[0].version).toBe(2);
    update(2, "reviewed");
    expect(state.reports[0].body).toBe("verified");
    update(3, "reviewed");
    expect(state.reports[0]).toMatchObject({
      body: "new evidence",
      version: 3,
      executionNotes: "actual customer feedback",
    });
    mergeCollectedBase(state, {
      reports: [
        {
          ...state.reports[0],
          body: "do not change",
          executionNotes: "new measured result",
          executionNotesUpdatedAt: "2026-12-09T02:00:00Z",
        },
      ],
    });
    expect(state.reports[0]).toMatchObject({
      body: "new evidence",
      executionNotes: "new measured result",
    });
    mergeCollectedBase(state, {
      reports: [
        {
          ...state.reports[0],
          executionNotes: "older result",
          executionNotesUpdatedAt: "2026-12-09T01:00:00Z",
        },
      ],
    });
    expect(state.reports[0].executionNotes).toBe("new measured result");
  });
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

it("turns away a sync that comes within an hour of the last one", () => {
  const now = Date.parse("2026-12-11T12:00:00Z");
  expect(syncedTooRecently("2026-12-11T11:30:00Z", now)).toBe(true);
  expect(syncedTooRecently("2026-12-11T10:59:00Z", now)).toBe(false);
  expect(syncedTooRecently(undefined, now)).toBe(false);
});
