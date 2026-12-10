import { expect, it } from "vitest";
import { fitVerdict } from "../src/lib/intelligence-index";
import type { Intelligence, Workspace } from "../src/lib/domain";

const profile = { startedAt: "2023-10-25", region: "서울특별시 마포구" } as NonNullable<Workspace["settings"]["businessProfile"]>;
const now = Date.parse("2026-12-10T00:00:00+09:00");
const verdict = (title: string, eligibility = "", publishedAt = "2026-12-01") =>
  fitVerdict({ title, eligibility, summary: "", publishedAt, category: "opportunity" } as Intelligence, profile, now);

it("marks what the founding date and region alone can settle", () => {
  expect(verdict("지원사업", "창업 3년 이내 기업")).toBe("age");
  expect(verdict("초기창업패키지 모집")).toBe("age");
  expect(verdict("예비창업패키지 모집")).toBe("age");
  expect(verdict("지원사업", "창업 3년 이내 기업", "2026-09-01")).toBe("match");
  expect(verdict("도약 지원", "업력 3년 초과 7년 이내 창업기업")).toBe("match");
  expect(verdict("[부산] 입주기업 모집", "창업 7년 이내")).toBe("region");
  expect(verdict("NextONE 부산 6기 모집", "창업 7년 이내")).toBe("region");
  expect(verdict("보안 바우처 수요기업 모집")).toBe("check");
});
