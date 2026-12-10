"use client";
import { isValidElement, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  parseReportTopic,
  reportsForTopic,
  reportTopics,
} from "@/lib/report-topics";
import {
  FileText,
  Download,
  Printer,
  RefreshCw,
  Trash2,
  ExternalLink,
} from "lucide-react";
import type { Workspace } from "@/lib/domain";
import { formatDate, safePublicUrl } from "@/lib/domain";
import { useLocale } from "./context";
import { Button } from "./ui/button";
import { downloadText } from "./management";
function Inline({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  const token = /\[([^\]]+)\]\((?:<([^>]+)>|([^\s)]+))\)|\*\*([^*]+)\*\*/g;
  let end = 0;
  for (const m of text.matchAll(token)) {
    nodes.push(text.slice(end, m.index));
    if (m[4]) nodes.push(<strong key={m.index}>{m[4]}</strong>);
    else {
      const url = m[2] ?? m[3];
      nodes.push(
        safePublicUrl(url) ||
          /^\/api\/documents\?id=[a-f0-9-]+(?:&inline=1)?(?:#page=\d+)?$/i.test(
            url,
          ) ? (
          <a key={m.index} href={url} target="_blank" rel="noopener noreferrer">
            {m[1]}
            <ExternalLink size={10} />
          </a>
        ) : (
          m[1]
        ),
      );
    }
    end = m.index! + m[0].length;
  }
  nodes.push(text.slice(end));
  return <>{nodes}</>;
}
export function ReportBody({ body }: { body: string }) {
  const { t } = useLocale();
  const [all, setAll] = useState(false);
  const lines = body.split("\n");
  const blocks: ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const heading = line.match(/^(#{1,3})\s+(.+)/);
    if (heading) {
      const content = <Inline text={heading[2]} />;
      blocks.push(
        heading[1].length === 1 ? (
          <h2 key={i}>{content}</h2>
        ) : heading[1].length === 2 ? (
          <h3 key={i}>{content}</h3>
        ) : (
          <h4 key={i}>{content}</h4>
        ),
      );
      continue;
    }
    if (line.startsWith("|")) {
      const rows: string[][] = [];
      const key = i;
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const cells = lines[i]
          .trim()
          .replace(/^\||\|$/g, "")
          .split("|")
          .map((c) => c.trim());
        if (!cells.every((c) => /^:?-+:?$/.test(c))) rows.push(cells);
        i++;
      }
      i--;
      blocks.push(
        <div className="report-table-scroll" key={key}>
          <table>
            <thead>
              <tr>
                {rows[0]?.map((c, n) => (
                  <th key={n}>
                    <Inline text={c} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(1).map((r, n) => (
                <tr key={n}>
                  {r.map((c, k) => (
                    <td key={k}>
                      <Inline text={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }
    if (/^[-*] /.test(line)) {
      const list: string[] = [];
      const key = i;
      while (i < lines.length && /^[-*] /.test(lines[i].trim()))
        list.push(lines[i++].trim().slice(2));
      i--;
      blocks.push(
        <ul key={key}>
          {list.map((s, n) => (
            <li key={n}>
              <Inline text={s} />
            </li>
          ))}
        </ul>,
      );
      continue;
    }
    blocks.push(
      <p key={i}>
        <Inline text={line} />
      </p>,
    );
  }
  // A long report opens on its first section; the other "##" headings unfold on click.
  const starts = blocks.flatMap((b, i) => (isValidElement(b) && b.type === "h3" ? [i] : []));
  if (starts.length < 3) return <div className="report-document-body">{blocks}</div>;
  return (
    <div className="report-document-body">
      {blocks.slice(0, starts[0])}
      <button type="button" className="report-expand" onClick={() => setAll(!all)}>
        {all ? t("모두 접기", "Collapse all") : t("모두 펼치기", "Expand all")}
      </button>
      {starts.map((at, n) => (
        <details key={at} open={all || n === 0}>
          <summary>{blocks[at]}</summary>
          {blocks.slice(at + 1, starts[n + 1])}
        </details>
      ))}
    </div>
  );
}
function ExecutionNotes({
  report,
  action,
  canWrite,
}: {
  report: Workspace["reports"][number];
  action: (v: Record<string, unknown>) => void;
  canWrite: boolean;
}) {
  const { t } = useLocale();
  const [notes, setNotes] = useState(report.executionNotes ?? "");
  return (
    <section className="strategy-feedback">
      <h3>
        {t(
          "실행 결과 · 다음 검토에 반영",
          "Execution results · for the next review",
        )}
      </h3>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          action({ action: "report-note", id: report.id, notes });
        }}
      >
        <label htmlFor="strategy-notes">
          {t(
            "진행한 일, 고객 반응, 확인한 수치를 기록하세요. 미입력은 실행 여부 미확인으로 남습니다.",
            "Record actions, customer responses and measured results. Missing feedback means execution is unverified.",
          )}
        </label>
        <textarea
          id="strategy-notes"
          name="executionNotes"
          maxLength={6000}
          rows={4}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          disabled={!canWrite}
        />
        <Button
          type="submit"
          disabled={!canWrite || notes === (report.executionNotes ?? "")}
        >
          {t("실행 기록 저장", "Save results")}
        </Button>
        {!canWrite && (
          <p>
            {t(
              "실행 기록은 관리자 환경에서 작성할 수 있습니다.",
              "An authorized editor can add results.",
            )}
          </p>
        )}
      </form>
    </section>
  );
}
export function ReportsWorkspace({
  state,
  action,
  canWrite,
  canAdmin,
}: {
  state: Workspace;
  action: (v: Record<string, unknown>) => void;
  canWrite: boolean;
  canAdmin: boolean;
}) {
  const { t, lang } = useLocale();
  const params = useSearchParams();
  const topic = parseReportTopic(params.get("topic"));
  const reports = reportsForTopic(state.reports, topic);
  const report =
    reports.find((r) => r.id === params.get("report")) ?? reports[0];
  const title =
    topic === "marketing"
      ? t("마케팅 전략", "Marketing strategy")
      : topic === "growth"
        ? t("사업 성장 전략", "Business growth strategy")
        : t("동향 보고서", "Intelligence reports");
  const topicTitle = (value: string) =>
    value === "marketing"
      ? t("마케팅 전략", "Marketing strategy")
      : value === "growth"
        ? t("사업 성장 전략", "Business growth strategy")
        : t("동향 보고서", "Intelligence reports");
  const strategy = topic !== "intelligence";
  return (
    <div className="reports-workspace">
      <nav
        className="report-topic-tabs"
        aria-label={t("보고서 종류", "Report category")}
      >
        {reportTopics.map((value) => (
          <Link
            key={value}
            href={"/reports?topic=" + value}
            aria-current={topic === value ? "page" : undefined}
          >
            {topicTitle(value)}
          </Link>
        ))}
      </nav>
      <div className="reports-toolbar">
        <span>
          {strategy
            ? t(
                "매일 수집 근거 → 전략 가설 → 실행 → 결과 검토",
                "Daily evidence → hypothesis → action → results",
              )
            : t(
                "매일 오전 9시 · 국내 사업과 경쟁사 분석",
                "Daily 09:00 KST · Korean programs and company analysis",
              )}
        </span>
        {!strategy && (
          <Button
            disabled={!canWrite}
            onClick={() => action({ action: "daily-report" })}
          >
            <RefreshCw size={14} />
            {t("오늘 근거집계 초안", "Generate today’s draft")}
          </Button>
        )}
      </div>
      <div className="reports-layout">
        <aside className="report-archive">
          <h2>{title}</h2>
          {reports.map((r) => (
            <Link
              key={r.id}
              href={
                "/reports?topic=" +
                topic +
                "&report=" +
                encodeURIComponent(r.id)
              }
              className={
                r.id === report?.id ? "report-entry selected" : "report-entry"
              }
              aria-current={r.id === report?.id ? "page" : undefined}
            >
              <span>
                <FileText size={14} />
                {r.date ?? formatDate(r.createdAt, lang)}
              </span>
              <strong>{r.title}</strong>
              <small>
                v{r.version ?? 1} ·{" "}
                {r.status === "reviewed"
                  ? t("분석 보고서", "Analysis")
                  : t("집계 초안", "Evidence draft")}
              </small>
            </Link>
          ))}
        </aside>
        {report ? (
          <section className="report-reading-area">
            <div className="report-actions">
              <span>
                v{report.version ?? 1} ·{" "}
                {report.status === "reviewed"
                  ? t("분석 보고서", "Analysis")
                  : t("자동 근거집계 초안", "Automatic evidence draft")}
              </span>
              <Button
                size="sm"
                onClick={() => downloadText(report.body, `${report.title}.md`)}
              >
                <Download size={13} />
                Markdown
              </Button>
              <Button size="sm" onClick={() => window.print()}>
                <Printer size={13} />
                {t("인쇄·PDF 저장", "Print / save PDF")}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                disabled={!canWrite}
                aria-label={t("보고서 삭제", "Delete report")}
                onClick={() => {
                  if (
                    window.confirm(
                      t(
                        "이 보고서를 삭제할까요? 삭제 후 복구할 수 없습니다.",
                        "Delete this report? This cannot be undone.",
                      ),
                    )
                  )
                    action({ action: "report-delete", id: report.id });
                }}
              >
                <Trash2 size={14} />
              </Button>
            </div>
            <article className="report-paper">
              <header>
                <span>SYINNOVATION</span>
                <span>{report.date ?? report.createdAt.slice(0, 10)}</span>
              </header>
              <div className="report-cover">
                <small>{title}</small>
                <h2>{report.title}</h2>
                <p>
                  Trust Gateway ·{" "}
                  {strategy
                    ? t(
                        "확인된 근거와 전략 가설을 구분하고 실행 결과로 다음 제안을 조정합니다.",
                        "Separate evidence from hypotheses and adjust proposals using results.",
                      )
                    : t(
                        "국내 제로트러스트·핀테크 사업과 국내·해외 경쟁사",
                        "Korean zero-trust and fintech programs; Korean and global companies",
                      )}
                </p>
              </div>
              <ReportBody key={report.id} body={report.body} />
            </article>
            {strategy && (
              <ExecutionNotes
                key={
                  report.id +
                  ":" +
                  report.version +
                  ":" +
                  (report.executionNotes ?? "")
                }
                report={report}
                action={action}
                canWrite={canAdmin}
              />
            )}
          </section>
        ) : (
          <section className="empty-state">
            <FileText size={25} />
            <h3>
              {t("아직 저장된 문서가 없습니다", "No saved documents yet")}
            </h3>
            <p>
              {strategy
                ? t(
                    "일간 분석에서 검증한 자료와 이전 실행 기록을 바탕으로 전략을 작성하면 여기에 날짜별로 쌓입니다.",
                    "Strategies are archived here by date after reviewing daily evidence and execution feedback.",
                  )
                : t(
                    "오늘의 근거집계 초안을 생성할 수 있습니다.",
                    "Generate today’s evidence draft.",
                  )}
            </p>
            {!strategy && (
              <Button
                disabled={!canWrite}
                onClick={() => action({ action: "daily-report" })}
              >
                {t("오늘 초안 생성", "Generate today’s draft")}
              </Button>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
