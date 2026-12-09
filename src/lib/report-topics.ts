import type { Workspace } from "./domain";

export type ReportTopic = "intelligence" | "marketing" | "growth";
export const reportTopics = ["intelligence", "marketing", "growth"] as const;
export function parseReportTopic(value: string | null): ReportTopic {
  return value === "marketing" || value === "growth" ? value : "intelligence";
}
export function reportsForTopic(
  reports: Workspace["reports"],
  topic: ReportTopic,
) {
  return reports
    .filter((r) => (r.topic ?? "intelligence") === topic)
    .sort((a, b) =>
      (b.date ?? b.createdAt).localeCompare(a.date ?? a.createdAt),
    );
}
