import {
  canonicalize,
  safePublicUrl,
  type Company,
  type Intelligence,
  type Workspace,
} from "./domain";
import {
  financialProgramPattern,
  namedStartupSupport,
} from "./program-directory";
import { isDomesticExhibition } from "./exhibitions";

export const aliases: Record<string, string[]> = {
  genians: ["지니언스", "genian"],
  pribit: ["프라이빗테크놀로지", "프리빗"],
  sga솔루션즈: ["sga solutions", "sga솔루션"],
  안랩: ["ahnlab"],
  엠엘소프트: ["mlsoft", "티게이트"],
  소프트캠프: ["softcamp"],
  모니터랩: ["monitorapp"],
  피앤피시큐어: ["pnpsecure", "pnp secure"],
  휴네시온: ["hunesion"],
  zscaler: ["지스케일러"],
  cloudflare: ["클라우드플레어"],
  netskope: ["넷스코프", "넷스코페"],
  okta: ["옥타"],
  "beyond-identity": ["beyond identity"],
  "microsoft-entra": ["microsoft entra", "엔트라"],
  "palo-alto-networks": ["palo alto", "팔로알토"],
  cisco: ["시스코"],
  "check-point": ["check point", "체크포인트"],
  fortinet: ["포티넷"],
  akamai: ["아카마이"],
  appgate: ["앱게이트"],
  twingate: ["트윈게이트"],
};
function mentions(text: string, name: string) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`, "i").test(text);
}
export function relatedCompanies(record: Intelligence, companies: Company[]) {
  let host = "";
  try {
    host = new URL(record.url).hostname.replace(/^www\./, "");
  } catch {}
  const text = `${record.title} ${record.agency}`;
  return companies.filter((c) => {
    const official = new URL(c.url).hostname.replace(/^www\./, "");
    // Microsoft is a broad vendor: its entire domain cannot imply the Entra product.
    return (
      record.companyId === c.id ||
      (c.id !== "microsoft-entra" &&
        (host === official || host.endsWith("." + official))) ||
      [c.name, ...(aliases[c.id] ?? [])].some((n) => mentions(text, n))
    );
  });
}
export const documentKinds = [
  ["all", "전체", "All"],
  ["company", "회사소개서", "Company profile"],
  ["ir", "IR·실적 발표", "IR & earnings"],
  ["product", "제품소개서", "Product brochure"],
  ["datasheet", "데이터시트", "Datasheet"],
  ["whitepaper", "백서·기술 문서", "White paper"],
  ["analyst", "증권사 리포트", "Analyst report"],
  ["application", "공고·신청서", "Application"],
  ["other", "기타 자료", "Other"],
] as const;
export type DocumentKind = Exclude<(typeof documentKinds)[number][0], "all">;
export type PublicDocument = {
  documentId?: string;
  extractionStatus?: string;
  downloadUrl?: string;
  sourceGroup?: "company" | "institution";
  textAvailable?: boolean;
  url: string;
  title: string;
  rawTitle: string;
  kind: DocumentKind;
  companyId?: string;
  publisher: string;
  year: string | null;
  publishedAt: string | null;
  collectedAt: string;
  sourceUrl: string;
  recordId: string;
  format: string;
};
export function documentKind(
  title: string,
  url: string,
  record?: Intelligence,
): DocumentKind {
  const s = title + " " + url;
  if (/\.mp4|webcast|listen to|영상/i.test(s)) return "other";
  if (/EUJUN|HANTU|YUANTA|SHIN.?YOUNG|K-TCB|IRA_GENIANS|증권|리포트/i.test(s))
    return "analyst";
  if (
    /company.?profile|회사.?소개|corporate.?profile|Genians_Brif|Sales%20Kit.*Genians\.pdf|Sales Kit.*Genians\.pdf/i.test(
      s,
    )
  )
    return "company";
  if (
    /(?:^|[\s_/-])ir[ _-]?(?:deck|document|book)(?=$|[\s_./-])|investor|earnings|presentation|quarter|실적.?발표|(?:^|\/)ir\.pdf/i.test(
      s,
    )
  )
    return "ir";
  if (/data.?sheet|data-sheets|데이터시트/i.test(s)) return "datasheet";
  if (
    /white.?paper|백서|NIST|SP[ _-]?800|reference.architecture|technical/i.test(
      s,
    )
  )
    return "whitepaper";
  if (/brochure|제품.?소개|solution.?brief/i.test(s)) return "product";
  if (
    record?.category === "opportunity" ||
    /신청서|공고문|사업계획서|제출서식/.test(s)
  )
    return "application";
  return "other";
}
function readableTitle(
  raw: string,
  url: string,
  publisher: string,
  kind: DocumentKind,
) {
  let value = raw;
  try {
    value = decodeURIComponent(value);
  } catch {}
  if (
    /^(PDF(?:\s*다운로드)?|Download URL|Data[ _-]?sheet|다운로드|제품 소개서)$/i.test(
      value.trim(),
    )
  ) {
    let path = new URL(url).pathname.split("/").pop() ?? "";
    try {
      path = decodeURIComponent(path);
    } catch {}
    value = path.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[-_]/g, " ");
    if (value.length < 5 || /^[a-f0-9-]{25,}$/i.test(value))
      value = `${publisher} ${kind === "datasheet" ? "제품 데이터시트" : "자료"}`;
  }
  if (/202\d_Genians_IR_Book_KR/i.test(value))
    return `Genians ${value.match(/202\d/)?.[0]} IR Book (한국어)`;
  const report = value.match(
    /^(\d{4})(\d{2})(\d{2})_(EUJUN|HANTU|YUANTA|SHIN.?YOUNG|IRA)/i,
  );
  if (report) {
    const names: Record<string, string> = {
      EUJUN: "유진투자증권",
      HANTU: "한국투자증권",
      YUANTA: "유안타증권",
      SHINYOUNG: "신영증권",
      IRA: "IR 자료",
    };
    return `${publisher} ${names[report[4].toUpperCase()] ?? report[4]} 리포트 (${report[1]}.${report[2]}.${report[3]})`;
  }
  return value
    .replace(/\.(pdf|docx?|pptx?|hwpx?)$/i, "")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}
export function publicDocumentIndex(
  state: Pick<Workspace, "records" | "companies"> &
    Partial<Pick<Workspace, "documents">>,
): PublicDocument[] {
  const docs = new Map<string, PublicDocument>();
  for (const r of state.records) {
    for (const d of r.documents ?? []) {
      if (
        !safePublicUrl(d.url) ||
        /\.mp[34](?:[?#]|$)|webcast|listen to|annual meeting.*mp4/i.test(
          d.url + " " + d.title,
        )
      )
        continue;
      const url = canonicalize(d.url);
      const companyId =
        r.companyId ?? relatedCompanies(r, state.companies)[0]?.id;
      const publisher =
        state.companies.find((c) => c.id === companyId)?.name ?? r.agency;
      const kind = documentKind(d.title, url, r);
      const next: PublicDocument = {
        url,
        title: readableTitle(d.title, url, publisher, kind),
        rawTitle: d.title,
        kind,
        companyId,
        publisher,
        year:
          (d.title + " " + url).match(
            /(?:^|[^\d])(20[12]\d)(?:[^\d]|\d{4}(?:[^\d]|$))/,
          )?.[1] ?? null,
        publishedAt: null,
        collectedAt: r.collectedAt,
        sourceUrl: r.url,
        recordId: r.id,
        format: /\.pdf(?:[?#]|$)|\/static-files\//i.test(url)
          ? "PDF"
          : /\.hwpx?(?:[?#]|$)/i.test(url)
            ? "HWP"
            : /\.pptx?(?:[?#]|$)/i.test(url)
              ? "PPT"
              : "WEB",
      };
      const prev = docs.get(url);
      if (!prev || d.title.length > prev.rawTitle.length) docs.set(url, next);
    }
  }
  for (const d of [...(state.documents ?? [])].sort(
    (a, b) => b.createdAt.localeCompare(a.createdAt) || b.version - a.version,
  )) {
    if (!d.originUrl || !safePublicUrl(d.originUrl)) continue;
    const url = canonicalize(d.originUrl);
    // A landing page may be the source of several distinct attachments.
    const key = /\.(pdf|hwpx?|pptx?|docx?)(?:[?#]|$)|\/static-files\//i.test(
      url,
    )
      ? url
      : `${url}::${d.name}`;
    const prev = docs.get(key);
    if (prev?.downloadUrl) continue;
    const publisher =
      state.companies.find((c) => c.id === d.companyId)?.name ??
      d.publisher ??
      "공개 자료";
    const kindMap: Record<string, DocumentKind> = {
      "Company Profile": "company",
      "IR Deck": "ir",
      "Product Brochure": "product",
      Datasheet: "datasheet",
      "White Paper": "whitepaper",
      Application: "application",
    };
    const kind = kindMap[d.classification] ?? documentKind(d.name, url);
    docs.set(key, {
      ...prev,
      url,
      title: prev?.title ?? readableTitle(d.name, url, publisher, kind),
      rawTitle: d.name,
      kind,
      companyId: d.companyId,
      publisher,
      year: prev?.year ?? d.name.match(/20[12]\d/)?.[0] ?? null,
      publishedAt: null,
      collectedAt: d.originObservedAt ?? d.createdAt,
      sourceUrl: prev?.sourceUrl ?? url,
      recordId: prev?.recordId ?? d.id,
      format: d.kind.toUpperCase(),
      downloadUrl: `/api/documents?id=${d.id}&inline=1`,
      sourceGroup: d.sourceGroup,
      textAvailable: Boolean(d.text),
      documentId: d.id,
      extractionStatus: d.extractionStatus,
    });
  }
  return [...docs.values()].sort(
    (a, b) =>
      (b.year ?? "").localeCompare(a.year ?? "") ||
      b.collectedAt.localeCompare(a.collectedAt) ||
      a.title.localeCompare(b.title),
  );
}
export const opportunityKinds = [
  ["all", "전체", "All"],
  ["exhibition", "박람회·행사", "Exhibitions & events"],
  ["fintech", "핀테크·금융", "Fintech"],
  ["security", "보안·R&D", "Security & R&D"],
  ["office", "입주·육성", "Incubation"],
  ["investment", "투자·사업화", "Funding"],
  ["procurement", "조달·실증", "Procurement & pilots"],
  ["general", "기타 지원", "Other support"],
] as const;
export function opportunityKind(r: Intelligence) {
  if (isDomesticExhibition(r)) return "exhibition";
  const s = r.title + " " + r.summary.slice(0, 1200);
  if (/핀테크|fintech|금융|금융위|레그테크|regtech|FIN.?NECT/i.test(s))
    return "fintech";
  if (/입주|창공|보육|인큐베|incubat|사무공간|공유.?오피스|accelerat/i.test(s))
    return "office";
  if (/입찰|조달|발주|실증|PoC|testbed|테스트베드|procurement/i.test(s))
    return "procurement";
  if (/보안|정보보호|zero.?trust|cyber|R&D|기술개발|연구개발/i.test(s))
    return "security";
  if (/투자|사업화|TIPS|창업패키지|자금|funding|venture/i.test(s))
    return "investment";
  return "general";
}
export function opportunityStatus(
  r: Intelligence,
  now: number,
): "open" | "closed" | "unknown" {
  if (
    /^\s*(?:\[[^\]]*\]\s*)*(?:모집\s*마감|접수\s*종료|모집\s*종료)|\((?:모집\s*)?마감\)|선정.?결과/.test(
      r.title,
    )
  )
    return "closed";
  if (!r.deadline) {
    const year = r.title.match(/\b(20\d{2})\s*년?/)?.[1];
    const until = r.title.match(/(?:~|～)\s*(\d{1,2})[./월]\s*(\d{1,2})/);
    if (year && until) {
      const day = `${year}-${until[1].padStart(2, "0")}-${until[2].padStart(2, "0")}`;
      const parsed = new Date(day + "T00:00:00Z");
      if (
        !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().startsWith(day) &&
        Date.parse(day + "T23:59:59+09:00") < now
      )
        return "closed";
    }
  }
  if (!r.deadline) return "unknown";
  const deadline = /^\d{4}-\d{2}-\d{2}$/.test(r.deadline)
    ? Date.parse(
        r.deadline +
          "T" +
          (r.schedule?.find(
            (s) =>
              s.kind === "deadline" &&
              s.date === r.deadline &&
              s.certainty === "confirmed",
          )?.time ?? "23:59:59") +
          "+09:00",
      )
    : Date.parse(r.deadline);
  return Number.isNaN(deadline)
    ? "unknown"
    : deadline < now
      ? "closed"
      : "open";
}
export function domesticSecurityNews(r: Intelligence) {
  return (
    r.country === "KR" &&
    /[가-힣]/.test(r.title) &&
    (r.category === "news" ||
      r.sourceIds?.some(
        (id) => id === "news-korea" || id === "incident-korea",
      )) &&
    /보안|정보보호|해킹|랜섬웨어|유출|제로트러스트|인증|접근.?제어|취약점|침해|사이버|cyber|security|breach|ransomware|zero.?trust|ZTNA/i.test(
      r.title + " " + r.summary,
    )
  );
}
// The same notice posted by two agencies differs only in brackets and the written period.
function sameNotice(title: string) {
  const key = title
    .replace(/\(\s*['’]?\s*[~～∼].*$/, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
  return key.length >= 25 ? "title:" + key : null;
}
/** Announcements and articles about a tracked company; profile and product pages are not news. */
export function competitorNews(r: Intelligence) {
  return (
    r.category !== "opportunity" &&
    (r.category === "competitor" || Boolean(r.companyId)) &&
    ![
      "company-profile",
      "registered-public-document",
      "unverified-company-candidate",
    ].includes(r.topic ?? "") &&
    Boolean(r.publishedAt || r.sourceId === "manual-research")
  );
}
export function uniqueOpportunityRecords(records: Intelligence[]) {
  const groups = new Map<string, Intelligence>();
  const weight = (r: Intelligence) =>
    (r.saved ? 10000 : 0) +
    (r.stage !== "inbox" ? 5000 : 0) +
    (r.sourceId === "manual-research" ||
    r.sourceIds?.includes("manual-research")
      ? 1000
      : 0) +
    (r.deadline ? 500 : 0) +
    (r.schedule?.length ?? 0) * 20 +
    (r.documents?.length ?? 0) * 5 +
    r.summary.length / 1000;
  for (const r of records) {
    const kdb = r.title.match(
      /KDB\s*Next\s*ONE\s*(부산|광주|대구|전북|서울)?\s*(\d+)\s*기/i,
    );
    const key = kdb
      ? `kdb:${kdb[1] ?? "서울"}:${kdb[2]}:${/선정.?결과|합격/.test(r.title) ? "result" : "application"}`
      : sameNotice(r.title) ?? canonicalize(r.url);
    const previous = groups.get(key);
    if (!previous || weight(r) > weight(previous)) groups.set(key, r);
  }
  return [...groups.values()];
}
/** A region tag at the start, or a program named after a region in brackets. */
export const otherRegionPattern =
  /^\s*\[(?:부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)\]|\((?:부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)\s/;
/** Security programs are our own field; regional ones and trainee or contest calls are left out. */
const securityProgram = (title: string) =>
  /정보보호|정보보안|사이버\s*(?:보안|안전|위협)|보안\s*(?:제품|인증|솔루션|산업|기술)|제로\s*트러스트/.test(title) &&
  !otherRegionPattern.test(title) &&
  !/교육생|아카데미|채용|인턴|공모전|경진대회/.test(title);
export function relevantOpportunity(r: Intelligence) {
  if (
    /모집 및 입주 현황/.test(r.title) ||
    /바이오\s*의료기기.*해외\s*진출/.test(r.title)
  )
    return false;
  return (
    r.category === "opportunity" &&
    r.country === "KR" &&
    (/제로\s*트러스트|zero[ -]?trust|\bZTNA\b|\bN2SF\b|\bICAM\b|핀테크|fintech|디지털\s*금융|금융\s*보안|보안\s*인증.*금융|레그테크|regtech/i.test(
      r.title + " " + (r.eligibility ?? "") + " " + r.summary.slice(0, 3000),
    ) ||
      financialProgramPattern.test(r.title + " " + r.summary.slice(0, 3000)) ||
      namedStartupSupport(r.title) ||
      securityProgram(r.title) ||
      isDomesticExhibition(r))
  );
}
type Profile = Workspace["settings"]["businessProfile"];
/** A regional intake named without brackets, like "부산 6기". 경기 is left out: it also means the economy. */
const otherRegionIntake =
  /(?:부산|대구|인천|광주|대전|울산|세종|강원|충북|충남|전북|전남|경북|경남|제주)\s*(?:\d+\s*기|입주|지역|센터|캠퍼스)/;
/** The longest business-age limit a notice states, in years; null when it states none. */
function statedAgeLimit(r: Intelligence) {
  const text = `${r.title} ${r.eligibility ?? ""} ${r.summary}`;
  const years = [
    ...text.matchAll(/(?:창업|설립|업력|개업)[^\d]{0,12}(\d{1,2})\s*년\s*(?:이내|이하|미만)/g),
    ...text.matchAll(/(\d{1,2})\s*년\s*(?:이내|이하|미만)[^.\n\d]{0,8}(?:창업|스타트업|법인|중소기업)/g),
  ].map((m) => Number(m[1]));
  if (years.length) return Math.max(...years);
  if (/예비\s*창업\s*(?:패키지|자)/.test(r.title) && !/기\s*창업|창업\s*기업/.test(r.title)) return 0;
  return /초기\s*창업\s*패키지/.test(r.title) ? 3 : null;
}
function overAge(limit: number, r: Intelligence, startedAt: string, now: number) {
  const end = new Date(startedAt + "T00:00:00+09:00");
  end.setFullYear(end.getFullYear() + limit);
  return (r.publishedAt ? Date.parse(r.publishedAt) : now) > end.getTime();
}
/**
 * What the company profile alone can settle: business age and a notice for another region.
 * It never says "you can apply"; the other conditions are only in the notice itself.
 */
export function fitVerdict(r: Intelligence, profile: Profile, now: number) {
  if (!profile || isDomesticExhibition(r)) return null;
  const limit = statedAgeLimit(r);
  if (limit !== null && overAge(limit, r, profile.startedAt, now)) return "age" as const;
  const elsewhere = otherRegionPattern.test(r.title) || otherRegionIntake.test(r.title);
  if (profile.region.startsWith("서울") && elsewhere) return "region" as const;
  return limit === null ? ("check" as const) : ("match" as const);
}
export const fitNames = {
  age: ["업력 안 맞음", "Too old to apply"],
  region: ["다른 지역 대상", "Other region"],
  check: ["자격 확인 필요", "Check eligibility"],
  match: ["업력 조건 맞음", "Age limit met"],
} as const;
export function applicationReview(
  r: Intelligence,
  profile: Profile,
  now: number,
) {
  const notes: string[] = [];
  const text = r.title + " " + (r.eligibility ?? "") + " " + r.summary;
  if (!profile) return ["회사 정보 등록 후 업력·소재지·중복수혜 확인"];
  const limit = statedAgeLimit(r);
  if (limit !== null)
    notes.push(
      !overAge(limit, r, profile.startedAt, now)
        ? `${limit}년 이내 업력 조건 · 공고 기준일 재확인`
        : limit
          ? `${limit}년 업력 기준 초과 가능 · 기준일 확인`
          : "예비창업자 대상 · 이미 설립한 법인은 해당 여부 확인",
    );
  if (profile.officeSupport && /입주|사무공간|오피스|큐브/.test(text))
    notes.push("기존 입주 지원과 중복수혜 제한 확인");
  if (/수요(?:처|기업)|이용신청 기업|테스트베드 참여기업/.test(text))
    notes.push("보안 공급기업이 직접 신청하는 사업인지 확인");
  if (!profile.certificates) notes.push("중소기업·벤처기업 확인서 요건 확인");
  if (!notes.length) notes.push("지원자격·소재지·제외업종 원문 확인");
  return notes;
}
