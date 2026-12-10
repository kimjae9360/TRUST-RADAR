import { expect, it } from "vitest";
import { ingest } from "../src/lib/server/pipeline";
import type { Incoming, Workspace } from "../src/lib/domain";

const notice = (views: number, who: string, body = "접수 안내"): Incoming => ({
  sourceId: "fintech-programs",
  category: "opportunity",
  title: "모집 공고",
  url: "https://example.org/notice/1",
  summary: `모집 공고 작성일 : 2026-07-30 조회수 : ${views} ${body} [상시] ${views} 최고관리자 상시`,
  agency: "기관",
  country: "KR",
  publishedAt: "2026-07-30",
  eligibility: who,
}) as Incoming;

it("does not save a new version for a view counter or a shuffled applicant list", () => {
  const state = { records: [] } as unknown as Workspace;
  ingest(state, [notice(1305, "A, B")]);
  expect(ingest(state, [notice(1306, "B, A")]).changed).toBe(0);
  expect(state.records[0].versions).toHaveLength(1);
  expect(state.records[0].summary).not.toContain("1305");
  expect(ingest(state, [notice(1307, "A, B", "마감 연장")]).changed).toBe(1);
  expect(state.records[0].versions).toHaveLength(2);
});

it("does not grow when two sources take turns or a page rotates its text", () => {
  const state = { records: [] } as unknown as Workspace;
  const other = { ...notice(1, "A", "행사 안내"), sourceId: "expo-fintech", publishedAt: "2026-07-31" };
  for (let i = 0; i < 4; i++) {
    ingest(state, [notice(i, "A")]);
    ingest(state, [other]);
    ingest(state, [{ ...other, publishedAt: "2026-07-29" }]);
  }
  expect(state.records[0].versions).toHaveLength(2);
  for (const body of ["첫 화면", "다음 화면", "첫 화면", "다음 화면"]) ingest(state, [notice(9, "A", body)]);
  expect(state.records[0].versions).toHaveLength(4);
  expect(state.records[0].summary).toContain("다음 화면");
});

it("removes repeats already saved and keeps at most 20 versions", () => {
  const state = { records: [] } as unknown as Workspace;
  ingest(state, [notice(1, "A")]);
  const first = state.records[0].versions[0];
  state.records[0].versions = Array.from({ length: 100 }, (_, i) => ({
    ...first,
    snapshot: { ...notice(i, "A"), url: first.snapshot!.url },
  }));
  ingest(state, [notice(200, "A")]);
  expect(state.records[0].versions).toHaveLength(1);
});
