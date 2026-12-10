"use client";
import { useState } from "react";
import {
  Bookmark,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Search,
  AlertTriangle,
} from "lucide-react";
import type { Intelligence, Source } from "@/lib/domain";
import { formatDate } from "@/lib/domain";
import { isIncident } from "@/lib/incident";
import { groupNews } from "@/lib/news-groups";
import {
  competitorNews,
  domesticSecurityNews,
} from "@/lib/intelligence-index";
import { useLocale } from "./context";
import { Button } from "./ui/button";
const letters = (text: string) =>
  text.normalize("NFKC").replace(/[^\p{L}\p{N}]/gu, "");

/** The collected summary, or the outlet's preview text when it only repeats the title. */
function cardExcerpt(r: Intelligence) {
  if (r.summary && !letters(r.summary).startsWith(letters(r.title)))
    return r.summary;
  return r.preview?.text;
}

export function CardList({
  records,
  sources,
  search,
  onSelect,
  onSave,
  view,
  canWrite,
}: {
  records: Intelligence[];
  sources: Source[];
  search: string;
  onSelect: (id: string) => void;
  onSave: (r: Intelligence) => void;
  view: string;
  canWrite: boolean;
}) {
  const { t, lang } = useLocale();
  const [region, setRegion] = useState("all");
  // Rendered in the browser only, so the address can choose the first tab.
  const [tab, setTab] = useState(() =>
    view === "news" &&
    new URLSearchParams(window.location.search).get("tab") === "competitor"
      ? "competitor"
      : "all",
  );
  const [sort, setSort] = useState(view === "news" ? "published" : "newest");
  const [page, setPage] = useState(0);
  const [source, setSource] = useState("all");
  const filtered = records
    .filter(
      (r) =>
        (!search ||
          `${r.title} ${r.summary} ${r.agency} ${r.notes}`
            .toLowerCase()
            .includes(search.toLowerCase())) &&
        (region === "all" ||
          (region === "KR" && r.country === "KR") ||
          (region === "global" && r.country !== "KR")) &&
        (source === "all" ||
          r.sourceId === source ||
          r.sourceIds?.includes(source)) &&
        (tab === "all" ||
          (tab === "saved" && r.saved) ||
          (tab === "changes" && r.versions.length > 1) ||
          (tab === "incident" && domesticSecurityNews(r) && isIncident(r)) ||
          (tab === "competitor" && competitorNews(r))),
    )
    .sort((a, b) =>
      sort === "deadline"
        ? (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999")
        : sort === "published"
          ? (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "")
          : b.collectedAt.localeCompare(a.collectedAt),
    );
  // News shows one card per incident, with the other reports folded inside.
  const stories =
    view === "news"
      ? groupNews(filtered)
      : filtered.map((lead) => ({ lead, others: [] as Intelligence[] }));
  const pages = Math.max(1, Math.ceil(stories.length / 9));
  const current = Math.min(page, pages - 1);
  const rows = stories.slice(current * 9, (current + 1) * 9);
  return (
    <section className="card-list">
      <div className="view-tabs card-view-tabs">
        {[
          ["all", t("전체", "All")],
          ...(view === "news"
            ? [
                ["incident", t("보안 사고", "Security incidents")],
                ["competitor", t("경쟁사 동향", "Competitor updates")],
              ]
            : [["changes", t("변경 사항", "Changes")]]),
          ["saved", t("관심 정보", "Saved")],
        ].map(([id, label]) => (
          <button
            key={id}
            className={tab === id ? "selected" : ""}
            onClick={() => {
              setTab(id);
              setRegion("all");
              setSource("all");
              setPage(0);
            }}
          >
            {label}
            {id === "all" && <span>{records.length}</span>}
          </button>
        ))}
      </div>
      <div className="card-toolbar">
        {(view !== "news" || tab === "competitor") && (
          <select
            aria-label={t("지역 필터", "Country filter")}
            value={region}
            onChange={(e) => {
              setRegion(e.target.value);
              setPage(0);
            }}
          >
            <option value="all">{t("국내 · 해외 전체", "All regions")}</option>
            <option value="KR">{t("국내", "Korea")}</option>
            <option value="global">{t("해외", "Global")}</option>
          </select>
        )}
        <select
          aria-label={t("출처 필터", "Source filter")}
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setPage(0);
          }}
        >
          <option value="all">{t("모든 출처", "All sources")}</option>
          {sources
            .filter((s) =>
              records.some(
                (r) => r.sourceId === s.id || r.sourceIds?.includes(s.id),
              ),
            )
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
        </select>
        <span className="card-result-count">
          {view === "news" && stories.length < filtered.length
            ? t(`사건 ${stories.length}개 · 기사 ${filtered.length}건`, `${stories.length} stories · ${filtered.length} articles`)
            : t(`${filtered.length}건`, `${filtered.length} results`)}
        </span>
        <select
          aria-label={t("정렬", "Sort")}
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="newest">
            {t("최근 수집순", "Recently collected")}
          </option>
          <option value="published">
            {t("최신 발행순", "Recently published")}
          </option>
          <option value="deadline">
            {t("마감 임박순", "Upcoming deadline")}
          </option>
        </select>
      </div>
      <div className="intelligence-cards">
        {rows.map(({ lead: r, others }) => (
          <article className="intelligence-card" key={r.id}>
            {view === "news" && (
              <button
                type="button"
                className="card-media"
                tabIndex={-1}
                aria-hidden="true"
                onClick={() => onSelect(r.id)}
              >
                <span>{r.agency}</span>
                {r.preview?.image && (
                  // Linked, not copied: next/image would store the outlet's picture.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={r.preview.image}
                    alt=""
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(e) => e.currentTarget.remove()}
                  />
                )}
              </button>
            )}
            <div className="intelligence-card-meta">
              <span className="card-country">
                {r.country === "KR" ? t("국내", "Korea") : t("해외", "Global")}
              </span>
              <span>{r.agency}</span>
              <button
                className={`save-button ${r.saved ? "saved" : ""}`}
                aria-label={
                  r.saved
                    ? t("관심 정보 해제", "Unsave item")
                    : t("관심 정보 저장", "Save item")
                }
                disabled={!canWrite}
                onClick={() => onSave(r)}
              >
                <Bookmark size={17} fill={r.saved ? "currentColor" : "none"} />
              </button>
            </div>
            {r.topic === "unverified-company-candidate" && (
              <span className="candidate-label">
                {t(
                  "신생 업체 후보 · 미검증",
                  "Emerging company candidate · unverified",
                )}
              </span>
            )}
            <button className="record-title" onClick={() => onSelect(r.id)}>
              <strong>
                {view === "news" &&
                r.agency &&
                r.title.endsWith(` - ${r.agency}`)
                  ? r.title.slice(0, -(` - ${r.agency}`.length))
                  : r.title}
              </strong>
            </button>
            {cardExcerpt(r) && <p className="card-excerpt">{cardExcerpt(r)}</p>}
            {view === "news" && isIncident(r) && (
              <div className="incident-label">
                <AlertTriangle size={12} />
                {t(
                  "보안사고 · 접근 통제 관점 검토",
                  "Security incident · access-control review",
                )}
              </div>
            )}
            {r.category === "opportunity" && (
              <dl className="opportunity-card-fields">
                <dt>{t("마감일", "Deadline")}</dt>
                <dd>{formatDate(r.deadline, lang)}</dd>
                <dt>{t("지원 규모", "Budget")}</dt>
                <dd>{r.budget || t("원문 확인", "See source")}</dd>
              </dl>
            )}
            {others.length > 0 && (
              <details className="story-others">
                <summary>{t(`같은 사건 다른 보도 ${others.length}건`, `${others.length} more reports`)}</summary>
                <ul>
                  {others.map((o) => (
                    <li key={o.id}>
                      <button type="button" onClick={() => onSelect(o.id)}>
                        {o.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <div className="intelligence-card-footer">
              <span>
                {r.publishedAt
                  ? formatDate(r.publishedAt, lang)
                  : t("발행일 미제공", "Publication date unavailable")}
              </span>
              <button onClick={() => onSelect(r.id)}>
                {t("상세 보기", "Details")}
              </button>
              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${r.title} ${t("원문", "source")}`}
              >
                <ExternalLink size={14} />
              </a>
            </div>
          </article>
        ))}
      </div>
      {!rows.length && (
        <div className="empty-state">
          <Search size={24} />
          <h3>
            {t("조건에 맞는 정보가 없습니다", "No matching intelligence")}
          </h3>
          <p>
            {t(
              "검색어나 필터를 변경하거나 수집 상태를 확인하세요.",
              "Try another search or review source connections.",
            )}
          </p>
        </div>
      )}
      <div className="pagination">
        <span>
          {stories.length ? current * 9 + 1 : 0}–
          {Math.min((current + 1) * 9, stories.length)} / {stories.length}
        </span>
        <div>
          <span>
            {current + 1} / {pages}
          </span>
          <Button
            size="icon"
            aria-label={t("이전 페이지", "Previous page")}
            disabled={!current}
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft size={14} />
          </Button>
          <Button
            size="icon"
            aria-label={t("다음 페이지", "Next page")}
            disabled={current + 1 >= pages}
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight size={14} />
          </Button>
        </div>
      </div>
    </section>
  );
}
