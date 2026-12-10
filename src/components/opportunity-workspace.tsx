"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ExternalLink,
  Bookmark,
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  CalendarPlus,
  LayoutGrid,
  Search,
} from "lucide-react";
import { formatDate, type Workspace, type Intelligence } from "@/lib/domain";
import {
  opportunityKinds,
  opportunityKind,
  opportunityStatus,
  applicationReview,
  fitVerdict,
  relevantOpportunity,
  uniqueOpportunityRecords,
} from "@/lib/intelligence-index";
import { programDirectory, nextProgramWatch } from "@/lib/program-directory";
import { useLocale } from "./context";
import { DecisionButtons, FitBadge } from "./decision-buttons";
import { Button } from "./ui/button";
import { OpportunityCalendar } from "./opportunity-calendar";
import { koreanDayKey } from "@/lib/opportunity-calendar";
import { isDomesticExhibition } from "@/lib/exhibitions";
import { calendarFile } from "@/lib/ics";
import { downloadFile } from "./report-actions";
export function OpportunityWorkspace({
  state,
  search,
  now,
  onSelect,
  onSave,
  canWrite,
  showIr,
  initialTab = "open",
  recommended,
  action,
}: {
  state: Workspace;
  search: string;
  now: number;
  onSelect: (id: string) => void;
  onSave: (r: Intelligence) => void;
  action?: (v: Record<string, unknown>) => void;
  canWrite: boolean;
  showIr: boolean;
  canAdmin?: boolean;
  initialTab?: "open" | "support";
  /** The company support report, shown as one of the tabs. */
  recommended: ReactNode;
}) {
  const { t, lang } = useLocale();
  const params = useSearchParams();
  const [tab, setTab] = useState<string>(initialTab);
  const [kind, setKind] = useState(
    params.get("kind") === "exhibition" ? "exhibition" : "all",
  );
  const [status, setStatus] = useState("active");
  const [view, setView] = useState<"calendar" | "cards">("calendar");
  const [page, setPage] = useState(0);
  const [draftQuery, setDraftQuery] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("deadline");
  const [savedOnly, setSavedOnly] = useState(false);
  const [showSkipped, setShowSkipped] = useState(false);
  const [hideExhibitions, setHideExhibitions] = useState(false);
  const profile = state.settings.businessProfile;
  const today = koreanDayKey(now);
  const allRelevant = uniqueOpportunityRecords(
    state.records.filter(relevantOpportunity),
  );
  // An application window that has passed is closed. There is no field for "we applied or not",
  // so closing is decided only by the deadline date.
  const statusFilter = tab === "closed" ? "closed" : status;
  const matching = allRelevant
    .filter(
      (r) =>
        `${r.title} ${r.agency} ${r.summary}`
          .toLowerCase()
          .includes(search.toLowerCase()) &&
        `${r.title} ${r.agency} ${r.summary}`
          .toLowerCase()
          .includes(query.toLowerCase()) &&
        (!savedOnly || r.saved) &&
        (!hideExhibitions || !isDomesticExhibition(r)) &&
        (kind === "all" ||
          opportunityKind(r) === kind ||
          (kind === "office" && /입주|큐브|창공/.test(r.title))) &&
        (statusFilter === "all" ||
          (statusFilter === "active"
            ? opportunityStatus(r, now) !== "closed"
            : opportunityStatus(r, now) === statusFilter)),
    )
    .sort((a, b) =>
      tab === "closed"
        ? (b.deadline ?? "").localeCompare(a.deadline ?? "")
        : sort === "deadline"
          ? (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999")
          : (b.publishedAt ?? b.collectedAt).localeCompare(
              a.publishedAt ?? a.collectedAt,
            ),
    );
  const skipped = matching.filter((r) => r.decision === "skipped").length;
  const rows = showSkipped ? matching : matching.filter((r) => r.decision !== "skipped");
  const current = Math.min(page, Math.max(0, Math.ceil(rows.length / 9) - 1));
  return (
    <div className="opportunity-workspace">
      <div
        className="workspace-section-nav"
        role="tablist"
        aria-label={t("사업 기회 구분", "Opportunity sections")}
      >
        {[
          ["open", "모집 중", "Open"],
          ["support", "우리 회사 추천", "For us"],
          ["closed", "종료", "Closed"],
          ["reference", "기관·다음 모집", "Institutions & next rounds"],
        ].map(([id, ko, en]) => (
          <button
            role="tab"
            aria-selected={tab === id}
            key={id}
            onClick={() => {
              setTab(id);
              setPage(0);
            }}
          >
            {t(ko, en)}
          </button>
        ))}
      </div>
      {tab === "support" ? (
        recommended
      ) : tab === "reference" ? (
        <>
          <h2 className="reference-heading">
            {t("다음 모집·결과 추적", "Upcoming rounds & results")}
          </h2>
          <p className="library-note">
            {t(
              "확정 공고와 다음 회차 확인 대상을 구분합니다. 모집일 미확인은 접수 중인 공고 수에 포함하지 않습니다.",
              "Unannounced next rounds are tracked separately and excluded from active opportunity counts.",
            )}
          </p>
          <div className="program-directory">
            {nextProgramWatch.map((p) => (
              <article key={p.name}>
                <span className="tag">{p.phase}</span>
                <h3>{p.name}</h3>
                <p>{p.focus}</p>
                <a href={p.url} target="_blank" rel="noopener noreferrer">
                  {t("근거·공식 공고", "Source / official notice")}
                  <ExternalLink size={13} />
                </a>
              </article>
            ))}
          </div>
          <h2 className="reference-heading">
            {t("지원기관·프로그램", "Institutions & programs")}
          </h2>
          <div className="program-directory">
          {programDirectory.map((p) => {
            const source =
              "sourceId" in p
                ? state.sources.find((s) => s.id === p.sourceId)
                : undefined;
            return (
              <article key={p.name}>
                <div>
                  <span className="tag">{p.area}</span>
                  <span
                    className={`status ${source?.enabled && source.lastSuccess && !source.error ? "success" : "pending"}`}
                  >
                    <i />
                    {source?.enabled && source.lastSuccess && !source.error
                      ? ["bank-programs", "startup-support-programs"].includes(
                          p.sourceId ?? "",
                        )
                        ? t("기업마당 공고 탐색", "Notice discovery")
                        : t("자동 수집", "Collecting")
                      : t("직접 확인", "Manual review")}
                  </span>
                </div>
                <h3>{p.name}</h3>
                <p>{p.focus}</p>
                {p.benefits && (
                  <div className="program-benefits">
                    {p.benefits.map((b) => (
                      <span key={b}>{b}</span>
                    ))}
                  </div>
                )}
                {p.caution && <p className="program-caution">{p.caution}</p>}
                <a href={p.url} target="_blank" rel="noopener noreferrer">
                  {t("공식 공고 확인", "Official programs")}
                  <ExternalLink size={13} />
                </a>
              </article>
            );
          })}
          </div>
        </>
      ) : (
        <>
          <section
            className="opportunity-discovery"
            aria-label={t("공고 검색과 필터", "Opportunity search and filters")}
          >
            <form
              className="opportunity-search-form"
              onSubmit={(e) => {
                e.preventDefault();
                setQuery(draftQuery.trim());
                setPage(0);
              }}
            >
              <label>
                <Search size={19} />
                <input
                  type="search"
                  value={draftQuery}
                  onChange={(e) => setDraftQuery(e.target.value)}
                  aria-label={t("사업 공고 검색", "Search opportunities")}
                  placeholder={t(
                    "사업명, 기관명, 키워드로 검색",
                    "Search programs, institutions or keywords",
                  )}
                />
              </label>
              <Button type="submit" variant="default">
                {t("검색", "Search")}
              </Button>
            </form>
            <div className="discovery-label">
              {t("지원 분야", "Program area")}
            </div>
            <div
              className="opportunity-type-filter"
              aria-label={t("지원 분야", "Program areas")}
            >
              {opportunityKinds.map(([id, ko, en]) => (
                <button
                  className={kind === id ? "selected" : ""}
                  aria-pressed={kind === id}
                  key={id}
                  onClick={() => {
                    setKind(id);
                    if (id === "exhibition") setHideExhibitions(false);
                    setPage(0);
                  }}
                >
                  {t(ko, en)}
                </button>
              ))}
            </div>
            <div className="library-toolbar">
              {tab === "closed" ? (
                <p className="closed-note">
                  {t(
                    "신청 기간이 지난 공고입니다. 지원 여부는 기록하지 않고 마감일로만 구분합니다.",
                    "Programs whose application period has passed. Closing is decided by the deadline date only.",
                  )}
                </p>
              ) : (
              <>
              <div
                className="opportunity-view-switch"
                role="group"
                aria-label={t("보기 방식", "View mode")}
              >
                <button
                  aria-pressed={view === "calendar"}
                  onClick={() => setView("calendar")}
                >
                  <CalendarDays size={14} />
                  {t("달력", "Calendar")}
                </button>
                <button
                  aria-pressed={view === "cards"}
                  onClick={() => setView("cards")}
                >
                  <LayoutGrid size={14} />
                  {t("카드", "Cards")}
                </button>
              </div>
              <select
                aria-label={t("공고 상태", "Application period")}
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(0);
                }}
              >
                <option value="active">
                  {t("접수 예정·기간 확인", "Upcoming or period to verify")}
                </option>
                <option value="open">{t("마감 전", "Before deadline")}</option>
                <option value="unknown">
                  {t("기간 확인 필요", "Period unverified")}
                </option>
              </select>
              <select
                aria-label={t("사업 정렬", "Program sort")}
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(0);
                }}
              >
                <option value="deadline">
                  {t("마감 임박순", "Deadline first")}
                </option>
                <option value="published">
                  {t("최신 발행순", "Recently published")}
                </option>
              </select>
              </>
              )}
              <label className="saved-program-filter">
                <input
                  type="checkbox"
                  checked={hideExhibitions}
                  onChange={(e) => {
                    setHideExhibitions(e.target.checked);
                    if (e.target.checked && kind === "exhibition")
                      setKind("all");
                    setPage(0);
                  }}
                />
                {t("박람회 제외", "Hide exhibitions")}
              </label>
              <label className="saved-program-filter">
                <input
                  type="checkbox"
                  checked={savedOnly}
                  onChange={(e) => {
                    setSavedOnly(e.target.checked);
                    setPage(0);
                  }}
                />
                {t("관심 공고만", "Saved only")}
              </label>
              {skipped > 0 && (
                <label className="saved-program-filter">
                  <input
                    type="checkbox"
                    checked={showSkipped}
                    onChange={(e) => {
                      setShowSkipped(e.target.checked);
                      setPage(0);
                    }}
                  />
                  {t(`안 함 ${skipped}건 보기`, `Show skipped (${skipped})`)}
                </label>
              )}
              <button
                className="filter-reset"
                onClick={() => {
                  setQuery("");
                  setDraftQuery("");
                  setKind("all");
                  setStatus("active");
                  setSort("deadline");
                  setSavedOnly(false);
                  setHideExhibitions(false);
                  setPage(0);
                }}
              >
                {t("초기화", "Reset")}
              </button>
              {tab !== "closed" && (
                <button
                  type="button"
                  className="calendar-export"
                  title={t(
                    "보이는 공고의 마감·행사를 구글·아웃룩 달력에 넣는 파일입니다. 관심 공고만 넣으려면 '관심 공고만'을 선택하세요.",
                    "Deadlines and events of the listed programs for Google or Outlook calendar.",
                  )}
                  disabled={!calendarFile(rows, now).count}
                  onClick={() =>
                    downloadFile(
                      `trust-radar_${today.replaceAll("-", "")}.ics`,
                      calendarFile(rows, now).text,
                      "text/calendar;charset=utf-8",
                    )
                  }
                >
                  <CalendarPlus size={14} />
                  {t("내 달력에 넣기 (.ics)", "Add to my calendar (.ics)")}
                </button>
              )}
              <span className="result-count">
                {rows.length} {t("개 공고", "programs")}
              </span>
            </div>
          </section>
          {view === "calendar" && tab !== "closed" ? (
            <OpportunityCalendar records={rows} now={now} onSelect={onSelect} />
          ) : (
            <>
              <div className="opportunity-grid">
                {rows.slice(current * 9, (current + 1) * 9).map((r) => {
                  const stateLabel = opportunityStatus(r, now);
                  const label = opportunityKinds.find(
                    (k) => k[0] === opportunityKind(r),
                  )!;
                  const daysLeft =
                    stateLabel === "open" && r.deadline
                      ? Math.round(
                          (Date.parse(r.deadline.slice(0, 10) + "T00:00:00Z") -
                            Date.parse(today + "T00:00:00Z")) /
                            86400000,
                        )
                      : null;
                  return (
                    <article className={`program-card ${opportunityKind(r)}`} key={r.id}>
                      <div className="program-card-heading">
                        <span className="tag">{t(label[1], label[2])}</span>
                        <FitBadge verdict={fitVerdict(r, profile, now)} />
                        {daysLeft !== null && daysLeft >= 0 && (
                          <span
                            className={`program-dday ${daysLeft <= 3 ? "urgent" : ""}`}
                          >
                            {daysLeft === 0
                              ? t("오늘", "Today")
                              : `D−${daysLeft}`}
                          </span>
                        )}
                        <span className={`program-period ${stateLabel}`}>
                          {stateLabel === "closed"
                            ? t("마감", "Closed")
                            : stateLabel === "open"
                              ? `${t("마감", "Deadline")} ${formatDate(r.deadline, lang)}`
                              : t("접수기간 확인", "Verify period")}
                        </span>
                        <button
                          disabled={!canWrite}
                          aria-label={`${r.title} ${t(r.saved ? "관심 해제" : "관심 저장", r.saved ? "unsave" : "save")}`}
                          onClick={() => onSave(r)}
                        >
                          <Bookmark
                            size={15}
                            fill={r.saved ? "currentColor" : "none"}
                          />
                        </button>
                      </div>
                      <button
                        className="record-title"
                        onClick={() => onSelect(r.id)}
                      >
                        <h3>{r.title}</h3>
                      </button>
                      <p className="program-agency">{r.agency}</p>
                      {r.exhibition && (
                        <div className="exhibition-card-dates">
                          <strong>
                            {formatDate(r.exhibition.startDate, lang)} –{" "}
                            {formatDate(r.exhibition.endDate, lang)}
                          </strong>
                          <span>{r.exhibition.venue}</span>
                          <small>
                            {t(
                              "행사 일정 · 전시 신청 마감과 별도",
                              "Event dates · separate from exhibitor deadline",
                            )}
                          </small>
                        </div>
                      )}
                      <div className="application-review">
                        <small>
                          {t("지원 전 확인", "Check before applying")}
                        </small>
                        {applicationReview(r, profile, now)
                          .slice(0, 2)
                          .map((n) => (
                            <p key={n}>{n}</p>
                          ))}
                      </div>
                      {canWrite && (
                        <DecisionButtons
                          record={r}
                          onChange={(decision) =>
                            action?.({ action: "record", id: r.id, patch: { decision } })
                          }
                        />
                      )}
                      <footer>
                        {showIr && (
                          <Link
                            href={`/decks?opportunity=${encodeURIComponent(r.id)}`}
                          >
                            {t("제출자료 준비", "Prepare pitch materials")}
                          </Link>
                        )}
                        <button onClick={() => onSelect(r.id)}>
                          {t("요건·제출서류", "Requirements & documents")}
                          <ArrowUpRight size={13} />
                        </button>
                        <a
                          href={r.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${r.title} 원문`}
                        >
                          <ExternalLink size={15} />
                        </a>
                      </footer>
                    </article>
                  );
                })}
              </div>
              {!rows.length && (
                <div className="empty-state">
                  <BriefcaseBusiness size={24} />
                  <h3>
                    {t(
                      "조건에 맞는 국내 공고가 없습니다",
                      "No matching Korean programs",
                    )}
                  </h3>
                  <Link href="/sources">
                    {t("수집 상태 확인", "Review collection status")}
                  </Link>
                </div>
              )}
              <div className="pagination">
                <span>
                  {rows.length ? current * 9 + 1 : 0}–
                  {Math.min((current + 1) * 9, rows.length)} / {rows.length}
                </span>
                <div>
                  <Button
                    size="sm"
                    disabled={!current}
                    onClick={() => setPage(current - 1)}
                  >
                    {t("이전", "Previous")}
                  </Button>
                  <span>
                    {current + 1} / {Math.max(1, Math.ceil(rows.length / 9))}
                  </span>
                  <Button
                    size="sm"
                    disabled={(current + 1) * 9 >= rows.length}
                    onClick={() => setPage(current + 1)}
                  >
                    {t("다음", "Next")}
                  </Button>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
