export type Category =
  | "opportunity"
  | "competitor"
  | "investment"
  | "policy"
  | "technology"
  | "news";
export type Role = "admin" | "analyst" | "viewer";
export type OpportunitySchedule = {
  date: string;
  time?: string;
  kind: "deadline" | "application-open" | "event" | "result";
  label: string;
  certainty: "confirmed" | "tentative";
  sourceUrl: string;
};
export type Version = {
  hash: string;
  title: string;
  summary: string;
  observedAt: string;
  snapshot?: Incoming;
};
export type NewsPreview = {
  url: string;
  image?: string;
  text?: string;
};
export type Intelligence = {
  id: string;
  title: string;
  url: string;
  summary: string;
  sourceId: string;
  category: Category;
  country: string;
  agency: string;
  publishedAt: string | null;
  deadline: string | null;
  collectedAt: string;
  lastSeenAt: string;
  hash: string;
  versions: Version[];
  saved: boolean;
  stage: "inbox" | "review" | "pursuing" | "submitted" | "closed";
  owner: string;
  participation: "unknown" | "solo" | "consortium";
  /** Our own choice on an open notice. Never published to public visitors. */
  decision?: "applied" | "skipped" | "none";
  notes: string;
  budget?: string;
  eligibility?: string;
  companyId?: string;
  documents?: { title: string; url: string }[];
  topic?: string;
  sourceIds?: string[];
  schedule?: OpportunitySchedule[];
  exhibition?: { startDate: string; endDate: string; venue: string };
  preview?: NewsPreview;
  checklist?: { id: string; label: string; done: boolean }[];
};
export type Incoming = Pick<
  Intelligence,
  | "title"
  | "url"
  | "summary"
  | "sourceId"
  | "category"
  | "country"
  | "agency"
  | "publishedAt"
  | "deadline"
> &
  Partial<
    Pick<
      Intelligence,
      | "budget"
      | "eligibility"
      | "companyId"
      | "documents"
      | "topic"
      | "schedule"
      | "exhibition"
    >
  >;
