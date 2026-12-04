import { describe, it, expect } from "vitest";
import { sources, companies } from "../src/lib/catalog";
import { parseExhibition } from "../src/lib/server/exhibitions";
import {
  companyNewsLinks,
  companyNewsTitleMatches,
  koreanPublisherLabel,
} from "../src/lib/company-news";
import {
  relevantOpportunity,
  opportunityKind,
  opportunityKinds,
} from "../src/lib/intelligence-index";
import { ingest } from "../src/lib/server/pipeline";
import { emptyState, canonicalize } from "../src/lib/domain";
import { upcomingExhibitions } from "../src/lib/exhibitions";

const source = (id: string) => sources.find((s) => s.id === id)!;
describe("domestic exhibitions and company coverage", () => {
  it("filters foreign publisher labels and ignores navigation-only fintech parameters", () => {
    expect(koreanPublisherLabel("شبكة تواصل")).toBe(false);
    expect(koreanPublisherLabel("보안뉴스")).toBe(true);
    expect(koreanPublisherLabel("Chosunbiz")).toBe(true);
    expect(
      canonicalize(
        "https://fintech.or.kr/web/board/boardContentsView.do?board_id=3&contents_id=abc&menu_id=6300",
      ),
    ).toBe(
      canonicalize(
        "https://fintech.or.kr/web/board/boardContentsView.do?board_id=3&contents_id=abc",
      ),
    );
  });
  it("keeps event range separate from application deadlines", () => {
    const r = parseExhibition(
      "<body>관람기간 2027년 3월 17일(수)-19일(금) 관람시간 10:00 - 17:00 장 소 KINTEX 제1전시장 입장료 사전등록 무료</body>",
      source("expo-secon"),
    );
    expect(r.exhibition).toEqual({
      startDate: "2027-03-17",
      endDate: "2027-03-19",
      venue: "KINTEX 제1전시장",
    });
    expect(r.deadline).toBeNull();
    expect(r.schedule?.map((s) => s.label)).toEqual(["행사 시작", "행사 종료"]);
    const state = emptyState();
    ingest(state, [r]);
    expect(relevantOpportunity(state.records[0])).toBe(true);
    expect(opportunityKind(state.records[0])).toBe("exhibition");
    expect(
      opportunityKinds.some(([id]) => id === opportunityKind(state.records[0])),
    ).toBe(true);
    expect(upcomingExhibitions(state.records, "2027-03-18")).toHaveLength(1);
    expect(upcomingExhibitions(state.records, "2027-03-20")).toHaveLength(0);
  });
  it("parses the official English ISEC date range", () => {
    const r = parseExhibition(
      "<body>Period 25(Wed) - 26(Thu) August, 2027, 09:00 Venue Hall 2, KINTEX, Korea Host ISEC</body>",
      source("expo-isec"),
    );
    expect(r.exhibition?.startDate).toBe("2027-08-25");
    expect(r.exhibition?.endDate).toBe("2027-08-26");
  });
  it("rejects changed pages and impossible dates instead of fabricating success", () => {
    expect(() =>
      parseExhibition("<body>2028 행사 준비중</body>", source("expo-secon")),
    ).toThrow();
    expect(() =>
      parseExhibition(
        "<body>관람기간 2027년 2월 30일-31일 관람시간 장 소 킨텍스 입장료</body>",
        source("expo-secon"),
      ),
    ).toThrow();
    expect(() =>
      parseExhibition("", {
        ...source("expo-secon"),
        url: "https://example.com",
      }),
    ).toThrow();
  });
  it("preserves publication dates without using observed time as publication", () => {
    const r = parseExhibition(
      "<body>작성일 : 2026-07-30 □ 일 시: 2026. 11. 25.(수) ~ 11. 27.(금) □ 장 소: 양재 aT센터 □ 주 제: 금융</body>",
      source("expo-fintech"),
    );
    expect(r.publishedAt).toBe("2026-07-30T00:00:00+09:00");
    expect(r.exhibition?.endDate).toBe("2026-11-27");
    expect(r.deadline).toBeNull();
  });
  it("tracks venue changes as versions and deduplicates repeat collections", () => {
    const html = (venue: string) =>
      `<body>관람기간 2027년 3월 17일-19일 관람시간 장 소 ${venue} 입장료</body>`;
    const s = emptyState();
    const r = parseExhibition(html("킨텍스"), source("expo-secon"));
    expect(ingest(s, [r]).added).toBe(1);
    expect(ingest(s, [r]).added).toBe(0);
    expect(
      ingest(s, [parseExhibition(html("킨텍스 3홀"), source("expo-secon"))])
        .changed,
    ).toBe(1);
  });
  it("matches company aliases without matching words containing the brand", () => {
    const company = companies.find((c) => c.id === "genians")!;
    expect(companyNewsTitleMatches("지니언스, 보안 신제품 발표", company)).toBe(
      true,
    );
    expect(companyNewsTitleMatches("GENIANS 신규 계약", company)).toBe(true);
    expect(companyNewsTitleMatches("mygeniansapp 소식", company)).toBe(false);
    const links = companyNewsLinks(company);
    expect(new URL(links.rss).hostname).toBe("news.google.com");
    expect(new URL(links.rss).searchParams.get("q")).toContain("지니언스");
    expect(new URL(links.naver).searchParams.get("where")).toBe("news");
    expect(source(`company-news-${company.id}`).companyId).toBe(company.id);
  });
});
