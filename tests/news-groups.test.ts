import { describe, expect, it } from "vitest";
import { groupNews } from "../src/lib/news-groups";
import type { Intelligence } from "../src/lib/domain";

const news = (title: string, day: string) =>
  ({ id: title, title, publishedAt: `${day}T00:00:00Z`, collectedAt: `${day}T00:00:00Z` }) as Intelligence;

describe("news groups", () => {
  it("joins outlets covering one incident and keeps different incidents apart", () => {
    const groups = groupNews([
      news("NHN페이코 606만 명 개인정보 유출…NHN클라우드 해킹 여파 - KBS 뉴스", "2026-12-10"),
      news("현대카드, 해킹으로 가맹점주 80만명 개인정보 유출 - 조선일보", "2026-12-10"),
      news("NHN페이코 해킹으로 606만명 개인정보 유출…결제·카드 정보는 제외 - 조선일보", "2026-12-09"),
      news("NHN페이코 606만 명 개인정보 유출…NHN클라우드 해킹 여파 - 연합뉴스", "2026-11-01"),
    ]);
    expect(groups.map((g) => g.others.length)).toEqual([1, 0, 0]);
  });
});
