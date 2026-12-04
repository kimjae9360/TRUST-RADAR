"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ExternalLink,
  ArrowUpRight,
  Search,
  Building2,
  Files,
} from "lucide-react";
import type { Workspace } from "@/lib/domain";
import { formatDate } from "@/lib/domain";
import {
  publicDocumentIndex,
  relatedCompanies,
  documentKinds,
} from "@/lib/intelligence-index";
import references from "@/lib/company-references.json";
import { useLocale } from "./context";
import { DocumentCards } from "./document-cards";
import { Button } from "./ui/button";
import { ProductComparison } from "./product-comparison";
import { CompanyFactSheet } from "./company-fact-sheet";
import { CompanyDirectory } from "./company-directory";
import { companyNewsLinks, koreanPublisherLabel } from "@/lib/company-news";
export function CompanyInformation({
  state,
  search,
  onSelect,
  action,
  canAdmin,
}: {
  state: Workspace;
  search: string;
  onSelect: (id: string) => void;
  action: (v: Record<string, unknown>) => void;
  canAdmin: boolean;
}) {
  const { t, lang } = useLocale();
  const params = useSearchParams();
  const requested = state.companies.find((c) => c.id === params.get("company"));
  const [region, setRegion] = useState(
    params.get("region") === "GLOBAL" || requested?.country === "GLOBAL"
      ? "GLOBAL"
      : "KR",
  );
  const [tab, setTab] = useState("overview");
  const [kind, setKind] = useState("all");
  const [docSearch, setDocSearch] = useState("");
  const [page, setPage] = useState(0);
  const [articlesOnly, setArticlesOnly] = useState(false);
  const allDocs = publicDocumentIndex(state);
  const visible = state.companies.filter(
    (c) =>
      (region === "KR" ? c.country === "KR" : c.country !== "KR") &&
      `${c.name} ${references.find((r) => r.companyId === c.id)?.description ?? ""}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const selected =
    requested && visible.some((c) => c.id === requested.id)
      ? requested
      : undefined;
  if (!selected)
    return (
      <CompanyDirectory
        companies={visible}
        allCompanies={state.companies}
        documents={allDocs}
        region={region}
        onRegion={setRegion}
      />
    );
  const reference = references.find((r) => r.companyId === selected.id);
  const newsLinks = companyNewsLinks(selected);
  const newsSource = state.sources.find(
    (s) => s.id === `company-news-${selected.id}`,
  );
  const sources = state.sources.filter((s) => s.companyId === selected.id);
  const records = state.records.filter(
    (r) =>
      r.topic !== "unverified-company-candidate" &&
      relatedCompanies(r, state.companies).some((c) => c.id === selected.id),
  );
  const updates = records
    .filter((r) => r.topic !== "company-news" || koreanPublisherLabel(r.agency))
    .filter(
      (r) => !sources.some((s) => s.kind === "website" && s.url === r.url),
    )
    .sort((a, b) =>
      (b.publishedAt ?? b.collectedAt).localeCompare(
        a.publishedAt ?? a.collectedAt,
      ),
    );
  const docs = allDocs.filter((d) => d.companyId === selected.id);
  const internal = state.documents.filter(
    (d) => d.companyId === selected.id && !d.originUrl,
  );
  const filtered = docs.filter(
    (d) =>
      (kind === "all" || d.kind === kind) &&
      `${d.title} ${d.rawTitle}`
        .toLowerCase()
        .includes(docSearch.toLowerCase()),
  );
  const current = Math.min(
    page,
    Math.max(0, Math.ceil(filtered.length / 9) - 1),
  );
  const reset = () => {
    setTab("overview");
    setKind("all");
    setDocSearch("");
    setPage(0);
  };
  return (
    <div className="company-information">
      <div
        className="workspace-section-nav"
        role="tablist"
        aria-label={t("기업 지역", "Company region")}
      >
        {[
          ["KR", "국내 기업", "Korean companies"],
          ["GLOBAL", "해외 기업", "Global companies"],
        ].map(([id, ko, en]) => (
          <button
            role="tab"
            aria-selected={region === id}
            key={id}
            onClick={() => {
              setRegion(id);
              reset();
            }}
          >
            {t(ko, en)}
            <span>
              {
                state.companies.filter((c) =>
                  id === "KR" ? c.country === "KR" : c.country !== "KR",
                ).length
              }
            </span>
          </button>
        ))}
      </div>
      <div className="company-workbench company-dossier-layout">
        <Link
          className="company-back-link"
          href={`/competitors?region=${region}`}
        >
          {t("← 기업 목록", "← Company directory")}
        </Link>
        <section className="company-dossier">
          <header className="dossier-header">
            <div className="dossier-identity">
              <span className="company-monogram">
                {selected.name.slice(0, 1)}
              </span>
              <div>
                <small>
                  {selected.country === "KR"
                    ? t("대한민국", "South Korea")
                    : t("글로벌", "Global")}
                </small>
                <h2>{selected.name}</h2>
              </div>
            </div>
            <div className="dossier-links">
              <a href={selected.url} target="_blank" rel="noopener noreferrer">
                {t("공식 홈페이지", "Website")}
                <ExternalLink size={13} />
              </a>
              <Link
                href={`/documents?company=${encodeURIComponent(selected.id)}`}
              >
                {t("전체 문서", "All documents")}
                <Files size={13} />
              </Link>
            </div>
          </header>
          <div
            className="dossier-nav"
            role="tablist"
            aria-label={t("기업 정보", "Company information")}
          >
            {[
              ["overview", "기업 개요", "Overview"],
              ["history", "사업 이력", "Company history"],
              ["compare", "당사 제품 비교", "Compare Trust Gateway"],
              [
                "documents",
                `문서 ${docs.length + internal.length}`,
                `Documents ${docs.length + internal.length}`,
              ],
              [
                "updates",
                `뉴스·동향 ${updates.length}`,
                `News & updates ${updates.length}`,
              ],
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
          {tab === "overview" ? (
            <>
              <CompanyFactSheet companyId={selected.id} compact />
              <div className="dossier-overview">
                <div className="dossier-main">
                  <section className="dossier-section">
                    <h3>{t("회사 소개", "Company overview")}</h3>
                    {reference?.description ? (
                      <>
                        <p className="company-description">
                          {reference.description}
                        </p>
                        <a
                          className="evidence-caption"
                          href={reference.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {t(
                            "공식 홈페이지 소개 문구",
                            "Official website description",
                          )}
                          <ExternalLink size={11} />
                          <span>{formatDate(reference.checkedAt, lang)}</span>
                        </a>
                      </>
                    ) : (
                      <p className="inline-empty">
                        {t(
                          "공식 소개 자료 확인 필요",
                          "Official company description needs verification",
                        )}
                      </p>
                    )}
                  </section>
                  <section className="dossier-section">
                    <div className="section-title-row">
                      <h3>{t("제품·솔루션", "Products & solutions")}</h3>
                      <small>{t("공식 사이트 링크", "Official links")}</small>
                    </div>
                    <div className="product-links">
                      {reference?.products.map((p) => (
                        <a
                          href={p.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          key={p.url}
                        >
                          <Building2 size={16} />
                          <strong>{p.title}</strong>
                          <ArrowUpRight size={14} />
                        </a>
                      ))}
                    </div>
                    {!reference?.products.length && (
                      <a
                        className="inline-empty"
                        href={selected.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {t("공식 제품 확인", "View official products")}
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </section>
                  <section className="dossier-section">
                    <div className="section-title-row">
                      <h3>{t("주요 문서", "Key documents")}</h3>
                      <button onClick={() => setTab("documents")}>
                        {t("전체 문서", "All documents")}
                        <ArrowUpRight size={13} />
                      </button>
                    </div>
                    <DocumentCards
                      documents={[...docs]
                        .sort(
                          (a, b) =>
                            Number(
                              ["company", "ir", "datasheet"].includes(b.kind),
                            ) -
                            Number(
                              ["company", "ir", "datasheet"].includes(a.kind),
                            ),
                        )
                        .slice(0, 3)}
                    />
                    {!docs.length && (
                      <p className="inline-empty">
                        {t(
                          "공개 문서 수집 대기",
                          "Public document collection pending",
                        )}
                      </p>
                    )}
                  </section>
                </div>
                <aside className="dossier-side">
                  <section className="dossier-section">
                    <h3>{t("공식 자료 수집", "Official sources")}</h3>
                    {sources.map((s) => (
                      <div className="dossier-source" key={s.id}>
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {s.name}
                          <ExternalLink size={12} />
                        </a>
                        <span className={s.error ? "error-text" : "muted"}>
                          {s.error ??
                            (s.lastSuccess
                              ? `${t("확인", "Checked")} ${formatDate(s.lastSuccess, lang)}`
                              : t("수집 대기", "Pending"))}
                        </span>
                      </div>
                    ))}
                    {!sources.length && (
                      <Link href="/sources">
                        {t("연결 소스 확인", "Review sources")}
                        <ArrowUpRight size={13} />
                      </Link>
                    )}
                  </section>
                  <section className="dossier-section">
                    <h3>{t("최근 동향", "Recent updates")}</h3>
                    {updates.slice(0, 4).map((r) => (
                      <button
                        className="dossier-update"
                        key={r.id}
                        onClick={() => onSelect(r.id)}
                      >
                        <strong>{r.title}</strong>
                        <small>
                          {r.agency} ·{" "}
                          {formatDate(r.publishedAt ?? r.collectedAt, lang)}
                        </small>
                      </button>
                    ))}
                    {!updates.length && (
                      <p className="inline-empty">
                        {t("연결된 뉴스가 없습니다.", "No connected news.")}
                      </p>
                    )}
                  </section>
                </aside>
              </div>
            </>
          ) : tab === "history" ? (
            <CompanyFactSheet companyId={selected.id} />
          ) : tab === "compare" ? (
            <ProductComparison
              key={selected.id}
              state={state}
              companyId={selected.id}
              action={action}
              canAdmin={canAdmin}
            />
          ) : tab === "documents" ? (
            <section className="dossier-documents">
              <div className="library-toolbar">
                <label className="inline-search">
                  <Search size={14} />
                  <input
                    aria-label={t("기업 문서 검색", "Search company documents")}
                    placeholder={t("문서명 검색", "Search documents")}
                    value={docSearch}
                    onChange={(e) => {
                      setDocSearch(e.target.value);
                      setPage(0);
                    }}
                  />
                </label>
                <select
                  aria-label={t("기업 문서 종류", "Company document type")}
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
              </div>
              <DocumentCards
                documents={filtered.slice(current * 9, (current + 1) * 9)}
              />
              {!filtered.length && (
                <p className="inline-empty">
                  {t("해당 문서가 없습니다.", "No matching documents.")}{" "}
                  <Link href={`/documents?company=${selected.id}&tab=internal`}>
                    {t("보유 자료 등록", "Upload documents")}
                  </Link>
                </p>
              )}
              <div className="pagination">
                <span>
                  {filtered.length} {t("개 자료", "documents")}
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
                    {current + 1} /{" "}
                    {Math.max(1, Math.ceil(filtered.length / 9))}
                  </span>
                  <Button
                    size="sm"
                    disabled={(current + 1) * 9 >= filtered.length}
                    onClick={() => setPage(current + 1)}
                  >
                    {t("다음", "Next")}
                  </Button>
                </div>
              </div>
              {internal.map((d) => (
                <a
                  className="uploaded-document-row"
                  href={`/api/documents?id=${d.id}`}
                  key={d.id}
                >
                  {d.name}
                  <span>
                    {d.classification} · v{d.version}
                  </span>
                </a>
              ))}
            </section>
          ) : (
            <section className="dossier-section">
              <div className="company-news-tools">
                <div>
                  <h3>
                    {t(
                      "회사명으로 나온 국내 기사",
                      "Korean coverage by company name",
                    )}
                  </h3>
                  <p>
                    {t(
                      "회사명·별칭으로 Google News RSS를 확인합니다. 기사 전문은 원문에서 확인하세요.",
                      "Searches company names and aliases in Google News RSS. Read full articles at their publishers.",
                    )}
                  </p>
                  <small>
                    {newsSource?.error
                      ? t(
                          `수집 오류: ${newsSource.error}`,
                          `Collection error: ${newsSource.error}`,
                        )
                      : newsSource?.lastSuccess
                        ? t(
                            `마지막 확인 ${new Date(newsSource.lastSuccess).toLocaleString("ko-KR")}`,
                            `Last checked ${new Date(newsSource.lastSuccess).toLocaleString("en-US")}`,
                          )
                        : t(
                            "회사별 자동 검색 수집 대기",
                            "Company search pending",
                          )}
                  </small>
                </div>
                <div className="company-news-actions">
                  <a
                    href={newsLinks.naver}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("네이버 뉴스 검색", "Naver News")}
                    <ExternalLink size={14} />
                  </a>
                  <a
                    href={newsLinks.google}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("구글 뉴스 검색", "Google News")}
                    <ExternalLink size={14} />
                  </a>
                </div>
              </div>
              <p className="muted">
                {t(
                  "네이버는 외부 검색 링크이며 자동 수집 API는 연결하지 않았습니다. 검색 결과는 누락·동명이인 가능성이 있습니다.",
                  "Naver opens an external search; its API is not connected. Search coverage and name matches may be incomplete.",
                )}
              </p>
              <label className="saved-program-filter">
                <input
                  type="checkbox"
                  checked={articlesOnly}
                  onChange={(e) => setArticlesOnly(e.target.checked)}
                />
                {t("언론 기사만", "Press coverage only")}
              </label>
              {updates
                .filter(
                  (r) =>
                    !articlesOnly ||
                    r.category === "news" ||
                    r.topic === "company-news",
                )
                .map((r) => (
                  <button
                    className="dossier-update"
                    key={r.id}
                    onClick={() => onSelect(r.id)}
                  >
                    <strong>{r.title}</strong>
                    {r.summary !== r.title && <p>{r.summary.slice(0, 180)}</p>}
                    <small>
                      {r.agency} ·{" "}
                      {formatDate(r.publishedAt ?? r.collectedAt, lang)}
                    </small>
                  </button>
                ))}
              {!updates.length && (
                <p className="inline-empty">
                  {t("연결된 뉴스가 없습니다.", "No connected news.")}
                </p>
              )}
            </section>
          )}
        </section>
      </div>
    </div>
  );
}
