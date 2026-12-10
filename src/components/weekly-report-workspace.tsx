"use client";
import { useMemo } from "react";
import { ExternalLink } from "lucide-react";
import type { Workspace } from "@/lib/domain";
import { buildDocx } from "@/lib/docx";
import {
  buildWeeklyReport,
  weeklyBlocks,
  weeklyKakaoText,
  weeklySections,
} from "@/lib/weekly-report";
import { useLocale } from "./context";
import { downloadFile, ReportActions } from "./report-actions";

export function WeeklyReportWorkspace({
  state,
  now,
  onSelect,
}: {
  state: Workspace;
  now: number;
  onSelect: (id: string) => void;
}) {
  const { t } = useLocale();
  const minute = Math.floor(now / 60000) * 60000;
  const report = useMemo(() => buildWeeklyReport(state, minute), [state, minute]);
  return (
    <div className="weekly-report">
      <div className="report-head">
        <p>
          <strong>
            {report.from} ~ {report.to}
          </strong>{" "}
          {t(
            "수집된 자료를 5개 항목으로 자동 정리한 초안입니다. 외부에 보내기 전에 원문을 확인하세요.",
            "Automatic five-section draft. Check sources before sharing.",
          )}
        </p>
        <ReportActions
          downloadLabel={t("Word로 받기", "Download Word")}
          onDownload={async () =>
            downloadFile(
              `ZT_동향리포트_${report.to.replaceAll("-", "")}.docx`,
              (await buildDocx(weeklyBlocks(report))) as BlobPart,
              "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
          }
          kakao={weeklyKakaoText(report)}
        />
      </div>
      <div className="report-columns">
        {weeklySections.map(([key, title], index) => (
          <section className="report-card" key={key}>
            <header>
              <h2>
                <b>{index + 1}</b>
                {title}
              </h2>
              <span>{report[key].length}</span>
            </header>
            {report[key].length ? (
              <ul className="news-list">
                {report[key].map((item) => (
                  <li key={item.id}>
                    <button onClick={() => onSelect(item.id)}>
                      <small>
                        {item.who} · {item.date}
                      </small>
                      <strong>{item.title}</strong>
                    </button>
                    <a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`${item.title} ${t("원문", "source")}`}>
                      <ExternalLink size={15} />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="inline-empty">{t("해당 기간 내 신규 소식 없음", "No new items in this period")}</p>
            )}
          </section>
        ))}
      </div>
      <section className="report-card implications">
        <header>
          <h2>
            <b>5</b>
            {t("시사점 요약", "Implications")}
          </h2>
        </header>
        <div>
          {report.implications.map((part) => (
            <article key={part.heading}>
              <h3>{part.heading}</h3>
              <ul>
                {part.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
