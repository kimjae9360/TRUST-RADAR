/**
 * Weekly zero-trust market report (from the zerotrust-daily-report skill): five fixed sections built
 * from collected records. This repository and site are public, so the implications use only
 * qualitative product facts: no internal figures, proposals or roadmap.
 */
import type { Intelligence, Workspace } from "./domain";
import { koreanDayKey } from "./opportunity-calendar";
import type { Block } from "./docx";

const DOMESTIC_VENDORS =
  /이니텍|모니터랩|펜타시큐리티|파이오링크|안랩|AhnLab|라온시큐어|SK\s*쉴더스|SGA|휴네시온|틸론|엑소스피어|프라이빗\s*테크놀로지|지니언스|Genians/i;
const LAUNCH = /출시|선보|론칭|공개|공급(?!망)|launch|announc|introduc|unveil|releas/i;
const AGENCIES: [string, RegExp][] = [
  ["금융위원회", /금융위(?:원회)?|FSC/],
  ["KISA", /KISA|한국인터넷진흥원/],
  ["금융보안원", /금융보안원|금보원|\bFSI\b/],
  ["국가정보원", /국가정보원|국정원|\bNIS\b/],
];
const FINANCE =
  /(?:KB|신한|하나|우리|NH|농협|기업|산업|수협|카카오|케이|토스)[^\s]{0,6}(?:은행|카드|증권|생명|뱅크)|국민은행|국민카드|삼성(?:카드|증권|생명)|현대카드|롯데카드|미래에셋|키움증권|교보생명|한화생명|저축은행|금융권|은행권|카드사|증권사/;
const SECURITY = /제로\s*트러스트|zero.?trust|ZTNA|N2SF|SASE|보안|인증|망\s*분리|망\s*완화|접근\s*제어|FDS|이상\s*거래/i;
const ADOPT = /도입|구축|적용|PoC|실증|선정|협력|계약|전환/i;
const POLICY = /지침|가이드|정책|제도|고시|개정|규정|로드맵|시범|의무|대책|기준|평가|인증|제로\s*트러스트|N2SF/i;
const ADVISORY = /취약점|랜섬|주의보|보안\s*업데이트|해킹|유출|장애|outage|incident|CVE-/i;
const GLOBAL_TOPIC =
  /zero.?trust|ZTNA|SASE|\bSSE\b|identity|passkey|MFA|payment (?:fraud|security)|network access/i;

export type WeeklyItem = {
  title: string;
  who: string;
  date: string;
  summary: string;
  url: string;
  id: string;
};
export type WeeklyReport = {
  from: string;
  to: string;
  vendors: WeeklyItem[];
  policy: WeeklyItem[];
  finance: WeeklyItem[];
  global: WeeklyItem[];
  implications: { heading: string; lines: string[] }[];
  /** Sections that had nothing in 7 days and were widened to 14. */
  widened: string[];
};

const at = (r: Intelligence) => r.publishedAt ?? r.collectedAt;
const clip = (s: string, n: number) => {
  const clean = s.replace(/\s+/g, " ").trim();
  return clean.length > n ? clean.slice(0, n - 1) + "…" : clean;
};
const normalized = (title: string) =>
  title
    .replace(/\s*[-|]\s*[^-|]{2,20}$/, "")
    .replace(/[^가-힣a-z0-9]/gi, "")
    .toLowerCase()
    .slice(0, 28);

