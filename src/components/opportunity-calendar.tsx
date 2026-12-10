"use client";
import { useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Clock3,
} from "lucide-react";
import type { Intelligence } from "@/lib/domain";
import {
  calendarDays,
  koreanDayKey,
  opportunityEvents,
  shiftMonth,
  type CalendarOpportunity,
} from "@/lib/opportunity-calendar";
import { useLocale } from "./context";
import { Button } from "./ui/button";

export function OpportunityCalendar({
  records,
  now,
  onSelect,
}: {
  records: Intelligence[];
  now: number;
  onSelect: (id: string) => void;
}) {
  const { t, lang } = useLocale();
  const today = koreanDayKey(now);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const [layout, setLayout] = useState<"month" | "list">("month");
  const [hidden, setHidden] = useState<string[]>([]);
  const allEvents = opportunityEvents(records);
  const events = allEvents.filter((e) => !hidden.includes(e.kind));
  const byDay = new Map<string, CalendarOpportunity[]>();
  for (const event of events)
    byDay.set(event.date, [...(byDay.get(event.date) ?? []), event]);
  const datedIds = new Set(allEvents.map((e) => e.recordId));
  const unknown = records.filter((r) => !datedIds.has(r.id));
  const selectedEvents = byDay.get(selected) ?? [];
  const upcoming = events
    .filter((e) => e.date >= today && e.date.startsWith(month))
    .slice(0, 4);
  const formatDay = (day: string, options: Intl.DateTimeFormatOptions) =>
    new Date(`${day}T00:00:00+09:00`).toLocaleDateString(
      lang === "ko" ? "ko-KR" : "en-US",
      { ...options, timeZone: "Asia/Seoul" },
    );
  const label = (e: CalendarOpportunity) =>
    t(
      e.label,
      e.kind === "deadline"
        ? "Deadline"
        : e.kind === "event"
          ? "Event"
          : e.kind === "result"
            ? "Result expected"
            : "Applications open",
    );
  const kinds = [
    ["deadline", "신청 마감", "Deadline"],
    ["application-open", "접수 시작", "Applications open"],
    ["event", "행사", "Event"],
    ["result", "발표", "Result"],
  ] as const;
  const monthDays = [...byDay.keys()].filter((d) => d.startsWith(month)).sort();
  const choose = (day: string) => {
    setSelected(day);
    setMonth(day.slice(0, 7));
  };
  const agenda = (items: CalendarOpportunity[]) =>
    items.map((e) => (
      <button
        className={`calendar-agenda-item ${e.kind}`}
        key={e.id}
        onClick={() => onSelect(e.recordId)}
      >
        <span className="calendar-agenda-meta">
          <span>
            {label(e)}
            {e.certainty === "tentative" ? t(" · 예정", " · Tentative") : ""}
          </span>
          <time>{e.time ?? t("시각 미확인", "Time unverified")}</time>
        </span>
        <strong>{e.record.title}</strong>
        <span className="calendar-agenda-agency">
          {e.record.agency}
          <ArrowUpRight size={13} />
        </span>
      </button>
    ));
  return (
    <div className="opportunity-calendar-shell">
      <section
        className="opportunity-month"
        aria-label={t("사업 기회 월간 달력", "Opportunity month calendar")}
      >
        <header className="opportunity-month-header">
          <div>
            <CalendarDays size={18} />
            <h2>
              {formatDay(`${month}-01`, { year: "numeric", month: "long" })}
            </h2>
            <span>
              {events.filter((e) => e.date.startsWith(month)).length}
              {t("개 일정", " dates")}
            </span>
          </div>
          <div>
            <div className="calendar-layout-switch" role="group" aria-label={t("달력 표시", "Calendar layout")}>
              <button type="button" aria-pressed={layout === "month"} onClick={() => setLayout("month")}>
                {t("월", "Month")}
              </button>
              <button type="button" aria-pressed={layout === "list"} onClick={() => setLayout("list")}>
                {t("일정 목록", "Agenda")}
              </button>
            </div>
            <Button size="sm" onClick={() => choose(today)}>
              {t("오늘", "Today")}
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={t("이전 달", "Previous month")}
              onClick={() => {
                const next = shiftMonth(month, -1);
                setMonth(next);
                setSelected(`${next}-01`);
              }}
            >
              <ChevronLeft size={17} />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={t("다음 달", "Next month")}
              onClick={() => {
                const next = shiftMonth(month, 1);
                setMonth(next);
                setSelected(`${next}-01`);
              }}
            >
              <ChevronRight size={17} />
            </Button>
          </div>
        </header>
        <div className="calendar-kind-filter" role="group" aria-label={t("일정 종류", "Date types")}>
          {kinds.map(([id, ko, en]) => (
            <button
              key={id}
              type="button"
              className={id}
              aria-pressed={!hidden.includes(id)}
              onClick={() =>
                setHidden(hidden.includes(id) ? hidden.filter((k) => k !== id) : [...hidden, id])
              }
            >
              <i />
              {t(ko, en)}
              <span>{allEvents.filter((e) => e.kind === id && e.date.startsWith(month)).length}</span>
            </button>
          ))}
        </div>
        {layout === "list" && (
          <ol className="calendar-month-list">
            {monthDays.map((d) => (
              <li key={d} className={d < today ? "past-day" : d === today ? "is-today" : ""}>
                <time dateTime={d}>
                  <strong>{Number(d.slice(-2))}</strong>
                  <span>{formatDay(d, { weekday: "short" })}</span>
                </time>
                <div>{agenda(byDay.get(d)!)}</div>
              </li>
            ))}
            {!monthDays.length && (
              <li className="calendar-agenda-empty">
                <p>{t("확인된 일정이 없습니다", "No verified dates")}</p>
              </li>
            )}
          </ol>
        )}
        <div className="opportunity-calendar-scroll" hidden={layout !== "month"}>
          <table className="opportunity-calendar-table">
            <caption className="sr-only">
              {t(
                "공고명과 신청 마감·행사 일정",
                "Program names, application deadlines and events",
              )}
            </caption>
            <thead>
              <tr>
                {(lang === "ko"
                  ? ["월", "화", "수", "목", "금", "토", "일"]
                  : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
                ).map((d, i) => (
                  <th scope="col" key={d} className={i > 4 ? "weekend" : ""}>
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 6 }, (_, week) => (
                <tr key={week}>
                  {calendarDays(month)
                    .slice(week * 7, week * 7 + 7)
                    .map((day) => {
                      const daily = byDay.get(day) ?? [];
                      return (
                        <td
                          key={day}
                          className={`${!day.startsWith(month) ? "outside-month " : ""}${day === selected ? "selected-day " : ""}${day < today ? "past-day" : ""}`}
                          // Anywhere in the cell picks the day. The number stays the keyboard control.
                          onClick={() => choose(day)}
                        >
                          <button
                            className={`calendar-day-number ${day === today ? "is-today" : ""}`}
                            aria-label={`${formatDay(day, { year: "numeric", month: "long", day: "numeric" })}, ${daily.length}${t("개 일정", " events")}`}
                            aria-pressed={day === selected}
                            onClick={() => choose(day)}
                          >
                            <time dateTime={day}>{Number(day.slice(-2))}</time>
                            {day === today && <span>{t("오늘", "Today")}</span>}
                          </button>
                          <div className="calendar-day-events">
                            {daily.slice(0, 2).map((e) => (
                              <button
                                className={`calendar-event-chip ${e.kind} ${e.certainty}`}
                                key={e.id}
                                title={`${label(e)} · ${e.record.title}`}
                                onClick={() => {
                                  choose(day);
                                  onSelect(e.recordId);
                                }}
                              >
                                <span>{label(e)}</span>
                                <strong>
                                  {e.record.title.replace(
                                    /^\[(?:외부모집|공고)\]\s*/g,
                                    "",
                                  )}
                                </strong>
                              </button>
                            ))}
                            {daily.length > 2 && (
                              <button
                                className="calendar-event-more"
                                onClick={() => choose(day)}
                              >
                                +{daily.length - 2}
                                {t("개 더 보기", " more")}
                              </button>
                            )}
                          </div>
                        </td>
                      );
                    })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="calendar-note">
          {t(
            "공식 원문에서 확인한 날짜 기준 · 점선은 예정 일정",
            "Dates verified against source notices · dashed means tentative",
          )}
        </p>
      </section>
      <aside className="opportunity-date-agenda" aria-live="polite">
        <header>
          <span>{t("선택한 날짜", "Selected date")}</span>
          <h3>
            {formatDay(selected, {
              month: "long",
              day: "numeric",
              weekday: "long",
            })}
          </h3>
          <p>
            {selectedEvents.length}
            {t("개 일정", " events")}
          </p>
        </header>
        {selectedEvents.length ? (
          agenda(selectedEvents)
        ) : (
          <div className="calendar-agenda-empty">
            <CalendarDays size={23} />
            <p>{t("확인된 일정이 없습니다", "No verified dates")}</p>
          </div>
        )}
        {!selectedEvents.length && upcoming.length > 0 && (
          <section className="calendar-next-agenda">
            <h4>{t("이달 다가오는 일정", "Upcoming this month")}</h4>
            {upcoming.map((e) => (
              <button key={e.id} onClick={() => choose(e.date)}>
                <time>
                  {formatDay(e.date, { month: "numeric", day: "numeric" })}
                </time>
                <span>{e.record.title}</span>
              </button>
            ))}
          </section>
        )}
        <details className="calendar-undated">
          <summary>
            <Clock3 size={14} />
            {t("일정 미확인", "Dates unverified")}
            <span>{unknown.length}</span>
          </summary>
          <div>
            {unknown.length ? (
              unknown.map((r) => (
                <button key={r.id} onClick={() => onSelect(r.id)}>
                  <strong>{r.title}</strong>
                  <span>{r.agency}</span>
                </button>
              ))
            ) : (
              <p>
                {t(
                  "모든 공고에 확인된 날짜가 있습니다",
                  "All programs have verified dates",
                )}
              </p>
            )}
          </div>
        </details>
      </aside>
    </div>
  );
}
