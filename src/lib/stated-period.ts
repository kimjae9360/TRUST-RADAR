/** Reads what a notice itself says about its application period. Nothing is estimated. */
import { isCalendarDay } from "./opportunity-calendar";

const STATED =
  /(?:신청|접수|모집)\s*(?:기간|마감)[^~∼～]{0,60}[~∼～]\s*[`'’]?(?:(20\d{2}|\d{2})\s*[.년]\s*)?(\d{1,2})\s*[.월]\s*(\d{1,2})/;
const NO_DATE =
  /모집\s*완료\s*시(?:\s*까지)?|예산\s*소진\s*시?(?:\s*까지)?|상시\s*(?:접수|모집)|추후\s*공지|세부\s*사업별\s*상이|선착순/;

/** The closing day written in the text, e.g. "신청기간: 공고일 ~ 9. 23.(수)". */
export function statedDeadline(text: string, publishedAt: string | null) {
  const m = text.match(STATED);
  if (!m) return null;
  const [, yy, month, day] = m;
  const posted = publishedAt ? new Date(publishedAt) : null;
  if (!yy && !posted) return null;
  let year = yy ? (yy.length === 2 ? 2000 + Number(yy) : Number(yy)) : posted!.getUTCFullYear();
  // A month well before the posting month means the following year.
  if (!yy && Number(month) < posted!.getUTCMonth()) year += 1;
  const date = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  return isCalendarDay(date) ? date : null;
}

/** Why there is no closing day, in the notice's own words. */
export const periodNote = (text: string) => text.match(NO_DATE)?.[0] ?? null;
