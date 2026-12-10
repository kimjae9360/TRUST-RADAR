/** Public notice lists of agencies whose robots rules allow collection. */
import { load } from "cheerio";
import type { Incoming, Source } from "../domain";
import { applicationDeadline } from "./opportunity-boards";
import { boundedFetch } from "./network";
import { isCalendarDay } from "../opportunity-calendar";

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
// Results and past decisions are not something to apply for.
const NOT_OPEN = /합격|선정\s*결과|결과\s*(?:공고|안내|발표)|취소|채용|인사\s*발령/;
const CHECK = "지원자격·업력·지역과 접수 방법은 원문 확인 필요";
const day = (value?: string) =>
  value && isCalendarDay(value) ? value : null;
const published = (value?: string) =>
  day(value) ? value + "T00:00:00+09:00" : null;

const record = (
  source: Source,
  agency: string,
  fields: Pick<Incoming, "title" | "url" | "summary" | "publishedAt" | "deadline">,
): Incoming => ({
  ...fields,
  sourceId: source.id,
  agency,
  country: "KR",
  category: "opportunity",
  eligibility: CHECK,
  topic: "domestic-program",
});

export function parseNipa(html: string, source: Source): Incoming[] {
  const $ = load(html);
  return $("table.tbgg tbody tr")
    .map((_, row) => {
      const link = $(row).find('a[href^="/home/2-2/"]').first();
      const title = clean(link.text());
      const id = link.attr("href")?.match(/^\/home\/2-2\/(\d+)$/)?.[1];
      if (!id || !title || NOT_OPEN.test(title)) return null;
      const period = clean($(row).find(".co .bco").text());
      const program = clean($(row).find(".co .box").text());
      return record(source, "정보통신산업진흥원(NIPA)", {
        title,
        url: "https://www.nipa.kr/home/2-2/" + id,
        summary: [program, period].filter(Boolean).join(" · "),
        publishedAt: published(
          clean($(row).children("td").last().text()),
        ),
        deadline: day(period.match(/[~～]\s*(20\d{2}-\d{2}-\d{2})/)?.[1]),
      });
    })
    .get();
}

export function parseKStartup(html: string, source: Source): Incoming[] {
  const $ = load(html);
  return $('li:has(a[href^="javascript:go_view("])')
    .map((_, item) => {
      const link = $(item).find('a[href^="javascript:go_view("]').first();
      const id = link.attr("href")?.match(/go_view\((\d+)\)/)?.[1];
      const title = clean(link.find(".tit").text());
      if (!id || !title || NOT_OPEN.test(title)) return null;
      const fields = $(item)
        .find(".bottom .list")
        .map((_, f) => clean($(f).text()))
        .get();
      const value = (label: string) =>
        fields.find((f) => f.startsWith(label))?.slice(label.length).trim();
      const registered = fields.findIndex((f) => f.startsWith("등록일자"));
      const agency = registered > 0 ? fields[registered - 1] : "K-Startup";
      const start = value("시작일자"),
        end = value("마감일자");
      return record(source, agency, {
        title,
        url:
          "https://www.k-startup.go.kr/web/contents/bizpbanc-ongoing.do?schM=view&pbancSn=" +
          id,
        summary: [
          start && end ? `신청기간 ${start} ~ ${end}` : "",
          agency,
          clean($(item).find(".flag.type01").first().text()),
        ]
          .filter(Boolean)
          .join(" · "),
        publishedAt: published(value("등록일자")),
        deadline: day(end),
      });
    })
    .get();
}

/** The ministry list carries titles only; date and application period are on each page. */
export function parseMsitList(html: string) {
  const $ = load(html);
  return $(".board_list a[onclick^='fn_detail']")
    .map((_, a) => {
      const id = $(a).attr("onclick")?.match(/fn_detail\((\d+)\)/)?.[1];
      const title = clean($(a).find(".title").text());
      return id && /모집|공모|공고/.test(title) && !NOT_OPEN.test(title)
        ? {
            title,
            url:
              "https://www.msit.go.kr/bbs/view.do?sCode=user&mId=311&mPid=121&bbsSeqNo=100&nttSeqNo=" +
              id,
          }
        : null;
    })
    .get();
}

export function parseMsitDetail(
  html: string,
  item: { title: string; url: string },
  source: Source,
): Incoming {
  const $ = load(html);
  $("script,style").remove();
  const body = clean($(".view_cont").text()).slice(0, 14000);
  const written = clean($(".view_head").text()).match(
    /작성일\s*([A-Z][a-z]{2}) (\d{1,2}), (20\d{2})/,
  );
  const month = written
    ? "JanFebMarAprMayJunJulAugSepOctNovDec".indexOf(written[1]) / 3 + 1
    : 0;
  return record(source, "과학기술정보통신부", {
    ...item,
    summary: body,
    publishedAt: written
      ? published(
          `${written[3]}-${String(month).padStart(2, "0")}-${written[2].padStart(2, "0")}`,
        )
      : null,
    deadline: applicationDeadline(body),
  });
}

