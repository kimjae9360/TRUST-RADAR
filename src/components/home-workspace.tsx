"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, CalendarDays, Search } from "lucide-react";
import type { Workspace } from "@/lib/domain";
import { formatDate } from "@/lib/domain";
import {
  domesticSecurityNews,
  opportunityStatus,
  relevantOpportunity,
  uniqueOpportunityRecords,
} from "@/lib/intelligence-index";
import { opportunityEvents, koreanDayKey } from "@/lib/opportunity-calendar";
import { financialProgramPattern } from "@/lib/program-directory";
import { isDomesticExhibition, upcomingExhibitions } from "@/lib/exhibitions";
import { stageNames } from "@/lib/navigation";
import { useLocale } from "./context";

export function HomeWorkspace({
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
  const finance = open.filter((r) => financialProgramPattern.test(r.title));
  const work = programs
    .filter((r) => r.stage !== "inbox" && r.stage !== "closed")
    .sort((a, b) => b.collectedAt.localeCompare(a.collectedAt));
  const events = opportunityEvents(programs)
    .filter(
      (e) =>
        e.date >= today &&
        daysUntil(e.date) <= 28 &&
        (!e.time || Date.parse(`${e.date}T${e.time}:00+09:00`) >= now),
    )
    .slice(0, 6);
  const exhibitions = upcomingExhibitions(programs, today);
  const news = state.records
    .filter(domesticSecurityNews)
    .sort((a, b) =>
      (b.publishedAt ?? b.collectedAt).localeCompare(
        a.publishedAt ?? a.collectedAt,
      ),
    )
    .slice(0, 4);
  const korean = state.companies.filter((c) => c.country === "KR").length;
  const international = state.companies.length - korean;
  const stats = [
    {
      label: t("추적 기업", "Tracked companies"),
      value: state.companies.length,
      note: t(
        `국내 ${korean} · 해외 ${international}`,
        `Korea ${korean} · Global ${international}`,
      ),
      href: "/competitors",
    },
    {
      label: t("모집 기한 확인", "Verified deadlines"),
      value: open.length,
      note: t("참가 자격 확인 전", "Eligibility needs review"),
      href: "/opportunities",
    },
    {
      label: t("7일 내 마감", "Due within 7 days"),
      value: due.length,
      note: t("확인된 신청 기한 기준", "Verified application dates"),
      href: "/opportunities",
    },
    {
      label: t("금융권 모집 후보", "Financial programs"),
      value: finance.length,
      note: t("입주·보육·협업 검토", "Office, incubation & collaboration"),
      href: "/opportunities",
    },
  ];
  return (
    <section className="briefing-dashboard">
      <div className="briefing-date">
        <time>
          {new Intl.DateTimeFormat(lang === "ko" ? "ko-KR" : "en-US", {
            dateStyle: "full",
            timeZone: "Asia/Seoul",
          }).format(new Date(now))}
        </time>
        <button onClick={onShowAll}>
          <Search size={14} />
          {t("전체 정보 검색", "Search intelligence")}
        </button>
      </div>
      <div className="briefing-stats">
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
            <small>
              {t("목록 보기", "View items")} <ArrowUpRight size={12} />
            </small>
          </button>
        ))}
      </div>
      {statDetail !== null && (
        <section
          id="dashboard-stat-detail"
          className="dashboard-stat-detail"
          aria-label={stats[statDetail].label}
        >
          <header>
            <div>
              <h2>
                {stats[statDetail].label} <span>{stats[statDetail].value}</span>
              </h2>
              <p>
                {statDetail === 0
                  ? t(
                      "국내·해외 추적 기업",
                      "Tracked companies in Korea and abroad",
                    )
                  : t(
                      "지원 자격과 제출 요건은 원문에서 확인하세요.",
                      "Confirm eligibility and requirements in the source.",
                    )}
              </p>
            </div>
            <button onClick={() => setStatDetail(null)}>
              {t("닫기", "Close")}
            </button>
          </header>
          {statDetail === 0 ? (
            <div className="dashboard-company-links">
              {state.companies.map((company) => (
                <Link
                  href={`/competitors?company=${encodeURIComponent(company.id)}`}
                  key={company.id}
                >
                  <span>{company.name}</span>
                  <small>
                    {company.country === "KR"
                      ? t("국내", "Korea")
                      : t("해외", "Global")}
                  </small>
                  <ArrowUpRight size={14} />
                </Link>
              ))}
            </div>
          ) : (
            <div className="briefing-programs">
              {(statDetail === 1 ? open : statDetail === 2 ? due : finance).map(
                (record) => (
                  <button
                    key={record.id}
                    className="briefing-program-row"
                    onClick={() => onSelect(record.id)}
                  >
                    <span className="briefing-due">
                      <strong>
                        {daysUntil(record.deadline!.slice(0, 10)) === 0
                          ? t("오늘", "Today")
                          : `D−${daysUntil(record.deadline!.slice(0, 10))}`}
                      </strong>
                      <time>{formatDate(record.deadline, lang)}</time>
                    </span>
                    <span className="briefing-program-name">
                      <strong>{record.title}</strong>
                      <small>{record.agency}</small>
                    </span>
                    <ArrowUpRight size={16} />
                  </button>
                ),
              )}
              {!(statDetail === 1 ? open : statDetail === 2 ? due : finance)
                .length && (
                <p className="inline-empty">
                  {t("해당하는 공고가 없습니다.", "No matching opportunities.")}
                </p>
              )}
            </div>
          )}
          <Link className="briefing-more" href={stats[statDetail].href}>
            {t("전체 화면에서 보기", "Open full view")}
            <ArrowUpRight size={13} />
          </Link>
        </section>
      )}
      <div className="briefing-columns">
        <div className="briefing-main">
          <section
            className="briefing-section exhibition-dashboard"
            aria-label={t("국내 박람회·행사", "Domestic exhibitions & events")}
          >
            <header>
              <div>
                <h2>
                  {t("국내 박람회·행사", "Domestic exhibitions & events")}
                </h2>
                <p>
                  {t(
                    `다가오는 행사 ${exhibitions.length}건 · 핀테크·정보보안`,
                    `${exhibitions.length} upcoming · fintech & security`,
                  )}
                </p>
              </div>
              <Link href="/opportunities?kind=exhibition">
                {t("행사 달력", "Event calendar")}
                <ArrowUpRight size={14} />
              </Link>
            </header>
            {exhibitions.slice(0, 3).map((r) => (
              <button
                key={r.id}
                className="exhibition-row"
                onClick={() => onSelect(r.id)}
              >
                <time dateTime={r.exhibition!.startDate}>
                  <strong>{Number(r.exhibition!.startDate.slice(5, 7))}</strong>
                  <span>{t("월", "month")}</span>
                </time>
                <span>
                  <strong>{r.title}</strong>
                  <small>
                    {formatDate(r.exhibition!.startDate, lang)} –{" "}
                    {formatDate(r.exhibition!.endDate, lang)}
                  </small>
                  <small>{r.exhibition!.venue}</small>
                </span>
                <ArrowUpRight size={15} />
              </button>
            ))}
            {!exhibitions.length && (
              <p className="inline-empty">
                {t(
                  "공식 일정이 확인된 다음 행사가 없습니다.",
                  "No upcoming event dates verified.",
                )}
              </p>
            )}
            <p className="exhibition-caution">
              {t(
                "행사 개최일 기준입니다. 전시 참가 신청·부스비·참관 등록은 별도로 확인합니다.",
                "Event dates only. Exhibitor applications, fees and visitor registration require separate checks.",
              )}
            </p>
          </section>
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
                {t("사업 기회", "Opportunities")}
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
            <Link className="briefing-more" href="/opportunities">
              {t(
                "기간 미확인·다음 모집도 보기",
                "Review undated programs and future rounds",
              )}
              <ArrowUpRight size={13} />
            </Link>
          </section>
          <section className="briefing-section">
            <header>
              <div>
                <h2>{t("진행 중인 지원", "Active applications")}</h2>
                <p>
                  {t(
                    "검토·준비·제출 중인 사업",
                    "Reviews, submissions and outcomes",
                  )}
                </p>
              </div>
              <Link href="/pipeline">
                {t("지원 현황", "Pipeline")}
                <ArrowUpRight size={14} />
              </Link>
            </header>
            {work.slice(0, 4).map((r) => (
              <button
                className="briefing-work-row"
                onClick={() => onSelect(r.id)}
                key={r.id}
              >
                <span className={`briefing-stage ${r.stage}`}>
                  {t(...stageNames[r.stage])}
                </span>
                <span>
                  <strong>{r.title}</strong>
                  {r.notes && <small>{r.notes.split("\n").at(-1)}</small>}
                </span>
                <ArrowUpRight size={14} />
              </button>
            ))}
            {!work.length && (
              <p className="inline-empty">
                {t(
                  "현재 진행 중인 지원이 없습니다. 종료된 이력은 사업 기회에서 확인하세요.",
                  "No application activity yet.",
                )}
              </p>
            )}
          </section>
          <section className="briefing-section">
            <header>
              <div>
                <h2>{t("국내 보안 뉴스", "Korean security news")}</h2>
              </div>
              <Link href="/news">
                {t("전체 뉴스", "All news")}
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
          <section className="briefing-section">
            <header>
              <div>
                <h2>{t("경쟁사 살펴보기", "Competitor directory")}</h2>
              </div>
              <Link href="/competitors">
                <ArrowUpRight
                  aria-label={t("전체 기업", "All companies")}
                  size={15}
                />
              </Link>
            </header>
            <div
              className="briefing-company-split"
              role="img"
              aria-label={t(
                `국내 ${korean}곳, 해외 ${international}곳`,
                `Korea ${korean}, Global ${international}`,
              )}
            >
              <i
                style={{
                  width: `${(korean / Math.max(1, state.companies.length)) * 100}%`,
                }}
              />
              <i
                style={{
                  width: `${(international / Math.max(1, state.companies.length)) * 100}%`,
                }}
              />
            </div>
            <div className="briefing-company-count">
              <span>
                {t("국내", "Korea")} {korean}
              </span>
              <span>
                {t("해외", "Global")} {international}
              </span>
            </div>
            {state.companies
              .filter((c) => c.country === "KR")
              .slice(0, 4)
              .map((c) => (
                <Link
                  className="briefing-company-row"
                  href={`/competitors?company=${encodeURIComponent(c.id)}`}
                  key={c.id}
                >
                  <span>{c.name}</span>
                  <ArrowUpRight size={13} />
                </Link>
              ))}
          </section>
        </aside>
      </div>
    </section>
  );
}
