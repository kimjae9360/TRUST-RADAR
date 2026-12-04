"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import {
  Plus,
  Download,
  Upload,
  ArrowLeft,
  ChevronUp,
  ChevronDown,
  Copy,
  Trash2,
  FileSliders,
  BookOpen,
  GitCompareArrows,
  Search,
} from "lucide-react";
import type { Workspace, Document } from "@/lib/domain";
import { formatDate } from "@/lib/domain";
import { companyFacts } from "@/lib/company-facts";
import { publicDocumentIndex } from "@/lib/intelligence-index";
import {
  deckVersion,
  deckStatusNames,
  deckLayoutNames,
  deckTemplateNames,
  diffDeckVersions,
  editableSlide,
  type IRDeck,
  type DeckSlide,
  type DeckTheme,
} from "@/lib/decks";
import { useLocale } from "./context";
import { Button } from "./ui/button";
import { IRDeckGenerator } from "./ir-deck-generator";

type Payload = {
  publicMode?:boolean;
  generationProviders?: {
    id: string;
    label: string;
    model: string;
    configured: boolean;
  }[];
  generationEnabled?: boolean;
  decks: IRDeck[];
  documents: Pick<
    Document,
    "id" | "name" | "kind" | "createdAt" | "slides" | "extractionStatus"
  >[];
  ai: {
    provider: string;
    model: string;
    configured: boolean;
    externalEnabled: boolean;
  };
};
type Draft = {
  title: string;
  status: IRDeck["status"];
  theme: DeckTheme;
  slides: DeckSlide[];
};
async function readDecks(): Promise<Payload> {
  const r = await fetch("/api/decks");
  const body = await r.json();
  if (!r.ok) throw new Error(body.error ?? "IR 자료를 열 수 없습니다.");
  return body;
}
export function IRDeckWorkspace({
  state,
  search,
  canWrite,
}: {
  state: Workspace;
  search: string;
  canWrite: boolean;
}) {
  const { t, lang } = useLocale();
  const queryClient = useQueryClient();
  const params = useSearchParams();
  const query = useQuery({
    queryKey: ["ir-decks"],
    queryFn: readDecks,
    refetchInterval: 30000,
  });
  const [id, setId] = useState("");
  const [number, setNumber] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [baseRevision, setBaseRevision] = useState(0);
  const [slideId, setSlideId] = useState("");
  const [tab, setTab] = useState("editor");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("active");
  const [creation, setCreation] = useState<"none" | "blank" | "ai" | "upload">(
    params.get("opportunity") ? "blank" : "none",
  );
  const [organizationFilter, setOrganizationFilter] = useState("all");
  const [evidenceOpen, setEvidenceOpen] = useState(false);
  const [evidenceQuery, setEvidenceQuery] = useState("");
  const [diffVersion, setDiffVersion] = useState<number | null>(null);
  const [sourceId, setSourceId] = useState("");
  const [instruction, setInstruction] = useState(
    "공개자료의 사실을 유지하며 핵심 메시지와 간결한 본문으로 정리해 주세요.",
  );
  const [consent, setConsent] = useState(false);
  const [suggestion, setSuggestion] = useState<{
    title: string;
    body: string;
    notes: string;
    source: string;
  } | null>(null);
  const deck = query.data?.decks.find((d) => d.id === id);
  const opportunity = state.records.find(
    (r) => r.id === (deck?.opportunityId ?? params.get("opportunity")),
  );
  const saved = deck && deckVersion(deck, number);
  const slide = draft?.slides.find((s) => s.id === slideId);
  const index = draft?.slides.findIndex((s) => s.id === slideId) ?? -1;
  const dirty =
    !!draft &&
    !!saved &&
    (JSON.stringify({
      title: draft.title,
      theme: draft.theme,
      slides: draft.slides,
    }) !==
      JSON.stringify({
        title: saved.title,
        theme: saved.theme,
        slides: saved.slides,
      }) ||
      draft.status !== deck?.status);
  const rows = (query.data?.decks ?? []).filter(
    (d) =>
      (filter === "trash" ? !!d.deletedAt : !d.deletedAt) &&
      (filter === "trash" ||
        filter === "all" ||
        (filter === "archived"
          ? d.status === "archived"
          : d.status !== "archived")) &&
      (organizationFilter === "all" ||
        (d.organization || "미분류") === organizationFilter) &&
      `${d.title} ${d.organization ?? ""} ${d.purpose ?? ""} ${d.submissions.map((s) => s.program).join(" ")}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const organizations = [
    ...new Set(
      (query.data?.decks ?? []).map((d) => d.organization || "미분류"),
    ),
  ].sort();
  const records = state.records
    .filter((r) => r.url.startsWith("https://") && r.summary)
    .slice(0, 200);
  const evidenceItems = (() => {
    const q = evidenceQuery.trim().toLowerCase();
    const items: {
      key: string;
      kind: string;
      title: string;
      snippet: string;
      source: string;
    }[] = [];
    for (const c of state.companies) {
      for (const f of companyFacts[c.id] ?? []) {
        items.push({
          key: `fact:${c.id}:${f.label}:${f.value}`,
          kind: t("경쟁사 팩트", "Company fact"),
          title: `${c.name} · ${f.label}`,
          snippet: f.value,
          source: f.source,
        });
      }
    }
    for (const d of publicDocumentIndex(state).slice(0, 120)) {
      items.push({
        key: `doc:${d.url}:${d.title}`,
        kind: t("자료실", "Library"),
        title: d.title,
        snippet: `${d.publisher}${d.year ? ` (${d.year})` : ""}`,
        source: d.url,
      });
    }
    for (const r of records) {
      items.push({
        key: `rec:${r.id}`,
        kind: t("수집 자료", "Intelligence"),
        title: r.title,
        snippet: r.summary.slice(0, 160),
        source: r.url,
      });
    }
    return (
      q
        ? items.filter((it) =>
            `${it.kind} ${it.title} ${it.snippet} ${it.source}`
              .toLowerCase()
              .includes(q),
          )
        : items
    ).slice(0, 18);
  })();
  const pick = (d: IRDeck, v = deckVersion(d)!) => {
    setId(d.id);
    setNumber(v.number);
    setDraft({
      title: v.title,
      status: d.status,
      theme: v.theme,
      slides: structuredClone(v.slides),
    });
    setBaseRevision(d.revision);
    setSlideId(v.slides[0].id);
    setReason("");
    setSuggestion(null);
    setConsent(false);
  };
  const updateSlide = (patch: Partial<DeckSlide>) =>
    setDraft((d) =>
      d
        ? {
            ...d,
            slides: d.slides.map((s) =>
              s.id === slideId ? { ...s, ...patch } : s,
            ),
          }
        : d,
    );
  const call = async (body: Record<string, unknown>, select = true) => {
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch("/api/decks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error ?? "저장 실패");
      await queryClient.invalidateQueries({ queryKey: ["ir-decks"] });
      if (select) pick(data.deck);
      setMessage(t("저장했습니다.", "Saved."));
      return data.deck as IRDeck;
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "요청 실패");
    } finally {
      setBusy(false);
    }
  };
  const save = () =>
    draft &&
    call({ action: "save", id, revision: baseRevision, ...draft, reason });
  const move = (direction: number) => {
    if (
      !draft ||
      index + direction < 0 ||
      index + direction >= draft.slides.length
    )
      return;
    const next = [...draft.slides];
    [next[index], next[index + direction]] = [
      next[index + direction],
      next[index],
    ];
    setDraft({ ...draft, slides: next });
  };
  const upload = async (form: HTMLFormElement) => {
    if (!deck) return;
    setBusy(true);
    setMessage("");
    try {
      const body = new FormData(form);
      body.set("companyId", "syinnovation");
      body.set("classification", "IR Deck");
      body.set("visibility", deck.visibility);
      const r = await fetch("/api/documents?scope=ir", {
        method: "POST",
        body,
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error ?? "업로드 실패");
      await queryClient.invalidateQueries({ queryKey: ["workspace"] });
      await call({
        action: "import",
        id,
        revision: baseRevision,
        documentId: data.id,
        extractText: false,
      });
      form.reset();
      setMessage(
        t(
          "원본을 보관했습니다. PPTX 텍스트는 편집 초안으로 가져올 수 있습니다.",
          "Original stored. PPTX text can be imported into an editable draft.",
        ),
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "업로드 실패");
    } finally {
      setBusy(false);
    }
  };
  const uploadExisting = async (form: HTMLFormElement) => {
    setBusy(true);
    setMessage("");
    try {
      const values = new FormData(form);
      const body = new FormData();
      body.set("file", values.get("file")!);
      body.set("companyId", "syinnovation");
      body.set("classification", "IR Deck");
      body.set("visibility", "team");
      const response = await fetch("/api/documents?scope=ir", {
        method: "POST",
        body,
      });
      const value = await response.json();
      if (!response.ok) throw new Error(value.error ?? "업로드 실패");
      const created = await call({
        action: "create",
        title: values.get("title"),
        organization: values.get("organization"),
        purpose: values.get("purpose"),
        visibility: "team",
        documentId: value.id,
      });
      await queryClient.invalidateQueries({ queryKey: ["workspace"] });
      if (created) {
        setCreation("none");
        setTab("files");
        setMessage(
          "원본 파일을 보관했습니다. PPTX 텍스트는 편집 초안으로 가져올 수 있습니다.",
        );
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "업로드 실패");
    } finally {
      setBusy(false);
    }
  };
  const changeTrash = async (current: IRDeck, restore = false) => {
    if (
      !restore &&
      !window.confirm(
        "이 IR 덱을 휴지통으로 이동할까요? 원본과 수정 이력은 보관됩니다.",
      )
    )
      return;
    const changed = await call(
      {
        action: restore ? "restore" : "trash",
        id: current.id,
        revision: current.revision,
      },
      false,
    );
    if (changed && id === current.id) {
      setId("");
      setDraft(null);
    }
  };
  const improve = async () => {
    setBusy(true);
    setSuggestion(null);
    setMessage("");
    try {
      const r = await fetch("/api/decks/improve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          version: number,
          slideId,
          publicRecordId: sourceId,
          instruction,
          consent,
        }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error ?? "AI 요청 실패");
      setSuggestion({
        ...data.suggestion,
        source: state.records.find((r) => r.id === sourceId)?.url ?? "",
      });
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "AI 요청 실패");
    } finally {
      setBusy(false);
      setConsent(false);
    }
  };
  const addSlide = (duplicate = false) => {
    if (!draft || draft.slides.length >= 40) return;
    const next =
      duplicate && slide
        ? { ...slide, id: crypto.randomUUID() }
        : editableSlide();
    setDraft({ ...draft, slides: [...draft.slides, next] });
    setSlideId(next.id);
  };
  if (query.isPending)
    return (
      <p className="inline-empty">
        {t("IR 자료를 여는 중…", "Loading IR projects…")}
      </p>
    );
  if (query.error)
    return (
      <div className="notice" role="alert">
        {query.error.message}
        <Button onClick={() => query.refetch()}>
          {t("다시 시도", "Retry")}
        </Button>
      </div>
    );
  return (
    <div className="ir-workspace">
      {message && (
        <div className="notice" role="status">
          {message}
        </div>
      )}
      {!deck || !draft ? (
        <>
          <div className="ir-intro">
            <div>
              <h2>{t("사내 IR 덱", "Our IR decks")}</h2>
              <p>
                {t(
                  "우리 자료와 제출한 버전을 관리합니다.",
                  "Manage our decks and submitted versions.",
                )}
              </p>
            </div>
            <div className="ir-list-actions">
              <Button
                disabled={!canWrite}
                onClick={() =>
                  setCreation(creation === "upload" ? "none" : "upload")
                }
              >
                <Upload size={15} />
                {t("기존 덱 업로드", "Upload deck")}
              </Button>
              <Button
                disabled={!canWrite}
                onClick={() => setCreation(creation === "ai" ? "none" : "ai")}
              >
                {t("AI로 생성", "Generate with AI")}
              </Button>
              <Button
                disabled={!canWrite}
                variant="default"
                onClick={() =>
                  setCreation(creation === "blank" ? "none" : "blank")
                }
              >
                <Plus size={15} />
                {t("새 IR 덱", "New IR deck")}
              </Button>
            </div>
          </div>
          {creation === "upload" && (
            <form
              className="ir-create-form"
              onSubmit={(e) => {
                e.preventDefault();
                void uploadExisting(e.currentTarget);
              }}
            >
              <label>
                {t("덱 이름", "Deck name")}
                <input name="title" required maxLength={180} />
              </label>
              <label>
                {t("업체·기관명", "Company / institution")}
                <input
                  name="organization"
                  maxLength={120}
                  placeholder="예: IBK기업은행"
                />
              </label>
              <label>
                {t("용도", "Purpose")}
                <input
                  name="purpose"
                  maxLength={200}
                  placeholder="예: 창공 지원 · 투자 미팅"
                />
              </label>
              <label>
                {t("기존 덱 파일", "Existing deck file")}
                <input type="file" name="file" accept=".pptx,.pdf" required />
              </label>
              <p className="library-note">
                {t(
                  "PPTX·PDF 원본 보관 · 사이트 업로드 4MB 이하. 원본 디자인은 자동 편집 화면으로 변환되지 않습니다.",
                  "PPTX/PDF originals · up to 4MB online. Original design is preserved in the file.",
                )}
              </p>
              <Button type="submit" disabled={!canWrite || busy}>
                {busy
                  ? t("업로드 중…", "Uploading…")
                  : t("업로드하고 보관", "Upload and store")}
              </Button>
            </form>
          )}
          {creation === "ai" && (
            <IRDeckGenerator
              providers={query.data?.generationProviders ?? []}
              enabled={!!query.data?.generationEnabled}
              canWrite={canWrite}
              onGenerated={async (generated) => {
                await queryClient.invalidateQueries({ queryKey: ["ir-decks"] });
                pick(generated);
                setCreation("none");
              }}
            />
          )}
          {creation === "blank" && (
            <form
              className="ir-create-form"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void call({
                  action: "create",
                  title: f.get("title"),
                  visibility: f.get("visibility"),
                  template: f.get("template") ?? "blank",
                  opportunityId: params.get("opportunity") ?? undefined,
                  organization: f.get("organization"),
                  purpose: f.get("purpose"),
                });
              }}
            >
              <label>
                {t("프로젝트 이름", "Project name")}
                <input
                  name="title"
                  maxLength={180}
                  required
                  defaultValue={
                    opportunity
                      ? `SYINNOVATION ${opportunity.agency} 제출자료`
                      : ""
                  }
                  placeholder={t(
                    "예: 금융권 입주 지원 IR",
                    "e.g. Financial accelerator pitch",
                  )}
                />
              </label>
              <label>
                {t("구성 템플릿", "Outline template")}
                <select
                  name="template"
                  aria-label={t("구성 템플릿", "Outline template")}
                  defaultValue="blank"
                >
                  {Object.entries(deckTemplateNames).map(([key, names]) => (
                    <option key={key} value={key}>
                      {t(names[0], names[1])}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("업체·기관명", "Company / institution")}
                <input name="organization" maxLength={120} />
              </label>
              <label>
                {t("용도", "Purpose")}
                <input name="purpose" maxLength={200} />
              </label>
              <label>
                {t("접근 범위", "Access")}
                <select name="visibility">
                  <option value="team">
                  {t("워크스페이스 공유", "Workspace shared")}
                  </option>
                {!query.data?.publicMode&&<option value="private">
                    {t("나와 관리자", "Me and admins")}
                </option>}
                </select>
              </label>
              <Button
                type="submit"
                variant="default"
                disabled={!canWrite || busy}
              >
                <Plus size={15} />
                {t("IR 프로젝트 추가", "New IR project")}
              </Button>
            </form>
          )}
          <div className="ir-list-toolbar">
            <select
              aria-label={t("IR 상태 필터", "IR status filter")}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="active">{t("진행 중", "Active")}</option>
              <option value="archived">{t("보관함", "Archived")}</option>
              <option value="all">{t("전체", "All")}</option>
              <option value="trash">{t("휴지통", "Trash")}</option>
            </select>
            <select
              aria-label={t("업체별 덱 필터", "Deck company filter")}
              value={organizationFilter}
              onChange={(e) => setOrganizationFilter(e.target.value)}
            >
              <option value="all">
                {t("모든 업체·기관", "All companies")}
              </option>
              {organizations.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            <span>
              {rows.length}
              {t("개 프로젝트", " projects")}
            </span>
          </div>
          <div className="ir-project-list">
            {rows.map((d) => {
              const v = deckVersion(d)!;
              return (
                <article className="ir-deck-list-item" key={d.id}>
                  <button
                    key={d.id}
                    className="ir-project-card"
                    disabled={!!d.deletedAt}
                    onClick={() => {
                      pick(d);
                      setTab("editor");
                    }}
                  >
                    <span className="ir-project-icon">
                      <FileSliders size={24} />
                    </span>
                    <span>
                      <strong>{d.title}</strong>
                      <small>
                        {t(
                          deckStatusNames[d.status][0],
                          deckStatusNames[d.status][1],
                        )}{" "}
                        · v{v.number} · {v.slides.length}
                        {t("장", " slides")} · {t("제출", "Submissions")}{" "}
                        {d.submissions.length}
                      </small>
                      <small>
                        {d.organization || t("미분류", "Unassigned")}
                        {d.purpose ? " · " + d.purpose : ""}
                      </small>
                    </span>
                    <time>{formatDate(d.updatedAt, lang)}</time>
                  </button>
                  <div className="ir-deck-list-controls">
                    <Button
                      disabled={!canWrite || busy}
                      onClick={() => void changeTrash(d, !!d.deletedAt)}
                    >
                      {d.deletedAt ? t("복원", "Restore") : t("삭제", "Delete")}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
          {!rows.length && (
            <p className="inline-empty">
              {t(
                "새 프로젝트를 만들고 PPTX 원본을 추가하거나 슬라이드 초안을 작성하세요.",
                "Create a project to store originals or write slides.",
              )}
            </p>
          )}
        </>
      ) : (
        <>
          <button
            className="ir-back"
            onClick={() => {
              setId("");
              setDraft(null);
              setMessage("");
            }}
          >
            <ArrowLeft size={14} />
            {t("IR 프로젝트 목록", "IR project list")}
          </button>
          <header className="ir-project-heading">
            <div>
              <h2>{deck.title}</h2>
              <p>
                v{number} · {saved?.slides.length}
                {t("장", " slides")} ·{" "}
                {deck.visibility === "private"
                  ? t("나와 관리자", "Me and admins")
                  : t("워크스페이스 공유", "Workspace shared")}
                {dirty
                  ? t(" · 저장하지 않은 변경 있음", " · Unsaved changes")
                  : ""}
              </p>
            </div>
            <a
              className="btn btn-outline"
              href={`/api/decks/export?id=${id}&version=${number}`}
            >
              <Download size={14} />
              {t("저장본 PPTX", "Download saved PPTX")}
            </a>
          </header>
          <form
            className="ir-company-form"
            key={deck.id + ":" + deck.revision}
            onSubmit={(e) => {
              e.preventDefault();
              const values = new FormData(e.currentTarget);
              void call({
                action: "metadata",
                id: deck.id,
                revision: baseRevision,
                organization: values.get("organization"),
                purpose: values.get("purpose"),
              });
            }}
          >
            <label>
              {t("업체·기관명", "Company / institution")}
              <input
                name="organization"
                defaultValue={deck.organization ?? ""}
                maxLength={120}
              />
            </label>
            <label>
              {t("용도", "Purpose")}
              <input
                name="purpose"
                defaultValue={deck.purpose ?? ""}
                maxLength={200}
              />
            </label>
            <Button disabled={!canWrite || busy || dirty} type="submit">
              {t("업체 정보 저장", "Save company")}
            </Button>
          </form>
          <div
            className="workspace-section-nav"
            role="tablist"
            aria-label={t("IR 프로젝트 작업", "IR project tasks")}
          >
            {[
              ["editor", "슬라이드 편집", "Edit slides"],
              ["files", "파일·버전", "Files & versions"],
              ["submissions", "제출 이력", "Submissions"],
            ].map(([key, ko, en]) => (
              <button
                key={key}
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
              >
                {t(ko, en)}
              </button>
            ))}
          </div>
          {tab === "editor" ? (
            <>
              <div className="ir-meta-form">
                <label>
                  {t("덱 제목", "Deck title")}
                  <input
                    value={draft.title}
                    maxLength={180}
                    disabled={!canWrite}
                    onChange={(e) =>
                      setDraft({ ...draft, title: e.target.value })
                    }
                  />
                </label>
                <label>
                  {t("상태", "Status")}
                  <select
                    value={draft.status}
                    disabled={!canWrite}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        status: e.target.value as IRDeck["status"],
                      })
                    }
                  >
                    {Object.entries(deckStatusNames).map(([k, v]) => (
                      <option key={k} value={k}>
                        {t(v[0], v[1])}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("색상", "Theme")}
                  <select
                    value={draft.theme}
                    disabled={!canWrite}
                    onChange={(e) =>
                      setDraft({ ...draft, theme: e.target.value as DeckTheme })
                    }
                  >
                    <option value="ink">{t("먹색·흰색", "Ink & white")}</option>
                    <option value="teal">
                      {t("청록·흰색", "Teal & white")}
                    </option>
                  </select>
                </label>
              </div>
              <div className="ir-editor">
                <aside className="ir-slide-list">
                  <div>
                    {draft.slides.map((s, i) => (
                      <button
                        key={s.id}
                        className={s.id === slideId ? "selected" : ""}
                        onClick={() => {
                          setSlideId(s.id);
                          setSuggestion(null);
                        }}
                      >
                        <span>{i + 1}</span>
                        <strong>{s.title || t("제목 없음", "Untitled")}</strong>
                      </button>
                    ))}
                  </div>
                  <Button
                    disabled={!canWrite || draft.slides.length >= 40}
                    onClick={() => addSlide()}
                  >
                    <Plus size={14} />
                    {t("슬라이드 추가", "Add slide")}
                  </Button>
                </aside>
                <div className="ir-slide-main">
                  {slide && (
                    <>
                      <div
                        className={`ir-slide-preview theme-${draft.theme} layout-${slide.layout}`}
                        aria-label={t("편집 초안 미리보기", "Draft preview")}
                      >
                        <h3>
                          {slide.title || t("슬라이드 제목", "Slide title")}
                        </h3>
                        <div>{slide.body}</div>
                        <small>SYINNOVATION</small>
                      </div>
                      <p className="ir-preview-note">
                        {t(
                          "편집 초안 미리보기입니다. 업로드한 원본 PPTX의 이미지·레이아웃 화면은 아닙니다.",
                          "Draft preview. This is not a rendering of the uploaded original.",
                        )}
                      </p>
                      <div className="ir-slide-actions">
                        <span>
                          {index + 1} / {draft.slides.length}
                        </span>
                        <label>
                          {t("레이아웃", "Layout")}
                          <select
                            aria-label={t("슬라이드 레이아웃", "Slide layout")}
                            value={slide.layout}
                            disabled={!canWrite}
                            onChange={(e) =>
                              updateSlide({
                                layout: e.target.value as DeckSlide["layout"],
                              })
                            }
                          >
                            {Object.entries(deckLayoutNames).map(
                              ([key, value]) => (
                                <option key={key} value={key}>
                                  {t(value[0], value[1])}
                                </option>
                              ),
                            )}
                          </select>
                        </label>
                        <Button
                          size="icon"
                          aria-label={t("슬라이드 위로", "Move slide up")}
                          disabled={!canWrite || index === 0}
                          onClick={() => move(-1)}
                        >
                          <ChevronUp size={16} />
                        </Button>
                        <Button
                          size="icon"
                          aria-label={t("슬라이드 아래로", "Move slide down")}
                          disabled={
                            !canWrite || index === draft.slides.length - 1
                          }
                          onClick={() => move(1)}
                        >
                          <ChevronDown size={16} />
                        </Button>
                        <Button
                          size="icon"
                          aria-label={t("슬라이드 복제", "Duplicate slide")}
                          disabled={!canWrite || draft.slides.length >= 40}
                          onClick={() => addSlide(true)}
                        >
                          <Copy size={14} />
                        </Button>
                        <Button
                          size="icon"
                          aria-label={t("슬라이드 삭제", "Remove slide")}
                          disabled={!canWrite || draft.slides.length === 1}
                          onClick={() => {
                            const next = draft.slides.filter(
                              (s) => s.id !== slideId,
                            );
                            setDraft({ ...draft, slides: next });
                            setSlideId(
                              next[Math.min(index, next.length - 1)].id,
                            );
                          }}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                      <div className="ir-slide-fields">
                        <label>
                          {t("슬라이드 제목", "Slide title")}
                          <input
                            aria-label={t("슬라이드 제목", "Slide title")}
                            value={slide.title}
                            maxLength={180}
                            disabled={!canWrite}
                            onChange={(e) =>
                              updateSlide({ title: e.target.value })
                            }
                          />
                        </label>
                        <label>
                          {t("본문", "Body")}
                          <textarea
                            aria-label={t("슬라이드 본문", "Slide body")}
                            rows={7}
                            value={slide.body}
                            maxLength={3500}
                            disabled={!canWrite}
                            onChange={(e) =>
                              updateSlide({ body: e.target.value })
                            }
                          />
                        </label>
                        <label>
                          {t("근거·출처", "Evidence / source")}
                          <input
                            value={slide.source}
                            maxLength={1500}
                            disabled={!canWrite}
                            onChange={(e) =>
                              updateSlide({ source: e.target.value })
                            }
                          />
                        </label>
                        <label>
                          {t("발표 노트", "Speaker notes")}
                          <textarea
                            rows={3}
                            value={slide.notes}
                            maxLength={3500}
                            disabled={!canWrite}
                            onChange={(e) =>
                              updateSlide({ notes: e.target.value })
                            }
                          />
                        </label>
                      </div>
                      <section className="ir-evidence-picker">
                        <div className="ir-evidence-header">
                          <div>
                            <strong>
                              <BookOpen size={14} />
                              {t(
                                "보유 근거·자료실 인용",
                                "Insert workspace evidence",
                              )}
                            </strong>
                            <small>
                              {t(
                                "수집 자료, 경쟁사 팩트, 자료실 문서를 외부 전송 없이 슬라이드 근거로 삽입합니다.",
                                "Cite stored intelligence, company facts, or library documents locally.",
                              )}
                            </small>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEvidenceOpen(!evidenceOpen)}
                          >
                            {evidenceOpen
                              ? t("접기", "Hide")
                              : t("근거 찾기", "Browse evidence")}
                          </Button>
                        </div>
                        {evidenceOpen && (
                          <div className="ir-evidence-body">
                            <label className="ir-evidence-search">
                              <Search size={14} />
                              <input
                                type="search"
                                value={evidenceQuery}
                                onChange={(e) =>
                                  setEvidenceQuery(e.target.value)
                                }
                                placeholder={t(
                                  "기업명, 키워드, 문서명으로 검색…",
                                  "Search companies, keywords, documents…",
                                )}
                              />
                            </label>
                            <div className="ir-evidence-results">
                              {evidenceItems.map((it) => (
                                <div key={it.key} className="ir-evidence-item">
                                  <div>
                                    <span className="tag">{it.kind}</span>
                                    <strong>{it.title}</strong>
                                    <p>{it.snippet}</p>
                                    <small>{it.source}</small>
                                  </div>
                                  <div className="ir-evidence-actions">
                                    <Button
                                      size="sm"
                                      disabled={!canWrite}
                                      onClick={() => {
                                        const nextSource = slide.source.trim()
                                          ? `${slide.source.trim()}\n${it.title} (${it.source})`
                                          : `${it.title} (${it.source})`;
                                        updateSlide({
                                          source: nextSource.slice(0, 1500),
                                        });
                                        setMessage(
                                          t(
                                            "슬라이드 근거·출처에 추가했습니다.",
                                            "Added to slide evidence source.",
                                          ),
                                        );
                                      }}
                                    >
                                      {t("출처 추가", "Add source")}
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      disabled={!canWrite}
                                      onClick={() => {
                                        const line = `• ${it.title}: ${it.snippet}`;
                                        const nextBody = slide.body.trim()
                                          ? `${slide.body.trim()}\n${line}`
                                          : line;
                                        const nextSource = slide.source.trim()
                                          ? slide.source.includes(it.source)
                                            ? slide.source
                                            : `${slide.source.trim()}\n${it.title} (${it.source})`
                                          : `${it.title} (${it.source})`;
                                        updateSlide({
                                          body: nextBody.slice(0, 3500),
                                          source: nextSource.slice(0, 1500),
                                        });
                                        setMessage(
                                          t(
                                            "본문과 출처에 확인된 내용을 인용했습니다.",
                                            "Cited into slide body and source.",
                                          ),
                                        );
                                      }}
                                    >
                                      {t("본문 인용", "Cite in body")}
                                    </Button>
                                  </div>
                                </div>
                              ))}
                              {!evidenceItems.length && (
                                <p className="inline-empty">
                                  {t(
                                    "일치하는 보유 근거가 없습니다.",
                                    "No matching stored evidence.",
                                  )}
                                </p>
                              )}
                            </div>
                          </div>
                        )}
                      </section>
                    </>
                  )}
                </div>
              </div>
              <div className="ir-save-bar">
                <label>
                  {t("이번 변경 내용", "Change summary")}
                  <input
                    value={reason}
                    maxLength={500}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={t(
                      "예: 금융권 제출용 메시지 정리",
                      "e.g. Adapted for financial accelerator",
                    )}
                  />
                </label>
                <Button
                  variant="default"
                  disabled={!canWrite || busy || !draft.title.trim()}
                  onClick={() => void save()}
                >
                  {t("새 버전 저장", "Save new version")}
                </Button>
              </div>
              <details className="ir-ai-panel">
                <summary>
                  {t(
                    "공개자료로 슬라이드 초안 제안",
                    "Draft a slide from public sources",
                  )}
                </summary>
                <p>
                  {t(
                    "사내 IR 본문·원본 파일·회사 내부정보는 AI에 전송하지 않습니다. 선택한 공개 수집 자료와 아래 작성 요청만 사용합니다. API 요금·무료 할당량은 제공자 계정 조건에 따릅니다.",
                    "Internal slides, files and company data are never sent. Only the selected public record and your public drafting request are used. Provider billing and quotas apply.",
                  )}
                </p>
                <p>
                  {query.data?.ai.configured && query.data.ai.externalEnabled
                    ? `${query.data.ai.provider} · ${query.data.ai.model}`
                    : t(
                        "API 미연결 또는 공개자료 전송 비활성. 서버 설정이 필요합니다.",
                        "API not configured or public-source processing disabled.",
                      )}
                </p>
                <label>
                  {t("공개 근거 자료", "Public source")}
                  <select
                    value={sourceId}
                    onChange={(e) => setSourceId(e.target.value)}
                  >
                    <option value="">
                      {t("공개자료 선택", "Choose public source")}
                    </option>
                    {records.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t(
                    "공개자료 작성 요청 · 비공개정보 입력 금지",
                    "Public drafting request · no confidential information",
                  )}
                  <textarea
                    rows={3}
                    maxLength={800}
                    value={instruction}
                    onChange={(e) => setInstruction(e.target.value)}
                  />
                </label>
                <label className="ir-consent">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                  />
                  {t(
                    "선택한 공개자료와 작성 요청을 표시된 AI 제공자에 전송합니다.",
                    "Send the public source and request to the indicated AI provider.",
                  )}
                </label>
                <Button
                  disabled={
                    !canWrite ||
                    busy ||
                    !consent ||
                    !sourceId ||
                    !query.data?.ai.configured ||
                    !query.data.ai.externalEnabled ||
                    dirty
                  }
                  onClick={() => void improve()}
                >
                  {t("공개자료 초안 요청", "Request public-source draft")}
                </Button>
                {dirty && (
                  <p>
                    {t(
                      "현재 편집 내용을 먼저 저장하세요.",
                      "Save your current changes first.",
                    )}
                  </p>
                )}
                {suggestion && (
                  <div className="ir-ai-suggestion">
                    <h3>{suggestion.title}</h3>
                    <p>{suggestion.body}</p>
                    <p>{suggestion.notes}</p>
                    <Button
                      onClick={() => {
                        updateSlide(suggestion);
                        setSuggestion(null);
                        setMessage(
                          t(
                            "초안에 반영했습니다. 사실관계를 확인한 후 새 버전으로 저장하세요.",
                            "Applied to draft. Review facts, then save a new version.",
                          ),
                        );
                      }}
                    >
                      {t(
                        "검토한 제안을 초안에 반영",
                        "Apply reviewed suggestion",
                      )}
                    </Button>
                  </div>
                )}
              </details>
            </>
          ) : tab === "files" ? (
            <>
              <form
                className="ir-upload-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void upload(e.currentTarget);
                }}
              >
                <label>
                  {t(
                    "PPTX·PDF 원본·수정본 추가",
                    "Add original or revised PPTX/PDF",
                  )}
                  <input
                    name="file"
                    type="file"
                    accept=".pptx,.pdf"
                    required
                    disabled={!canWrite || busy}
                  />
                </label>
                <Button
                  type="submit"
                  variant="default"
                  disabled={!canWrite || busy}
                >
                  <Upload size={15} />
                  {t("원본 보관", "Store original")}
                </Button>
              </form>
              {saved?.sourceDocumentId && (
                <div className="ir-source-file">
                  <a
                    href={`/api/documents?id=${saved.sourceDocumentId}`}
                    className="btn btn-outline"
                  >
                    <Download size={14} />
                    {t("연결된 원본 다운로드", "Download attached original")}
                  </a>
                  {query.data?.documents.find(
                    (d) => d.id === saved.sourceDocumentId,
                  )?.kind === "pdf" && (
                    <iframe
                      title={t("업로드한 IR PDF", "Uploaded IR PDF")}
                      src={`/api/documents?id=${saved.sourceDocumentId}&inline=1`}
                      style={{
                        width: "100%",
                        height: "70vh",
                        border: 0,
                        marginTop: 16,
                      }}
                    />
                  )}
                </div>
              )}
              <p className="library-note">
                {t(
                  "원본은 그대로 보관합니다. 텍스트 가져오기는 새 템플릿의 편집 초안을 만들며 원본 디자인·이미지를 복원하지 않습니다.",
                  "Original files are preserved. Importing text creates a draft in a new template; it does not reproduce original design or images.",
                )}
              </p>
              <div className="ir-file-list">
                {query.data?.documents.map((d) => (
                  <div key={d.id}>
                    <span>
                      <strong>{d.name}</strong>
                      <small>
                        {d.slides
                          ? `${d.slides.length}${t("장 텍스트 목차", " slides indexed")}`
                          : t(
                              "슬라이드 분석 대기·원본 보관 가능",
                              "Slide analysis pending · original can be stored",
                            )}
                      </small>
                    </span>
                    <a href={`/api/documents?id=${d.id}`}>
                      <Download size={14} />
                      {t("원본", "Original")}
                    </a>
                    <Button
                      size="sm"
                      disabled={!canWrite || busy}
                      onClick={() =>
                        void call({
                          action: "import",
                          id,
                          revision: baseRevision,
                          documentId: d.id,
                          extractText: false,
                        })
                      }
                    >
                      {t("파일 연결", "Attach file")}
                    </Button>
                    <Button
                      size="sm"
                      disabled={!canWrite || busy || !d.slides?.length}
                      onClick={() =>
                        void call({
                          action: "import",
                          id,
                          revision: baseRevision,
                          documentId: d.id,
                          extractText: true,
                        })
                      }
                    >
                      {t("텍스트 가져오기", "Import text")}
                    </Button>
                  </div>
                ))}
              </div>
              <h3 className="ir-section-heading">
                {t("저장 버전", "Saved versions")}
              </h3>
              <div className="ir-version-list">
                {[...deck.versions].reverse().map((v) => {
                  const prevVersion = deckVersion(deck, v.number - 1);
                  const diffOpen = diffVersion === v.number;
                  const diffItems = diffOpen
                    ? diffDeckVersions(v, prevVersion)
                    : [];
                  return (
                    <div key={v.number} className="ir-version-entry">
                      <div className="ir-version-row">
                        <span>
                          <strong>
                            v{v.number} · {v.reason}
                          </strong>
                          <small>
                            {formatDate(v.createdAt, lang)} · {v.slides.length}
                            {t("장", " slides")}
                          </small>
                        </span>
                        {v.sourceDocumentId && (
                          <a href={`/api/documents?id=${v.sourceDocumentId}`}>
                            {t("연결된 원본", "Attached original")}
                          </a>
                        )}
                        <a
                          href={`/api/decks/export?id=${id}&version=${v.number}`}
                        >
                          PPTX
                        </a>
                        {prevVersion && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setDiffVersion(diffOpen ? null : v.number)
                            }
                          >
                            <GitCompareArrows size={13} />
                            {diffOpen
                              ? t("비교 닫기", "Close diff")
                              : t(
                                  `v${v.number - 1} 대비 비교`,
                                  `Diff vs v${v.number - 1}`,
                                )}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          onClick={() => {
                            pick(deck, v);
                            setTab("editor");
                          }}
                        >
                          {t("이 버전으로 편집", "Edit from this version")}
                        </Button>
                      </div>
                      {diffOpen && (
                        <div className="ir-version-diff">
                          {diffItems
                            .filter((d) => d.status !== "unchanged")
                            .map((d, idx) => (
                              <div
                                key={`${d.index}-${idx}`}
                                className={`ir-diff-item ${d.status}`}
                              >
                                <span className="tag">
                                  {d.status === "added"
                                    ? t("추가", "Added")
                                    : d.status === "removed"
                                      ? t("삭제", "Removed")
                                      : t("수정", "Modified")}
                                </span>
                                <strong>
                                  #{d.index}{" "}
                                  {d.title || t("제목 없음", "Untitled")}
                                </strong>
                                {d.prevTitle && (
                                  <small>
                                    {t("이전 제목", "Previous")}: {d.prevTitle}
                                  </small>
                                )}
                                <small>
                                  {[
                                    d.bodyChanged ? t("본문 변경", "Body") : "",
                                    d.notesChanged
                                      ? t("노트 변경", "Notes")
                                      : "",
                                    d.sourceChanged
                                      ? t("출처 변경", "Source")
                                      : "",
                                  ]
                                    .filter(Boolean)
                                    .join(" · ") ||
                                    t("제목·레이아웃 변경", "Title or layout")}
                                </small>
                              </div>
                            ))}
                          {diffItems.every((d) => d.status === "unchanged") && (
                            <p className="inline-empty">
                              {t(
                                "이전 버전과 슬라이드 내용이 동일합니다.",
                                "No slide differences from the previous version.",
                              )}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <form
                className="ir-submission-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = Object.fromEntries(new FormData(e.currentTarget));
                  void call({
                    action: "submission",
                    id,
                    revision: baseRevision,
                    ...f,
                    version: Number(f.version),
                  });
                }}
              >
                <label>
                  {t("공고·프로그램", "Program")}
                  <input
                    name="program"
                    required
                    maxLength={200}
                    defaultValue={opportunity?.title ?? ""}
                  />
                </label>
                <label>
                  {t("제출처", "Recipient")}
                  <input
                    name="recipient"
                    required
                    maxLength={200}
                    defaultValue={opportunity?.agency ?? ""}
                  />
                </label>
                <label>
                  {t("제출일", "Submitted on")}
                  <input name="date" type="date" required />
                </label>
                <label>
                  {t("제출 버전", "Submitted version")}
                  <select name="version" defaultValue={number}>
                    {deck.versions.map((v) => (
                      <option key={v.number} value={v.number}>
                        v{v.number} · {v.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("결과", "Outcome")}
                  <select name="result">
                    <option value="pending">{t("결과 대기", "Pending")}</option>
                    <option value="selected">{t("선정", "Selected")}</option>
                    <option value="rejected">
                      {t("미선정", "Unsuccessful")}
                    </option>
                    <option value="withdrawn">{t("철회", "Withdrawn")}</option>
                  </select>
                </label>
                <label>
                  {t("실제 제출한 PPTX 원본", "Actual submitted PPTX file")}
                  <select name="fileDocumentId">
                    <option value="">
                      {t("첨부 파일 없음", "No file attached")}
                    </option>
                    {query.data?.documents.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="ir-wide">
                  {t("제출 메모", "Submission notes")}
                  <textarea name="note" maxLength={3000} rows={2} />
                </label>
                <Button
                  type="submit"
                  variant="default"
                  disabled={!canWrite || busy}
                >
                  {t("제출 이력 저장", "Save submission")}
                </Button>
              </form>
              <div className="ir-submissions">
                {deck.submissions.map((s) => (
                  <article key={s.id}>
                    <header>
                      <h3>{s.program}</h3>
                      <span>
                        {
                          {
                            pending: t("결과 대기", "Pending"),
                            selected: t("선정", "Selected"),
                            rejected: t("미선정", "Unsuccessful"),
                            withdrawn: t("철회", "Withdrawn"),
                          }[s.result]
                        }
                      </span>
                    </header>
                    <p>
                      {s.recipient} · {formatDate(s.date, lang)} · v{s.version}
                    </p>
                    {s.fileDocumentId && (
                      <a href={`/api/documents?id=${s.fileDocumentId}`}>
                        <Download size={13} />
                        {t("실제 제출 파일 원본", "Original submitted file")}
                      </a>
                    )}
                    {s.note && <p>{s.note}</p>}
                    <a href={`/api/decks/export?id=${id}&version=${s.version}`}>
                      <Download size={13} />
                      {t("제출 당시 편집본 PPTX", "PPTX for submitted version")}
                    </a>
                    <select
                      aria-label={`${s.program} ${t("결과 수정", "update outcome")}`}
                      disabled={!canWrite || busy}
                      value={s.result}
                      onChange={(e) =>
                        void call({
                          action: "submission",
                          id,
                          revision: baseRevision,
                          submissionId: s.id,
                          version: s.version,
                          program: s.program,
                          recipient: s.recipient,
                          date: s.date,
                          result: e.target.value,
                          note: s.note,
                          fileDocumentId: s.fileDocumentId,
                        })
                      }
                    >
                      {[
                        ["pending", "결과 대기", "Pending"],
                        ["selected", "선정", "Selected"],
                        ["rejected", "미선정", "Unsuccessful"],
                        ["withdrawn", "철회", "Withdrawn"],
                      ].map(([k, ko, en]) => (
                        <option key={k} value={k}>
                          {t(ko, en)}
                        </option>
                      ))}
                    </select>
                  </article>
                ))}
              </div>
              {!deck.submissions.length && (
                <p className="inline-empty">
                  {t(
                    "아직 기록한 제출 이력이 없습니다. 실제 제출한 버전을 선택해 기록하세요.",
                    "No submissions recorded. Record the exact version you submitted.",
                  )}
                </p>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