export function buildWeeklyReport(state: Workspace, now: number): WeeklyReport {
  const company = new Map(state.companies.map((c) => [c.id, c.name]));
  const widened: string[] = [];
  const seen = new Set<string>();
  const pick = (
    name: string,
    max: number,
    match: (r: Intelligence) => boolean,
    who: (r: Intelligence) => string,
    onePerCompanyDay = false,
  ) => {
    const within = (days: number) =>
      state.records.filter((r) => {
        const time = Date.parse(at(r));
        return time <= now && now - time <= days * 86400000 && match(r);
      });
    let found = within(7);
    if (!found.length) {
      found = within(14);
      if (found.length) widened.push(name);
    }
    const items: WeeklyItem[] = [];
    for (const r of found.sort((a, b) => at(b).localeCompare(at(a)))) {
      const key = normalized(r.title);
      // Several outlets report one announcement on the same day; keep one of them.
      const story = onePerCompanyDay ? `${who(r)}|${at(r).slice(0, 10)}` : key;
      if (seen.has(key) || seen.has(r.url) || seen.has(story)) continue;
      seen.add(story);
      seen.add(key);
      seen.add(r.url);
      items.push({
        id: r.id,
        title: r.title,
        who: who(r),
        date: at(r).slice(0, 10),
        summary: clip(r.summary === r.title ? "" : r.summary, 160),
        url: r.url,
      });
      if (items.length === max) break;
    }
    return items;
  };
  const name = (r: Intelligence) => (r.companyId && company.get(r.companyId)) || r.agency;
  const agency = (r: Intelligence) =>
    AGENCIES.find(([, p]) => p.test(`${r.agency} ${r.title}`))?.[0];

  // Order matters: adoption news is picked first so it is not repeated under vendors.
  const finance = pick(
    "국내 금융사",
    6,
    (r) =>
      r.country === "KR" &&
      FINANCE.test(r.title) &&
      SECURITY.test(r.title) &&
      ADOPT.test(r.title) &&
      !/유출|해킹\s*피해|랜섬|사고/.test(r.title),
    (r) => FINANCE.exec(r.title)?.[0] ?? r.agency,
    true,
  );
  const policy = pick(
    "정책",
    4,
    (r) =>
      r.country === "KR" &&
      ["policy", "news", "technology"].includes(r.category) &&
      !!agency(r) &&
      POLICY.test(r.title) &&
      !ADVISORY.test(r.title),
    (r) => agency(r)!,
  );
  const vendors = pick(
    "경쟁사",
    6,
    (r) =>
      !!r.companyId &&
      r.topic !== "unverified-company-candidate" &&
      DOMESTIC_VENDORS.test(name(r)) &&
      LAUNCH.test(r.title) &&
      SECURITY.test(`${r.title} ${r.summary.slice(0, 300)}`),
    name,
    true,
  );
  const global = pick(
    "해외",
    5,
    (r) => r.country !== "KR" && GLOBAL_TOPIC.test(r.title) && !/장애|outage|incident/i.test(r.title),
    name,
  );
  const from = koreanDayKey(now - 7 * 86400000);
  return {
    from,
    to: koreanDayKey(now),
    vendors,
    policy,
    finance,
    global,
    widened,
    implications: implications({ vendors, policy, finance, global }),
  };
}

/** Rule-based review prompts. They point to what to check, not to conclusions. */
export function implications(s: {
  vendors: WeeklyItem[];
  policy: WeeklyItem[];
  finance: WeeklyItem[];
  global: WeeklyItem[];
}) {
  const text = (items: WeeklyItem[]) => items.map((i) => i.title).join(" ");
  const everything = text([...s.vendors, ...s.policy, ...s.finance, ...s.global]);
  const out: { heading: string; lines: string[] }[] = [];

  const vendors = [...new Set(s.vendors.map((i) => i.who))];
  out.push({
    heading: "경쟁사 동향",
    lines: vendors.length
      ? [
          `${vendors.slice(0, 5).join(", ")}의 발표를 확인했습니다.`,
          "비교할 항목: 다중 신호 교차 검증의 신호 종류, 인증 이후 재확인 방식, 기존 시스템 수정 필요 여부, 정책 변경 방식.",
        ]
      : ["이번 기간에 수집된 국내 경쟁사 제품 발표가 없습니다."],
  });

  const mapping: [RegExp, string][] = [
    [/제로\s*트러스트|zero.?trust/i, "제로트러스트 지침·사업: Trust Gateway의 앱 단위 접근 제어와 인증 이후 매 순간 확인 기능을 대응 항목으로 정리합니다."],
    [/N2SF|망\s*분리|망\s*완화/i, "망 분리 완화·N2SF: 접속 관문과 정책 기반 접근 제어가 어느 요구에 해당하는지 확인합니다."],
    [/MFA|인증|passkey/i, "인증 강화: Trust Auth의 기기·생체 기반 다중 인증 적용 범위를 점검합니다."],
    [/FDS|이상\s*거래|부정\s*(?:거래|결제)|payment/i, "결제 이상거래: Trust Gateway(FPS)는 위험 알림과 권고를 제공하며 판단은 고객사 시스템이 한다는 점을 기준으로 검토합니다."],
  ];
  const policyLines = mapping.filter(([p]) => p.test(everything)).map(([, line]) => line);
  out.push({
    heading: "정책·시장 변화",
    lines: policyLines.length ? policyLines : ["이번 기간 제목에서 당사 기능과 바로 연결되는 주제를 찾지 못했습니다."],
  });

  const finance = [...new Set(s.finance.map((i) => i.who))];
  out.push({
    heading: "단기 액션",
    lines: [
      finance.length
        ? `${finance.slice(0, 3).join(", ")} 관련 도입 소식의 범위(대상 업무, 공급사)를 확인해 영업 대상에 반영합니다.`
        : "금융권 도입 사례가 없어, 아직 도입 전인 금융사 유형을 영업 대상으로 점검합니다.",
      s.policy.length
        ? `${s.policy[0].who} 발표 원문을 읽고 제안서의 규제 대응 항목을 갱신합니다.`
        : "4대 기관(금융위·KISA·금융보안원·국정원)의 최근 발표를 직접 확인합니다.",
    ],
  });
  return out;
}

