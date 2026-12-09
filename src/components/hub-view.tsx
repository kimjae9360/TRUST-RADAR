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
/** Screens reachable from the settings page, grouped by what they are for. */
export const settingsSections: {
  id: string;
  ko: string;
  en: string;
  views: string[];
}[] = [
  {
    id: "collection",
    ko: "수집",
    en: "Collection",
    views: ["sources", "companies", "notifications"],
  },
  {
    id: "work",
    ko: "내 작업",
    en: "My work",
    views: ["watchlist", "certifications"],
  },
  {
    id: "environment",
    ko: "환경",
    en: "Environment",
    views: ["settings"],
  },
];
export const manageViews = settingsSections.flatMap((s) => s.views);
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
  certifications: [
    "입찰 자격·GS·보안 인증·접수·준비서류",
    "Bid eligibility, certification routes and preparation",
  ],
  watchlist: ["저장한 정보와 검토할 자료", "Saved intelligence and evidence"],
  notifications: [
    "신규 수집, 변경과 마감 알림",
    "Collection, change and deadline alerts",
  ],
  sources: [
    "실제 연결, 마지막 수집과 오류",
    "Connections, collection runs and errors",
  ],
  companies: [
    "추적할 기업과 신생 업체 후보",
    "Tracked companies and emerging candidates",
  ],
  settings: [
    "회사 조건, 접근 권한, 저장소와 알림 시점",
    "Company profile, access, storage and reminder timing",
  ],
};
export function HubView({
  view,
  mode,
  local,
  lastDataUpdate,
  heartbeat,
  sourceCount,
}: {
  view: string;
  mode?: string;
  local?: boolean;
  lastDataUpdate?: string;
  heartbeat?: boolean;
  sourceCount?: number;
}) {
  const { t, lang } = useLocale();
  const sections =
    view === "research"
      ? [{ id: "research", ko: "", en: "", views: researchViews }]
      : settingsSections;
  const access = local
    ? t("로컬 작업 환경 · 기기 내 저장", "Local workspace · stored on this device")
    : mode === "public"
      ? t("공개 열람 · 수정은 관리 PC에서", "Public reading · editing on the management PC")
      : t("승인된 사용자 전용", "Approved members only");
  return (
    <div className="hub">
      {view !== "research" && (
        <dl className="hub-status" aria-label={t("현재 상태", "Current status")}>
          <div>
            <dt>{t("접속", "Access")}</dt>
            <dd>{access}</dd>
          </div>
          <div>
            <dt>{t("자료 갱신", "Data updated")}</dt>
            <dd>
              {lastDataUpdate
                ? new Intl.DateTimeFormat(lang === "ko" ? "ko-KR" : "en-US", {
                    month: "numeric",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "Asia/Seoul",
                  }).format(new Date(lastDataUpdate))
                : t("기록 없음", "No record")}
            </dd>
          </div>
          <div>
            <dt>{t("수집기", "Collector")}</dt>
            <dd>
              {heartbeat
                ? t("PC에서 실행 중", "Running on the PC")
                : t("연결 안 됨", "Not connected")}
              {sourceCount !== undefined &&
                ` · ${sourceCount}${t("개 소스", " sources")}`}
            </dd>
          </div>
          <div>
            <dt>{t("화면 갱신", "Screen refresh")}</dt>
            <dd>{t("30초마다 자동", "Every 30 seconds")}</dd>
          </div>
        </dl>
      )}
      {sections.map((section) => (
        <section key={section.id} className="hub-section">
          {section.ko && <h2>{t(section.ko, section.en)}</h2>}
          <div className="hub-grid">
            {section.views.map((id) => {
              const n = navigation.find((n) => n.id === id)!;
              return (
                <Link key={id} href={`/${id}`} className="hub-card">
                  <n.icon size={21} />
                  <h3>{t(n.ko, n.en)}</h3>
                  <p>{t(...descriptions[id])}</p>
                  <ArrowUpRight size={16} />
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
