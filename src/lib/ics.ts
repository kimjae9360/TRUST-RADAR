/** Builds an all-day calendar entry (.ics) for an application deadline. */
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
