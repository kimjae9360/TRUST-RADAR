"use client";
import { useMemo, useState } from "react";
import { ArrowUpRight, ExternalLink } from "lucide-react";
import type { Workspace } from "@/lib/domain";
import { formatDate } from "@/lib/domain";
import {
  buildSupportReport,
  fieldNames,
  fitNames,
  supportKakaoText,
  supportMarkdown,
  type SupportField,
  type SupportItem,
} from "@/lib/support-report";
import { koreanDayKey } from "@/lib/opportunity-calendar";
import { periodNote } from "@/lib/stated-period";
import { useLocale } from "./context";
import { downloadFile, ReportActions } from "./report-actions";

export function SupportReportWorkspace({
  state,
  now,
  onSelect,
}: {
  state: Workspace;
  now: number;
  onSelect: (id: string) => void;
}) {
  const { t, lang } = useLocale();
  // The app clock ticks every second; the report only needs minute precision.
  const minute = Math.floor(now / 60000) * 60000;
  const report = useMemo(() => buildSupportReport(state.records, minute), [state.records, minute]);
  const [field, setField] = useState<"all" | SupportField>("all");
  const [showLow, setShowLow] = useState(false);
  const inField = report.eligible.filter((x) => field === "all" || x.field === field);
  const low = inField.filter((x) => x.fit === "low").length;
  const listed = showLow ? inField : inField.filter((x) => x.fit !== "low");

  const row = (x: SupportItem) => (
    <li key={x.record.id} className="support-row">
      <span className={`fit-badge ${x.fit}`}>
        {t("적합", "Fit")} {fitNames[x.fit]}
      </span>
      <button className="support-title" onClick={() => onSelect(x.record.id)}>
        <strong>{x.record.title}</strong>
        <small>
          {x.record.agency}
          {x.reasons.length > 0 && ` · ${x.reasons.join(", ")}`}
          {x.notes.length > 0 && ` · ${x.notes.join(" · ")}`}
        </small>
      </button>
      <span className={`support-due ${x.daysLeft !== null && x.daysLeft <= 3 ? "urgent" : ""}`}>
        {x.daysLeft === null ? (
          <small>{periodNote(x.record.summary) ?? t("마감일 확인", "Check date")}</small>
        ) : (
          <>
            <strong>{x.daysLeft === 0 ? t("오늘", "Today") : `D−${x.daysLeft}`}</strong>
            <small>{formatDate(x.record.deadline, lang)}</small>
          </>
        )}
      </span>
      <a href={x.record.url} target="_blank" rel="noopener noreferrer" aria-label={`${x.record.title} ${t("원문", "source")}`}>
        <ExternalLink size={15} />
      </a>
    </li>
  );

  const section = (title: string, items: SupportItem[], empty: string) => (
    <section className="report-card">
      <header>
        <h2>{title}</h2>
        <span>{items.length}</span>
      </header>
      {items.length ? <ul className="support-list">{items.map(row)}</ul> : <p className="inline-empty">{empty}</p>}
    </section>
  );

  return (
    <div className="support-report">
      <div className="report-head">
        <p>
          {t(
            "수집된 공고를 당사 분야 키워드로 분류합니다. 자격·금액·마감은 원문에서 확인하세요. 이미 신청·수혜 중인 지원은 제외합니다.",
            "Collected notices classified by our field keywords. Confirm eligibility, amounts and deadlines at the source.",
          )}
        </p>
        <ReportActions
          downloadLabel={t("보고서 받기 (.md)", "Download report (.md)")}
          onDownload={() =>
            downloadFile(
              `신영이노베이션_정부지원사업_${koreanDayKey(now).replaceAll("-", "")}.md`,
              supportMarkdown(report),
              "text/markdown;charset=utf-8",
            )
          }
          kakao={supportKakaoText(report)}
        />
      </div>

      <section className="top-picks" aria-label={t("추천 지원 사업 TOP 3", "Top 3")}>
        <h2>{t("추천 지원 사업 TOP 3", "Top 3 recommendations")}</h2>
        <div>
          {report.top.map((x, i) => (
            <button key={x.record.id} onClick={() => onSelect(x.record.id)}>
              <span className="rank">{i + 1}</span>
              <strong>{x.record.title}</strong>
              <small>{x.record.agency}</small>
              <em>
                {x.daysLeft === null ? t("마감일 원문 확인", "Check deadline") : `D−${x.daysLeft}`}
                <ArrowUpRight size={14} />
              </em>
            </button>
          ))}
          {!report.top.length && <p className="inline-empty">{t("추천할 공고가 없습니다.", "No recommendations.")}</p>}
        </div>
      </section>

      <div className="report-columns">
        {section(t("48시간 내 새 공고", "New in 48 hours"), report.fresh, t("48시간 내 신규 공고가 확인되지 않았습니다.", "No new notices."))}
        {section(t("72시간 내 마감", "Closing in 72 hours"), report.closing, t("72시간 내 마감 사업이 없습니다.", "Nothing closing."))}
      </div>

      <section className="report-card">
        <header>
          <h2>{t("지원 가능한 사업 전체", "All eligible programs")}</h2>
          <span>{listed.length}</span>
        </header>
        <div className="chip-row" role="group" aria-label={t("분야", "Field")}>
          {(["all", ...Object.keys(fieldNames)] as ("all" | SupportField)[]).map((id) => (
            <button key={id} type="button" aria-pressed={field === id} className={field === id ? "selected" : ""} onClick={() => setField(id)}>
              {id === "all" ? t("전체", "All") : fieldNames[id]}
              <span>{id === "all" ? report.eligible.length : report.eligible.filter((x) => x.field === id).length}</span>
            </button>
          ))}
        </div>
        {listed.length ? <ul className="support-list">{listed.map(row)}</ul> : <p className="inline-empty">{t("적합 상·중 공고가 없습니다.", "No high or medium matches.")}</p>}
        {low > 0 && (
          <button type="button" className="list-more" aria-expanded={showLow} onClick={() => setShowLow(!showLow)}>
            {showLow ? t("적합 '하' 접기", "Hide low matches") : t(`적합 '하' ${low}건 더 보기`, `Show ${low} low matches`)}
          </button>
        )}
      </section>
    </div>
  );
}
