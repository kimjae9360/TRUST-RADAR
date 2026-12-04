"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ExternalLink,
  Bookmark,
  ArrowUpRight,
  BriefcaseBusiness,
  SlidersHorizontal,
  Building2,
  CalendarDays,
  LayoutGrid,
  Search,
} from "lucide-react";
import { formatDate, type Workspace, type Intelligence } from "@/lib/domain";
import {
  opportunityKinds,
  opportunityKind,
  opportunityStatus,
  applicationReview,
  relevantOpportunity,
  uniqueOpportunityRecords,
} from "@/lib/intelligence-index";
import { programDirectory, nextProgramWatch } from "@/lib/program-directory";
import { useLocale } from "./context";
import { Button } from "./ui/button";
import { OpportunityCalendar } from "./opportunity-calendar";
import { koreanDayKey } from "@/lib/opportunity-calendar";
import { isDomesticExhibition } from "@/lib/exhibitions";
import { stageNames } from "@/lib/navigation";
export function OpportunityWorkspace({
  state,
  search,
  now,
  onSelect,
  onSave,
  action,
  canWrite,
  canAdmin,
}: {
  state: Workspace;
  search: string;
  now: number;
  onSelect: (id: string) => void;
  onSave: (r: Intelligence) => void;
  action: (v: Record<string, unknown>) => void;
  canWrite: boolean;
  canAdmin: boolean;
}) {
  const { t, lang } = useLocale();
  const params = useSearchParams();
  const [tab, setTab] = useState("opportunities");
  const [kind, setKind] = useState(
    params.get("kind") === "exhibition" ? "exhibition" : "all",
  );
  const [status, setStatus] = useState("all");
  const [view, setView] = useState<"calendar" | "cards">("calendar");
  const [page, setPage] = useState(0);
  const [edit, setEdit] = useState(false);
  const [draftQuery, setDraftQuery] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("deadline");
  const [savedOnly, setSavedOnly] = useState(false);
  const [hideExhibitions, setHideExhibitions] = useState(false);
  const [fitOnly, setFitOnly] = useState(false);
  const profile = state.settings.businessProfile;
  const today = koreanDayKey(now);
  const allRelevant = uniqueOpportunityRecords(
    state.records.filter(relevantOpportunity),
  );
  const pipelineRows = allRelevant
    .filter((r) => r.stage !== "inbox" && r.stage !== "closed")
    .sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"));
  const closedRows = allRelevant
    .filter((r) => r.stage === "closed")
    .sort((a, b) => b.collectedAt.localeCompare(a.collectedAt));
  const applicationRows = tab === "closed" ? closedRows : pipelineRows;
  const rows = allRelevant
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
        (!fitOnly ||
          !applicationReview(r, profile, now).some((note) =>
            /초과 가능|중복수혜 제한 확인/.test(note),
          )) &&
        (kind === "all" ||
          opportunityKind(r) === kind ||
          (kind === "office" && /입주|큐브|창공/.test(r.title))) &&
        (status === "all" ||
          (status === "active"
            ? opportunityStatus(r, now) !== "closed"
            : opportunityStatus(r, now) === status)),
    )
    .sort(
      (a, b) =>
        Number(opportunityStatus(a, now) === "closed") -
          Number(opportunityStatus(b, now) === "closed") ||
        (sort === "deadline"
          ? (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999")
          : (b.publishedAt ?? b.collectedAt).localeCompare(
              a.publishedAt ?? a.collectedAt,
            )),
    );
  const current = Math.min(page, Math.max(0, Math.ceil(rows.length / 9) - 1));
  return (
    <div className="opportunity-workspace">
      <div
        className="workspace-section-nav"
        role="tablist"
        aria-label={t("사업 기회 구분", "Opportunity sections")}
      >
        {[
          ["opportunities", "국내 사업 공고", "Korean opportunities"],
          ["pipeline", "진행 중인 지원", "Active applications"],
          ["closed", "종료된 지원", "Closed applications"],
          ["directory", "지원기관·프로그램", "Institutions & programs"],
          ["upcoming", "다음 모집·결과 추적", "Upcoming & results"],
        ].map(([id, ko, en]) => (
          <button
            role="tab"
            aria-selected={tab === id}
            key={id}
            onClick={() => setTab(id)}
          >
            {t(ko, en)}
            {id === "pipeline" && pipelineRows.length > 0 && (
              <span>{pipelineRows.length}</span>
            )}
            {id === "closed" && closedRows.length > 0 && (
              <span>{closedRows.length}</span>
            )}
          </button>
        ))}
      </div>
      <section className="business-profile-strip">
        <Building2 size={18} />
        <div>
          <strong>{profile?.name ?? "SYINNOVATION"}</strong>
          <span>
            {profile
              ? `${t("개업", "Business start")} ${profile.startedAt} · ${profile.region} · ${profile.officeSupport || t("입주 지원 미등록", "Office support unspecified")}`
              : t(
                  "지원 검토를 위한 회사 정보",
                  "Company profile for application review",
                )}
          </span>
        </div>
        <Button size="sm" disabled={!canAdmin} onClick={() => setEdit(!edit)}>
          <SlidersHorizontal size={13} />
          {t("회사 조건", "Company profile")}
        </Button>
      </section>
      {edit && (
        <form
          className="business-profile-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            action({
              action: "business-profile",
              ...Object.fromEntries(f.entries()),
            });
            setEdit(false);
          }}
        >
          {[
            ["name", "회사명", "Company name"],
            ["startedAt", "개업일", "Business start date"],
            ["region", "소재지", "Location"],
            ["officeSupport", "현재 입주 지원", "Current office support"],
            ["certificates", "확인서·인증", "Certificates"],
            ["investmentStage", "투자 단계", "Investment stage"],
          ].map(([id, ko, en]) => (
            <label key={id}>
              {t(ko, en)}
              <input
                type={id === "startedAt" ? "date" : "text"}
                name={id}
                required={["name", "startedAt"].includes(id)}
                defaultValue={profile?.[id as keyof typeof profile] ?? ""}
              />
            </label>
          ))}
          <Button type="submit" variant="default">
            {t("조건 저장", "Save profile")}
          </Button>
        </form>
      )}
      {tab === "pipeline" || tab === "closed" ? (
        <div className="opportunity-pipeline">
          {applicationRows.length ? (
            applicationRows.map((r) => {
              const checklistDone =
                r.checklist?.filter((c) => c.done).length ?? 0;
              const checklistTotal = r.checklist?.length ?? 0;
              return (
                <article className="pipeline-row-card" key={r.id}>
                  <div className="pipeline-row-meta">
                    <span className={`briefing-stage ${r.stage}`}>
                      {t(...stageNames[r.stage])}
                    </span>
                    {r.deadline && (
                      <span className="program-period">
                        {formatDate(r.deadline, lang)}
                      </span>
                    )}
                    {r.owner && <small>{r.owner}</small>}
                    {checklistTotal > 0 && (
                      <small>
                        {t("서류", "Docs")} {checklistDone}/{checklistTotal}
                      </small>
                    )}
                  </div>
                  <button
                    className="record-title"
                    onClick={() => onSelect(r.id)}
                  >
                    <h3>{r.title}</h3>
                  </button>
                  <p className="program-agency">{r.agency}</p>
                  {r.notes && (
                    <p className="pipeline-note">
                      {r.notes.split("\n").at(-1)}
                    </p>
                  )}
                  <div className="pipeline-row-actions">
                    {r.stage !== "closed" && (
                      <Link
                        href={`/decks?opportunity=${encodeURIComponent(r.id)}`}
                      >
                        {t("제출자료 준비", "Prepare pitch materials")}
                      </Link>
                    )}
                    <button onClick={() => onSelect(r.id)}>
                      {t("상세·체크리스트", "Details & checklist")}
                      <ArrowUpRight size={13} />
                    </button>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="empty-state">
              <BriefcaseBusiness size={24} />
              <h3>
                {t(
                  tab === "closed"
                    ? "종료된 지원 이력이 없습니다"
                    : "검토 중이거나 지원 준비 중인 공고가 없습니다",
                  tab === "closed"
                    ? "No closed applications"
                    : "No applications in review or preparation",
                )}
              </h3>
              <p>
                {t(
                  "공고 상세에서 진행 상태를 변경하면 이곳에 모여 관리됩니다.",
                  "Update an opportunity stage in its detail view to track it here.",
                )}
              </p>
            </div>
          )}
        </div>
      ) : tab === "upcoming" ? (
        <>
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
        </>
      ) : tab === "directory" ? (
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
                <option value="closed">{t("마감 공고", "Closed")}</option>
                <option value="all">{t("전체 공고", "All programs")}</option>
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
                  checked={fitOnly}
                  onChange={(e) => {
                    setFitOnly(e.target.checked);
                    setPage(0);
                  }}
                />
                {t("조건 주의 제외", "Exclude flagged")}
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
              <button
                className="filter-reset"
                onClick={() => {
                  setQuery("");
                  setDraftQuery("");
                  setKind("all");
                  setStatus("all");
                  setSort("deadline");
                  setSavedOnly(false);
                  setHideExhibitions(false);
                  setFitOnly(false);
                  setPage(0);
                }}
              >
                {t("초기화", "Reset")}
              </button>
              <span className="result-count">
                {rows.length} {t("개 공고", "programs")}
              </span>
            </div>
          </section>
          {view === "calendar" ? (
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
                    <article className="program-card" key={r.id}>
                      <div className="program-card-heading">
                        <span className="tag">{t(label[1], label[2])}</span>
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
                      <footer>
                        <Link
                          href={`/decks?opportunity=${encodeURIComponent(r.id)}`}
                        >
                          {t("제출자료 준비", "Prepare pitch materials")}
                        </Link>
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