export const weeklySections = [
  ["vendors", "제로트러스트 관련 경쟁사 제품 출시 소식"],
  ["policy", "주요 기관 정책·지침 동향"],
  ["finance", "국내 금융사 보안 제품 적용 소식"],
  ["global", "해외 보안 및 제로트러스트 동향"],
] as const;

const dots = (day: string) => day.replaceAll("-", ".");
const EMPTY = "해당 기간 내 신규 소식 없음";

export function weeklyBlocks(report: WeeklyReport): Block[] {
  const out: Block[] = [
    { type: "title", text: "제로트러스트 보안 시장 동향 주간 리포트" },
    { type: "text", text: "신영이노베이션 경쟁사·시장 분석" },
    { type: "text", text: `기간: ${dots(report.from)} ~ ${dots(report.to)}` },
  ];
  weeklySections.forEach(([key, title], index) => {
    out.push({ type: "heading1", text: `${index + 1}. ${title}` });
    const items = report[key];
    if (!items.length) out.push({ type: "text", text: EMPTY });
    items.forEach((item, i) => {
      out.push({ type: "heading2", text: `(${i + 1}) ${item.who} — ${item.title} (${item.date})` });
      if (item.summary) out.push({ type: "text", text: item.summary });
      out.push({ type: "link", label: "출처 원문", url: item.url });
    });
  });
  out.push({ type: "heading1", text: "5. 시사점 요약" });
  for (const part of report.implications) {
    out.push({ type: "heading2", text: part.heading });
    for (const line of part.lines) out.push({ type: "text", text: "• " + line });
  }
  out.push({
    type: "note",
    text: "수집된 제목·요약을 자동 분류한 초안입니다. 해외 기사는 원문 언어 그대로입니다. 외부 공유 전에 원문을 확인하세요.",
  });
  return out;
}

export function weeklyKakaoText(report: WeeklyReport) {
  const line = (i: WeeklyItem) => `• ${i.who}: ${clip(i.title, 44)}`;
  const block = (label: string, items: WeeklyItem[], n: number) => [
    label,
    ...(items.length ? items.slice(0, n).map(line) : ["• " + EMPTY]),
    "",
  ];
  return [
    `[ZT 보안동향] ${dots(report.to)}`,
    "",
    `💡 경쟁사 ${report.vendors.length} · 정책 ${report.policy.length} · 금융권 ${report.finance.length} · 해외 ${report.global.length}건`,
    "",
    ...block("🏢 경쟁사 동향", report.vendors, 3),
    ...block("🏛 정책/지침", report.policy, 3),
    ...block("🏦 국내 금융사", report.finance, 3),
    ...block("🌐 해외 동향", report.global, 3),
    "📌 시사점",
    ...(report.implications.at(-1)?.lines ?? []).map((l) => "• " + l),
  ].join("\n");
}
