import type { Intelligence, OpportunitySchedule } from "./domain";

export function isCalendarDay(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(`${day}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === day
  );
}
export function koreanDayKey(time: number) {
  return new Date(time + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
export function shiftMonth(month: string, amount: number) {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1 + amount, 1)).toISOString().slice(0, 7);
}
export function calendarDays(month: string) {
  const [year, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, m - 1, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, i) =>
    new Date(Date.UTC(year, m - 1, 1 - offset + i)).toISOString().slice(0, 10),
  );
}
export type CalendarOpportunity = OpportunitySchedule & {
  id: string;
  recordId: string;
  record: Intelligence;
};
export function opportunityEvents(
  records: Intelligence[],
): CalendarOpportunity[] {
  const events: CalendarOpportunity[] = [];
  for (const record of records) {
    const schedule = [...(record.schedule ?? [])];
    const deadline =
      record.deadline &&
      (/^\d{4}-\d{2}-\d{2}$/.test(record.deadline)
        ? record.deadline
        : Number.isNaN(Date.parse(record.deadline))
          ? null
          : koreanDayKey(Date.parse(record.deadline)));
    if (
      deadline &&
      isCalendarDay(deadline) &&
      !schedule.some((s) => s.kind === "deadline" && s.date === deadline)
    )
      schedule.push({
        date: deadline,
        kind: "deadline",
        label: "신청 마감",
        certainty: "confirmed",
        sourceUrl: record.url,
      });
    const unique = new Map<string, OpportunitySchedule>();
    for (const s of schedule)
      if (isCalendarDay(s.date)) unique.set(`${s.date}:${s.kind}`, s);
    for (const [key, s] of unique)
      events.push({
        ...s,
        id: `${record.id}:${key}`,
        recordId: record.id,
        record,
      });
  }
  return events.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      (a.time ?? "99:99").localeCompare(b.time ?? "99:99") ||
      a.record.title.localeCompare(b.record.title, "ko"),
  );
}
