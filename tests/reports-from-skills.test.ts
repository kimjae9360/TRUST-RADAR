import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { emptyState, type Intelligence } from "../src/lib/domain";
import { buildSupportReport, supportKakaoText, supportMarkdown } from "../src/lib/support-report";
import { buildWeeklyReport, weeklyBlocks } from "../src/lib/weekly-report";
import { buildDocx } from "../src/lib/docx";
import { splitForKakao } from "../src/lib/kakao";

const now = Date.parse("2026-12-10T03:00:00Z");
const record = (patch: Partial<Intelligence>): Intelligence => ({
  id: patch.id ?? patch.title!,
  title: "",
  url: "https://example.com/" + encodeURIComponent(patch.title!),
  summary: "",
  sourceId: "bizinfo-public",
  category: "opportunity",
  country: "KR",
  agency: "기관",
  publishedAt: "2026-12-09T03:00:00Z",
  deadline: "2026-12-20",
  collectedAt: "2026-12-09T03:00:00Z",
  lastSeenAt: "2026-12-09T03:00:00Z",
  hash: "h",
  versions: [],
  saved: false,
  stage: "inbox",
  owner: "",
  participation: "unknown",
  notes: "",
  ...patch,
});

describe("government support report", () => {
  const report = buildSupportReport(
    [
      record({ title: "2027 정보보호 스타트업 지원사업" }),
      record({ title: "[경남] 소프트웨어 실증 지원", deadline: "2026-12-12" }),
      record({ title: "특허 출원·등록 비용 바우처 지원" }),
      record({ title: "지난 정보보호 공고", deadline: "2026-12-01" }),
      record({ title: "SaaS 수출바우처", publishedAt: null }),
    ],
    now,
  );
  it("drops closed and already-held programs and rates region-limited ones low", () => {
    expect(report.eligible.map((x) => x.record.title)).toEqual([
      "2027 정보보호 스타트업 지원사업",
      "SaaS 수출바우처",
      "[경남] 소프트웨어 실증 지원",
    ]);
    expect(report.eligible.at(-1)!.fit).toBe("low");
  });
  it("keeps undated notices out of the 48-hour section and lists 72-hour deadlines", () => {
    expect(report.fresh.map((x) => x.record.title)).not.toContain("SaaS 수출바우처");
    expect(report.closing.map((x) => x.daysLeft)).toEqual([2]);
    expect(report.top[0].fit).toBe("high");
  });
  it("keeps events, free services and old undated notices out of the top picks", () => {
    const picks = buildSupportReport(
      [
        record({ title: "핀테크 데모데이 참석 안내", deadline: null }),
        record({ title: "[상시] 핀테크 무료 보도자료 배포서비스", deadline: null }),
        record({ title: "핀테크 Demo...", deadline: null, summary: "모집 안내 핀테크 Demo Day 개최" }),
        record({ title: "핀테크 국제 공동개발 공고", deadline: null, publishedAt: null }),
        record({ title: "정보보호 지원 수요기업 모집", deadline: null, publishedAt: "2026-06-26T00:00:00Z" }),
        record({ title: "정보보호 바우처 상시 모집", deadline: null, publishedAt: "2026-01-02T00:00:00Z" }),
      ],
      now,
    );
    expect(picks.eligible).toHaveLength(6);
    expect(picks.fresh.map((x) => x.record.title)).not.toContain("핀테크 데모데이 참석 안내");
    expect(picks.top.map((x) => x.record.title)).toEqual(["정보보호 바우처 상시 모집"]);
    expect(picks.eligible.find((x) => x.record.title.includes("수요기업"))!.notes).toHaveLength(2);
  });
  it("writes four sections and splits the summary for KakaoTalk", () => {
    const md = supportMarkdown(report);
    for (const heading of ["## 1.", "## 2.", "## 3.", "## 4."]) expect(md).toContain(heading);
    const parts = splitForKakao(supportKakaoText(report));
    expect(parts.every((p) => p.length <= 200)).toBe(true);
    expect(parts[0].startsWith("[1/")).toBe(true);
  });
});

describe("weekly zero-trust report", () => {
  const state = emptyState();
  state.companies.push({ id: "ahnlab", name: "안랩", country: "KR", url: "https://www.ahnlab.com", watching: true, verified: true });
  state.records.push(
    record({ title: "안랩, 제로트러스트 접근제어 신제품 출시", category: "competitor", companyId: "ahnlab" }),
    record({ title: "KISA 제로트러스트 가이드라인 개정", category: "news" }),
    record({ title: "신한은행, 제로트러스트 보안체계 구축", category: "news" }),
    record({ title: "Vendor announces zero trust network access <update>", category: "technology", country: "US" }),
  );
  const report = buildWeeklyReport(state, now);
  it("sorts items into the four news sections without repeating them", () => {
    expect([report.vendors, report.policy, report.finance, report.global].map((x) => x.length)).toEqual([1, 1, 1, 1]);
    expect(report.implications.map((x) => x.heading)).toEqual(["경쟁사 동향", "정책·시장 변화", "단기 액션"]);
  });
  it("never publishes internal figures or blocking claims", () => {
    const text = JSON.stringify(report.implications);
    expect(text).not.toMatch(/%|억원|차단|TrustIn|로그인 이후/);
  });
  it("produces a Word file with escaped text and source links", async () => {
    const zip = await JSZip.loadAsync(await buildDocx(weeklyBlocks(report)));
    const document = await zip.file("word/document.xml")!.async("string");
    expect(document).toContain("5. 시사점 요약");
    expect(document).toContain("&lt;update&gt;");
    expect(await zip.file("word/_rels/document.xml.rels")!.async("string")).toContain('TargetMode="External"');
  });
});
