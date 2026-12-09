"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  ExternalLink,
  RefreshCw,
  Plus,
  Trash2,
  Download,
  FileText,
  Check,
  AlertCircle,
  Search,
  Upload,
  LockKeyhole,
  Building2,
} from "lucide-react";
import type { Workspace, Company, Document, Intelligence } from "@/lib/domain";
import { formatDate } from "@/lib/domain";
import { useLocale } from "./context";
import { Button } from "./ui/button";
export type Action = (body: Record<string, unknown>) => void;
function publicClass(title: string, url: string) {
  const value = title + " " + url;
  if (/ir[_ -]?book|presentation/i.test(value)) return "IR Deck";
  if (/datasheet|data-sheet/i.test(value)) return "Datasheet";
  if (/white.?paper/i.test(value)) return "White Paper";
  if (/brochure/i.test(value)) return "Product Brochure";
  return "Other";
}
export function SourcesView({
  state,
  collect,
  busy,
  action,
  canAdmin,
}: {
  state: Workspace;
  collect: (id?: string) => void;
  busy: boolean;
  action: Action;
  canAdmin: boolean;
}) {
  const { t, lang } = useLocale();
  const [filter, setFilter] = useState("all");
  return (
    <>
      <div className="section-toolbar">
        <div className="view-tabs compact">
          {[
            ["all", t("전체 소스", "All sources")],
            ["connected", t("수집기 연결", "Connectors")],
            ["pending", t("연결 대기", "Pending")],
            ["error", t("오류", "Errors")],
          ].map(([id, n]) => (
            <button
              key={id}
              className={filter === id ? "selected" : ""}
              onClick={() => setFilter(id)}
            >
              {n}
            </button>
          ))}
        </div>
        <span className="muted">
          {t(
            "발행 주기는 원본 기관 기준",
            "Publication timing depends on the source",
          )}
        </span>
      </div>
      <div className="table-scroll">
        <table className="data-table source-table">
          <thead>
            <tr>
              {[
                t("소스", "Source"),
                t("연결 상태", "Status"),
                t("인증 · 수집 범위", "Access & scope"),
                t("최근 성공", "Last success"),
                t("주기", "Interval"),
                t("작업", "Action"),
              ].map((n) => (
                <th key={n}>{n}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {state.sources
              .filter(
                (s) =>
                  filter === "all" ||
                  (filter === "connected" && s.connector !== "none") ||
                  (filter === "pending" && s.connector === "none") ||
                  (filter === "error" && s.error),
              )
              .map((s) => (
                <tr key={s.id}>
                  <td>
                    <a
                      className="source-name"
                      target="_blank"
                      rel="noopener noreferrer"
                      href={s.url}
                    >
                      {s.name}
                      <ExternalLink size={12} />
                    </a>
                    <small>
                      {s.country} / {s.kind.toUpperCase()}
                    </small>
                  </td>
                  <td>
                    <span
                      className={`status ${s.error ? "error" : s.lastSuccess ? "success" : s.connector === "none" ? "pending" : "ready"}`}
                    >
                      <i />
                      {s.error
                        ? t("수집 실패", "Failed")
                        : s.lastSuccess
                          ? t("수집 확인", "Collected")
                          : s.connector === "none" || s.configured === false
                            ? t("미연결", "Not connected")
                            : t("수집 대기", "Ready")}
                    </span>
                    {s.error && <small className="error-text">{s.error}</small>}
                  </td>
                  <td>
                    <span>{s.auth}</span>
                    <small>{s.scope}</small>
                    <details>
                      <summary>
                        {t("이용조건 · 호출 정책", "Terms & rate policy")}
                      </summary>
                      <p>{s.policy}</p>
                      <a
                        href={s.termsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-link"
                      >
                        {t("공식 안내", "Official documentation")}
                        <ExternalLink size={11} />
                      </a>
                    </details>
                  </td>
                  <td>
                    <span className="date-cell">
                      {s.lastSuccess
                        ? new Date(s.lastSuccess).toLocaleString(
                            lang === "ko" ? "ko-KR" : "en-US",
                          )
                        : t("미수집", "Never collected")}
                    </span>
                    <small>
                      {t("최근 시도", "Attempt")}:{" "}
                      {s.lastAttempt
                        ? new Date(s.lastAttempt).toLocaleString(
                            lang === "ko" ? "ko-KR" : "en-US",
                          )
                        : t("없음", "None")}
                    </small>
                  </td>
                  <td>
                    <select
                      aria-label={`${s.name} ${t("수집 주기", "interval")}`}
                      disabled={!canAdmin || s.connector === "none"}
                      value={s.intervalMinutes}
                      onChange={(e) =>
                        action({
                          action: "source",
                          id: s.id,
                          enabled: s.enabled,
                          intervalMinutes: Number(e.target.value),
                        })
                      }
                    >
                      {[5, 15, 30, 60, 360, 1440].map((v) => (
                        <option key={v} value={v}>
                          {v < 60
                            ? `${v} ${t("분", "min")}`
                            : `${v / 60} ${t("시간", "h")}`}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <Button
                      size="sm"
                      disabled={
                        busy ||
                        s.connector === "none" ||
                        s.configured === false ||
                        !canAdmin
                      }
                      onClick={() => collect(s.id)}
                    >
                      <RefreshCw size={13} />
                      {t("수집", "Collect")}
                    </Button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <section className="log-section">
        <h2>{t("최근 수집 기록", "Collection log")}</h2>
        {state.logs.length ? (
          <div className="log-list">
            {state.logs.slice(0, 15).map((l) => (
              <div key={l.id}>
                {l.status === "success" ? (
                  <Check size={14} className="success-text" />
                ) : (
                  <AlertCircle size={14} className="error-text" />
                )}
                <strong>
                  {state.sources.find((s) => s.id === l.sourceId)?.name ??
                    l.sourceId}
                </strong>
                <span>
                  {l.error ??
                    t(
                      `신규 ${l.added}건 · 변경 ${l.changed}건`,
                      `${l.added} new · ${l.changed} changed`,
                    )}
                </span>
                <time>
                  {new Date(l.finishedAt).toLocaleString(
                    lang === "ko" ? "ko-KR" : "en-US",
                  )}
                </time>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">
            {t(
              "수집을 실행하면 성공·실패 이력이 기록됩니다.",
              "Run a collection to see success and failure history.",
            )}
          </p>
        )}
      </section>
    </>
  );
}
export function CompaniesView({
  companies,
  action,
  onMonitor,
  busy,
  canAdmin,
}: {
  companies: Company[];
  action: Action;
  onMonitor: (id: string) => void;
  busy: boolean;
  canAdmin: boolean;
}) {
  const { t } = useLocale();
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  return (
    <>
      <div className="section-toolbar">
        <div className="inline-search">
          <Search size={14} />
          <input
            aria-label={t("기업 검색", "Search companies")}
            placeholder={t("기업 검색", "Search companies")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Button disabled={!canAdmin} onClick={() => setAdding(!adding)}>
          <Plus size={14} />
          {t("기업 추가", "Add company")}
        </Button>
      </div>
      {adding && (
        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            action({
              action: "company-add",
              name: f.get("name"),
              url: f.get("url"),
              country: f.get("country"),
            });
            setAdding(false);
          }}
        >
          <input
            name="name"
            placeholder={t("기업명", "Company name")}
            aria-label={t("기업명", "Company name")}
            required
            maxLength={100}
          />
          <input
            name="url"
            type="url"
            placeholder="https://"
            aria-label={t("공식 홈페이지", "Official website")}
            required
          />
          <select name="country" aria-label={t("기업 지역", "Company region")}>
            <option value="KR">Korea</option>
            <option value="GLOBAL">Global</option>
          </select>
          <Button variant="default" type="submit">
            {t("추가", "Add")}
          </Button>
        </form>
      )}
      <div className="table-scroll">
        <table className="data-table company-table">
          <thead>
            <tr>
              {[
                t("기업", "Company"),
                t("지역", "Region"),
                t("모니터링", "Monitoring"),
                t("수집 허용 확인", "Collection permission"),
                t("작업", "Action"),
              ].map((n) => (
                <th key={n}>{n}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {companies
              .filter((c) => c.name.toLowerCase().includes(query.toLowerCase()))
              .map((c) => (
                <tr key={c.id}>
                  <td>
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="company-name"
                    >
                      <span className="company-monogram">
                        {c.name.slice(0, 1)}
                      </span>
                      <strong>{c.name}</strong>
                      <ExternalLink size={12} />
                    </a>
                  </td>
                  <td>{c.country}</td>
                  <td>
                    <label className="check-label">
                      <input
                        type="checkbox"
                        checked={c.watching}
                        disabled={!canAdmin}
                        onChange={(e) =>
                          action({
                            action: "company-update",
                            id: c.id,
                            watching: e.target.checked,
                          })
                        }
                      />
                      {t("추적", "Watch")}
                    </label>
                    <details className="company-pages">
                      <summary>{t("관찰 페이지", "Observed pages")}</summary>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const form = new FormData(e.currentTarget);
                          action({
                            action: "company-update",
                            id: c.id,
                            pages: String(form.get("pages") ?? "")
                              .split("\n")
                              .map((x) => x.trim())
                              .filter(Boolean),
                          });
                        }}
                      >
                        <textarea
                          name="pages"
                          aria-label={`${c.name} ${t("관찰 페이지", "observed pages")}`}
                          defaultValue={(c.pages?.length
                            ? c.pages
                            : [c.url]
                          ).join("\n")}
                          rows={3}
                          disabled={!canAdmin}
                        />
                        <small>
                          {t(
                            "같은 공식 호스트의 IR·제품·뉴스 페이지 최대 3개",
                            "Up to 3 IR, product or news pages on the same official host",
                          )}
                        </small>
                        <Button size="sm" type="submit" disabled={!canAdmin}>
                          {t("페이지 저장", "Save pages")}
                        </Button>
                      </form>
                    </details>
                  </td>
                  <td>
                    <label className="check-label">
                      <input
                        type="checkbox"
                        checked={c.verified}
                        disabled={!canAdmin}
                        onChange={(e) =>
                          action({
                            action: "company-update",
                            id: c.id,
                            verified: e.target.checked,
                          })
                        }
                      />
                      {t("이용조건 검토 완료", "Terms reviewed")}
                    </label>
                  </td>
                  <td>
                    <div className="row-actions">
                      <Button
                        size="sm"
                        disabled={!canAdmin || !c.verified || busy}
                        onClick={() => onMonitor(c.id)}
                      >
                        {t("변경 확인", "Check changes")}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={!canAdmin}
                        aria-label={`${c.name} ${t("삭제", "delete")}`}
                        onClick={() =>
                          action({ action: "company-delete", id: c.id })
                        }
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <p className="footnote">
        {t(
          "기업별 자동 수집은 이용조건 검토가 완료된 공개 페이지에 한해 실행됩니다.",
          "Automatic monitoring runs only on public pages with reviewed collection terms.",
        )}
      </p>
    </>
  );
}
export function DocumentsView({
  companies,
  documents,
  records,
  search,
  onUpload,
  busy,
  canWrite,
}: {
  documents: Document[];
  companies: Company[];
  records: Intelligence[];
  search: string;
  onUpload: (form: FormData) => void;
  busy: boolean;
  canWrite: boolean;
}) {
  const { t, lang } = useLocale();
  const [upload, setUpload] = useState(false);
  const [selected, setSelected] = useState<Document | null>(null);
  const [kind, setKind] = useState("all");
  const [company, setCompany] = useState("all");
  const [documentPage, setDocumentPage] = useState({ key: "", index: 0 });
  const publicDocs = [
    ...new Map(
      records
        .flatMap((r) =>
          (r.documents ?? []).map((d) => ({
            ...d,
            publisher: r.agency,
            companyId: r.companyId,
            collectedAt: r.collectedAt,
          })),
        )
        .map((d) => [d.url, d]),
    ).values(),
  ].filter(
    (d) =>
      `${d.title} ${d.publisher}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (kind === "all" || publicClass(d.title, d.url) === kind) &&
      (company === "all" || d.companyId === company),
  );
  const pageKey = JSON.stringify([search, kind, company]);
  const pageCount = Math.max(1, Math.ceil(publicDocs.length / 12));
  const currentPage =
    documentPage.key === pageKey
      ? Math.min(documentPage.index, pageCount - 1)
      : 0;
  const lookup = useQuery<{ documents: Document[] }>({
    queryKey: ["document-search", search, documents.length],
    enabled: search.length > 0,
    queryFn: async () => {
      const r = await fetch(
        "/api/documents?query=" + encodeURIComponent(search),
      );
      const result = await r.json();
      if (!r.ok) throw new Error(result.error);
      return result;
    },
  });
  const filtered = (
    search && lookup.data ? lookup.data.documents : documents
  ).filter(
    (d) =>
      documents.some((item) => item.id === d.id) &&
      d.classification !== "PDF Preview" &&
      (kind === "all" || d.classification === kind) &&
      (company === "all" || d.companyId === company) &&
      `${d.name} ${d.text} ${d.classification}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <>
      <div className="section-toolbar">
        <select
          aria-label={t("문서 분류", "Document class")}
          value={kind}
          onChange={(e) => {
            setKind(e.target.value);
            setDocumentPage({ key: "", index: 0 });
          }}
        >
          <option value="all">{t("모든 문서", "All documents")}</option>
          {[
            "IR Deck",
            "Product Brochure",
            "Datasheet",
            "White Paper",
            "Other",
          ].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        {lookup.isError && (
          <span className="error-text" role="alert">
            {lookup.error.message}
          </span>
        )}
        <select
          aria-label={t("기업 필터", "Company filter")}
          value={company}
          onChange={(e) => {
            setCompany(e.target.value);
            setDocumentPage({ key: "", index: 0 });
          }}
        >
          <option value="all">
            {t("모든 기업 · 기관", "All companies & institutions")}
          </option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <Button disabled={!canWrite} onClick={() => setUpload(!upload)}>
          <Upload size={14} />
          {t("자료 등록", "Upload document")}
        </Button>
      </div>
      {upload && (
        <form
          className="upload-form"
          onSubmit={(e) => {
            e.preventDefault();
            onUpload(new FormData(e.currentTarget));
            setUpload(false);
          }}
        >
          <label>
            {t("관련 기업", "Related company")}
            <select name="companyId">
              <option value="">{t("기업 미지정", "No company")}</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("문서 파일", "Document file")}
            <input
              type="file"
              name="file"
              required
              accept=".pdf,.hwp,.hwpx,.docx,.pptx,.txt,.md,.csv"
            />
          </label>
          <label>
            {t("문서 종류", "Document class")}
            <select name="classification">
              {[
                "IR Deck",
                "Product Brochure",
                "Datasheet",
                "White Paper",
                "Other",
              ].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            {t("접근 범위", "Visibility")}
            <select name="visibility">
              <option value="team">
                {t("승인된 사용자 공유", "Approved members")}
              </option>
              <option value="private">
                {t("나와 관리자", "Owner & administrator")}
              </option>
            </select>
          </label>
          <p className="muted">
            {t(
              "운영 업로드 4MB · 로컬 50MB. HWP 본문 추출은 지원하지 않습니다.",
              "4MB production / 50MB local. HWP text extraction is unavailable.",
            )}
          </p>
          <Button type="submit" variant="default" disabled={busy}>
            {t("등록", "Upload")}
          </Button>
        </form>
      )}
      <div className="table-scroll document-upload-table">
        <table className="data-table">
          <thead>
            <tr>
              {[
                t("문서명", "Document"),
                t("분류", "Class"),
                t("버전", "Version"),
                t("접근", "Access"),
                t("본문 처리", "Text extraction"),
                t("등록일", "Added"),
                t("작업", "Action"),
              ].map((n) => (
                <th key={n}>{n}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((d) => (
              <tr key={d.id}>
                <td>
                  <button
                    className="record-title"
                    onClick={() => setSelected(d)}
                  >
                    <FileText size={17} />
                    <strong>{d.name}</strong>
                  </button>
                </td>
                <td>
                  <span className="tag">{d.classification}</span>
                </td>
                <td>v{d.version}</td>
                <td>
                  {d.visibility === "private" ? (
                    <LockKeyhole size={14} />
                  ) : (
                    t("내부 공유", "Internal")
                  )}
                </td>
                <td>
                  <span className={`status ${d.text ? "success" : "pending"}`}>
                    <i />
                    {d.text
                      ? t("검색 가능", "Searchable")
                      : d.extractionStatus === "failed"
                        ? t("추출 실패", "Extraction failed")
                        : d.kind === "hwp"
                          ? t("HWP 파서 미연결", "HWP parser unavailable")
                          : t("파서 대기", "Parser pending")}
                    {d.extractionError && (
                      <small className="error-text">{d.extractionError}</small>
                    )}
                  </span>
                </td>
                <td>{formatDate(d.createdAt, lang)}</td>
                <td>
                  <Button size="icon" asChild>
                    <a
                      href={`/api/documents?id=${d.id}`}
                      aria-label={`${d.name} ${t("다운로드", "download")}`}
                    >
                      <Download size={14} />
                    </a>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!filtered.length && !publicDocs.length && (
        <div className="empty-state">
          <FileText size={25} />
          <h3>{t("등록된 자료가 없습니다", "No documents yet")}</h3>
          <p>
            {t(
              "공개 IR·제품소개서 또는 내부 자료를 등록하세요.",
              "Upload public IR decks, product documents or internal materials.",
            )}
          </p>
        </div>
      )}
      {publicDocs.length > 0 && (
        <section className="public-documents">
          <h2>{t("수집된 공개 문서", "Collected public documents")}</h2>
          <div className="profile-document-grid">
            {publicDocs
              .slice(currentPage * 12, (currentPage + 1) * 12)
              .map((d) => (
                <a
                  key={d.url}
                  href={d.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FileText size={20} />
                  <span className="tag">{publicClass(d.title, d.url)}</span>
                  <strong>{d.title}</strong>
                  <small>
                    {d.publisher} / {formatDate(d.collectedAt, lang)}
                  </small>
                  <span>
                    {t("원문 문서 열기", "Open source document")}
                    <ExternalLink size={13} />
                  </span>
                </a>
              ))}
          </div>
          <div className="pagination">
            <span>
              {currentPage * 12 + 1}–
              {Math.min((currentPage + 1) * 12, publicDocs.length)} /{" "}
              {publicDocs.length}
            </span>
            <div>
              <span>
                {currentPage + 1} / {pageCount}
              </span>
              <Button
                size="sm"
                aria-label={t("이전 문서 페이지", "Previous document page")}
                disabled={!currentPage}
                onClick={() =>
                  setDocumentPage({ key: pageKey, index: currentPage - 1 })
                }
              >
                {t("이전", "Previous")}
              </Button>
              <Button
                size="sm"
                aria-label={t("다음 문서 페이지", "Next document page")}
                disabled={currentPage + 1 >= pageCount}
                onClick={() =>
                  setDocumentPage({ key: pageKey, index: currentPage + 1 })
                }
              >
                {t("다음", "Next")}
              </Button>
            </div>
          </div>
        </section>
      )}
      {selected && (
        <section className="document-preview">
          <div className="section-toolbar">
            <h2>{selected.name}</h2>
            <Button onClick={() => setSelected(null)}>
              {t("닫기", "Close")}
            </Button>
          </div>
          {selected.kind === "pdf" || selected.previewDocumentId ? (
            <iframe
              title={`${selected.name} PDF 미리보기`}
              src={`/api/documents?id=${encodeURIComponent(selected.previewDocumentId ?? selected.id)}&inline=1#view=FitH`}
              style={{
                width: "100%",
                height: "78vh",
                minHeight: 480,
                border: 0,
                borderRadius: 8,
              }}
            />
          ) : (
            <p>
              {selected.text ||
                t(
                  "본문 추출 대기 중입니다. 원본 파일을 다운로드할 수 있습니다.",
                  "Text extraction is pending. The original file is available for download.",
                )}
            </p>
          )}
        </section>
      )}
      <div className="info-line">
        <LockKeyhole size={14} />
        {t(
          "내부 문서는 외부 AI로 전송하지 않습니다.",
          "Internal documents are not sent to external AI providers.",
        )}
      </div>
    </>
  );
}
export function ReportsView({
  state,
  action,
  canWrite,
}: {
  state: Workspace;
  action: Action;
  canWrite: boolean;
}) {
  const { t, lang } = useLocale();
  const [selected, setSelected] = useState<string | null>(null);
  const report = state.reports.find((r) => r.id === selected);
  return (
    <>
      <div className="section-toolbar">
        <span className="muted">
          {t(
            "저장된 관심 정보로 근거 자료를 묶습니다.",
            "Create evidence snapshots from saved intelligence.",
          )}
        </span>
        <Button
          disabled={!canWrite || !state.records.some((r) => r.saved)}
          onClick={() =>
            action({
              action: "report",
              title: t(
                `관심 정보 검토 ${new Date().toLocaleDateString("ko-KR")}`,
                `Saved intelligence ${new Date().toLocaleDateString("en-US")}`,
              ),
              recordIds: state.records.filter((r) => r.saved).map((r) => r.id),
            })
          }
        >
          <Plus size={14} />
          {t("보고서 생성", "Create report")}
        </Button>
      </div>
      {state.reports.length ? (
        <div className="report-list">
          {state.reports.map((r) => (
            <div key={r.id}>
              <FileText size={19} />
              <button onClick={() => setSelected(r.id)}>
                <strong>{r.title}</strong>
                <small>
                  {formatDate(r.createdAt, lang)} / {r.recordIds.length}
                  {t("개 자료", " records")}
                </small>
              </button>
              <Button
                size="icon"
                aria-label={t("보고서 다운로드", "Download report")}
                onClick={() => downloadText(r.body, `${r.title}.md`)}
              >
                <Download size={14} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                disabled={!canWrite}
                aria-label={t("보고서 삭제", "Delete report")}
                onClick={() => action({ action: "report-delete", id: r.id })}
              >
                <Trash2 size={14} />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <FileText size={25} />
          <h3>{t("작성된 보고서가 없습니다", "No reports yet")}</h3>
          <p>
            {t(
              "검토할 정보를 저장한 뒤 보고서를 생성하세요.",
              "Save intelligence records, then create an evidence report.",
            )}
          </p>
        </div>
      )}
      {report && (
        <article className="report-preview">
          <h2>{report.title}</h2>
          <pre>{report.body}</pre>
        </article>
      )}
    </>
  );
}
export function NotificationsView({
  state,
  action,
  onSelect,
  canWrite,
}: {
  state: Workspace;
  action: Action;
  onSelect: (id: string) => void;
  canWrite: boolean;
}) {
  const { t, lang } = useLocale();
  return (
    <>
      <div className="section-toolbar">
        <span className="muted">
          {t(
            "신규 자료, 내용 변경, 관심 사업 마감",
            "New records, changes and saved opportunity deadlines",
          )}
        </span>
        <Button
          disabled={!canWrite || !state.notifications.some((n) => !n.read)}
          onClick={() => action({ action: "notifications-read" })}
        >
          <Check size={14} />
          {t("모두 읽음", "Mark all read")}
        </Button>
      </div>
      {state.notifications.length ? (
        <div className="notification-list">
          {state.notifications.map((n) => (
            <button
              className={!n.read ? "unread" : ""}
              key={n.id}
              onClick={() => {
                if (n.recordId) onSelect(n.recordId);
              }}
            >
              <span className="notification-dot" />
              <span>
                {n.title}
                <small>{formatDate(n.createdAt, lang)}</small>
              </span>
              {!n.read && (
                <span className="tag">{t("읽지 않음", "Unread")}</span>
              )}
            </button>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Check size={25} />
          <h3>{t("새 알림이 없습니다", "No notifications")}</h3>
          <p>
            {t(
              "실제 수집 결과와 마감 알림이 여기에 표시됩니다.",
              "Collection changes and deadline reminders will appear here.",
            )}
          </p>
        </div>
      )}
    </>
  );
}
export function SettingsView({
  state,
  local,
  action,
  canAdmin,
  email,
  onExport,
}: {
  state: Workspace;
  local: boolean;
  action: Action;
  canAdmin: boolean;
  email: string;
  onExport?: () => void;
}) {
  const { t } = useLocale();
  return (
    <div className="settings-content">
      <section>
        <h2>{t("회사 조건", "Company profile")}</h2>
        <p className="settings-note">
          {t(
            "사업 기회의 '확인할 조건' 안내(개업 연차, 소재지, 입주 지원, 인증 보유, 투자 단계)에 쓰입니다.",
            "Used for the eligibility notes shown on each program (years in business, location, office support, certificates, investment stage).",
          )}
        </p>
        <form
          className="business-profile-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            action({
              action: "business-profile",
              ...Object.fromEntries(f.entries()),
            });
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
                disabled={!canAdmin}
                defaultValue={
                  state.settings.businessProfile?.[
                    id as keyof NonNullable<typeof state.settings.businessProfile>
                  ] ?? ""
                }
              />
            </label>
          ))}
          <Button type="submit" variant="default" disabled={!canAdmin}>
            {t("조건 저장", "Save profile")}
          </Button>
        </form>
      </section>
      {onExport && (
        <section>
          <h2>{t("자료 내보내기", "Export data")}</h2>
          <p className="settings-note">
            {t(
              "수집된 모든 공고·뉴스·자료 목록을 CSV 파일로 내려받습니다.",
              "Download every collected program, news item and document as a CSV file.",
            )}
          </p>
          <Button onClick={onExport}>
            {t("CSV로 내보내기", "Export CSV")}
          </Button>
        </section>
      )}
      <section>
        <h2>{t("워크스페이스", "Workspace")}</h2>
        <dl className="metadata">
          <dt>{t("이름", "Name")}</dt>
          <dd>SYINNOVATION / TRUST RADAR</dd>
          <dt>{t("접근", "Access")}</dt>
          <dd>
            {t(
              "초대 링크 · 이 브라우저에서 계속 접속",
              "Invitation link · stay connected in this browser",
            )}
          </dd>
          <dt>{t("저장소", "Storage")}</dt>
          <dd>
            {local
              ? "SQLite · " + t("로컬 영구 저장", "local persistent storage")
              : "Supabase PostgreSQL"}
          </dd>
          <dt>{t("현재 사용자", "Signed in")}</dt>
          <dd>{email}</dd>
        </dl>
        {canAdmin && <Button onClick={async()=>{try{const response=await fetch('/api/access',{cache:'no-store'});const value=await response.json();if(!response.ok)throw new Error(value.error);await navigator.clipboard.writeText(value.url);alert('초대 링크를 복사했습니다. 30분 이내 한 번 사용할 수 있습니다.');}catch(error){alert(error instanceof Error?error.message:'초대 링크 생성 실패');}}}>초대 링크 복사</Button>}
      </section>
      <section>
        <h2>{t("자동 수집", "Scheduled collection")}</h2>
        <dl className="metadata">
          <dt>{t("확인 주기", "Polling interval")}</dt>
          <dd>
            {t(
              "소스별 최소 5분 · 화면 30초 갱신",
              "Minimum 5 minutes per source · UI refreshes every 30 seconds",
            )}
          </dd>
          <dt>{t("최근 워커 실행", "Worker heartbeat")}</dt>
          <dd>
            {state.lastSchedulerAt
              ? new Date(state.lastSchedulerAt).toLocaleString()
              : t("스케줄러 미연결", "Scheduler not connected")}
          </dd>
        </dl>
        <p className="muted">
          {t(
            "수집기는 별도 실행이 필요합니다. 수집 소스 화면에서 실제 성공 여부를 확인하세요.",
            "Run a separate scheduler. Review actual collection success in Data sources.",
          )}
        </p>
        <Link className="text-link" href="/sources">
          {t("수집 소스 관리", "Manage data sources")}
        </Link>
      </section>
      <section>
        <h2>{t("마감 알림", "Deadline reminders")}</h2>
        <label>
          {t("관심 공고 알림 시점", "Notify before deadline")}{" "}
          <select
            aria-label={t("마감 알림 일수", "Deadline reminder days")}
            disabled={!canAdmin}
            value={state.settings.deadlineDays}
            onChange={(e) =>
              action({
                action: "settings",
                deadlineDays: Number(e.target.value),
              })
            }
          >
            {[1, 3, 7, 14, 30].map((v) => (
              <option key={v} value={v}>
                {v}
                {t("일 전", " days")}
              </option>
            ))}
          </select>
        </label>
      </section>
      <section>
        <h2>{t("분석 및 문서 보안", "Analysis & document security")}</h2>
        <div className="info-line">
          <LockKeyhole size={14} />
          {t("외부 AI 전송 비활성", "External AI transmission disabled")}
        </div>
        <p className="muted">
          {t(
            "현재 기술 연관성은 설명 가능한 키워드 규칙입니다. 번역·LLM 분석·벡터 검색은 연결되지 않았습니다.",
            "Relevance currently uses explained keyword rules. Translation, LLM analysis and vector search are not connected.",
          )}
        </p>
      </section>
      {canAdmin && (
        <section>
          <h2>{t("최근 감사 기록", "Recent audit events")}</h2>
          <div className="log-list">
            {state.audit.slice(0, 15).map((a) => (
              <div key={a.id}>
                <Building2 size={13} />
                <strong>{a.action}</strong>
                <span>{a.actor}</span>
                <time>{new Date(a.at).toLocaleString()}</time>
              </div>
            ))}
          </div>
        </section>
      )}
      {!local && (
        <Button
          onClick={async () => {
            await fetch("/api/auth", { method: "DELETE" });
            location.reload();
          }}
        >
          {t("로그아웃", "Sign out")}
        </Button>
      )}
    </div>
  );
}
export function downloadText(body: string, name: string) {
  const url = URL.createObjectURL(
    new Blob([body], { type: "text/plain;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