export type Source = {
  id: string;
  name: string;
  country: string;
  url: string;
  kind: "api" | "rss" | "website";
  connector:
    | "grants"
    | "nist"
    | "cisa"
    | "kisa-notice"
    | "bizinfo"
    | "company-rss"
    | "company-page"
    | "discovery-rss"
    | "news-rss"
    | "ibk"
    | "opportunity-board"
    | "company-profile"
    | "exhibition"
    | "company-news"
    | "none";
  auth: string;
  scope: string;
  intervalMinutes: number;
  termsUrl: string;
  policy: string;
  enabled: boolean;
  lastAttempt: string | null;
  lastSuccess: string | null;
  error: string | null;
  etag?: string;
  modified?: string;
  lastPublishedAt?: string;
  configured?: boolean;
  feedUrl?: string;
  companyId?: string;
  companyName?: string;
};
export type Company = {
  id: string;
  name: string;
  country: string;
  url: string;
  watching: boolean;
  verified: boolean;
  pages?: string[];
};
export type CollectionLog = {
  id: string;
  sourceId: string;
  startedAt: string;
  finishedAt: string;
  status: "success" | "error";
  added: number;
  changed: number;
  error: string | null;
};
export type Document = {
  id: string;
  name: string;
  hash: string;
  size: number;
  kind: string;
  classification: string;
  visibility: "team" | "private";
  ownerId: string;
  createdAt: string;
  text: string;
  storagePath: string;
  version: number;
  companyId?: string;
  extractionStatus?: "pending" | "complete" | "failed" | "unsupported";
  originUrl?: string;
  publisher?: string;
  sourceGroup?: "company" | "institution";
  originObservedAt?: string;
  extractionError?: string;
  extractionAttempts?: number;
  retryAt?: string;
  slides?: { number: number; title: string; body: string }[];
  previewDocumentId?: string;
};
export type Workspace = {
  certificationPlans?: import("./certifications").CertificationPlan[];
  syncKeyHash?: string;
  managementInvites?: { nonce: string; expires: number; kind: string }[];
  publishedAt?: string;
  irDecks?: import("./decks").IRDeck[];
  irAiRuns?: {
    id: string;
    actor: string;
    deckId: string;
    at: string;
    status: "pending" | "complete" | "failed";
  }[];
  productEvidence?: {
    companyId: string;
    feature: string;
    product: string;
    value: string;
    source: string;
    status: "confirmed" | "planned" | "unknown";
    checkedAt: string;
  }[];
  records: Intelligence[];
  sources: Source[];
  companies: Company[];
  logs: CollectionLog[];
  documents: Document[];
  reports: {
    id: string;
    title: string;
    createdAt: string;
    body: string;
    recordIds: string[];
    kind?: "daily" | "manual";
    topic?: "intelligence" | "marketing" | "growth";
    executionNotes?: string;
    executionNotesUpdatedAt?: string;
    date?: string;
    status?: "draft" | "reviewed";
    version?: number;
  }[];
  notifications: {
    id: string;
    title: string;
    createdAt: string;
    read: boolean;
    recordId?: string;
  }[];
  audit: { id: string; action: string; actor: string; at: string }[];
  settings: {
    deadlineDays: number;
    businessProfile?: {
      name: string;
      startedAt: string;
      region: string;
      officeSupport: string;
      certificates: string;
      investmentStage: string;
    };
  };
  lastSchedulerAt?: string;
  revision: number;
};
export function emptyState(): Workspace {
  return {
    records: [],
    sources: [],
    companies: [],
    logs: [],
    documents: [],
    reports: [],
    notifications: [],
    audit: [],
    settings: { deadlineDays: 7 },
    revision: 0,
  };
}
export function canonicalize(value: string) {
  const u = new URL(value);
  if (u.hostname === "www.seoulfintechlab.kr")
    u.hostname = "seoulfintechlab.kr";
  if (
    u.hostname === "fintech.or.kr" &&
    u.pathname === "/web/board/boardContentsView.do"
  )
    u.searchParams.delete("menu_id");
  u.hash = "";
  for (const key of [...u.searchParams.keys()])
    if (/^utm_|^(fbclid|gclid)$/i.test(key)) u.searchParams.delete(key);
  u.searchParams.sort();
  if (u.pathname !== "/") u.pathname = u.pathname.replace(/\/+$/, "");
  return u.toString();
}
const terms: Record<string, RegExp> = {
  "Zero Trust": /zero[ -]?trust|제로\s?트러스트/i,
  ZTNA: /\bztna\b/i,
  "Device Trust": /device[ -]?trust|디바이스\s?신뢰/i,
  IAM: /\b(?:iam|icam|identity|passwordless)\b|인증|접근\s?제어/i,
  "SASE / SSE": /\b(?:sase|sse)\b/i,
  "AI Agent Security": /ai\s?agent|에이전트\s?보안/i,
};
export function matchTerms(text: string) {
  return Object.entries(terms)
    .filter(([, re]) => re.test(text))
    .map(([name]) => name);
}
export function relevantRecord(record: Intelligence) {
  if (record.saved || record.stage !== "inbox") return true;
  if (record.sourceId === "netskope-blog" && /^Blog$/i.test(record.title))
    return false;
  if (record.sourceId !== "grants") return true;
  return (
    record.topic === "zero-trust-query" ||
    /cyber|zero.?trust|SBIR|STTR|Build to Scale|accelerator|small business|제로트러스트|보안/i.test(
      record.title,
    )
  );
}
export function safePublicUrl(value: string) {
  try {
    const u = new URL(value);
    return (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      !u.hostname.includes(":") &&
      !/^\[|^\d|localhost|\.local$|\.internal$|^metadata\./i.test(u.hostname) &&
      u.hostname.includes(".")
    );
  } catch {
    return false;
  }
}
export function validateFile(
  name: string,
  bytes: Buffer,
  maxBytes = 10 * 1024 * 1024,
) {
  if (bytes.length > maxBytes || !bytes.length)
    throw new Error(
      `파일은 ${maxBytes / 1024 / 1024}MB 이하이며 비어 있지 않아야 합니다.`,
    );
  const ext = name.split(".").pop()?.toLowerCase();
  if (["txt", "md", "csv"].includes(ext ?? "")) {
    if (bytes.includes(0)) throw new Error("텍스트 파일 형식이 아닙니다.");
    return "text";
  }
  if (ext === "pdf" && bytes.subarray(0, 5).toString() === "%PDF-")
    return "pdf";
  if (
    ["docx", "pptx", "hwpx"].includes(ext ?? "") &&
    bytes.subarray(0, 4).equals(Buffer.from([80, 75, 3, 4]))
  )
    return ext!;
  if (
    ext === "hwp" &&
    bytes
      .subarray(0, 8)
      .equals(Buffer.from([208, 207, 17, 224, 161, 177, 26, 225]))
  )
    return "hwp";
  throw new Error("지원하지 않거나 파일 확장자와 내용이 일치하지 않습니다.");
}
export function formatDate(value: string | null, locale = "ko") {
  if (!value) return locale === "ko" ? "미제공" : "Not provided";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString(locale === "ko" ? "ko-KR" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        timeZone: "Asia/Seoul",
      });
}
