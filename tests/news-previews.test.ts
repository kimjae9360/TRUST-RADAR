import { describe, expect, it } from "vitest";
import {
  allows,
  headline,
  outletOf,
  parseFeed,
  parsePage,
} from "../src/lib/server/news-previews";

describe("news previews", () => {
  it("matches a Google News headline to the outlet's own title", () => {
    expect(headline("코웨이 고객 정보 유출…“인증 취약점” - 데일리시큐")).toBe(
      headline("코웨이 고객 정보 유출 '인증 취약점'"),
    );
    expect(outletOf("매일경제 마켓")?.names[0]).toBe("매일경제");
    expect(outletOf("알 수 없는 매체")).toBeUndefined();
  });
  it("reads feed items and upgrades their links to https", () => {
    expect(
      parseFeed(
        "<rss><channel><item><title><![CDATA[제목]]></title><link>http://www.dailysecu.com/a</link></item></channel></rss>",
      ),
    ).toEqual([{ title: "제목", url: "https://www.dailysecu.com/a" }]);
  });
  it("keeps a real preview picture and drops a site banner", () => {
    const page = (image: string) =>
      parsePage(
        `<meta property="og:image" content="${image}"><meta property="og:description" content="요약">`,
        "https://example.com/a",
      );
    expect(page("https://cdn.example.com/photo.jpg")).toEqual({
      url: "https://example.com/a",
      image: "https://cdn.example.com/photo.jpg",
      text: "요약",
    });
    expect(page("https://img.etnews.com/facebookblank.png").image).toBeUndefined();
  });
  it("follows robots rules", () => {
    const robots =
      "User-agent: Yeti\nDisallow: /\n\nUser-agent: *\nDisallow: /news\nAllow: /news/articleView\nDisallow: /*.pdf$";
    expect(allows(robots, "/news/list")).toBe(false);
    expect(allows(robots, "/news/articleView.html?idxno=1")).toBe(true);
    expect(allows(robots, "/a/b.pdf")).toBe(false);
    expect(allows(robots, "/rss")).toBe(true);
  });
});
