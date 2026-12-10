/**
 * Preview pictures for news cards. Google News links hide the article address, so a
 * record is matched by headline against the outlet's own RSS feed, and the picture and
 * summary the outlet publishes for link previews are referenced (never copied).
 */
import { load } from "cheerio";
import { safePublicUrl, type Intelligence, type NewsPreview } from "../domain";
import { boundedFetch } from "./network";
import { mutateState, readState } from "./store";
import type { Actor } from "./auth";

const ndsoft = (host: string) => `https://${host}/rss/allArticle.xml`;
const yna = (s: string) => `https://www.yna.co.kr/rss/${s}.xml`;
// Outlets whose feed and article pages answered and whose robots rules allow them.
export const OUTLETS: { names: string[]; feeds: string[] }[] = [
  { names: ["데일리시큐"], feeds: [ndsoft("www.dailysecu.com")] },
  {
    names: ["전자신문"],
    feeds: [
      "https://rss.etnews.com/Section901.xml",
      "https://rss.etnews.com/04046.xml",
    ],
  },
  { names: ["연합뉴스"], feeds: ["economy", "industry", "society"].map(yna) },
  { names: ["지디넷코리아"], feeds: ["https://feeds.feedburner.com/zdkorea"] },
  {
    names: ["조선일보"],
    feeds: [
      "https://www.chosun.com/arc/outboundfeeds/rss/?outputType=xml",
    ],
  },
  { names: ["핀포인트뉴스"], feeds: [ndsoft("www.pinpointnews.co.kr")] },
  { names: ["블로터"], feeds: [ndsoft("www.bloter.net")] },
  { names: ["디일렉"], feeds: [ndsoft("www.thelec.kr")] },
  { names: ["테크월드"], feeds: [ndsoft("www.epnc.co.kr")] },
  { names: ["연합인포맥스"], feeds: [ndsoft("news.einfomax.co.kr")] },
  { names: ["한스경제"], feeds: [ndsoft("www.hansbiz.co.kr")] },
  { names: ["제민일보"], feeds: [ndsoft("www.jemin.com")] },
  { names: ["IT비즈뉴스", "ITBizNews"], feeds: [ndsoft("www.itbiznews.com")] },
  { names: ["뉴시스"], feeds: ["https://newsis.com/RSS/economy.xml"] },
  { names: ["한국경제"], feeds: ["https://www.hankyung.com/feed/it"] },
  { names: ["매일경제"], feeds: ["https://www.mk.co.kr/rss/30100041/"] },
  { names: ["한겨레"], feeds: ["https://www.hani.co.kr/rss/economy/"] },
  {
    names: ["SBS"],
    feeds: [
      "https://news.sbs.co.kr/news/SectionRssFeed.do?sectionId=02",
    ],
  },
  { names: ["서울경제"], feeds: ["https://www.sedaily.com/rss/newsall"] },
  { names: ["아이뉴스24"], feeds: ["https://www.inews24.com/rss/news_it.xml"] },
  { names: ["머니투데이"], feeds: ["https://rss.mt.co.kr/mt_news.xml"] },
  { names: ["블록미디어"], feeds: ["https://www.blockmedia.co.kr/feed"] },
  { names: ["토큰포스트"], feeds: ["https://www.tokenpost.kr/rss"] },
  { names: ["바이라인네트워크"], feeds: ["https://byline.network/feed/"] },
];

const plain = (text: string) =>
  text
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}]/gu, "")
    .toLowerCase();

/** Headline without the " - outlet" that Google News appends. */
export function headline(title: string) {
  return plain(title.replace(/\s+-\s+[^-]{1,30}$/, ""));
}

export function outletOf(agency: string) {
  const name = plain(agency);
  return OUTLETS.find((o) => o.names.some((n) => name.startsWith(plain(n))));
}

export function parseFeed(xml: string) {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) return [];
  const $ = load(xml, { xmlMode: true });
  return $("item, entry")
    .map((_, item) => ({
      title: $(item).children("title").first().text().trim(),
      url: (
        $(item).children("link").first().text() ||
        $(item).children("link").first().attr("href") ||
        ""
      )
        .trim()
        .replace(/^http:/, "https:"),
    }))
    .get()
    .filter((i) => i.title && safePublicUrl(i.url));
}

const GENERIC = /blank|logo|default|no[_-]?image|facebook|snslink|og[_-]image/i;

