import { load } from "cheerio";
import type { Incoming, Source, OpportunitySchedule } from "../domain";
import { safePublicUrl } from "../domain";
import { boundedFetch } from "./network";
import { agencyBoard, isAgencyBoard } from "./agency-boards";
import {
  financialProgramPattern,
  financialSearchTerms,
  startupSupportSearchTerms,
} from "../program-directory";
import { isCalendarDay } from "../opportunity-calendar";
const clean = (s: string) => s.replace(/\s+/g, " ").trim();
export function programEventSchedule(
  text: string,
  url: string,
  publishedAt: string | null,
): OpportunitySchedule[] {
  const field = text.match(
    /(?:행사\s*일시|진행\s*일시|일시)\s*[:：]\s*([^\n]{0,120})/,
  )?.[1];
  if (!field) return [];
  const full = field.match(
    /(?:'|’)?(20\d{2}|2\d)\s*[.년/-]\s*(\d{1,2})\s*[.월/-]\s*(\d{1,2})/,
  );
  const partial = full ? null : field.match(/^(\d{1,2})\s*[.월/-]\s*(\d{1,2})/);
  const year = full
    ? full[1].length === 2
      ? "20" + full[1]
      : full[1]
    : publishedAt?.slice(0, 4);
  const month = full?.[2] ?? partial?.[1];
  const day = full?.[3] ?? partial?.[2];
  if (
    !year ||
    !month ||
    !day ||
    (!full && publishedAt && Number(month) < Number(publishedAt.slice(5, 7)))
  )
    return [];
  const date = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  if (!isCalendarDay(date)) return [];
  const clock = field.match(/(?:^|\s|\))([01]?\d|2[0-3]):([0-5]\d)/);
  return [
    {
      date,
      ...(clock ? { time: `${clock[1].padStart(2, "0")}:${clock[2]}` } : {}),
      kind: "event",
      label: "행사",
      certainty: "confirmed",
      sourceUrl: url,
    },
  ];
}
export function applicationDeadline(text: string): string | null {
  const field =
    text.match(
      /(?:신청\s*기간|접수\s*기간|모집\s*기간|신청기한|접수기한|신청\s*[:：])[\s:：)□(]*([\s\S]{0,220})/,
    )?.[1] ?? "";
  const period = field.split(
    /지원\s*기간|사업\s*기간|협약\s*기간|지원\s*내용|지원\s*대상|모집\s*대상|접수\s*방법|신청\s*방법|제출\s*서류|문의\s*처|선정\s*방법|평가\s*방법/,
  )[0];
  if (/상시|예산\s*소진|별도\s*공지|수시/.test(period)) return null;
  const full = /(20\d{2})\s*[.년/-]\s*(\d{1,2})\s*[.월/-]\s*(\d{1,2})/;
  const start = period.match(full);
  if (!start) return null;
  const separator = period.match(/[~～∼]|부터/);
  let y = start[1],
    m = start[2],
    d = start[3];
  if (separator) {
    const endText = period.slice(separator.index! + separator[0].length);
    const end = endText.match(full);
    if (end) {
      y = end[1];
      m = end[2];
      d = end[3];
    } else {
      const short = endText.match(/(?:^|\s)(\d{1,2})\s*[.월/-]\s*(\d{1,2})/);
      if (!short || Number(short[1]) < Number(start[2])) return null;
      m = short[1];
      d = short[2];
    }
  } else if (!/까지/.test(period)) return null;
  const result = `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  const parsed = new Date(result + "T00:00:00Z");
  return Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== result
    ? null
    : result;
}
export function parseFintechList(html: string) {
  const $ = load(html);
  const rows = new Map<
    string,
    { title: string; url: string; publishedAt: string | null }
  >();
  $('a[href*="contentsView("]').each((_, a) => {
    const href = $(a).attr("href") ?? "";
    const id = href.match(/contentsView\(['"]([a-f0-9]{32})['"]\)/i)?.[1];
    const title = clean($(a).text()).replace(/^\[공지\]\s*/, "");
    if (
      !id ||
      title.length < 10 ||
      !/[모집지원공고]/.test(title) ||
      /훈련생|멘토 모집|참관객|마감\)|모집 마감/.test(title)
    )
      return;
    const row = clean($(a).closest("tr,li").text());
    const date = row.match(/20\d{2}-\d{2}-\d{2}/)?.[0];
    if (!rows.has(id))
      rows.set(id, {
        title,
        url: `https://fintech.or.kr/web/board/boardContentsView.do?board_id=3&contents_id=${id}`,
        publishedAt: date ? date + "T00:00:00+09:00" : null,
      });
  });
  return [...rows.values()];
}
export function parseProgramDetail(
  html: string,
  url: string,
  title: string,
  source: Source,
): Incoming {
  const $ = load(html);
  $("script,style,nav,header,footer,noscript,form,.popup,.modal").remove();
  const full = clean($("body").text());
  const start = full.indexOf(title);
  const body = (start >= 0 ? full.slice(start) : full)
    .split(
      /패스워드팝업|개인정보 수집 및 이용 동의|비밀번호 확인|PREV|이전 글이 없습니다/,
    )[0]
    .slice(0, 14000);
  const date = body.match(/작성일\s*[:：]?\s*(20\d{2}-\d{2}-\d{2})/)?.[1];
  const docs = $("a[href]")
    .map((_, a) => {
      try {
        const link = new URL($(a).attr("href") ?? "", url).toString();
        const label = clean($(a).text());
        return safePublicUrl(link) &&
          /\.(pdf|hwpx?|docx?|pptx?|xlsx?)(?:[?#]|$)|fileDownload|downFile|fileDown/i.test(
            link,
          ) &&
          label
          ? { title: label, url: link }
          : null;
      } catch {
        return null;
      }
    })
    .get()
    .slice(0, 15);
  const eligibility =
    body.match(
      /(?:모집대상|지원대상|신청자격|지원자격|지원 대상|모집 대상|신청 대상)[\s:：)□(]*([\s\S]{0,500})/,
    )?.[0] ?? "공고 원문에서 업력·소재지·인증·중복 수혜 제한 확인 필요";
  return {
    title,
    summary: body,
    url,
    sourceId: source.id,
    agency:
      source.id === "fintech-programs"
        ? "한국핀테크지원센터"
        : source.id === "seoul-fintech"
          ? "서울핀테크랩"
          : "기업마당",
    country: "KR",
    category: "opportunity",
    publishedAt: date ? date + "T00:00:00+09:00" : null,
    deadline: applicationDeadline(body),
    schedule: programEventSchedule(
      body,
      url,
      date ? date + "T00:00:00+09:00" : null,
    ),
    eligibility,
    documents: docs,
    topic: "domestic-program",
  };
}
export async function opportunityBoard(source: Source): Promise<Incoming[]> {
  if (isAgencyBoard(source.id)) return agencyBoard(source);
  if (source.id === "seoul-fintech") {
    const base = "https://seoulfintechlab.kr";
    try {
      const rules = (await boundedFetch(base + "/robots.txt", {}, 200_000))
        .text;
      if (/^disallow:\s*\/(?:\s|$)/im.test(rules))
        throw new Error("robots 수집 제한");
    } catch (e) {
      if (!(e instanceof Error) || !/HTTP 404/.test(e.message)) throw e;
    }
    const page = await boundedFetch(base + "/main/main.html", {}, 3_000_000);
    const $ = load(page.text);
    const entries = new Map<
      string,
      { title: string; publishedAt: string | null }
    >();
    $('a[href*="project0"][href*="bsNo="]').each((_, a) => {
      const text = clean($(a).text());
      const url = new URL($(a).attr("href") ?? "", base);
      if (
        url.hostname !== "seoulfintechlab.kr" ||
        !/^\/sub\/project0[123]\.html$/.test(url.pathname) ||
        !/^\d+$/.test(url.searchParams.get("bsNo") ?? "")
      )
        return;
      const date = text.match(/20\d{2}-\d{2}-\d{2}/)?.[0];
      const title = text
        .replace(/^(SFL모집|상시모집|외부모집)\s*/, "")
        .replace(/\s*20\d{2}-\d{2}-\d{2}\s*$/, "");
      if (title.length > 8 && !/특강|참가 신청|인턴|참관|서포터즈/.test(title))
        entries.set(url.toString(), {
          title,
          publishedAt: date ? date + "T00:00:00+09:00" : null,
        });
    });
    if (!entries.size) throw new Error("서울핀테크랩 공개 목록 형식 확인 필요");
    const records: Incoming[] = [];
    for (const [url, item] of [...entries].slice(0, 10)) {
      const detail = await boundedFetch(url, {}, 3_000_000);
      const parsed = parseProgramDetail(detail.text, url, item.title, source);
      records.push({
        ...parsed,
        publishedAt: item.publishedAt,
        eligibility:
          parsed.eligibility +
          " · 제2서울핀테크랩과 동일 자격으로 간주하지 않음.",
      });
    }
    return records;
  }
  if (source.id === "fintech-programs") {
    const response = await boundedFetch(
      "https://fintech.or.kr/web/board/boardContentsList.do?board_id=3&menu_id=6300",
      {},
      8_000_000,
    );
    const links = parseFintechList(response.text).slice(0, 12);
    if (!links.length) throw new Error("핀테크 공개 공고 목록 형식 확인 필요");
    const records = [];
    for (const item of links) {
      const page = await boundedFetch(item.url, {}, 8_000_000);
      records.push({
        ...parseProgramDetail(page.text, item.url, item.title, source),
        publishedAt: item.publishedAt,
      });
    }
    return records;
  }
  if (
    [
      "bizinfo-public",
      "bank-programs",
      "startup-support-programs",
      "exhibition-programs",
    ].includes(source.id)
  ) {
    const found = new Map<string, Incoming>();
    for (const keyword of source.id === "bank-programs"
      ? financialSearchTerms
      : source.id === "startup-support-programs"
        ? startupSupportSearchTerms
        : source.id === "exhibition-programs"
          ? ["보안 전시", "핀테크 위크", "정보보호 전시"]
          : ["핀테크", "제로트러스트", "금융보안", "디지털금융", "ZTNA"]) {
      const params = new URLSearchParams({
        rowsSel: "6",
        rows: "15",
        cpage: "1",
        cat: "",
        schJrsdCodeTy: "",
        schWntyAt: "",
        schAreaDetailCodes: "",
        schEndAt: "N",
        orderGb: "",
        sort: "",
        schPblancDiv: "",
        condition: "searchPblancNm",
        condition1: "AND",
        preKeywords: "",
        keyword,
        rescan: "N",
      });
      const page = await boundedFetch(
        "https://www.bizinfo.go.kr/sii/siia/selectSIIA200View.do?" + params,
        {},
        3_000_000,
      );
      const $ = load(page.text);
      if (!$("form").length) throw new Error("기업마당 공개 목록 형식 변경");
      $('a[href*="selectSIIA200Detail"]').each((_, a) => {
        const title = clean($(a).text());
        const id = ($(a).attr("href") ?? "").match(/pblancId=(PBLN_\d+)/)?.[1];
        if (
          !id ||
          !(
            /보안|정보보호|핀테크|창업|입주|실증|기술개발|사업화|R&D/i.test(
              title,
            ) || financialProgramPattern.test(title)
          )
        )
          return;
        const text = clean($(a).closest("tr").text());
        const cells = $(a)
          .closest("tr")
          .find("td")
          .map((_, td) => clean($(td).text()))
          .get();
        const date = text.match(/20\d{2}-\d{2}-\d{2}/)?.[0];
        const r: Incoming = {
          title,
          url:
            "https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=" +
            id,
          summary: text,
          sourceId: source.id,
          agency:
            [cells[4], cells[5]].filter(Boolean).join(" / ") || "기업마당",
          category: "opportunity",
          country: "KR",
          publishedAt: date ? date + "T00:00:00+09:00" : null,
          deadline: applicationDeadline("신청기간 " + (cells[3] ?? "")),
          eligibility: "지원자격·지역·업력 및 중복수혜 여부 원문 확인 필요",
          topic: "domestic-program",
        };
        found.set(id, r);
      });
    }
    // All discovered titles remain visible. Enrich the newest 10 without unbounded crawling.
    const records = [...found.values()].sort((a, b) =>
      (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""),
    );
    for (const r of records.slice(0, 10)) {
      const response = await boundedFetch(r.url, {}, 3_000_000);
      const detail = parseProgramDetail(response.text, r.url, r.title, source);
      r.summary = detail.summary;
      r.documents = detail.documents;
      r.eligibility = detail.eligibility;
      r.deadline = detail.deadline ?? r.deadline;
      r.schedule = detail.schedule;
    }
    return records;
  }
  throw new Error("허용되지 않은 사업공고 소스");
}
