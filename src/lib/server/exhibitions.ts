import { load } from "cheerio";
import type { Incoming, Source } from "../domain";
import { isCalendarDay } from "../opportunity-calendar";
import { boundedFetch } from "./network";
import { applicationDeadline } from "./opportunity-boards";

// Fixed official endpoints. No URL supplied by a collected page is fetched.
export const exhibitionPages = [
  {
    id: "expo-secon",
    name: "SECON · eGISEC 2027",
    url: "https://www.seconexpo.com/2027/kor/visit/sub01.asp",
    agency: "SECON & eGISEC 조직위원회",
  },
  {
    id: "expo-isec",
    name: "ISEC 2027 국제 시큐리티 콘퍼런스",
    url: "https://www.isecconference.org/2027/eng/intro01.html",
    agency: "ISEC 조직위원회",
  },
  {
    id: "expo-fintech",
    name: "코리아 핀테크 위크 2026",
    url: "https://fintech.or.kr/web/board/boardContentsView.do?board_id=3&contents_id=d55e6774bd6946f1be3f24e871ce47c0",
    agency: "금융위원회 · 한국핀테크지원센터",
  },
] as const;

export function parseExhibition(html: string, source: Source): Incoming {
  const def = exhibitionPages.find((p) => p.id === source.id);
  if (!def || source.url !== def.url)
    throw new Error("허용되지 않은 행사 페이지");
  const $ = load(html);
  $("script,style,nav,header,footer,noscript").remove();
  const text = $("body").text().replace(/\s+/g, " ").trim();
  let startDate = "",
    endDate = "",
    venue = "";
  if (source.id === "expo-isec") {
    const m = text.match(
      /Period\s+(\d{1,2})\([^)]*\)\s*[-–~]\s*(\d{1,2})\([^)]*\)\s*(\w+),?\s*(20\d{2})/i,
    );
    const months = [
      "january",
      "february",
      "march",
      "april",
      "may",
      "june",
      "july",
      "august",
      "september",
      "october",
      "november",
      "december",
    ];
    if (m) {
      const month = months.indexOf(m[3].toLowerCase()) + 1;
      startDate = `${m[4]}-${String(month).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
      endDate = `${m[4]}-${String(month).padStart(2, "0")}-${m[2].padStart(2, "0")}`;
    }
    venue = text.match(/Venue\s+(.{2,180}?)\s+Host/i)?.[1] ?? "";
  } else {
    const field =
      source.id === "expo-secon"
        ? text.match(/관람기간\s*(.{1,160}?)\s*관람시간/)?.[1]
        : text.match(/일\s*시\s*[:：]\s*(.{1,160}?)(?:장\s*소|□)/)?.[1];
    const m = field?.match(
      /(20\d{2})\s*[.년/-]\s*(\d{1,2})\s*[.월/-]\s*(\d{1,2})[^~～∼–-]*[~～∼–-]\s*(?:(\d{1,2})\s*[.월/-]\s*)?(\d{1,2})/,
    );
    if (m) {
      startDate = `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
      endDate = `${m[1]}-${(m[4] ?? m[2]).padStart(2, "0")}-${m[5].padStart(2, "0")}`;
    }
    venue =
      source.id === "expo-secon"
        ? (text.match(/장\s*소\s+(.{2,180}?)\s*입장료/)?.[1] ?? "")
        : (text.match(/장\s*소\s*[:：]\s*(.{2,180}?)(?:□|주\s*제)/)?.[1] ?? "");
  }
  if (
    !isCalendarDay(startDate) ||
    !isCalendarDay(endDate) ||
    endDate < startDate ||
    !venue
  )
    throw new Error("공식 행사 날짜·장소 형식 변경: 확인 필요");
  const published = text.match(/작성일\s*[:：]\s*(20\d{2}-\d{2}-\d{2})/)?.[1];
  const deadline =
    source.id === "expo-fintech" ? applicationDeadline(text) : null;
  const schedule: NonNullable<Incoming["schedule"]> = [
    {
      date: startDate,
      kind: "event",
      label: "행사 시작",
      certainty: "confirmed",
      sourceUrl: def.url,
    },
  ];
  if (endDate !== startDate)
    schedule.push({
      date: endDate,
      kind: "event",
      label: "행사 종료",
      certainty: "confirmed",
      sourceUrl: def.url,
    });
  return {
    title: def.name,
    url: def.url,
    sourceId: source.id,
    category: "opportunity",
    country: "KR",
    agency: def.agency,
    publishedAt: published ? `${published}T00:00:00+09:00` : null,
    deadline,
    schedule,
    exhibition: { startDate, endDate, venue },
    topic: "domestic-exhibition",
    summary: `${def.name}\n행사 기간: ${startDate} ~ ${endDate}\n장소: ${venue}\n국내 핀테크·정보보안 전시 및 교류 기회. 전시 부스 참가비, 발표·상담 신청, 사전등록 조건은 공식 안내에서 각각 확인해야 합니다. 행사일을 전시 참가 신청 마감일로 간주하지 않습니다.`,
    eligibility:
      "전시 참가기업 모집과 일반 참관 등록은 별도입니다. 부스 비용·지원금·신청 가능 여부를 원문에서 확인하세요.",
  };
}

export async function collectExhibition(source: Source) {
  const def = exhibitionPages.find((p) => p.id === source.id);
  if (!def || def.url !== source.url)
    throw new Error("허용되지 않은 행사 소스");
  const origin = new URL(def.url).origin;
  try {
    const rules = (await boundedFetch(origin + "/robots.txt", {}, 200_000))
      .text;
    if (/^disallow:\s*\/(?:\s|$)/im.test(rules))
      throw new Error("robots 수집 제한");
  } catch (e) {
    if (
      e instanceof Error &&
      e.cause instanceof Error &&
      /redirect/i.test(e.cause.message)
    )
      throw new Error(
        "robots.txt 자동 이동으로 정책 확인 보류 · 공식 페이지 수동 확인 필요",
      );
    if (!(e instanceof Error) || !/HTTP 404/.test(e.message)) throw e;
  }
  return [
    parseExhibition((await boundedFetch(def.url, {}, 3_000_000)).text, source),
  ];
}
