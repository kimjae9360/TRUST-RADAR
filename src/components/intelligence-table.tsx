"use client";
import { useMemo, useState } from "react";
import {
  useTable,
  tableFeatures,
  rowSortingFeature,
  rowPaginationFeature,
  createSortedRowModel,
  createPaginatedRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import {
  Bookmark,
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  FileText,
  ArrowUpRight,
  Inbox,
} from "lucide-react";
import type { Intelligence, Source } from "@/lib/domain";
import { formatDate, matchTerms } from "@/lib/domain";
import { categoryNames, stageNames } from "@/lib/navigation";
import { useLocale } from "./context";
import { Button } from "./ui/button";
import Link from "next/link";
const features = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
});
export function IntelligenceTable({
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
  const [country, setCountry] = useState("all");
  const [category, setCategory] = useState("all");
  const [source, setSource] = useState("all");
  const [tab, setTab] = useState("all");
  const [sort, setSort] = useState<SortingState>([
    { id: "collectedAt", desc: true },
  ]);
  const [type, setType] = useState("all");
  const filtered = useMemo(
    () =>
      records.filter(
        (r) =>
          (!search ||
            `${r.title} ${r.summary} ${r.agency} ${r.notes}`
              .toLowerCase()
              .includes(search.toLowerCase())) &&
          (country === "all" || r.country === country) &&
          (category === "all" || r.category === category) &&
          (source === "all" || r.sourceId === source) &&
          (tab === "all" ||
            (tab === "saved" && r.saved) ||
            (tab === "changes" && r.versions.length > 1) ||
            (tab === "matched" &&
              matchTerms(r.title + " " + r.summary).length > 0)) &&
          (type === "all" ||
            new RegExp(type, "i").test(r.title + " " + r.summary)),
      ),
    [records, search, country, category, source, tab, type],
  );
  const columns = useMemo<ColumnDef<typeof features, Intelligence>[]>(
    () => [
      {
        id: "saved",
        header: () => <Bookmark size={14} />,
        cell: ({ row }) => (
          <button
            className={`save-button ${row.original.saved ? "saved" : ""}`}
            disabled={!canWrite}
            aria-label={
              row.original.saved
                ? t("관심 정보 해제", "Unsave item")
                : t("관심 정보 저장", "Save item")
            }
            onClick={(e) => {
              e.stopPropagation();
              onSave(row.original);
            }}
          >
            <Bookmark
              size={16}
              fill={row.original.saved ? "currentColor" : "none"}
            />
          </button>
        ),
      },
      {
        accessorKey: "title",
        header: t("제목", "Title"),
        cell: ({ row }) => (
          <button
            className="record-title"
            onClick={() => onSelect(row.original.id)}
          >
            <span className={`record-file ${row.original.category}`}>
              <FileText size={17} />
            </span>
            <span>
              <strong>{row.original.title}</strong>
              <small>
                {row.original.agency}
                <span className="inline-separator">/</span>
                {row.original.country}
                {row.original.versions.length > 1 && (
                  <span className="updated-mark">{t("변경됨", "Updated")}</span>
                )}
              </small>
            </span>
          </button>
        ),
      },
      {
        accessorKey: "category",
        header: t("분류", "Category"),
        cell: ({ getValue }) => {
          const c = String(getValue());
          return <span className="tag">{t(...categoryNames[c])}</span>;
        },
      },
      {
        accessorKey: "sourceId",
        header: t("출처", "Source"),
        cell: ({ getValue }) => (
          <span className="source-cell">
            {sources.find((s) => s.id === getValue())?.name ??
              String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: view === "pipeline" ? "stage" : "publishedAt",
        header:
          view === "pipeline"
            ? t("진행 상태", "Stage")
            : t("발행일", "Published"),
        cell: ({ row }) =>
          view === "pipeline" ? (
            <span className="tag">{t(...stageNames[row.original.stage])}</span>
          ) : (
            <span className="date-cell">
              {formatDate(row.original.publishedAt, lang)}
            </span>
          ),
      },
      {
        accessorKey: view === "pipeline" ? "owner" : "deadline",
        header:
          view === "pipeline" ? t("담당자", "Owner") : t("마감일", "Deadline"),
        cell: ({ row }) =>
          view === "pipeline" ? (
            row.original.owner || t("미지정", "Unassigned")
          ) : (
            <span
              className={
                row.original.deadline &&
                Date.parse(row.original.deadline) <
                  Date.parse(row.original.collectedAt)
                  ? "date-cell muted"
                  : "date-cell"
              }
            >
              {formatDate(row.original.deadline, lang)}
            </span>
          ),
      },
      {
        accessorKey: "collectedAt",
        header: t("수집일", "Collected"),
        cell: ({ getValue }) => (
          <span className="date-cell">
            {formatDate(String(getValue()), lang)}
          </span>
        ),
      },
    ],
    [t, lang, canWrite, onSave, onSelect, sources, view],
  );
  const table = useTable({
    features,
    data: filtered,
    columns,
    state: { sorting: sort },
    onSortingChange: setSort,
    initialState: { pagination: { pageSize: 12, pageIndex: 0 } },
  });
  return (
    <section className="intelligence-list">
      <div
        className="view-tabs"
        role="tablist"
        aria-label={t("목록 보기", "List views")}
      >
        {[
          ["all", t("전체", "All items")],
          ["matched", t("기술 키워드 일치", "Matching terms")],
          ["changes", t("변경 사항", "Changes")],
          ["saved", t("관심 정보", "Saved")],
        ].map(([id, label]) => (
          <button
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "selected" : ""}
            key={id}
            onClick={() => setTab(id)}
          >
            {label}
            {id === "all" && <span>{records.length}</span>}
          </button>
        ))}
      </div>
      <div className="filters">
        <SlidersHorizontal size={14} />
        <select
          aria-label={t("지역 필터", "Country filter")}
          value={country}
          onChange={(e) => setCountry(e.target.value)}
        >
          <option value="all">{t("모든 지역", "All regions")}</option>
          {[...new Set(records.map((r) => r.country))].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          aria-label={t("분류 필터", "Category filter")}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="all">{t("모든 분류", "All categories")}</option>
          {Object.entries(categoryNames).map(([id, n]) => (
            <option value={id} key={id}>
              {t(...n)}
            </option>
          ))}
        </select>
        <select
          aria-label={t("출처 필터", "Source filter")}
          value={source}
          onChange={(e) => setSource(e.target.value)}
        >
          <option value="all">{t("모든 출처", "All sources")}</option>
          {sources
            .filter((s) => records.some((r) => r.sourceId === s.id))
            .map((s) => (
              <option value={s.id} key={s.id}>
                {s.name}
              </option>
            ))}
        </select>
        {view === "opportunities" && (
          <select
            aria-label={t("기회 유형", "Opportunity type")}
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="all">
              {t("모든 지원 유형", "All opportunity types")}
            </option>
            <option value="입주|오피스|공간|office|incubat">
              {t("입주 · 업무공간", "Office & incubation")}
            </option>
            <option value="투자|IR|accelerat|창공">
              {t("투자 · 육성 프로그램", "Investment & acceleration")}
            </option>
            <option value="R&D|연구|research">R&D</option>
            <option value="입찰|조달|procurement">
              {t("입찰 · 조달", "Procurement")}
            </option>
          </select>
        )}
        <span className="filter-results">
          {filtered.length}
          {t("건", " results")}
        </span>
      </div>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            {table.getHeaderGroups().map((g) => (
              <tr key={g.id}>
                {g.headers.map((h) => (
                  <th key={h.id}>
                    {h.column.getCanSort() ? (
                      <button onClick={h.column.getToggleSortingHandler()}>
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        <ArrowDownUp size={11} />
                      </button>
                    ) : (
                      flexRender(h.column.columnDef.header, h.getContext())
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id}>
                {row.getAllCells().map((cell) => (
                  <td key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!filtered.length && (
        <div className="empty-state">
          <span className="empty-icon">
            {search ? <Search size={23} /> : <Inbox size={23} />}
          </span>
          <h3>
            {search
              ? t("검색 결과가 없습니다", "No results found")
              : t(
                  "아직 수집된 정보가 없습니다",
                  "No collected intelligence yet",
                )}
          </h3>
          <p>
            {search
              ? t(
                  "검색어 또는 필터를 변경하세요.",
                  "Try another keyword or filter.",
                )
              : t(
                  "수집 소스에서 연결 상태를 확인하고 수집을 시작하세요.",
                  "Check source connections and start a collection.",
                )}
          </p>
          {!search && (
            <Link href="/sources" className="text-link">
              {t("수집 소스 확인", "View data sources")}
              <ArrowUpRight size={13} />
            </Link>
          )}
        </div>
      )}
      <div className="pagination">
        <span>
          {t("표시", "Showing")}{" "}
          {filtered.length ? table.state.pagination.pageIndex * 12 + 1 : 0}–
          {Math.min(
            (table.state.pagination.pageIndex + 1) * 12,
            filtered.length,
          )}{" "}
          / {filtered.length}
        </span>
        <div>
          <span>
            {table.state.pagination.pageIndex + 1} /{" "}
            {Math.max(1, table.getPageCount())}
          </span>
          <Button
            size="icon"
            disabled={!table.getCanPreviousPage()}
            aria-label={t("이전 페이지", "Previous page")}
            onClick={() => table.previousPage()}
          >
            <ChevronLeft size={14} />
          </Button>
          <Button
            size="icon"
            disabled={!table.getCanNextPage()}
            aria-label={t("다음 페이지", "Next page")}
            onClick={() => table.nextPage()}
          >
            <ChevronRight size={14} />
          </Button>
        </div>
      </div>
    </section>
  );
}
