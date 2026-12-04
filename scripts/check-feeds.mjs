import { load } from "cheerio";
for (const url of [
  "https://blog.cloudflare.com/rss/",
  "https://www.okta.com/blog/feed/",
  "https://www.netskope.com/blog/feed",
  "https://www.genians.co.kr/ir/",
  "https://ibkchanggong.com/scr/appl/applRecrtVw001.do",
]) {
  try {
    const r = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    });
    const text = await r.text();
    console.log(url, r.status, text.slice(0, 130));
    if (url.includes("ibk")) {
      const $ = load(text);
      console.log($("body").text().replace(/\s+/g, " ").slice(-6500));
    }
  } catch (e) {
    console.log(url, e.message);
  }
}
