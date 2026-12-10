import {
  Inbox,
  BriefcaseBusiness,
  Building2,
  Landmark,
  Scale,
  FlaskConical,
  Files,
  Globe2,
  Bookmark,
  KanbanSquare,
  FileChartColumn,
  Bell,
  Database,
  Settings2,
  Newspaper,
  BookOpen,
} from "lucide-react";
export const navigation = [
  {
    id: "certifications",
    ko: "인증 가이드",
    en: "Certification guide",
    icon: Scale,
    group: 1,
  },
  { id: "decks", ko: "IR 덱", en: "IR decks", icon: Files, group: 0 },
  { id: "support", ko: "맞춤 리포트", en: "Support report", icon: BriefcaseBusiness, group: 0 },
  { id: "weekly", ko: "주간 동향", en: "Weekly trends", icon: Newspaper, group: 0 },
  { id: "research", ko: "정책·기관", en: "Research", icon: BookOpen, group: 0 },
  {
    id: "manage",
    ko: "설정",
    en: "Settings",
    icon: Settings2,
    group: 1,
  },
  { id: "overview", ko: "대시보드", en: "Dashboard", icon: Inbox, group: 0 },
  { id: "news", ko: "뉴스", en: "News", icon: Newspaper, group: 0 },
  {
    id: "opportunities",
    ko: "사업 기회",
    en: "Business opportunities",
    icon: BriefcaseBusiness,
    group: 0,
  },
  {
    id: "competitors",
    ko: "경쟁사",
    en: "Competitor intelligence",
    icon: Building2,
    group: 0,
  },
  {
    id: "investment",
    ko: "투자 · IR",
    en: "Investment & IR",
    icon: Landmark,
    group: 0,
  },
  {
    id: "policy",
    ko: "정책 · 규제",
    en: "Policy & regulation",
    icon: Scale,
    group: 0,
  },
  {
    id: "technology",
    ko: "기술 · 특허",
    en: "Technology & patents",
    icon: FlaskConical,
    group: 0,
  },
  {
    id: "documents",
    ko: "자료실",
    en: "Document library",
    icon: Files,
    group: 0,
  },
  {
    id: "institutions",
    ko: "기관 · 지원처",
    en: "Institutions",
    icon: Building2,
    group: 0,
  },
  {
    id: "global",
    ko: "해외 시장",
    en: "Global market",
    icon: Globe2,
    group: 0,
  },
  {
    id: "watchlist",
    ko: "관심 정보",
    en: "Watchlist",
    icon: Bookmark,
    group: 1,
  },
  {
    id: "pipeline",
    ko: "지원 현황",
    en: "Business pipeline",
    icon: KanbanSquare,
    group: 1,
  },
  {
    id: "reports",
    ko: "보고서",
    en: "Reports",
    icon: FileChartColumn,
    group: 1,
  },
  {
    id: "notifications",
    ko: "알림",
    en: "Notifications",
    icon: Bell,
    group: 1,
  },
  {
    id: "sources",
    ko: "수집 소스",
    en: "Data sources",
    icon: Database,
    group: 1,
  },
  { id: "settings", ko: "설정", en: "Settings", icon: Settings2, group: 1 },
  {
    id: "companies",
    ko: "기업 관리",
    en: "Company management",
    icon: Building2,
    group: 1,
  },
];
export type View = (typeof navigation)[number]["id"];
/**
 * The sidebar has five entries. Screens that belong together share one entry and
 * switch with tabs under the page title, so routes stay the same.
 */
export const sidebarGroups = [
  {
    id: "home",
    ko: "홈",
    en: "Home",
    href: "/",
    icon: Inbox,
    views: ["overview"],
  },
  {
    id: "opportunities",
    ko: "사업 기회",
    en: "Opportunities",
    href: "/opportunities",
    icon: BriefcaseBusiness,
    views: ["opportunities", "support"],
  },
  {
    id: "market",
    ko: "시장·경쟁",
    en: "Market",
    href: "/competitors",
    icon: Building2,
    views: ["competitors", "news"],
  },
  {
    id: "library",
    ko: "자료",
    en: "Library",
    href: "/documents",
    icon: BookOpen,
    views: ["documents", "reports", "weekly", "decks", "certifications"],
  },
  {
    id: "settings",
    ko: "설정",
    en: "Settings",
    href: "/manage",
    icon: Settings2,
    views: [
      "manage",
      "settings",
      "sources",
      "companies",
      "notifications",
      "watchlist",
    ],
  },
] as const;
/** Tabs shown under the page title when a sidebar entry holds several screens. */
export const sectionTabs: Record<string, [string, string, string][]> = {
  opportunities: [
    ["opportunities", "공고·달력", "Notices & calendar"],
    ["support", "맞춤 리포트", "Support report"],
  ],
  market: [
    ["competitors", "경쟁사", "Competitors"],
    ["news", "뉴스", "News"],
  ],
  library: [
    ["documents", "자료실", "Documents"],
    ["reports", "보고서", "Reports"],
    ["weekly", "주간 동향", "Weekly trends"],
    ["decks", "IR 덱", "IR decks"],
    ["certifications", "인증 가이드", "Certification guide"],
  ],
  settings: [
    ["manage", "개요", "Overview"],
    ["sources", "수집 소스", "Sources"],
    ["companies", "기업 관리", "Companies"],
    ["notifications", "알림", "Notifications"],
    ["watchlist", "관심 정보", "Saved"],
    ["settings", "환경", "Environment"],
  ],
};
export function groupOf(view: string) {
  return sidebarGroups.find((g) => (g.views as readonly string[]).includes(view));
}
export const categoryNames: Record<string, [string, string]> = {
  opportunity: ["사업 기회", "Opportunity"],
  competitor: ["경쟁사", "Competitor"],
  investment: ["투자 · IR", "Investment"],
  policy: ["정책 · 규제", "Policy"],
  technology: ["기술 · 특허", "Technology"],
  news: ["뉴스", "News"],
};
export const stageNames: Record<string, [string, string]> = {
  inbox: ["미검토", "Inbox"],
  review: ["검토 중", "Review"],
  pursuing: ["지원 준비", "Preparing"],
  submitted: ["제출 완료", "Submitted"],
  closed: ["종료", "Closed"],
};
