"use client";
import { useState } from "react";
import Link from 'next/link';
import {useQuery} from '@tanstack/react-query';
import { useSearchParams } from "next/navigation";
import { Upload, Files } from "lucide-react";
import type { Workspace } from "@/lib/domain";
import { documentKinds, publicDocumentIndex } from "@/lib/intelligence-index";
import { useLocale } from "./context";
import { DocumentsView } from "./management";
import { DocumentCards } from "./document-cards";
import { Button } from "./ui/button";
export function DocumentLibrary({
  state,
  search,
  onUpload,
  busy,
  canWrite,
}: {
  state: Workspace;
  search: string;
  onUpload: (f: FormData) => void;
  busy: boolean;
  canWrite: boolean;
}) {
  const { t } = useLocale();
  const params = useSearchParams();
  const [tab, setTab] = useState(
    params.get("tab") === "internal" ? "internal" : "companies",
  );
  const [company, setCompany] = useState(params.get("company") ?? "all");
  const [kind, setKind] = useState("all");
  const [year, setYear] = useState("all");
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState("year");
  const docs = publicDocumentIndex(state);
  const lookup=useQuery<{documents:{id:string}[]}>({queryKey:['library-search',search,state.documents.length],enabled:!!search,queryFn:async()=>{const r=await fetch('/api/documents?query='+encodeURIComponent(search));if(!r.ok)throw new Error('문서 검색 실패');return r.json()}});
  const scope = docs.filter((d) =>
    tab === "companies"
      ? !!d.companyId||d.sourceGroup==='company'
      : tab === "programs"
        ? d.kind === "application"
        : !d.companyId && d.sourceGroup!=='company' && d.kind !== "application",
  );
  const filtered = scope
    .filter(
      (d) =>
        (company === "all" || d.companyId === company) &&
        (kind === "all" || d.kind === kind) &&
        (year === "all" || d.year === year) &&
        (`${d.title} ${d.rawTitle} ${d.publisher}`
          .toLowerCase()
          .includes(search.toLowerCase()) || !!d.documentId&&!!lookup.data?.documents.some(v=>v.id===d.documentId)),
    )
    .sort((a, b) =>
      sort === "title"
        ? a.title.localeCompare(b.title)
        : sort === "observed"
          ? b.collectedAt.localeCompare(a.collectedAt)
          : (b.year ?? "").localeCompare(a.year ?? ""),
    );
  const current = Math.min(
    page,
    Math.max(0, Math.ceil(filtered.length / 12) - 1),
  );
  return (
    <div className="library-workspace">
      <div className="library-hub-nav"><Link href="/documents" aria-current="page">{t('공개·사내 자료','Document library')}</Link><Link href="/decks">{t('사내 IR 덱','Internal IR decks')}</Link></div>
      <div
        className="workspace-section-nav"
        role="tablist"
        aria-label={t("자료 구분", "Library collections")}
      >
        {[
          ["companies", "기업 문서", "Company documents"],
          ["research", "정책·기술", "Policy & technology"],
          ["programs", "공고·신청서", "Applications"],
          ["internal", "내부 자료", "Internal documents"],
        ].map(([id, ko, en]) => (
          <button
            role="tab"
            aria-selected={tab === id}
            key={id}
            onClick={() => {
              setTab(id);
              setCompany("all");
              setKind("all");
              setYear("all");
              setPage(0);
            }}
          >
            {t(ko, en)}
          </button>
        ))}
        <Button
          className="library-upload"
          disabled={!canWrite}
          onClick={() => setTab("internal")}
        >
          <Upload size={14} />
          {t("내부 자료 등록", "Upload internal document")}
        </Button>
      </div>
      {tab === "internal" ? (
        <DocumentsView
          companies={state.companies}
          records={[]}
          documents={state.documents.filter(d=>!d.originUrl)}
          search={search}
          onUpload={onUpload}
          busy={busy}
          canWrite={canWrite}
        />
      ) : (
        <>
          <div className="library-toolbar">
            {tab === "companies" && (
              <select
                aria-label={t("기업 필터", "Company filter")}
                value={company}
                onChange={(e) => {
                  setCompany(e.target.value);
                  setPage(0);
                }}
              >
                <option value="all">{t("전체 기업", "All companies")}</option>
                {state.companies.map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
            <select
              aria-label={t("문서 분류", "Document class")}
              value={kind}
              onChange={(e) => {
                setKind(e.target.value);
                setPage(0);
              }}
            >
              {documentKinds.map(([id, ko, en]) => (
                <option value={id} key={id}>
                  {t(ko, en)}
                </option>
              ))}
            </select>
            <select
              aria-label={t("문서 연도", "Document year")}
              value={year}
              onChange={(e) => {
                setYear(e.target.value);
                setPage(0);
              }}
            >
              <option value="all">{t("전체 연도", "All years")}</option>
              {[...new Set(scope.map((d) => d.year).filter(Boolean))]
                .sort()
                .reverse()
                .map((y) => (
                  <option key={y!} value={y!}>
                    {y}
                  </option>
                ))}
            </select>
            <select
              aria-label={t("문서 정렬", "Document sort")}
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(0);
              }}
            >
              <option value="year">{t("최신 연도순", "Newest year")}</option>
              <option value="observed">
                {t("최근 수집순", "Recently observed")}
              </option>
              <option value="title">{t("문서명순", "Title")}</option>
            </select>
            <span className="result-count">
              {filtered.length} {t("개 자료", "documents")}
            </span>
          </div>
          <DocumentCards
            documents={filtered.slice(current * 12, (current + 1) * 12)}
          />
          {!filtered.length && (
            <div className="empty-state">
              <Files size={24} />
              <h3>
                {t("조건에 맞는 문서가 없습니다", "No matching documents")}
              </h3>
              <Button
                onClick={() => {
                  setCompany("all");
                  setKind("all");
                  setYear("all");
                  setPage(0);
                }}
              >
                {t("필터 초기화", "Reset filters")}
              </Button>
            </div>
          )}
          <div className="pagination">
            <span>
              {filtered.length ? current * 12 + 1 : 0}–
              {Math.min((current + 1) * 12, filtered.length)} /{" "}
              {filtered.length}
            </span>
            <div>
              <span>
                {current + 1} / {Math.max(1, Math.ceil(filtered.length / 12))}
              </span>
              <Button
                size="sm"
                aria-label={t("이전 문서 페이지", "Previous document page")}
                disabled={!current}
                onClick={() => setPage(current - 1)}
              >
                {t("이전", "Previous")}
              </Button>
              <Button
                size="sm"
                aria-label={t("다음 문서 페이지", "Next document page")}
                disabled={(current + 1) * 12 >= filtered.length}
                onClick={() => setPage(current + 1)}
              >
                {t("다음", "Next")}
              </Button>
            </div>
          </div>
          <p className="library-note">
            {t(
              "종류·연도는 제목과 링크 기준입니다. 보유본은 추출된 본문까지 검색합니다.",
              "Types and years are derived from titles and links. Saved copies include extracted full text in search.",
            )}
          </p>
          <div className="library-related"><Link href="/research">{t('정책·기관 리서치','Policy & institutions')}</Link><Link href="/institutions">{t('기관·지원처 안내','Institution directory')}</Link></div>
        </>
      )}
    </div>
  );
}