type IrisRow = {
  ancmId?: string;
  ancmTl?: string;
  ancmNo?: string;
  ancmDe?: string;
  sorgnNm?: string;
  blngGovdSeNm?: string;
  rcveStrDe?: string;
  rcveEndDe?: string;
};

/** IRIS lists the R&D calls of every research agency, IITP included. */
export function parseIris(rows: IrisRow[], source: Source): Incoming[] {
  return rows.flatMap((row) => {
    const title = clean(row.ancmTl ?? "");
    if (!row.ancmId || !/^\d+$/.test(row.ancmId) || !title || NOT_OPEN.test(title))
      return [];
    // The address the site itself offers for sharing a notice.
    const url = `https://www.iris.go.kr/contents/retrieveBsnsAncmView.do?ancmId=${row.ancmId}&ancmPrg=ancmIng`;
    const start = day(row.rcveStrDe?.replace(/\./g, "-")),
      end = day(row.rcveEndDe?.replace(/\./g, "-"));
    return [
      {
        ...record(source, row.sorgnNm || "IRIS", {
          title,
          url,
          summary: [
            start && end ? `접수기간 ${start} ~ ${end}` : "",
            row.sorgnNm,
            row.blngGovdSeNm,
            row.ancmNo ? "공고번호 " + row.ancmNo : "",
          ]
            .filter(Boolean)
            .join(" · "),
          publishedAt: published(row.ancmDe),
          deadline: end,
        }),
        ...(start
          ? {
              schedule: [
                {
                  date: start,
                  kind: "application-open" as const,
                  label: "접수 시작",
                  certainty: "confirmed" as const,
                  sourceUrl: url,
                },
              ],
            }
          : {}),
      },
    ];
  });
}

/** Open and upcoming calls, a few pages at most. */
async function irisRows(list: string) {
  const rows: IrisRow[] = [];
  for (const [status, limit] of [
    ["ancmIng", 3],
    ["ancmPre", 2],
  ] as const) {
    for (let page = 1; page <= limit; page++) {
      const response = await boundedFetch(
        list,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            pageIndex: String(page),
            ancmPrg: status,
          }).toString(),
        },
        1_000_000,
      );
      const data = JSON.parse(response.text);
      if (!Array.isArray(data.listBsnsAncmBtinSitu))
        throw new Error("IRIS 공고 목록 형식 확인 필요");
      rows.push(...data.listBsnsAncmBtinSitu);
      if (page >= Number(data.paginationInfo?.totalPageCount ?? 1)) break;
    }
  }
  return rows;
}

const boards: Record<string, { origin: string; list: string }> = {
  iris: {
    origin: "https://www.iris.go.kr",
    list: "https://www.iris.go.kr/contents/retrieveBsnsAncmBtinSituList.do",
  },
  msit: {
    origin: "https://www.msit.go.kr",
    list: "https://www.msit.go.kr/bbs/list.do?sCode=user&mPid=121&mId=311",
  },
  nipa: { origin: "https://www.nipa.kr", list: "https://www.nipa.kr/home/2-2" },
  kstartup: {
    origin: "https://www.k-startup.go.kr",
    list: "https://www.k-startup.go.kr/web/contents/bizpbanc-ongoing.do",
  },
};
export const isAgencyBoard = (id: string) => id in boards;

export async function agencyBoard(source: Source): Promise<Incoming[]> {
  const board = boards[source.id];
  const rules = (await boundedFetch(board.origin + "/robots.txt", {}, 200_000))
    .text;
  if (/^disallow:\s*\/(?:\s|$)/im.test(rules))
    throw new Error("robots 수집 제한");
  const page =
    source.id === "iris"
      ? ""
      : (await boundedFetch(board.list, {}, 3_000_000)).text;
  let found: Incoming[] = [];
  if (source.id === "iris")
    found = parseIris(await irisRows(board.list), source);
  else if (source.id === "nipa") found = parseNipa(page, source);
  else if (source.id === "kstartup") found = parseKStartup(page, source);
  else
    for (const item of parseMsitList(page).slice(0, 10)) {
      const detail = await boundedFetch(item.url, {}, 3_000_000);
      found.push(parseMsitDetail(detail.text, item, source));
    }
  if (!found.length) throw new Error("공개 공고 목록 형식 확인 필요");
  return found;
}
