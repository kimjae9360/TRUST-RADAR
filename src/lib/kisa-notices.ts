/**
 * Reads event dates and application deadlines out of KISA notice titles. The official RSS
 * feed carries only title, link and posting date, so nothing else is inferred.
 */
import type { Incoming } from "./domain";
import { isCalendarDay } from "./opportunity-calendar";

const EVENT = /설명회|세미나|콘퍼런스|컨퍼런스|포럼|박람회|전시회|성과\s*공유회|데모\s*데이/;
const RECRUIT = /모집|지원\s*사업|지원\s*공고|참가\s*기업/;
const IGNORE = /공모전|채용|청소년|합격자|당첨/;

/** Matches "'26.12.15", "12.9" or "~'27. 1. 4" inside the title's brackets. */
const DATED = /(?:['’](\d{2})\.\s*)?(\d{1,2})[./]\s*(\d{1,2})/;

export function noticeDate(title: string, postedAt: string | null) {
  const inside = title.match(/[(（](.*)[)）]/)?.[1];
  if (!inside) return null;
  const m = inside.match(DATED);
  if (!m) return null;
  const [found, yy, month, day] = m;
  const posted = postedAt ? new Date(postedAt) : null;
  if (!yy && !posted) return null;
  let year = yy ? 2000 + Number(yy) : posted!.getUTCFullYear();
  // A month well before the posting month means the following year.
  if (!yy && Number(month) < posted!.getUTCMonth()) year += 1;
  const date = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  if (!isCalendarDay(date)) return null;
  const at = inside.indexOf(found);
  const until = /~/.test(inside.slice(0, at + found.length));
  // "('26.12.15. 한국프레스센터)" or "(12.9, 시그니엘 서울)": what follows the date is the venue.
  const rest = inside
    .slice(at + found.length)
    .replace(/^\s*\.?\s*(?:\([월화수목금토일]\))?\s*[.,]?\s*/, "")
    .trim();
  return { date, until, venue: until ? "" : rest };
}

export function kisaNotices(items: Incoming[]): Incoming[] {
  return items
    .filter((item) => !IGNORE.test(item.title))
    .map((item) => {
      const event = EVENT.test(item.title);
      const recruit = RECRUIT.test(item.title);
      const base = {
        ...item,
        agency: "한국인터넷진흥원",
        summary: `KISA 공지사항: ${item.title}. 일정·자격은 원문에서 확인.`,
        documents: [],
      };
      if (!event && !recruit) return { ...base, category: "policy" as const };
      const found = noticeDate(item.title, item.publishedAt);
      const opportunity = { ...base, category: "opportunity" as const };
      if (!found) return opportunity;
      if (found.until) return { ...opportunity, deadline: found.date };
      if (!event) return opportunity;
      return {
        ...opportunity,
        exhibition: {
          startDate: found.date,
          endDate: found.date,
          venue: found.venue || "원문 확인",
        },
        schedule: [
          {
            date: found.date,
            kind: "event" as const,
            label: "행사",
            certainty: "confirmed" as const,
            sourceUrl: item.url,
          },
        ],
      };
    });
}
