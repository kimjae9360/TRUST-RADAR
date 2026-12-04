"use client";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronRight,
  FileText,
  Building2,
  Check,
  AlertCircle,
  Database,
} from "lucide-react";
import type { Workspace, Intelligence } from "@/lib/domain";
import { formatDate, matchTerms } from "@/lib/domain";
import { useLocale } from "./context";
export function OverviewDashboard({
  state,
  onSelect,
  now,
  onShowAll,
}: {
  state: Workspace;
  onSelect: (id: string) => void;
  now: number;
  onShowAll: () => void;
}) {
  const { t, lang } = useLocale();
  const today = new Date(now).toLocaleDateString("en-CA", {
    timeZone: "Asia/Seoul",
  });
  const opportunities = state.records.filter(
    (r) => r.category === "opportunity",
  );
  const latestNews = state.records
    .filter((r) => r.category === "news")
    .sort((a, b) =>
      (b.publishedAt ?? b.collectedAt).localeCompare(
        a.publishedAt ?? a.collectedAt,
      ),
    )
    .slice(0, 3);
  const open = opportunities.filter(
    (r) => r.deadline && Date.parse(r.deadline) > now,
  );
  const competitors = state.records
    .filter(
      (r) =>
        (r.companyId || r.category === "competitor") &&
        r.topic !== "unverified-company-candidate",
    )
    .sort((a, b) => b.collectedAt.localeCompare(a.collectedAt));
  const investment = state.records.filter(
    (r) =>
      r.category === "investment" ||
      (r.category === "opportunity" &&
        /투자|창공|accelerat|venture|investment|funding/i.test(
          r.title + " " + r.summary,
        )),
  );
  const connected = state.sources.filter(
    (s) => s.connector !== "none" && s.configured !== false,
  );
  const success = connected.filter((s) => s.lastSuccess && !s.error);
  const errors = state.sources.filter((s) => s.error);
  const saved = state.records.filter((r) => r.saved);
  const due = saved
    .filter(
      (r) =>
        r.deadline &&
        Date.parse(r.deadline) > now &&
        Date.parse(r.deadline) - now < 7 * 86400000,
    )
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!));
  const docs = [
    ...new Map(
      state.records
        .flatMap((r) =>
          (r.documents ?? []).map((d) => ({
            ...d,
            publisher: r.agency,
            collectedAt: r.collectedAt,
          })),
        )
        .map((d) => [d.url, d]),
    ).values(),
  ].sort((a, b) => b.collectedAt.localeCompare(a.collectedAt));
  const recent = state.records.filter(
    (r) =>
      new Date(r.versions[0].observedAt).toLocaleDateString("en-CA", {
        timeZone: "Asia/Seoul",
      }) === today,
  );
  const sorted = [...opportunities].sort((a, b) => {
    const am = matchTerms(a.title + " " + a.summary).length,
      bm = matchTerms(b.title + " " + b.summary).length;
    return (
      (b.country === "KR" ? 1 : 0) - (a.country === "KR" ? 1 : 0) ||
      (b.topic === "zero-trust-query" ? 1 : 0) -
        (a.topic === "zero-trust-query" ? 1 : 0) ||
      bm - am ||
      b.collectedAt.localeCompare(a.collectedAt)
    );
  });
  const summary = [
    {
      label: t("새로 수집한 정보", "Newly collected"),
      value: recent.length,
      suffix: t("건", ""),
      note: t("오늘 처음 확인한 자료", "First observed today"),
      href: "/#all",
    },
    {
      label: t("사업 · 입주 공고", "Business & office programs"),
      value: opportunities.length,
      suffix: t("건", ""),
      note: t(
        `마감일이 남은 공고 ${open.length}건`,
        `${open.length} with a future deadline`,
      ),
      href: "/opportunities",
    },
    {
      label: t("경쟁사 자료", "Competitor evidence"),
      value: competitors.length,
      suffix: t("건", ""),
      note: t(
        `${state.companies.filter((c) => c.watching).length}개 기업 추적 목록`,
        `${state.companies.filter((c) => c.watching).length} companies on watchlist`,
      ),
      href: "/competitors",
    },
    {
      label: t("검토 · 지원 현황", "Review & applications"),
      value: state.records.filter(
        (r) => r.stage !== "inbox" && r.stage !== "closed",
      ).length,
      suffix: t("건", ""),
      note: t(`관심 정보 ${saved.length}건`, `${saved.length} saved items`),
      href: "/pipeline",
    },
    {
      label: t("수집 소스 상태", "Source health"),
      value: `${success.length}/${connected.length}`,
      suffix: "",
      note: errors.length
        ? t(
            `확인 필요한 오류 ${errors.length}건`,
            `${errors.length} source errors`,
          )
        : t("연결 소스 정상", "Connected sources healthy"),
      href: "/sources",
    },
  ];
  return (
    <div className="overview-dashboard">
      <div className="dashboard-summary">
        {summary.map((s, i) => (
          <Link
            href={s.href}
            onClick={(e) => {
              if (i === 0) {
                e.preventDefault();
                onShowAll();
              }
            }}
            className="summary-cell"
            key={s.label}
          >
            <span>
              <i className={i === 4 && errors.length ? "amber" : ""} />
              {s.label}
            </span>
            <strong>
              {s.value}
              <small>{s.suffix}</small>
            </strong>
            <p>{s.note}</p>
          </Link>
        ))}
      </div>
      {latestNews.length > 0 && (
        <div className="dashboard-news-block">
          <Panel
            title={t("국내 · 해외 최신 뉴스", "Latest Korea & global news")}
            href="/news"
          >
            <div className="headline-grid">
              {latestNews.map((r) => (
                <button key={r.id} onClick={() => onSelect(r.id)}>
                  <strong>{r.title}</strong>
                  <small>
                    {r.agency} / {formatDate(r.publishedAt, lang)}
                  </small>
                </button>
              ))}
            </div>
          </Panel>
        </div>
      )}
      <div className="dashboard-columns">
        <div className="dashboard-column dashboard-primary">
          <Panel
            title={t("사업 · 입주 모집", "Business & office opportunities")}
            href="/opportunities"
            aside={t("국내 우선", "Korea first")}
          >
            <div className="dashboard-records">
              {sorted.slice(0, 5).map((r) => (
                <OpportunityRow key={r.id} record={r} onSelect={onSelect} />
              ))}
              {!sorted.length && (
                <Empty
                  text={t(
                    "아직 수집된 공고가 없습니다.",
                    "No opportunities collected yet.",
                  )}
                />
              )}
            </div>
            <PanelFooter
              href="/opportunities"
              text={t("공고 전체 보기", "View all opportunities")}
            />
          </Panel>
          <Panel
            title={t("투자 · 육성 프로그램", "Investment & acceleration")}
            href="/investment"
          >
            <div className="dashboard-records">
              {investment.slice(0, 3).map((r) => (
                <OpportunityRow key={r.id} record={r} onSelect={onSelect} />
              ))}
              {!investment.length && (
                <Empty
                  text={t(
                    "투자·육성 관련 자료를 수집하면 표시됩니다.",
                    "Funding and accelerator evidence will appear here.",
                  )}
                />
              )}
            </div>
          </Panel>
        </div>
        <div className="dashboard-column">
          <Panel
            title={t("수집 상태", "Collection status")}
            href="/sources"
            aside={t("소스별 확인", "By source")}
          >
            <div className="dashboard-source-list">
              {[...connected]
                .sort(
                  (a, b) => Number(Boolean(b.error)) - Number(Boolean(a.error)),
                )
                .slice(0, 6)
                .map((s) => (
                  <Link href="/sources" key={s.id}>
                    <i
                      className={`health-dot ${s.error ? "error" : s.lastSuccess ? "success" : ""}`}
                    />
                    <span>
                      <strong>{s.name}</strong>
                      <small>
                        {s.error
                          ? t("실패 · 원인 확인", "Failed · review required")
                          : s.lastSuccess
                            ? new Date(s.lastSuccess).toLocaleTimeString(
                                lang === "ko" ? "ko-KR" : "en-US",
                                {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                  hour12: false,
                                },
                              )
                            : t("수집 대기", "Pending")}
                      </small>
                    </span>
                    <small>
                      {s.intervalMinutes}
                      {t("분", "m")}
                    </small>
                  </Link>
                ))}
            </div>
            <div className="dashboard-service-line">
              <Database size={12} />
              <span>{t("화면 갱신", "UI polling")}</span>
              <strong>30{t("초", "s")}</strong>
            </div>
            <PanelFooter
              href="/sources"
              text={t(
                `미연결 소스 ${state.sources.filter((s) => s.connector === "none" || s.configured === false).length}개`,
                `${state.sources.filter((s) => s.connector === "none" || s.configured === false).length} unconnected sources`,
              )}
            />
          </Panel>
          <Panel
            title={t("마감 예정", "Upcoming deadlines")}
            href="/watchlist"
            aside={t("관심 정보 · 7일", "Saved · 7 days")}
          >
            {due.length ? (
              due.slice(0, 4).map((r) => (
                <button
                  key={r.id}
                  className="dashboard-deadline"
                  onClick={() => onSelect(r.id)}
                >
                  <span>{formatDate(r.deadline, lang)}</span>
                  <strong>{r.title}</strong>
                </button>
              ))
            ) : (
              <Empty
                text={t(
                  "7일 안에 마감하는 관심 공고가 없습니다.",
                  "No saved opportunities close in the next 7 days.",
                )}
              />
            )}
          </Panel>
        </div>
        <div className="dashboard-column">
          <Panel
            title={t("최근 경쟁사 동향", "Recent competitor activity")}
            href="/competitors"
          >
            <div className="dashboard-news">
              {competitors.slice(0, 4).map((r) => (
                <button key={r.id} onClick={() => onSelect(r.id)}>
                  <span>
                    <Building2 size={12} />
                    {r.agency}
                    <time>{formatDate(r.publishedAt, lang)}</time>
                  </span>
                  <strong>{r.title}</strong>
                  {r.versions.length > 1 && (
                    <small className="success-text">
                      {t("원문 변경 감지", "Source changed")}
                    </small>
                  )}
                </button>
              ))}
              {!competitors.length && (
                <Empty
                  text={t(
                    "경쟁사 소스를 연결하면 동향을 확인할 수 있습니다.",
                    "Connect competitor sources to see activity.",
                  )}
                />
              )}
            </div>
          </Panel>
          <Panel
            title={t("최근 공개 문서", "Latest public documents")}
            href="/documents"
          >
            <div className="dashboard-documents">
              {docs.slice(0, 3).map((d) => (
                <a
                  href={d.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  key={d.url}
                >
                  <FileText size={16} />
                  <span>
                    <strong>{d.title}</strong>
                    <small>{d.publisher}</small>
                  </span>
                  <ArrowUpRight size={12} />
                </a>
              ))}
              {!docs.length && (
                <Empty
                  text={t(
                    "수집된 문서 링크가 없습니다.",
                    "No document links collected yet.",
                  )}
                />
              )}
            </div>
            <PanelFooter
              href="/documents"
              text={t(
                `공개 원문 ${docs.length}개 · 내부 자료 ${state.documents.length}개`,
                `${docs.length} public links · ${state.documents.length} internal files`,
              )}
            />
          </Panel>
        </div>
      </div>
      <Panel
        title={t("최근 수집 기록", "Recent collection runs")}
        href="/sources"
        aside={t("실제 실행 결과", "Observed results")}
      >
        <div className="dashboard-run-list">
          {state.logs.slice(0, 6).map((l) => (
            <Link href="/sources" key={l.id}>
              <time>
                {new Date(l.finishedAt).toLocaleTimeString(
                  lang === "ko" ? "ko-KR" : "en-US",
                  { hour: "2-digit", minute: "2-digit", hour12: false },
                )}
              </time>
              {l.status === "success" ? (
                <Check size={13} className="success-text" />
              ) : (
                <AlertCircle size={13} className="error-text" />
              )}
              <strong>
                {state.sources.find((s) => s.id === l.sourceId)?.name ??
                  l.sourceId}
              </strong>
              <span>
                {l.error ??
                  t(
                    `신규 ${l.added} · 변경 ${l.changed}`,
                    `${l.added} new · ${l.changed} changed`,
                  )}
              </span>
              <ChevronRight size={12} />
            </Link>
          ))}
          {!state.logs.length && (
            <Empty
              text={t("수집 실행 기록이 없습니다.", "No collection runs yet.")}
            />
          )}
        </div>
      </Panel>
    </div>
  );
}
function Panel({
  title,
  href,
  aside,
  children,
}: {
  title: string;
  href: string;
  aside?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="dashboard-panel">
      <div className="dashboard-panel-header">
        <Link href={href}>
          <h2>{title}</h2>
          <ChevronRight size={13} />
        </Link>
        {aside && <span>{aside}</span>}
      </div>
      {children}
    </section>
  );
}
function PanelFooter({ href, text }: { href: string; text: string }) {
  return (
    <Link className="dashboard-panel-footer" href={href}>
      {text}
      <ArrowUpRight size={12} />
    </Link>
  );
}
function Empty({ text }: { text: string }) {
  return <p className="dashboard-empty">{text}</p>;
}
function OpportunityRow({
  record: r,
  onSelect,
}: {
  record: Intelligence;
  onSelect: (id: string) => void;
}) {
  const { t, lang } = useLocale();
  return (
    <button className="dashboard-opportunity" onClick={() => onSelect(r.id)}>
      <span className="dashboard-opportunity-meta">
        <span>{r.country === "KR" ? t("국내", "Korea") : r.country}</span>
        <span>{r.agency}</span>
      </span>
      <strong>{r.title}</strong>
      <span className="dashboard-opportunity-bottom">
        <span>
          {r.deadline
            ? formatDate(r.deadline, lang)
            : t("마감일 미제공", "Deadline not provided")}
        </span>
        <span>
          {r.stage === "inbox"
            ? t("미검토", "Inbox")
            : t("검토 중", "In review")}
          <ChevronRight size={11} />
        </span>
      </span>
    </button>
  );
}
