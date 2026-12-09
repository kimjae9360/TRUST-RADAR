import { describe, it, expect } from "vitest";
import { emptyState } from "../src/lib/domain";
import { parseReportTopic, reportsForTopic } from "../src/lib/report-topics";
describe("report topic compatibility", () => {
  it("keeps legacy intelligence separate from strategy and sorts dates", () => {
    const state = emptyState();
    const base = {
      body: "evidence",
      title: "test",
      createdAt: "2026-12-09T00:00:00Z",
      recordIds: [],
    };
    state.reports = [
      { ...base, id: "daily:2026-12-09", date: "2026-12-09" },
      {
        ...base,
        id: "marketing:2026-12-08",
        topic: "marketing",
        date: "2026-12-08",
      },
      {
        ...base,
        id: "marketing:2026-12-09",
        topic: "marketing",
        date: "2026-12-09",
      },
      { ...base, id: "growth:2026-12-09", topic: "growth", date: "2026-12-09" },
    ];
    expect(
      reportsForTopic(state.reports, "intelligence").map((r) => r.id),
    ).toEqual(["daily:2026-12-09"]);
    expect(
      reportsForTopic(state.reports, "marketing").map((r) => r.date),
    ).toEqual(["2026-12-09", "2026-12-08"]);
    expect(state.reports[0].id).toBe("daily:2026-12-09");
    expect(parseReportTopic("untrusted")).toBe("intelligence");
  });
});
