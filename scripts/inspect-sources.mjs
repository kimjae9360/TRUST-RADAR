import { load } from "cheerio";
for (const url of [
  "https://csrc.nist.gov/publications",
  "https://www.nist.gov/news-events/nist-rss-feeds",
  "https://www.bizinfo.go.kr/biz/bizb/selectBIZB200View.do",
  "https://ibkchanggong.com/robots.txt",
]) {
  try {
    const r = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(20000),
    });
    const body = await r.text();
    const $ = load(body);
    console.log(url, r.status);
    console.log(
      url.includes("robots")
        ? body.slice(0, 2500)
        : $("a")
            .map((_, a) => {
              const href = $(a).attr("href") ?? "";
              return /rss|feed|atom/i.test(href) ? href : null;
            })
            .get(),
    );
    if (url.includes("BIZB"))
      console.log($("table tbody tr").first().text().slice(0, 1000));
  } catch (e) {
    console.log(e.message);
  }
}
