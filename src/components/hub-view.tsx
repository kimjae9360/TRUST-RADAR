"use client";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { navigation } from "@/lib/navigation";
import { useLocale } from "./context";
export const researchViews = [
  "investment",
  "policy",
  "technology",
  "institutions",
  "global",
];
export const manageViews = [
  "watchlist",
  "pipeline",
  "notifications",
  "sources",
  "settings",
];
const descriptions: Record<string, [string, string]> = {
  investment: [
    "투자·육성 프로그램과 기업 IR 자료",
    "Funding programs and company IR",
  ],
  policy: [
    "국내외 정책, 규제와 보안 표준",
    "Policies, regulations and standards",
  ],
  technology: [
    "기술 문서, 연구 및 특허 관련 자료",
    "Technical documents and research",
  ],
  institutions: [
    "정책·지원·연구기관과 관련 공고",
    "Institutions and related programs",
  ],
  global: [
    "해외 기업·정책·사업 정보",
    "International companies and opportunities",
  ],
  watchlist: ["저장한 정보와 검토할 자료", "Saved intelligence and evidence"],
  pipeline: [
    "담당자, 제출 준비와 진행 상태",
    "Owners, applications and stages",
  ],
  reports: ["저장된 자료로 작성한 보고서", "Evidence reports and exports"],
  notifications: [
    "신규 수집, 변경과 마감 알림",
    "Collection, change and deadline alerts",
  ],
  sources: [
    "실제 연결, 마지막 수집과 오류",
    "Connections, collection runs and errors",
  ],
  settings: [
    "접근 권한, 저장소와 알림 설정",
    "Access, storage and reminder settings",
  ],
};
export function HubView({ view }: { view: string }) {
  const { t } = useLocale();
  return (
    <div className="hub-grid">
      {(view === "research" ? researchViews : manageViews).map((id) => {
        const n = navigation.find((n) => n.id === id)!;
        return (
          <Link key={id} href={`/${id}`} className="hub-card">
            <n.icon size={21} />
            <h2>{t(n.ko, n.en)}</h2>
            <p>{t(...descriptions[id])}</p>
            <ArrowUpRight size={16} />
          </Link>
        );
      })}
    </div>
  );
}
