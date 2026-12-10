/**
 * Government support report (from the gov-support-finder skill): four fixed sections built only
 * from collected notices. Nothing here searches the web or invents amounts or dates.
 */
import type { Intelligence } from "./domain";
import { isDomesticExhibition } from "./exhibitions";
import {
  opportunityStatus,
  relevantOpportunity,
  uniqueOpportunityRecords,
} from "./intelligence-index";
import { koreanDayKey } from "./opportunity-calendar";

export type Fit = "high" | "mid" | "low";
export type SupportField = "security" | "startup" | "finance" | "other";
export const fitNames: Record<Fit, string> = { high: "상", mid: "중", low: "하" };
export const fitOrder: Record<Fit, number> = { high: 0, mid: 1, low: 2 };
export const fieldNames: Record<SupportField, string> = {
  security: "정보보안·사이버보안",
  startup: "창업·스타트업",
  finance: "대출·보증",
  other: "기타 지원",
};

const HIGH: [string, RegExp][] = [
  ["제로트러스트", /제로\s*트러스트|zero.?trust|\bZTNA\b|\bN2SF\b/i],
  ["정보보안", /정보보호|정보보안|사이버\s*(?:보안|안전)/],
  ["인증기술", /\bMFA\b|\bPKI\b|생체\s*인증|전자\s*서명|사설\s*인증|\bSSO\b/i],
  ["결제·금융보안", /\bFDS\b|이상\s*거래|결제\s*보안|금융\s*보안|핀테크|fintech/i],
  ["초기·도약 창업패키지", /(?:초기\s*창업|창업\s*도약)\s*패키지/],
];
const MID: [string, RegExp][] = [
  ["SW·SaaS", /\bSaaS\b|\bSW\b|소프트웨어|클라우드|\bICT\b/i],
  ["AI·데이터", /\bAI\b|인공지능|데이터|디지털\s*전환/i],
  ["수출·해외", /수출\s*바우처|글로벌|해외\s*진출|베트남|동남아/],
  ["R&D·실증", /\bR&D\b|기술\s*개발|연구\s*개발|실증|테스트베드|\bPoC\b/i],
  ["특허·IP", /특허|지식\s*재산/],
];
const FINANCE = /정책\s*자금|융자|대출|(?:기술|신용)\s*보증/;
const STARTUP = /창업|스타트업|입주|보육|액셀러|데모\s*데이|\bIR\b|투자\s*유치/i;
const SECURITY = /정보보호|정보보안|사이버|제로\s*트러스트|zero.?trust|\bFDS\b|금융\s*보안/i;
const OTHER_INDUSTRY =
  /제조|뿌리\s*산업|스마트\s*공장|식품|바이오|의료|농업|어업|반도체|디스플레이|친환경|에너지|문화\s*기술|콘텐츠|슬립테크|신소재|메카노/;
