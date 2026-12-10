import { describe, expect, it } from "vitest";
import { kisaNotices, noticeDate } from "../src/lib/kisa-notices";
import { ingest } from "../src/lib/server/pipeline";
import { parseRss } from "../src/lib/server/collect";
import { emptyState } from "../src/lib/domain";
import { sources } from "../src/lib/catalog";

const source = sources.find((s) => s.id === "kisa-notices")!;
const feed = (title: string, seq: number, posted: string) =>
  `<item><title><![CDATA[${title}]]></title><link><![CDATA[https://www.kisa.or.kr/401/form?postSeq=${seq}]]></link><pubDate>${posted}</pubDate></item>`;
const parse = (...items: string[]) =>
  kisaNotices(parseRss(`<rss><channel>${items.join("")}</channel></rss>`, source));

describe("KISA notices", () => {
  it("reads event dates, venues and deadlines from titles", () => {
    expect(noticeDate("사업설명회 개최('26.12.15. 한국프레스센터)", "2026-12-08")).toEqual({
      date: "2026-12-15",
      until: false,
      venue: "한국프레스센터",
    });
    expect(noticeDate("성과공유회 개최(12.9, 시그니엘 서울)", "2026-12-01")?.venue).toBe("시그니엘 서울");
    expect(noticeDate("수행기관 모집 공고(~'27. 1. 4.(월) 14시까지)", "2026-12-04")).toMatchObject({
      date: "2027-01-04",
      until: true,
    });
    expect(noticeDate("정보공유 세미나 개최(12/9, 포스코타워 역삼)", "2026-12-01")?.date).toBe("2026-12-09");
    expect(noticeDate("2026 국가 사이버 안보 전략 발표", "2026-12-10")).toBeNull();
  });

  it("files briefings and recruitment as opportunities and skips contests", () => {
    const items = parse(
      feed("보안 AI 사업설명회 개최('26.12.15. 한국프레스센터)", 1, "2026-12-08"),
      feed("데이터 지원사업 수행기관 모집 공고(~'27. 1. 4.(월))", 2, "2026-12-04"),
      feed("청소년 AI 숏폼 공모전(~12.11(금))", 3, "2026-11-18"),
      feed("2026 국가 사이버 안보 전략 발표", 4, "2026-12-10"),
    );
    expect(items.map((i) => i.category)).toEqual(["opportunity", "opportunity", "policy"]);
    expect(items[0].exhibition?.startDate).toBe("2026-12-15");
    expect(items[1].deadline).toBe("2027-01-04");
  });

  it("does not replace a record that was registered by hand", () => {
    const state = emptyState();
    const [auto] = parse(feed("보안 사업설명회 개최('26.12.15. 서울)", 9, "2026-12-08"));
    ingest(state, [{ ...auto, sourceId: "manual-research", deadline: "2026-12-14", summary: "직접 작성" }]);
    expect(ingest(state, [auto])).toEqual({ added: 0, changed: 0 });
    expect(state.records[0]).toMatchObject({ deadline: "2026-12-14", summary: "직접 작성" });
  });
});
