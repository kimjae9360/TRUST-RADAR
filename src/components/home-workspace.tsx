"use client";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  Sparkles,
  Timer,
} from "lucide-react";
import type { Workspace } from "@/lib/domain";
import { formatDate } from "@/lib/domain";
import {
  domesticSecurityNews,
  opportunityKind,
  opportunityKinds,
  opportunityStatus,
  relevantOpportunity,
  uniqueOpportunityRecords,
} from "@/lib/intelligence-index";
import {
  calendarDays,
  koreanDayKey,
  opportunityEvents,
  shiftMonth,
} from "@/lib/opportunity-calendar";
import { isDomesticExhibition } from "@/lib/exhibitions";
import { groupNews } from "@/lib/news-groups";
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
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const today = koreanDayKey(now);
  // The two-week strip can be opened into a month calendar.
  const [expanded, setExpanded] = useState(false);
  const [month, setMonth] = useState(today.slice(0, 7));
  const programs = uniqueOpportunityRecords(
    state.records.filter(relevantOpportunity),
  ).filter((r) => r.decision !== "skipped");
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
  const news = groupNews(
    state.records
      .filter(domesticSecurityNews)
      .sort((a, b) =>
        (b.publishedAt ?? b.collectedAt).localeCompare(
          a.publishedAt ?? a.collectedAt,
        ),
      )
      .slice(0, 60),
  )
    .slice(0, 5)
    .map((g) => g.lead);
  const stats = [
    {
      label: t("모집 중인 사업", "Open programs"),
      value: open.length,
      note: t("마감일이 확인된 공고", "With a verified deadline"),
      href: "/opportunities",
      items: open,
      tone: "blue",
      Icon: BriefcaseBusiness,
    },
    {
      label: t("7일 내 마감", "Due within 7 days"),
      value: due.length,
      note: t("서두를 공고", "Act first"),
      href: "/opportunities",
      items: due,
      tone: "red",
      Icon: Timer,
    },
    {
      label: t("새로 올라온 공고", "New this week"),
      value: fresh.length,
      note: t("최근 7일 안에 수집", "Collected in the last 7 days"),
      href: "/opportunities",
      items: fresh,
      tone: "green",
      Icon: Sparkles,
    },
  ];
  const detail = statDetail === null ? null : stats[statDetail];

  const locale = lang === "ko" ? "ko-KR" : "en-US";
  const day = (key: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: "Asia/Seoul" }).format(
      new Date(key + "T00:00:00+09:00"),
    );
  // Two-week strip: verified deadlines and events per day.
  const allEvents = opportunityEvents(programs);
  const strip = Array.from({ length: 14 }, (_, i) => {
    const key = koreanDayKey(now + i * 86400000);
    return { key, events: allEvents.filter((e) => e.date === key) };
  });
  const monthDays = expanded
    ? calendarDays(month).map((key) => ({
        key,
        events: allEvents.filter((e) => e.date === key),
      }))
    : [];
  // Drop the sixth row when it belongs entirely to the next month.
  if (monthDays.length && !monthDays[35].key.startsWith(month)) monthDays.length = 35;
  const picked =
    (expanded ? monthDays : strip).find((d) => d.key === pickedDay) ?? null;
  // Active programs (not closed) by program area, largest first.
  const active = programs.filter((r) => opportunityStatus(r, now) !== "closed");
  const areas = opportunityKinds
    .filter(([id]) => id !== "all")
    .map(([id, ko, en]) => ({
      id,
      label: t(ko, en),
      count: active.filter((r) => opportunityKind(r) === id).length,
    }))
    .filter((a) => a.count > 0)
    .sort((a, b) => b.count - a.count);
  const areaMax = Math.max(1, ...areas.map((a) => a.count));
  // Exhibitions and briefings still to come, nearest first.
  // A review or move-in date of a support program is not a gathering.
  const gatherings = programs
    .filter(
      (r) =>
        r.exhibition ||
        /설명회|박람회|전시회|콘퍼런스|컨퍼런스|세미나|포럼|공유회|데모\s*데이/.test(r.title),
    )
    .flatMap((record) => {
      const next = allEvents.find(
        (e) => e.recordId === record.id && e.kind === "event" && e.date >= today,
      );
      const show = record.exhibition;
      if (show && show.endDate >= today)
        return [
          {
            record,
            date: show.startDate > today ? show.startDate : today,
            time: next?.time,
            venue: show.venue,
          },
        ];
      return next
        ? [{ record, date: next.date, time: next.time, venue: "" }]
        : [];
    })
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);
  const areaLabel = (record: (typeof programs)[number]) => {
    const id = opportunityKind(record);
    const found = opportunityKinds.find((k) => k[0] === id)!;
    return { id, label: t(found[1], found[2]) };
  };

  const programRow = (r: (typeof programs)[number]) => {
    const d = r.deadline ? daysUntil(r.deadline.slice(0, 10)) : null;
    const area = areaLabel(r);
    return (
      <button className="briefing-program-row" key={r.id} onClick={() => onSelect(r.id)}>
        <span className={`briefing-due ${d !== null && d <= 3 ? "urgent" : ""}`}>
          <strong>
            {d === null ? t("확인", "Check") : d === 0 ? t("오늘", "Today") : `D−${d}`}
          </strong>
          <time dateTime={r.deadline ?? undefined}>
            {r.deadline ? r.deadline.slice(5, 10).replace("-", ".") : ""}
          </time>
        </span>
        <span className="briefing-program-name">
          <strong>{r.title}</strong>
          <small>
            <i className={`area-dot ${area.id}`} />
            {area.label} · {r.agency}
          </small>
        </span>
        <ArrowUpRight size={16} />
      </button>
    );
  };

  const more = (href: string) => (
    <Link href={href} className="dash-more">
      {t("전체 보기", "View all")}
      <ArrowUpRight size={13} />
    </Link>
  );

  return (
    <section className="dash">
      <header className="dash-hero">
        <div>
          <time dateTime={today}>
            {new Intl.DateTimeFormat(locale, {
              dateStyle: "full",
              timeZone: "Asia/Seoul",
            }).format(new Date(now))}
          </time>
          <h2>
            {due.length
              ? t(`7일 안에 마감하는 공고가 ${due.length}건 있습니다`, `${due.length} programs close within 7 days`)
              : t("7일 안에 마감하는 공고가 없습니다", "Nothing closes within 7 days")}
          </h2>
        </div>
        <nav aria-label={t("바로 가기", "Shortcuts")}>
          <Link href="/opportunities">
            <CalendarDays size={15} />
            {t("일정 달력", "Calendar")}
          </Link>
          <Link href="/support">
            <Sparkles size={15} />
            {t("우리 회사 추천", "For us")}
          </Link>
          <Link href="/weekly">
            <FileText size={15} />
            {t("주간 동향", "Weekly trends")}
          </Link>
        </nav>
      </header>
      {collectorStale && (
        <p className="briefing-warning" role="status">
          {t(
            "수집기가 3시간 넘게 응답하지 않았습니다. 최신 자료가 아닐 수 있습니다. 설정에서 수집 상태를 확인하세요.",
            "The collector has not reported for over 3 hours. Data may be stale. Check collection status in Settings.",
          )}{" "}
          <Link href="/sources">{t("수집 소스 확인", "Check sources")}</Link>
        </p>
      )}
      <div className="briefing-stats dash-stats">
        {stats.map((s, index) => (
          <button
            key={s.label}
            className={`tone-${s.tone}`}
            aria-expanded={statDetail === index}
            aria-controls="dashboard-stat-detail"
            onClick={() => setStatDetail(statDetail === index ? null : index)}
          >
            <i>
              <s.Icon size={20} />
            </i>
            <span>{s.label}</span>
            <strong>{s.value}</strong>
            <small>{s.note}</small>
          </button>
        ))}
      </div>
      {detail && (
        <section
          id="dashboard-stat-detail"
          className="dash-card dashboard-stat-detail"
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
            <button onClick={() => setStatDetail(null)}>{t("닫기", "Close")}</button>
          </header>
          <div className="briefing-programs">
            {detail.items.map(programRow)}
            {!detail.items.length && (
              <p className="inline-empty">
                {t("해당하는 공고가 없습니다.", "No matching opportunities.")}
              </p>
            )}
          </div>
          <Link className="dash-more" href={detail.href}>
            {t("전체 화면에서 보기", "Open full view")}
            <ArrowUpRight size={13} />
          </Link>
        </section>
      )}

      <div className="dash-pair">
          <section className="dash-card">
            <header>
              <div>
                <h2>{t("먼저 확인할 모집", "Applications to review")}</h2>
                <p>{t("가까운 기한부터 검토합니다", "Ordered by application deadline")}</p>
              </div>
              {more("/opportunities")}
            </header>
            <div className="briefing-programs">{open.slice(0, 5).map(programRow)}</div>
            {!open.length && (
              <p className="inline-empty">
                {t(
                  "마감일이 확인된 모집이 없습니다. 기간 미확인 공고는 사업 기회에서 확인하세요.",
                  "No verified upcoming deadlines. Review undated programs in Opportunities.",
                )}
              </p>
            )}
          </section>
          <section className="dash-card">
            <header>
              <div>
                <h2>{t("박람회·설명회", "Events & briefings")}</h2>
                <p>{t("다가오는 행사 일정", "Upcoming dates")}</p>
              </div>
              {more("/opportunities")}
            </header>
            <div className="briefing-agenda">
              {gatherings.map((g) => (
                <button
                  className="briefing-deadline-row event"
                  key={g.record.id}
                  onClick={() => onSelect(g.record.id)}
                >
                  <time dateTime={g.date}>
                    <strong>{Number(g.date.slice(-2))}</strong>
                    <span>{day(g.date, { month: "short" })}</span>
                  </time>
                  <span>
                    <strong>{g.record.title}</strong>
                    <small>
                      {daysUntil(g.date) === 0 ? t("오늘", "Today") : `D−${daysUntil(g.date)}`}
                      {g.time ? ` · ${g.time}` : ""}
                      {` · ${g.venue || g.record.agency}`}
                    </small>
                  </span>
                </button>
              ))}
            </div>
            {!gatherings.length && (
              <p className="inline-empty">{t("예정된 행사가 없습니다.", "No upcoming events.")}</p>
            )}
          </section>
      </div>

      <section className="dash-card dash-strip" aria-label={t("일정", "Schedule")}>
        <header>
          <h2>
            {expanded
              ? day(month + "-01", { year: "numeric", month: "long" })
              : t("2주 일정", "Next two weeks")}
          </h2>
          <div className="dash-strip-tools">
            {expanded && (
              <span>
                <button type="button" aria-label={t("이전 달", "Previous month")} onClick={() => setMonth(shiftMonth(month, -1))}>
                  <ChevronLeft size={15} />
                </button>
                <button type="button" onClick={() => setMonth(today.slice(0, 7))}>
                  {t("이번 달", "This month")}
                </button>
                <button type="button" aria-label={t("다음 달", "Next month")} onClick={() => setMonth(shiftMonth(month, 1))}>
                  <ChevronRight size={15} />
                </button>
              </span>
            )}
            <button
              type="button"
              className="dash-expand"
              aria-expanded={expanded}
              onClick={() => {
                setExpanded(!expanded);
                setPickedDay(null);
              }}
            >
              {expanded ? t("접기", "Collapse") : t("달력 펼치기", "Month view")}
              <ChevronDown size={14} />
            </button>
            {more("/opportunities")}
          </div>
        </header>
        {expanded ? (
          <div className="dash-month">
            {monthDays.slice(0, 7).map((d) => (
              <b key={d.key}>{day(d.key, { weekday: "short" })}</b>
            ))}
            {monthDays.map((d) => (
              <button
                key={d.key}
                type="button"
                className={`${d.key === today ? "is-today " : ""}${d.key.startsWith(month) ? "" : "is-outside"}`}
                aria-pressed={pickedDay === d.key}
                aria-label={`${day(d.key, { month: "long", day: "numeric" })}, ${d.events.length}${t("건", " items")}`}
                onClick={() => setPickedDay(pickedDay === d.key ? null : d.key)}
              >
                <strong>{Number(d.key.slice(-2))}</strong>
                {d.events.slice(0, 2).map((e) => (
                  <span key={e.id} className={e.kind}>
                    {e.record.title}
                  </span>
                ))}
                {d.events.length > 2 && <small>+{d.events.length - 2}</small>}
              </button>
            ))}
          </div>
        ) : (
        <div className="dash-days">
          {strip.map((d) => (
            <button
              key={d.key}
              type="button"
              className={`${d.key === today ? "is-today " : ""}${d.events.length ? "has-events" : ""}`}
              aria-pressed={pickedDay === d.key}
              aria-label={`${day(d.key, { month: "long", day: "numeric" })}, ${d.events.length}${t("건", " items")}`}
              onClick={() => setPickedDay(pickedDay === d.key ? null : d.key)}
            >
              <span>{day(d.key, { weekday: "short" })}</span>
              <strong>{Number(d.key.slice(-2))}</strong>
              <em>
                {d.events.slice(0, 3).map((e) => (
                  <i key={e.id} className={e.kind} />
                ))}
              </em>
            </button>
          ))}
        </div>
        )}
        {picked && (
          <ul>
            {picked.events.map((e) => (
              <li key={e.id}>
                <button onClick={() => onSelect(e.recordId)}>
                  <b className={e.kind}>{e.label}</b>
                  <span>{e.record.title}</span>
                </button>
              </li>
            ))}
            {!picked.events.length && (
              <li className="inline-empty">{t("확인된 일정이 없습니다.", "No verified dates.")}</li>
            )}
          </ul>
        )}
      </section>

      <div className="dash-grid">
        <div className="dash-main">
          {savedPrograms.length > 0 && (
            <section className="dash-card">
              <header>
                <div>
                  <h2>{t("관심 공고", "Saved programs")}</h2>
                  <p>{t("별표로 저장한 공고의 마감을 놓치지 않게 모았습니다", "Deadlines of the programs you starred")}</p>
                </div>
                {more("/watchlist")}
              </header>
              <div className="briefing-programs">{savedPrograms.map(programRow)}</div>
            </section>
          )}
          <div className="dash-duo">
            <section className="dash-card">
              <header>
                <div>
                  <h2>{t("경쟁사 최근 동향", "Recent competitor updates")}</h2>
                </div>
                {more("/news?tab=competitor")}
              </header>
              {competitorNews.map((r) => (
                <button className="briefing-news-row" key={r.id} onClick={() => onSelect(r.id)}>
                  <span>
                    <strong>{r.title}</strong>
                    <small>
                      {companyName.get(r.companyId!) ?? r.agency} · {formatDate(r.publishedAt ?? r.collectedAt, lang)}
                    </small>
                  </span>
                </button>
              ))}
              {!competitorNews.length && (
                <p className="inline-empty">{t("새 동향이 없습니다.", "No new updates.")}</p>
              )}
            </section>
            <section className="dash-card">
              <header>
                <div>
                  <h2>{t("국내 보안 뉴스", "Korean security news")}</h2>
                </div>
                {more("/news")}
              </header>
              {news.map((r) => (
                <button className="briefing-news-row" key={r.id} onClick={() => onSelect(r.id)}>
                  <span>
                    <strong>{r.title}</strong>
                    <small>
                      {r.agency} · {formatDate(r.publishedAt, lang)}
                    </small>
                  </span>
                </button>
              ))}
              {!news.length && (
                <p className="inline-empty">
                  {t("표시할 국내 보안 기사가 없습니다.", "No Korean security news.")}
                </p>
              )}
            </section>
          </div>
        </div>
        <aside className="dash-aside">
          {areas.length > 0 && (
            <section className="dash-card">
              <header>
                <div>
                  <h2>{t("분야별 진행 공고", "Active programs by area")}</h2>
                  <p>{t(`마감 전·기간 확인 ${active.length}건`, `${active.length} not yet closed`)}</p>
                </div>
              </header>
              <ul className="dash-areas">
                {areas.map((a) => (
                  <li key={a.id}>
                    <span>{a.label}</span>
                    <i>
                      <b className={a.id} style={{ width: `${(a.count / areaMax) * 100}%` }} />
                    </i>
                    <em>{a.count}</em>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="dash-card">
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
              {more("/reports")}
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
              <p className="inline-empty">{t("아직 보고서가 없습니다.", "No reports yet.")}</p>
            )}
          </section>
        </aside>
      </div>
    </section>
  );
}
