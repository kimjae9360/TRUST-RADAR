/** Notices worth interrupting someone for: new support programs and closing deadlines. */
import type { Workspace } from "./domain";
import { isDomesticExhibition } from "./exhibitions";
import {
  opportunityStatus,
  relevantOpportunity,
  uniqueOpportunityRecords,
} from "./intelligence-index";
import { koreanDayKey } from "./opportunity-calendar";

/** Per-source "신규 N건 · 변경 M건" notices from earlier versions; they are no longer shown. */
export const isAlert = (n: Workspace["notifications"][number]) =>
  !/신규 \d+건? · 변경 \d+건?$/.test(n.title);

const push = (
  state: Workspace,
  id: string,
  title: string,
  recordId: string,
  createdAt: string,
) => {
  if (!state.notifications.some((n) => n.id === id))
    state.notifications.unshift({ id, title, recordId, createdAt, read: false });
};

/** Call after ingesting, with the record ids that existed before. */
export function addNewProgramAlerts(
  state: Workspace,
  before: Set<string>,
  now = Date.now(),
) {
  uniqueOpportunityRecords(
    state.records.filter(
      (r) =>
        !before.has(r.id) &&
        relevantOpportunity(r) &&
        !isDomesticExhibition(r) &&
        opportunityStatus(r, now) !== "closed",
    ),
  )
    .slice(0, 10)
    .forEach((r) =>
      push(state, `new:${r.id}`, `새 지원 공고: ${r.title}`, r.id, new Date(now).toISOString()),
    );
}

/** Saved programs within the configured days, other relevant programs within three days. */
export function addDeadlineAlerts(state: Workspace, now = Date.now()) {
  const today = Date.parse(koreanDayKey(now) + "T00:00:00Z");
  uniqueOpportunityRecords(
    state.records.filter((r) => r.saved || relevantOpportunity(r)),
  ).forEach((r) => {
    if (!r.deadline || isDomesticExhibition(r)) return;
    if (r.decision === "applied" || r.decision === "skipped") return;
    if (opportunityStatus(r, now) === "closed") return;
    const days = Math.round(
      (Date.parse(r.deadline.slice(0, 10) + "T00:00:00Z") - today) / 86400000,
    );
    if (days < 0 || days > (r.saved ? state.settings.deadlineDays : 3)) return;
    push(
      state,
      `deadline:${r.id}:${r.deadline}`,
      `마감 ${days === 0 ? "오늘" : "D-" + days}: ${r.title}`,
      r.id,
      new Date(now).toISOString(),
    );
  });
}
