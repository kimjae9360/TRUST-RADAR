/** All-day calendar entries (.ics) for application deadlines and events. */
import type { Intelligence } from "./domain";
import { koreanDayKey, opportunityEvents } from "./opportunity-calendar";
function escapeText(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function compactDay(day: string) {
  return day.replace(/-/g, "");
}

function nextDay(day: string) {
  const next = new Date(Date.parse(day + "T00:00:00Z") + 86400000);
  return next.toISOString().slice(0, 10);
}

export function deadlineCalendar(record: {
  id: string;
  title: string;
  agency: string;
  deadline: string | null;
  url: string;
}) {
  if (!record.deadline) return null;
  const day = record.deadline.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SYINNOVATION//TRUST RADAR//KO",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${record.id}@trust-radar`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${compactDay(day)}`,
    `DTEND;VALUE=DATE:${compactDay(nextDay(day))}`,
    `SUMMARY:${escapeText(`[마감] ${record.title}`)}`,
    `DESCRIPTION:${escapeText(`${record.agency}\n${record.url}`)}`,
    `URL:${record.url}`,
    "BEGIN:VALARM",
    "TRIGGER:-P3D",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText("신청 마감 3일 전")}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n") + "\r\n";
}

/** Lines are limited to 75 bytes; continuation lines start with a space. */
function fold(line: string) {
  const encoder = new TextEncoder();
  let out = "",
    size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 74) {
      out += "\r\n ";
      size = 1;
    }
    out += char;
    size += bytes;
  }
  return out;
}

/** One file with the upcoming deadlines and events of every listed notice. */
export function calendarFile(records: Intelligence[], now: number) {
  const today = koreanDayKey(now);
  const events = opportunityEvents(records).filter(
    (e) => e.date >= today && (e.kind === "deadline" || e.kind === "event"),
  );
  const stamp = new Date(now).toISOString().replace(/[-:]|\.\d{3}/g, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SYINNOVATION//TRUST RADAR//KO",
    "CALSCALE:GREGORIAN",
    ...events.flatMap((e) => {
      const title = `[${e.kind === "deadline" ? "마감" : "행사"}] ${e.record.title}`;
      const note = `${e.label}${e.time ? " " + e.time : ""}${e.certainty === "tentative" ? " (예정)" : ""}`;
      return [
        "BEGIN:VEVENT",
        `UID:${e.recordId}-${e.date}-${e.kind}@trust-radar`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${compactDay(e.date)}`,
        `DTEND;VALUE=DATE:${compactDay(nextDay(e.date))}`,
        `SUMMARY:${escapeText(title)}`,
        `DESCRIPTION:${escapeText(`${note}\n${e.record.url}`)}`,
        `URL:${e.record.url}`,
        "BEGIN:VALARM",
        "TRIGGER:-P1D",
        "ACTION:DISPLAY",
        `DESCRIPTION:${escapeText(title)}`,
        "END:VALARM",
        "END:VEVENT",
      ];
    }),
    "END:VCALENDAR",
  ];
  return { text: lines.map(fold).join("\r\n") + "\r\n", count: events.length };
}
