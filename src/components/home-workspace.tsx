"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import type { Workspace } from "@/lib/domain";
import { formatDate } from "@/lib/domain";
import {
  domesticSecurityNews,
  opportunityStatus,
  relevantOpportunity,
  uniqueOpportunityRecords,
} from "@/lib/intelligence-index";
import { opportunityEvents, koreanDayKey } from "@/lib/opportunity-calendar";
import { isDomesticExhibition } from "@/lib/exhibitions";
import { useLocale } from "./context";

export function HomeWorkspace({
  state,
  onSelect,
  now,
}: {
  state: Workspace;
  onSelect: (id: string) => void;
  now: number;
  onShowAll?: () => void;
}) {
  const { t, lang } = useLocale();
  const [statDetail, setStatDetail] = useState<number | null>(null);
  const today = koreanDayKey(now);
  const programs = uniqueOpportunityRecords(
    state.records.filter(relevantOpportunity),
  );
  const open = programs
    .filter(
      (r) => !isDomesticExhibition(r) && opportunityStatus(r, now) === "open",
    )
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!));
  const daysUntil = (day: string) =>
    Math.round(
      (Date.parse(day + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) /
        86400000,
    );
  const due = open.filter((r) => daysUntil(r.deadline!.slice(0, 10)) <= 7);
  // Programs first collected in the last 7 days and still open.
  const fresh = open
    .filter((r) => now - Date.parse(r.collectedAt) < 7 * 86400000)
    .sort((a, b) => b.collectedAt.localeCompare(a.collectedAt));
  const report = [...state.reports]
    .filter((r) => r.topic !== "marketing" && r.topic !== "growth")
    .sort((a, b) =>
      (b.date ?? b.createdAt).localeCompare(a.date ?? a.createdAt),
    )[0];
  const companyName = new Map(state.companies.map((c) => [c.id, c.name]));
  const competitorNews = state.records
    .filter(
      (r) =>
        r.companyId &&
        r.topic !== "unverified-company-candidate" &&
        (r.publishedAt ?? r.collectedAt) <= new Date(now).toISOString(),
    )
    .sort((a, b) =>
      (b.publishedAt ?? b.collectedAt).localeCompare(
        a.publishedAt ?? a.collectedAt,
      ),
    )
    .slice(0, 5);
  // Saved programs that are still alive, nearest deadline first.
  const savedPrograms = programs
    .filter((r) => r.saved && opportunityStatus(r, now) !== "closed")
    .sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"))
    .slice(0, 5);
  const collectorStale =
    !!state.lastSchedulerAt &&
    now - Date.parse(state.lastSchedulerAt) > 3 * 3600000;
  const events = opportunityEvents(programs)
    .filter(
      (e) =>
        e.date >= today &&
        daysUntil(e.date) <= 28 &&
        (!e.time || Date.parse(`${e.date}T${e.time}:00+09:00`) >= now),
    )
    .slice(0, 6);
  const news = state.records
    .filter(domesticSecurityNews)
    .sort((a, b) =>
      (b.publishedAt ?? b.collectedAt).localeCompare(
        a.publishedAt ?? a.collectedAt,
      ),
    )
    .slice(0, 5);
  const stats = [
    {
      label: t("모집 중인 사업", "Open programs"),
      value: open.length,
      note: t("마감일이 확인된 공고", "With a verified deadline"),
      href: "/opportunities",
      items: open,
    },
    {
      label: t("7일 내 마감", "Due within 7 days"),
      value: due.length,
      note: t("서두를 공고", "Act first"),
      href: "/opportunities",
      items: due,
    },
    {
      label: t("새로 올라온 공고", "New this week"),
      value: fresh.length,
      note: t("최근 7일 안에 수집", "Collected in the last 7 days"),
      href: "/opportunities",
      items: fresh,
    },
  ];
  const detail = statDetail === null ? null : stats[statDetail];
  return (
    <section className="briefing-dashboard">
      <div className="briefing-date">
        <time>
          {new Intl.DateTimeFormat(lang === "ko" ? "ko-KR" : "en-US", {
            dateStyle: "full",
            timeZone: "Asia/Seoul",
          }).format(new Date(now))}
        </time>
      </div>
      {collectorStale && (
        <p className="briefing-warning" role="status">
          {t(
            "수집기가 3시간 넘게 응답하지 않았습니다. 최신 자료가 아닐 수 있습니다. 설정에서 수집 상태를 확인하세요.",
            "The collector has not reported for over 3 hours. Data may be stale. Check collection status in Settings.",
          )}{" "}
          <Link href="/sources">{t("수집 소스 확인", "Check sources")}</Link>
        </p>
      )}
      <div className="briefing-stats briefing-stats-three">
        {stats.map((s, index) => (
          <button
            key={s.label}
            aria-expanded={statDetail === index}
            aria-controls="dashboard-stat-detail"
            onClick={() => setStatDetail(statDetail === index ? null : index)}
          >
            <span>{s.label}</span>
            <strong>{s.value}</strong>
            <small>{s.note}</small>
          </button>
        ))}
      </div>
      {detail && (
        <section
          id="dashboard-stat-detail"
          className="dashboard-stat-detail"
          aria-label={detail.label}
        >
          <header>
            <div>
              <h2>
                {detail.label} <span>{detail.value}</span>
              </h2>
              <p>
                {t(
                  "지원 자격과 제출 요건은 원문에서 확인하세요.",
                  "Confirm eligibility and requirements in the source.",
                )}
              </p>
            </div>
            <button onClick={() => setStatDetail(null)}>
              {t("닫기", "Close")}
            </button>
          </header>
          <div className="briefing-programs">
            {detail.items.map((record) => (
              <button
                key={record.id}
                className="briefing-program-row"
                onClick={() => onSelect(record.id)}
              >
                <span className="briefing-due">
                  <strong>
                    {record.deadline
                      ? daysUntil(record.deadline.slice(0, 10)) === 0
                        ? t("오늘", "Today")
                        : `D−${daysUntil(record.deadline.slice(0, 10))}`
                      : t("신규", "New")}
                  </strong>
                  <time>{formatDate(record.deadline, lang)}</time>
                </span>
                <span className="briefing-program-name">
                  <strong>{record.title}</strong>
                  <small>{record.agency}</small>
                </span>
                <ArrowUpRight size={16} />
              </button>
            ))}
            {!detail.items.length && (
              <p className="inline-empty">
                {t("해당하는 공고가 없습니다.", "No matching opportunities.")}
              </p>
            )}
          </div>
          <Link className="briefing-more" href={detail.href}>
            {t("전체 화면에서 보기", "Open full view")}
            <ArrowUpRight size={13} />
          </Link>
        </section>
      )}
      <div className="briefing-columns">
        <div className="briefing-main">
          <section className="briefing-section">
            <header>
              <div>
                <h2>{t("먼저 확인할 모집", "Applications to review")}</h2>
                <p>
                  {t(
                    "가까운 기한부터 검토합니다",
                    "Ordered by application deadline",
                  )}
                </p>
              </div>
              <Link href="/opportunities">
                {t("전체 보기", "View all")}
                <ArrowUpRight size={14} />
              </Link>
            </header>
            <div className="briefing-programs">
              {open.slice(0, 5).map((r) => {
                const d = daysUntil(r.deadline!.slice(0, 10));
                return (
                  <button
                    className="briefing-program-row"
                    key={r.id}
                    onClick={() => onSelect(r.id)}
                  >
                    <span className={`briefing-due ${d <= 3 ? "urgent" : ""}`}>
                      <strong>{d === 0 ? t("오늘", "Today") : `D−${d}`}</strong>
                      <time>{formatDate(r.deadline, lang)}</time>
                    </span>
                    <span className="briefing-program-name">
                      <strong>{r.title}</strong>
                      <small>{r.agency}</small>
                    </span>
                    <ArrowUpRight size={16} />
                  </button>
                );
              })}
            </div>
            {!open.length && (
              <p className="inline-empty">
                {t(
                  "마감일이 확인된 모집이 없습니다. 기간 미확인 공고는 사업 기회에서 확인하세요.",
                  "No verified upcoming deadlines. Review undated programs in Opportunities.",
                )}
              </p>
            )}
          </section>
          {savedPrograms.length > 0 && (
            <section className="briefing-section">
              <header>
                <div>
                  <h2>{t("관심 공고", "Saved programs")}</h2>
                  <p>
                    {t(
                      "별표로 저장한 공고의 마감을 놓치지 않게 모았습니다",
                      "Deadlines of the programs you starred",
                    )}
                  </p>
                </div>
                <Link href="/watchlist">
                  {t("전체 보기", "View all")}
                  <ArrowUpRight size={14} />
                </Link>
              </header>
              <div className="briefing-programs">
                {savedPrograms.map((r) => {
                  const d = r.deadline
                    ? daysUntil(r.deadline.slice(0, 10))
                    : null;
                  return (
                    <button
                      className="briefing-program-row"
                      key={r.id}
                      onClick={() => onSelect(r.id)}
                    >
                      <span
                        className={`briefing-due ${d !== null && d <= 3 ? "urgent" : ""}`}
                      >
                        <strong>
                          {d === null
                            ? t("확인", "Check")
                            : d === 0
                              ? t("오늘", "Today")
                              : `D−${d}`}
                        </strong>
                        <time>{formatDate(r.deadline, lang)}</time>
                      </span>
                      <span className="briefing-program-name">
                        <strong>{r.title}</strong>
                        <small>{r.agency}</small>
                      </span>
                      <ArrowUpRight size={16} />
                    </button>
                  );
                })}
              </div>
            </section>
          )}
          <section className="briefing-section">
            <header>
              <div>
                <h2>{t("최신 분석 보고서", "Latest analysis report")}</h2>
                <p>
                  {report
                    ? report.status === "reviewed"
                      ? t("검토를 마친 분석", "Reviewed analysis")
                      : t("자동 집계 초안", "Automatic evidence draft")
                    : ""}
                </p>
              </div>
              <Link href="/reports">
                {t("전체 보기", "View all")}
                <ArrowUpRight size={14} />
              </Link>
            </header>
            {report ? (
              <Link className="briefing-report" href="/reports">
                <strong>{report.title}</strong>
                <small>
                  {formatDate(report.date ?? report.createdAt, lang)}
                  {report.version ? ` · v${report.version}` : ""}
                </small>
              </Link>
            ) : (
              <p className="inline-empty">
                {t("아직 보고서가 없습니다.", "No reports yet.")}
              </p>
            )}
          </section>
          <section className="briefing-section">
            <header>
              <div>
                <h2>{t("경쟁사 최근 동향", "Recent competitor updates")}</h2>
                <p>
                  {t(
                    "추적 중인 기업의 새 자료·기사",
                    "New documents and articles from tracked companies",
                  )}
                </p>
              </div>
              <Link href="/competitors">
                {t("전체 보기", "View all")}
                <ArrowUpRight size={14} />
              </Link>
            </header>
            {competitorNews.map((r) => (
              <button
                className="briefing-news-row"
                key={r.id}
                onClick={() => onSelect(r.id)}
              >
                <span>
                  <strong>{r.title}</strong>
                  <small>{companyName.get(r.companyId!) ?? r.agency}</small>
                </span>
                <time>{formatDate(r.publishedAt ?? r.collectedAt, lang)}</time>
              </button>
            ))}
            {!competitorNews.length && (
              <p className="inline-empty">
                {t("새 동향이 없습니다.", "No new updates.")}
              </p>
            )}
          </section>
          <section className="briefing-section">
            <header>
              <div>
                <h2>{t("국내 보안 뉴스", "Korean security news")}</h2>
              </div>
              <Link href="/news">
                {t("전체 보기", "View all")}
                <ArrowUpRight size={14} />
              </Link>
            </header>
            {news.map((r) => (
              <button
                className="briefing-news-row"
                key={r.id}
                onClick={() => onSelect(r.id)}
              >
                <span>
                  <strong>{r.title}</strong>
                  <small>{r.agency}</small>
                </span>
                <time>{formatDate(r.publishedAt, lang)}</time>
              </button>
            ))}
            {!news.length && (
              <p className="inline-empty">
                {t(
                  "표시할 국내 보안 기사가 없습니다.",
                  "No Korean security news.",
                )}
              </p>
            )}
          </section>
        </div>
        <aside className="briefing-aside">
          <section className="briefing-section">
            <header>
              <div>
                <h2>{t("앞으로 4주", "Next four weeks")}</h2>
                <p>
                  {t(
                    "마감·행사·예정 심사",
                    "Deadlines, events & planned reviews",
                  )}
                </p>
              </div>
              <CalendarDays size={17} />
            </header>
            <div className="briefing-agenda">
              {events.map((e) => (
                <button
                  className="briefing-deadline-row"
                  key={e.id}
                  onClick={() => onSelect(e.recordId)}
                >
                  <time dateTime={e.date}>
                    <strong>{Number(e.date.slice(-2))}</strong>
                    <span>
                      {new Intl.DateTimeFormat(
                        lang === "ko" ? "ko-KR" : "en-US",
                        { month: "short", timeZone: "Asia/Seoul" },
                      ).format(new Date(e.date + "T00:00:00+09:00"))}
                    </span>
                  </time>
                  <span>
                    <small>
                      {e.label}
                      {e.certainty === "tentative"
                        ? t(" · 예정", " · Tentative")
                        : ""}
                      {e.time ? ` · ${e.time}` : ""}
                    </small>
                    <strong>{e.record.title}</strong>
                  </span>
                </button>
              ))}
            </div>
            {!events.length && (
              <p className="inline-empty">
                {t("확인된 일정이 없습니다.", "No verified dates.")}
              </p>
            )}
            <Link className="briefing-more" href="/opportunities">
              {t("달력으로 보기", "Open calendar")}
              <ArrowUpRight size={13} />
            </Link>
          </section>
        </aside>
      </div>
    </section>
  );
}
