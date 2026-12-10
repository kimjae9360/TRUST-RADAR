import { describe, expect, it } from "vitest";
import {
  parseIris,
  parseKStartup,
  parseMsitDetail,
  parseMsitList,
  parseNipa,
} from "../src/lib/server/agency-boards";
import { sources } from "../src/lib/catalog";
import { uniqueOpportunityRecords } from "../src/lib/intelligence-index";
import type { Intelligence } from "../src/lib/domain";

const source = (id: string) => sources.find((s) => s.id === id)!;

describe("agency boards", () => {
  it("are switched on in the catalog", () => {
    for (const id of ["msit", "nipa", "kstartup", "iris"])
      expect(source(id)).toMatchObject({
        connector: "opportunity-board",
        enabled: true,
      });
  });

  it("reads the NIPA table with its application period", () => {
    const rows = parseNipa(
      `<table class="tbgg"><tbody><tr><td>1</td><td></td><td><div class="co">
      <div><a href="/home/2-2/100"> 보안 실증 지원사업 모집 공고</a></div>
      <div><span class="box">실증 사업</span><span class="bco"> 신청기간 : 2026-12-01 11:00 ~ 2026-12-24 15:00</span></div>
      </div></td><td><span class="bco">담당</span></td><td><span class="bco">2026-12-01</span></td></tr></tbody></table>`,
      source("nipa"),
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      url: "https://www.nipa.kr/home/2-2/100",
      deadline: "2026-12-24",
      publishedAt: "2026-12-01T00:00:00+09:00",
    });
  });

  it("reads K-Startup list entries", () => {
    const rows = parseKStartup(
      `<ul><li><div class="right"><span class="flag type01"> 사업화</span>
      <a href='javascript:go_view(55);'><div class="tit_wrap"><p class="tit">초기창업패키지 모집 공고</p></div></a>
      <div class="bottom"><span class="list">초기창업패키지</span><span class="list">창업진흥원</span><span class="list">등록일자 2026-12-04</span><span class="list">시작일자 2026-12-05</span><span class="list">마감일자 2026-12-18</span></div></div></li></ul>`,
      source("kstartup"),
    );
    expect(rows[0]).toMatchObject({
      title: "초기창업패키지 모집 공고",
      agency: "창업진흥원",
      deadline: "2026-12-18",
    });
    expect(rows[0].url).toContain("pbancSn=55");
  });

  it("skips ministry result notices and reads date and period from the page", () => {
    const list = parseMsitList(
      `<div class="board_list"><a onclick="fn_detail(7); return false;"><p class="title">사이버보안 지원사업 수행기관 모집 공고</p></a>
      <a onclick="fn_detail(8); return false;"><p class="title">후보생 합격자 공고</p></a></div>`,
    );
    expect(list).toHaveLength(1);
    const row = parseMsitDetail(
      `<div class="view_head">제목 작성일 Dec 4, 2026</div><div class="view_cont">접수기간 : 2026. 12. 4. ~ 2027. 1. 4. 까지</div>`,
      list[0],
      source("msit"),
    );
    expect(row).toMatchObject({
      publishedAt: "2026-12-04T00:00:00+09:00",
      deadline: "2027-01-04",
    });
  });

  it("reads IRIS calls with their application period", () => {
    const [row] = parseIris(
      [{ ancmId: "000123", ancmTl: "정보보호 원천기술개발 신규과제 공고", ancmDe: "2026-12-01", sorgnNm: "정보통신기획평가원", rcveStrDe: "2026.12.05", rcveEndDe: "2027.01.05" }],
      source("iris"),
    );
    expect(row).toMatchObject({
      agency: "정보통신기획평가원",
      deadline: "2027-01-05",
      publishedAt: "2026-12-01T00:00:00+09:00",
    });
    expect(row.url).toContain("ancmId=000123");
    expect(row.schedule?.[0]).toMatchObject({ date: "2026-12-05", kind: "application-open" });
  });

  it("shows one notice posted by two agencies once, keeping the dated one", () => {
    const item = (url: string, title: string, deadline: string | null) =>
      ({ url, title, deadline, summary: "x".repeat(deadline ? 10 : 400) }) as Intelligence;
    const rows = uniqueOpportunityRecords([
      item("https://a.kr/1", "2027년 사이버보안 데이터 확보·공급 지원사업」 수행기관 모집 공고", null),
      item("https://b.kr/2", "2027년 사이버보안 데이터 확보·공급 지원사업 수행기관 모집 공고(~'27. 1. 4.(월) 14시까지)", "2027-01-04"),
    ]);
    expect(rows.map((r) => r.deadline)).toEqual(["2027-01-04"]);
  });
});