/** Briefings, networking and free services are worth knowing but are not support money. */
const NOT_FUNDING = /성과\s*공유회|참석|세미나|설명회|데모\s*데이|demo\s*day|통번역|보도자료|멘토링|오피스\s*아워|밋업/i;
/** A notice with no known deadline that is this old has most likely closed. */
const STALE_AFTER = 90 * 86400000;
/** A region tag at the start, or a program named after a region in brackets. */
const OTHER_REGION =
  /^\s*\[(?:부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)\]|\((?:부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)\s/;
/** Programs the company already applied to or receives; they are left out to avoid duplicate support. */
const ALREADY_HELD = [/특허.{0,10}(?:출원|등록).{0,10}바우처/, /SaaS\s*개발\s*환경\s*지원/i];

const NOT_FUNDING_NOTE = "지원금이 아닌 안내·서비스";
const STALE_NOTE = "게시 3개월 지남 · 접수 종료 여부 확인";
const UNDATED_NOTE = "게시일·마감일 미확인 · 접수 여부 확인";

export type SupportItem = {
  record: Intelligence;
  fit: Fit;
  field: SupportField;
  reasons: string[];
  notes: string[];
  /** Whole days from today (KST) to the deadline, or null when the deadline is unverified. */
  daysLeft: number | null;
};

const matchText = (r: Intelligence) =>
  `${r.title} ${r.eligibility ?? ""} ${r.summary.slice(0, 1500)}`;

/** Some portals cut titles off with "..."; the page text still carries the rest. */
function fullTitle(r: Intelligence) {
  if (!r.title.endsWith("...")) return r.title;
  const head = r.title.slice(0, -3);
  const at = r.summary.indexOf(head);
  return at < 0 ? r.title : r.summary.slice(at, at + head.length + 12);
}

export function assessSupport(r: Intelligence, now: number): SupportItem | null {
  const text = matchText(r);
  if (
    ALREADY_HELD.some((p) => p.test(r.title)) ||
    /모집 및 입주 현황/.test(r.title)
  )
    return null;
  const high = HIGH.filter(([, p]) => p.test(text)).map(([label]) => label);
  const mid = MID.filter(([, p]) => p.test(text)).map(([label]) => label);
  if (!high.length && !mid.length && !relevantOpportunity(r)) return null;
  const notes: string[] = [];
  let fit: Fit = high.length ? "high" : mid.length ? "mid" : "low";
  if (OTHER_INDUSTRY.test(r.title)) {
    fit = "low";
    notes.push("제조·타 업종 중심 공고");
  }
  if (OTHER_REGION.test(r.title)) {
    fit = "low";
    notes.push("지역 제한 가능 · 소재지 요건 확인");
  }
  if (NOT_FUNDING.test(fullTitle(r))) {
    fit = "low";
    notes.push(NOT_FUNDING_NOTE);
  }
  if (/수요\s*(?:기업|처)/.test(r.title))
    notes.push("수요기업 모집 · 당사가 신청 대상인지 확인");
  if (!r.deadline && !/상시/.test(r.title)) {
    if (!r.publishedAt) notes.push(UNDATED_NOTE);
    else if (now - Date.parse(r.publishedAt) > STALE_AFTER)
      notes.push(STALE_NOTE);
  }
  const field: SupportField = FINANCE.test(r.title)
    ? "finance"
    : SECURITY.test(text.slice(0, 600))
      ? "security"
      : STARTUP.test(r.title)
        ? "startup"
        : "other";
  const day = r.deadline?.slice(0, 10);
  const daysLeft = day
    ? Math.round(
        (Date.parse(day + "T00:00:00Z") -
          Date.parse(koreanDayKey(now) + "T00:00:00Z")) /
          86400000,
      )
    : null;
  return {
    record: r,
    fit,
    field,
    reasons: [...high, ...mid].slice(0, 3),
    notes,
    daysLeft: daysLeft !== null && Number.isNaN(daysLeft) ? null : daysLeft,
  };
}

export type SupportReport = {
  createdAt: number;
  eligible: SupportItem[];
  fresh: SupportItem[];
  closing: SupportItem[];
  top: SupportItem[];
};

const byPriority = (a: SupportItem, b: SupportItem) =>
  fitOrder[a.fit] - fitOrder[b.fit] ||
  (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999) ||
  a.record.title.localeCompare(b.record.title, "ko");

export function buildSupportReport(
  records: Intelligence[],
  now: number,
): SupportReport {
  const eligible = uniqueOpportunityRecords(
    records.filter(
      (r) =>
        r.category === "opportunity" &&
        r.country === "KR" &&
        !isDomesticExhibition(r) &&
        opportunityStatus(r, now) !== "closed",
    ),
  )
    .map((r) => assessSupport(r, now))
    .filter((x): x is SupportItem => x !== null)
    .sort(byPriority);
  // Only a verified publication time counts as "new"; undated notices stay in section 1.
  const fresh = eligible.filter((x) => {
    const at = x.record.publishedAt ? Date.parse(x.record.publishedAt) : NaN;
    return (
      at <= now &&
      now - at <= 48 * 3600000 &&
      !x.notes.includes(NOT_FUNDING_NOTE)
    );
  });
  const closing = eligible
    .filter((x) => x.daysLeft !== null && x.daysLeft >= 0 && x.daysLeft <= 3)
    .sort((a, b) => a.daysLeft! - b.daysLeft! || byPriority(a, b));
  // TOP 3 ranks suitability first and only takes notices that can be shown to be current.
  const score = (x: SupportItem) =>
    (x.fit === "high" ? 100 : 50) +
    (x.field === "security" ? 30 : 0) +
    (/패키지|바우처|수수료|R&D|기술개발|지원\s*사업/.test(x.record.title) ? 15 : 0) +
    x.reasons.length * 5 +
    (x.daysLeft !== null ? 10 : 0);
  const top = eligible
    .filter(
      (x) =>
        x.fit !== "low" &&
        !x.notes.includes(STALE_NOTE) &&
        !x.notes.includes(UNDATED_NOTE) &&
        (x.daysLeft === null || x.daysLeft >= 1),
    )
    .sort((a, b) => score(b) - score(a) || byPriority(a, b))
    .slice(0, 3);
  return { createdAt: now, eligible, fresh, closing, top };
}

const deadlineText = (x: SupportItem) =>
  x.daysLeft === null
    ? "마감일 미확인"
    : `${x.record.deadline!.slice(0, 10)} (${x.daysLeft === 0 ? "오늘" : "D-" + x.daysLeft})`;

const entry = (x: SupportItem) =>
  [
    `#### ${x.record.title} — ${x.record.agency}`,
    `- **지원 대상**: ${x.record.eligibility?.slice(0, 160) || "공고 원문 확인 필요"}`,
    `- **지원 금액**: ${x.record.budget || "공고 원문 확인 필요"}`,
    `- **신청 마감**: ${deadlineText(x)}`,
    `- **적합 이유**: ${x.reasons.join(", ") || "지원 분야 확인 필요"}${x.notes.length ? " · " + x.notes.join(" · ") : ""}`,
    `- **적합도**: ${fitNames[x.fit]}`,
    `- **공고 링크**: ${x.record.url}`,
    "",
  ].join("\n");

export function supportMarkdown(report: SupportReport) {
  const day = koreanDayKey(report.createdAt);
  const out = [
    "# 신영이노베이션 정부 지원 사업 탐색 보고서",
    `**검색 기준일**: ${day}`,
    "**작성**: TRUST RADAR 자동 집계 (수집된 공고 기준)",
    "",
    "## 1. 당사가 현재 지원 가능한 정부 지원 사업 리스트",
    "",
  ];
  for (const field of Object.keys(fieldNames) as SupportField[]) {
    const items = report.eligible.filter((x) => x.field === field);
    if (!items.length) continue;
    out.push(`### ${fieldNames[field]} 분야`, "", ...items.map(entry));
  }
  if (!report.eligible.length) out.push("해당 사항 없음", "");
  out.push("## 2. 48시간 내 새롭게 올라온 정부 지원 사업", "");
  out.push(
    ...(report.fresh.length
      ? report.fresh.map(entry)
      : ["현재 48시간 내 당사 적합 신규 공고가 확인되지 않습니다.", ""]),
  );
  out.push("## 3. 마감이 72시간 내외인 정부 지원 사업", "");
  out.push(
    ...(report.closing.length
      ? report.closing.map(entry)
      : ["현재 72시간 내 마감 예정 적합 사업이 없습니다.", ""]),
  );
  out.push("## 4. 추천 지원 사업 TOP 3", "");
  out.push(
    ...(report.top.length
      ? report.top.map((x, i) => `**${i + 1}순위**\n\n${entry(x)}`)
      : ["추천할 만한 공고가 없습니다.", ""]),
  );
  out.push(
    "---",
    "수집된 공고를 자동 분류한 결과입니다. 지원 자격, 마감일, 금액은 반드시 공고 원문에서 확인하세요.",
    "",
  );
  return out.join("\n");
}

export function supportKakaoText(report: SupportReport) {
  const day = koreanDayKey(report.createdAt).replaceAll("-", ".");
  const short = (x: SupportItem) =>
    x.record.title.length > 48
      ? x.record.title.slice(0, 47) + "…"
      : x.record.title;
  const md = (x: SupportItem) =>
    x.daysLeft === null ? "미확인" : x.record.deadline!.slice(5, 10);
  return [
    `[정부지원사업] ${day}`,
    "",
    `📋 지원 가능 ${report.eligible.length}건 · 48시간 신규 ${report.fresh.length}건 · 72시간 마감 ${report.closing.length}건`,
    "",
    `🆕 48시간 신규 [${report.fresh.length}건]`,
    ...report.fresh.slice(0, 5).map((x) => `• ${short(x)} (마감 ${md(x)})`),
    "",
    `⏰ 마감 임박 [${report.closing.length}건]`,
    ...report.closing
      .slice(0, 5)
      .map((x) => `🔴 ${short(x)} (${x.daysLeft === 0 ? "오늘" : "D-" + x.daysLeft})`),
    "",
    "⭐ 추천 TOP 3",
    ...report.top.map((x, i) => `${i + 1}. ${short(x)} (마감 ${md(x)})`),
    "",
    "상세는 TRUST RADAR > 사업 기회 > 우리 회사 추천",
  ].join("\n");
}
