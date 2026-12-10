import { describe, expect, it } from "vitest";
import { addDeadlineAlerts, addNewProgramAlerts, isAlert } from "../src/lib/alerts";
import { emptyState } from "../src/lib/domain";
import { relevantOpportunity } from "../src/lib/intelligence-index";
import { ingest } from "../src/lib/server/pipeline";

const now = Date.parse("2026-12-10T03:00:00Z");
const item = (title: string, deadline: string | null, n: number) => ({
  title,
  summary: "공고 원문에서 확인",
  url: `https://example.com/${n}`,
  sourceId: "test",
  agency: "TEST",
  category: "opportunity" as const,
  country: "KR",
  publishedAt: null,
  deadline,
  documents: [],
});

describe("program alerts", () => {
  it("treats security programs as our field but not regional or trainee calls", () => {
    const state = emptyState();
    ingest(state, [
      item("정보보호제품 신속확인 수수료 지원", "2026-12-12", 1),
      item("[대전] 중소기업 정보보호 지원 사업 수요기업 모집", "2026-12-12", 2),
      item("사이버보안 교육생 모집", "2026-12-12", 3),
    ]);
    expect(state.records.map(relevantOpportunity)).toEqual([true, false, false]);
  });

  it("alerts once for a new program and once for its deadline", () => {
    const state = emptyState();
    ingest(state, [item("정보보호제품 신속확인 수수료 지원", "2026-12-12", 1)]);
    addNewProgramAlerts(state, new Set(), now);
    addNewProgramAlerts(state, new Set(), now);
    addDeadlineAlerts(state, now);
    addDeadlineAlerts(state, now);
    expect(state.notifications.map((n) => n.title)).toEqual([
      "마감 D-2: 정보보호제품 신속확인 수수료 지원",
      "새 지원 공고: 정보보호제품 신속확인 수수료 지원",
    ]);
  });

  it("hides the old per-source summaries", () => {
    const notice = (title: string) => ({ id: title, title, createdAt: "", read: false });
    expect(isAlert(notice("KISA 공지사항: 신규 8건 · 변경 0건"))).toBe(false);
    expect(isAlert(notice("안랩: 신규 1 · 변경 0"))).toBe(false);
    expect(isAlert(notice("마감 예정: 어떤 공고"))).toBe(true);
  });
});