export function parsePage(html: string, url: string): NewsPreview {
  const $ = load(html);
  const meta = (name: string) =>
    $(`meta[property="${name}"], meta[name="${name}"]`)
      .first()
      .attr("content")
      ?.trim() ?? "";
  const preview: NewsPreview = { url };
  try {
    const image = new URL(meta("og:image"), url)
      .toString()
      .replace(/^http:/, "https:");
    if (meta("og:image") && safePublicUrl(image) && !GENERIC.test(image))
      preview.image = image;
  } catch {}
  const text = meta("og:description").replace(/\s+/g, " ");
  // A garbled non-UTF-8 page is worse than no summary.
  if (text && !text.includes("�")) preview.text = text.slice(0, 200);
  return preview;
}

/** robots.txt rules for any crawler: the longest matching Allow or Disallow wins. */
export function allows(robots: string, path: string) {
  let applies = false,
    agentLine = false,
    best = { length: -1, allow: true };
  for (const line of robots.split(/\r?\n/)) {
    const [, key, value] =
      line.match(/^\s*(user-agent|allow|disallow)\s*:\s*([^#]*)/i) ?? [];
    if (!key) continue;
    if (key.toLowerCase() === "user-agent") {
      applies = (agentLine && applies) || value.trim() === "*";
      agentLine = true;
      continue;
    }
    agentLine = false;
    const rule = value.trim();
    if (!applies || !rule) continue;
    const pattern = new RegExp(
      "^" +
        rule
          .replace(/[.+?^{}()|[\]\\]/g, "\\$&")
          .replace(/\*/g, ".*")
          .replace(/\$$/, "(?![\\s\\S])"),
    );
    const allow = key.toLowerCase() === "allow";
    if (
      pattern.test(path) &&
      (rule.length > best.length || (rule.length === best.length && allow))
    )
      best = { length: rule.length, allow };
  }
  return best.allow;
}

const wanted = (r: Intelligence, since: string) =>
  (r.category === "news" || r.category === "competitor") &&
  r.topic !== "company-profile" &&
  r.topic !== "registered-public-document" &&
  !r.preview &&
  (r.publishedAt ?? "") >= since;

const direct = (url: string) =>
  safePublicUrl(url) && new URL(url).hostname !== "news.google.com";

let lastRun = 0;

export async function addNewsPreviews(actor: Actor, limit = 40) {
  if (Date.now() - lastRun < 15 * 60_000) return 0;
  lastRun = Date.now();
  const since = new Date(Date.now() - 14 * 86_400_000).toISOString();
  const records = (await readState(actor.local)).records
    .filter((r) => wanted(r, since))
    .sort((a, b) => b.publishedAt!.localeCompare(a.publishedAt!));

  const robots = new Map<string, Promise<string | null>>();
  const permitted = async (url: string) => {
    const { origin, pathname, search } = new URL(url);
    if (!robots.has(origin))
      robots.set(
        origin,
        boundedFetch(origin + "/robots.txt", {}, 200_000).then(
          (r) => r.text,
          // No robots file means no rules; any other failure means do not fetch.
          (e) => (/HTTP 404/.test(String(e)) ? "" : null),
        ),
      );
    const rules = await robots.get(origin)!;
    return rules !== null && allows(rules, pathname + search);
  };
  const read = async (url: string) =>
    (await permitted(url))
      ? (await boundedFetch(url, {}, 3_000_000)).text
      : "";

  const targets = records
    .filter((r) => direct(r.url))
    .map((r) => ({ id: r.id, url: r.url }));
  const outlets = new Set(records.map((r) => outletOf(r.agency)));
  await Promise.all(
    OUTLETS.filter((o) => outlets.has(o)).map(async (outlet) => {
      const items = (
        await Promise.all(
          outlet.feeds.map((f) => read(f).then(parseFeed, () => [])),
        )
      ).flat();
      const byTitle = new Map(items.map((i) => [plain(i.title), i.url]));
      for (const r of records) {
        if (direct(r.url) || outletOf(r.agency) !== outlet) continue;
        const url = byTitle.get(headline(r.title));
        if (url) targets.push({ id: r.id, url });
      }
    }),
  );

  const found = new Map<string, NewsPreview>();
  for (const { id, url } of targets.slice(0, limit))
    found.set(
      id,
      await read(url).then(
        (html) => (html ? parsePage(html, url) : { url }),
        () => ({ url }),
      ),
    );
  if (!found.size) return 0;

  await mutateState(actor.local, (state) => {
    for (const r of state.records) {
      const preview = found.get(r.id);
      if (preview) r.preview = preview;
    }
    // The same picture on many articles is a site banner, not a photo of the story.
    const uses = new Map<string, number>();
    for (const r of state.records)
      if (r.preview?.image)
        uses.set(r.preview.image, (uses.get(r.preview.image) ?? 0) + 1);
    for (const r of state.records)
      if (r.preview?.image && uses.get(r.preview.image)! > 3)
        delete r.preview.image;
  });
  return found.size;
}
