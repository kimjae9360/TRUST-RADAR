import { XMLParser } from "fast-xml-parser";
import { load } from "cheerio";
import type { Incoming, Source } from "../domain";
import { safePublicUrl } from "../domain";
import { boundedFetch } from "./network";
import { mutateState, audit, readState } from "./store";
import { ingest } from "./pipeline";
import { ApiError, type Actor } from "./auth";
import { grants } from "./grants";
import { opportunityBoard } from "./opportunity-boards";
import { collectExhibition } from "./exhibitions";
import { kisaNotices } from "../kisa-notices";
import {
  companyNewsLinks,
  companyNewsTitleMatches,
  koreanPublisherLabel,
} from "../company-news";
import { collectCompanyPublic, extractPublicDocuments } from "./company-public";
const atomText = (s: unknown): string =>
  s && typeof s === "object"
    ? String((s as Record<string, unknown>)["#text"] ?? "")
    : String(s ?? "");
const plain = (s: unknown) =>
  load(atomText(s)).text().replace(/\s+/g, " ").trim();
const date = (s: unknown) => {
  if (!s) return null;
  const d = new Date(String(s));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};
export function parseRss(xml: string, source: Source): Incoming[] {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error("XML 외부 엔티티 차단");
  const data = new XMLParser({ ignoreAttributes: false }).parse(xml);
  const raw = data.rss?.channel?.item ?? data.feed?.entry;
  if (!data.rss?.channel && !data.feed)
    throw new Error("RSS/Atom 응답이 아닙니다.");
  if (!raw) return [];
  return (Array.isArray(raw) ? raw : [raw])
    .slice(0, 50)
    .map((item: Record<string, unknown>) => ({
      title: plain(item.title),
      summary: plain(
        item.description ?? item.summary ?? item["content:encoded"],
      ).slice(0, 12000),
      url:
        typeof item.link === "string"
          ? item.link
          : (() => {
              const links = Array.isArray(item.link) ? item.link : [item.link];
              const link =
                links.find((l) => l?.["@_rel"] === "alternate") ?? links[0];
              return String(link?.["@_href"] ?? "");
            })(),
      sourceId: source.id,
      agency: atomText(item.source) || source.name,
      country: source.country,
      category: ["company-rss", "discovery-rss"].includes(source.connector)
        ? ("competitor" as const)
        : source.id === "nist"
          ? ("technology" as const)
          : ("policy" as const),
      companyId: source.companyId,
      documents: load(
        atomText(item.description ?? item.summary ?? item["content:encoded"]),
      )("a[href]")
        .map((_, a) => {
          const $ = load(
            atomText(
              item.description ?? item.summary ?? item["content:encoded"],
            ),
          );
          const url = $(a).attr("href") ?? "";
          return /\.pdf(?:[?#]|$)/i.test(url) && safePublicUrl(url)
            ? { title: $(a).text().trim() || "PDF", url }
            : null;
        })
        .get()
        .slice(0, 15),
      publishedAt: date(item.pubDate ?? item.published ?? item.updated),
      deadline: null,
    }))
    .filter((r) => r.title && safePublicUrl(r.url));
}
export async function fetchSource(source: Source): Promise<Incoming[]> {
  if (source.connector === "company-news") {
    if (!source.companyId || !source.companyName)
      throw new Error("기업 검색 설정 누락");
    const company = { id: source.companyId, name: source.companyName };
    const response = await boundedFetch(
      companyNewsLinks(company).rss,
      {},
      3_000_000,
    );
    return parseRss(response.text, source)
      .filter(
        (r) =>
          /[가-힣]/.test(r.title) &&
          koreanPublisherLabel(r.agency) &&
          companyNewsTitleMatches(r.title, company),
      )
      .map((r) => ({
        ...r,
        category: "competitor" as const,
        country: "KR",
        companyId: source.companyId,
        topic: "company-news",
        summary: r.title,
        documents: [],
      }));
  }
  if (source.connector === "exhibition") return collectExhibition(source);
  if (source.connector === "opportunity-board") return opportunityBoard(source);
  if (source.connector === "company-profile")
    return collectCompanyPublic(source);
  if (source.connector === "news-rss") {
    const kr = source.id.endsWith("korea");
    const incident = source.id.startsWith("incident-");
    const url = new URL("https://news.google.com/rss/search");
    const q = incident
      ? kr
        ? "(해킹 OR 랜섬웨어 OR 정보유출 OR 보안사고) (계정 OR 인증 OR VPN OR 접근통제 OR 제로트러스트) when:14d"
        : '(breach OR ransomware OR "stolen credentials" OR "lateral movement" OR VPN) ("zero trust" OR identity OR access) when:14d'
      : kr
        ? "(보안 OR 정보보호 OR 제로트러스트 OR ZTNA OR 랜섬웨어 OR 해킹 OR 접근제어) when:14d"
        : '("zero trust" OR ZTNA OR "AI agent security") when:14d';
    url.search = new URLSearchParams({
      q,
      hl: kr ? "ko" : "en-US",
      gl: kr ? "KR" : "US",
      ceid: kr ? "KR:ko" : "US:en",
    }).toString();
    const response = await boundedFetch(url.toString(), {}, 3_000_000);
    return parseRss(response.text, source)
      .filter((r) => !kr || /[가-힣]/.test(r.title))
      .map((r) => ({
        ...r,
        category: "news" as const,
        summary: r.summary.slice(0, 500),
        ...(incident ? { topic: "security-incident-report" } : {}),
      }));
  }
  if (source.connector === "discovery-rss") {
    const kr = source.id === "startup-korea";
    const url = new URL("https://news.google.com/rss/search");
    url.search = new URLSearchParams({
      q: kr
        ? "(제로트러스트 OR ZTNA) (스타트업 OR 신생 OR 창업 OR 투자 OR 출시) when:30d"
        : '("zero trust" OR ZTNA) (startup OR funding OR launch OR raises) when:30d',
      hl: kr ? "ko" : "en-US",
      gl: kr ? "KR" : "US",
      ceid: kr ? "KR:ko" : "US:en",
    }).toString();
    const response = await boundedFetch(url.toString(), {}, 3_000_000);
    return parseRss(response.text, source)
      .filter((r) =>
        /startup|raises?|funding|series [a-f]|launch|emerg|founded|스타트업|신생|창업|투자|출시|설립/i.test(
          r.title,
        ),
      )
      .map((r) => ({
        ...r,
        topic: "unverified-company-candidate",
        category: "competitor" as const,
        summary: r.summary.slice(0, 500),
      }));
  }
  if (source.connector === "company-page") {
    const pages: Record<string, string> = {
      "genians-ir": "https://www.genians.co.kr/investment/ir",
      "genians-products": "https://www.genians.co.kr/products/genian-ztna/",
      "genians-company": "https://www.genians.co.kr/company/summary",
      "netskope-product": "https://www.netskope.com/products/private-access",
      "zscaler-ir": "https://ir.zscaler.com/news-events/events-presentations",
      "cloudflare-ir":
        "https://www.cloudflare.net/events-and-presentations/default.aspx",
      "okta-ir":
        "https://investor.okta.com/news-and-events/events-and-presentations/default.aspx",
      "fortinet-ir": "https://investor.fortinet.com/events-and-presentations",
    };
    const url = pages[source.id];
    if (!url) throw new ApiError(422, "등록된 공개 페이지가 아닙니다.");
    const response = await boundedFetch(url, {}, 3_000_000);
    const $ = load(response.text);
    $("script,style,nav,header,footer,noscript").remove();
    const documents = extractPublicDocuments(response.text, url).concat(
      $("a[href]")
        .map((_, a) => {
          const href = $(a).attr("href") ?? "";
          if (
            !/\.pdf(?:[?#]|$)|\/static-files\/|\/node\/\d+\/pdf|\/resources\/data-sheets\/[^/]/i.test(
              href,
            )
          )
            return null;
          try {
            const link = new URL(href, url).toString();
            const container = $(a).closest("tr,li,.ir-list,.row");
            const label =
              $(a).attr("aria-label") ||
              $(a).attr("title") ||
              $(a).text().trim() ||
              container.text().replace(/\s+/g, " ").trim().slice(0, 150) ||
              decodeURIComponent(
                new URL(link).pathname.split("/").pop() ?? "PDF",
              );
            return safePublicUrl(link) ? { title: label, url: link } : null;
          } catch {
            return null;
          }
        })
        .get()
        .slice(0, 40),
    );
    const main = $("main").length ? $("main") : $("body");
    const summary = main.text().replace(/\s+/g, " ").trim().slice(0, 18000);
    if (summary.length < 80)
      throw new Error("공개 페이지의 본문을 확인할 수 없습니다.");
    return [
      {
        title: source.name,
        summary,
        url,
        sourceId: source.id,
        companyId: source.companyId,
        agency: source.name
          .replace(/ IR 자료실$/, "")
          .replace(/ Private Access$/, ""),
        country: source.country,
        category: source.id.endsWith("-ir") ? "investment" : "competitor",
        publishedAt: null,
        deadline: null,
        documents,
      },
    ];
  }
  if (source.connector === "company-rss") {
    const feeds: Record<string, string> = {
      "cloudflare-blog": "https://blog.cloudflare.com/rss/",
      "netskope-blog": "https://www.netskope.com/blog/feed",
    };
    const url = feeds[source.id];
    if (!url) throw new ApiError(422, "등록된 공식 피드가 아닙니다.");
    const response = await boundedFetch(
      url,
      {
        headers:
          source.etag && source.lastPublishedAt
            ? { "If-None-Match": source.etag }
            : {},
      },
      4_000_000,
    );
    source.etag = response.etag ?? source.etag;
    source.modified = response.modified ?? source.modified;
    if (response.notModified) return [];
    const rows = parseRss(response.text, source);
    source.lastPublishedAt = rows
      .map((r) => r.publishedAt)
      .filter((d): d is string => Boolean(d))
      .sort()
      .at(-1);
    if (
      rows.length &&
      rows.every(
        (r) =>
          r.publishedAt &&
          Date.now() - Date.parse(r.publishedAt) > 365 * 86400000,
      )
    )
      throw new Error(
        "공식 RSS의 최신 발행이 1년 이상 오래되었습니다. 현재 피드 주소 확인 필요",
      );
    return rows;
  }
  if (source.connector === "ibk") {
    const url = "https://ibkchanggong.com/scr/appl/applRecrtVw001.do";
    const page = await boundedFetch(url);
    const $ = load(page.text);
    $("script,style,nav,header,footer,noscript").remove();
    const body = $(".contents").text().replace(/\s+/g, " ").trim();
    if (!body || body.length < 100)
      throw new Error("IBK창공 공개 본문 형식 변경");
    const span = $(".pubDate").first().text().trim();
    return [
      {
        title: "IBK창공 · 혁신기업 모집 및 입주 현황",
        summary: body.slice(0, 15000),
        url,
        sourceId: source.id,
        agency: "IBK창공",
        country: "KR",
        category: "opportunity",
        publishedAt: null,
        deadline: null,
        eligibility: `${span}\n모집 기간, 업력, 입주 및 제출서류는 공개 원문 확인 필요. 접수 중 여부를 별도로 확인하세요.`,
      },
    ];
  }
  if (source.connector === "grants") return grants(source);
  if (source.connector === "bizinfo") {
    const key = process.env.BIZINFO_API_KEY;
    if (!key) throw new ApiError(422, "기업마당 API 인증키가 필요합니다.");
    const u = new URL("https://www.bizinfo.go.kr/uss/rss/bizinfoApi.do");
    u.search = new URLSearchParams({
      crtfcKey: key,
      dataType: "json",
      searchCnt: "100",
      pageUnit: "100",
      pageIndex: "1",
    }).toString();
    const response = await boundedFetch(u.toString(), {}, 4_000_000);
    const data = JSON.parse(response.text);
    const rows = data.jsonArray ?? data.response?.body?.items;
    if (!Array.isArray(rows))
      throw new Error("기업마당 응답 스키마 변경 · 인증키 확인 필요");
    return rows
      .filter((r: Record<string, string>) =>
        /보안|정보보호|제로트러스트|입주|창공|창업|투자|IR|R&D|기술개발/.test(
          (r.pblancNm ?? r.title ?? "") +
            " " +
            (r.bsnsSumryCn ?? r.description ?? ""),
        ),
      )
      .map((r: Record<string, string>) => {
        const span = r.reqstBeginEndDe ?? r.reqstDt ?? "";
        const end = span.match(/(?:~|～)\s*(\d{4})[-.]?(\d{2})[-.]?(\d{2})/);
        return {
          title: plain(r.pblancNm ?? r.title),
          summary: plain(r.bsnsSumryCn ?? r.description),
          url: r.pblancUrl ?? r.link,
          sourceId: source.id,
          agency: r.jrsdInsttNm ?? r.author ?? "기업마당",
          country: "KR",
          category: "opportunity" as const,
          publishedAt: date(r.creatPnttm ?? r.pubDate),
          deadline: end ? `${end[1]}-${end[2]}-${end[3]}` : null,
          eligibility: plain(
            [r.trgetNm, r.reqstMthPapersCn, r.refrncNm]
              .filter(Boolean)
              .join("\n"),
          ),
        };
      })
      .filter((r: Incoming) => safePublicUrl(r.url));
  }
  const urls = {
    nist: "https://csrc.nist.gov/CSRC/media/feeds/pubs/drafts-open-for-comment.xml",
    cisa: "https://www.cisa.gov/cybersecurity-advisories/all.xml",
    "kisa-notice": "https://www.kisa.or.kr/rss/401",
  };
  if (source.connector === "none")
    throw new ApiError(422, "연결되지 않은 데이터 소스입니다.");
  const response = await boundedFetch(urls[source.connector], {
    headers:
      source.connector === "cisa" && source.etag
        ? { "If-None-Match": source.etag }
        : {},
  });
  source.etag = response.etag ?? source.etag;
  source.modified = response.modified ?? source.modified;
  if (response.notModified) return [];
  // KISA writes http links in its feed; the site itself serves https.
  if (source.connector === "kisa-notice")
    return kisaNotices(
      parseRss(
        response.text.replaceAll("http://www.kisa.or.kr/", "https://www.kisa.or.kr/"),
        source,
      ),
    );
  const items = parseRss(response.text, source);
  if (source.connector === "nist") {
    const url = "https://csrc.nist.gov/pubs/sp/800/207/final";
    const page = await boundedFetch(url);
    const $ = load(page.text);
    const abstract = $("#pub-abstract").text().trim();
    const documents = $("a[href]")
      .map((_, a) => {
        const href = $(a).attr("href") ?? "";
        if (!/\.pdf(?:[?#]|$)/i.test(href)) return null;
        const link = new URL(href, url).toString();
        return safePublicUrl(link)
          ? { title: $(a).text().trim() || "NIST SP 800-207 PDF", url: link }
          : null;
      })
      .get();
    items.unshift({
      title: "NIST SP 800-207 · Zero Trust Architecture",
      summary:
        abstract ||
        $('meta[name="description"]').attr("content") ||
        "NIST 공식 발행 페이지",
      url,
      sourceId: source.id,
      agency: "NIST",
      category: "technology",
      country: "US",
      publishedAt: date(
        $('meta[name="citation_publication_date"]').attr("content"),
      ),
      deadline: null,
      documents,
    });
  }
  return items;
}
export async function collectSource(id: string, actor: Actor) {
  if (process.env.VERCEL) throw new ApiError(409, "자료 수집은 로컬 수집기에서 실행하고 클라우드로 동기화합니다.");
  const startedAt = new Date().toISOString();
  const source = await mutateState(actor.local, (state) => {
    const s = state.sources.find((s) => s.id === id);
    if (!s || !s.enabled || s.connector === "none")
      throw new ApiError(422, "수집기가 연결되지 않았습니다.");
    if (
      s.lastAttempt &&
      Date.now() - Date.parse(s.lastAttempt) < s.intervalMinutes * 60000 &&
      !(
        ["opportunity-board", "exhibition"].includes(s.connector) &&
        s.error &&
        Date.now() - Date.parse(s.lastAttempt) >= 5 * 60000
      )
    )
      throw new ApiError(
        429,
        `이 소스는 ${s.intervalMinutes}분 간격으로 수집합니다.`,
      );
    s.lastAttempt = startedAt;
    return structuredClone(s);
  });
  try {
    const collected = await fetchSource(source);
    const current =
      source.connector === "discovery-rss"
        ? await readState(actor.local)
        : null;
    const rows = current
      ? collected.filter(
          (r) =>
            !current.companies.some((c) =>
              r.title.toLowerCase().includes(c.name.toLowerCase()),
            ),
        )
      : collected;
    return await mutateState(actor.local, (state) => {
      const result = ingest(state, rows);
      const s = state.sources.find((s) => s.id === id)!;
      s.lastSuccess = new Date().toISOString();
      s.error = null;
      s.etag = source.etag;
      s.lastPublishedAt = source.lastPublishedAt;
      s.modified = source.modified;
      state.logs.unshift({
        id: crypto.randomUUID(),
        sourceId: id,
        startedAt,
        finishedAt: s.lastSuccess,
        status: "success",
        ...result,
        error: null,
      });
      state.logs = state.logs.slice(0, 500);
      if (result.added || result.changed)
        state.notifications.unshift({
          id: crypto.randomUUID(),
          title: `${source.name}: 신규 ${result.added}건 · 변경 ${result.changed}건`,
          createdAt: s.lastSuccess,
          read: false,
        });
      audit(state, `collect:${id}:success`, actor.id);
      return result;
    });
  } catch (error) {
    await mutateState(actor.local, (state) => {
      const message = error instanceof Error ? error.message : "수집 실패";
      const s = state.sources.find((s) => s.id === id)!;
      s.error = message;
      state.logs.unshift({
        id: crypto.randomUUID(),
        sourceId: id,
        startedAt,
        finishedAt: new Date().toISOString(),
        status: "error",
        added: 0,
        changed: 0,
        error: message,
      });
      state.logs = state.logs.slice(0, 500);
      audit(state, `collect:${id}:error`, actor.id);
    });
    throw error;
  }
}
export async function collectDue(actor: Actor) {
  const state = await readState(actor.local);
  const results = [];
  let companyProfiles = 0;
  let companyNews = 0;
  for (const s of state.sources.filter(
    (s) =>
      s.enabled &&
      s.connector !== "none" &&
      (!s.lastAttempt ||
        Date.now() - Date.parse(s.lastAttempt) >=
          (s.connector === "exhibition" && s.error ? 5 : s.intervalMinutes) *
            60000),
  )) {
    if (s.connector === "company-profile" && companyProfiles++ >= 4) continue;
    if (s.connector === "company-news" && companyNews++ >= 4) continue;
    try {
      results.push({ source: s.id, ...(await collectSource(s.id, actor)) });
    } catch (e) {
      results.push({
        source: s.id,
        error: e instanceof Error ? e.message : "실패",
      });
    }
  }
  return results;
}
