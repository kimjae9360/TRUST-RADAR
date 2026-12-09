"use client";
import { Suspense, useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  RefreshCw,
  Download,
  ArrowUpRight,
  Clock3,
  Database,
  ChevronRight,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import type { Workspace } from "@/lib/domain";
import { formatDate, relevantRecord } from "@/lib/domain";
import { navigation } from "@/lib/navigation";
import { useLocale } from "./context";
import { AccessGate } from "./access-gate";
import { Shell } from "./shell";
import { InstitutionsView } from "./institutions-view";
import { HomeWorkspace as OverviewDashboard } from "./home-workspace";
import { DocumentLibrary } from "./document-library";
import { IRDeckWorkspace } from "./ir-deck-workspace";
import { OpportunityWorkspace } from "./opportunity-workspace";
import { ReportsWorkspace } from "./reports-workspace";
import {
  domesticSecurityNews,
  relatedCompanies,
  relevantOpportunity,
} from "@/lib/intelligence-index";
import { CardList } from "./card-list";
import { HubView } from "./hub-view";
import { CompanyInformation } from "./company-information";
import { IntelligenceTable } from "./intelligence-table";
import { DetailPanel } from "./detail-panel";
import {
  SourcesView,
  CompaniesView,
  NotificationsView,
  SettingsView,
  downloadText,
} from "./management";
import { Button } from "./ui/button";
type Payload = {
  permissions?: { irWrite: boolean };
  state: Workspace;
  actor: { id: string; role: string; email: string };
  mode: string;
};
async function api(url: string, body?: unknown) {
  const response = await fetch(
    url,
    body === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers:
            body instanceof FormData
              ? {}
              : { "Content-Type": "application/json" },
          body: body instanceof FormData ? body : JSON.stringify(body),
        },
  );
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Request failed");
  return data;
}
let workspaceCache: { etag: string; data: Payload } | undefined;
async function fetchWorkspace(): Promise<Payload> {
  const response = await fetch("/api/workspace", {
    cache: "no-store",
    headers: workspaceCache ? { "If-None-Match": workspaceCache.etag } : {},
  });
  if (response.status === 304 && workspaceCache) return workspaceCache.data;
  const data = await response.json();
  if (!response.ok) {
    workspaceCache = undefined;
    throw new Error(data.error ?? "Request failed");
  }
  workspaceCache = { etag: response.headers.get("etag") ?? "", data };
  return data;
}
export function RadarApp({ view = "overview" }: { view?: string }) {
  const { t, lang } = useLocale();
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [companyTab, setCompanyTab] = useState(
    view === "competitors" ? "profiles" : "updates",
  );
  const [overviewTab, setOverviewTab] = useState("summary");
  const [notice, setNotice] = useState("");
  const [now, setNow] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const query = useQuery<Payload>({
    queryKey: ["workspace"],
    queryFn: fetchWorkspace,
    refetchInterval: 30000,
    retry: false,
  });
  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get(
      "manage",
    );
    if (!token) return;
    window.history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search,
    );
    fetch("/api/access", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json()).error);
        await client.invalidateQueries({ queryKey: ["workspace"] });
        setNotice("초대가 확인되었습니다. 관리자 권한으로 접속했습니다.");
      })
      .catch((e) => setNotice(e.message));
  }, [client]);
  const mutate = useMutation({
    mutationFn: ({ url, body }: { url: string; body: unknown }) =>
      api(url, body),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["workspace"] });
      setNotice(t("저장했습니다.", "Saved."));
    },
    onError: (e) => setNotice(e.message),
  });
  const collect = useMutation({
    mutationFn: (id?: string) =>
      api("/api/collect", id ? { sourceId: id } : {}),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["workspace"] });
      setNotice(
        t(
          "수집이 끝났습니다. 소스별 결과를 확인하세요.",
          "Collection finished. Review each source result.",
        ),
      );
    },
    onError: (e) => {
      client.invalidateQueries({ queryKey: ["workspace"] });
      setNotice(e.message);
    },
  });
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        [
          ...document.querySelectorAll<HTMLInputElement>(
            ".global-search input,.desktop-header-search input",
          ),
        ]
          .find((input) => input.getClientRects().length > 0)
          ?.focus();
      }
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  if (query.isPending)
    return (
      <div className="loading-page">
        <Loader2 size={22} />
        <p>{t("워크스페이스 여는 중…", "Opening workspace…")}</p>
      </div>
    );
  if (query.error && !query.data)
    return (
      <AccessGate
        message={notice || query.error.message}
        onSuccess={() => client.invalidateQueries({ queryKey: ["workspace"] })}
      />
    );
  const { actor, mode } = query.data;
  const state = {
    ...query.data.state,
    records: query.data.state.records
      .filter(relevantRecord)
      .filter((r) => r.category !== "opportunity" || relevantOpportunity(r))
      .map((r) => ({
        ...r,
        companyId:
          r.companyId ?? relatedCompanies(r, query.data.state.companies)[0]?.id,
      })),
  };
  const local = mode === "local";
  const canWrite = actor.role !== "viewer";
  const canAdmin = actor.role === "admin";
  const action = (body: Record<string, unknown>) =>
    mutate.mutate({ url: "/api/workspace", body });
  let records = state.records;
  if (view === "news") records = records.filter(domesticSecurityNews);
  if (view === "opportunities")
    records = records.filter((r) => r.category === "opportunity");
  if (view === "investment")
    records = records.filter(
      (r) =>
        r.category === "investment" ||
        (r.category === "opportunity" &&
          /투자|창공|accelerat|venture|investment|funding/i.test(
            r.title + " " + r.summary,
          )),
    );
  if (view === "competitors")
    records = records.filter(
      (r) =>
        (r.category === "competitor" ||
          r.companyId ||
          r.topic === "unverified-company-candidate") &&
        (companyTab === "candidates"
          ? r.topic === "unverified-company-candidate"
          : r.topic !== "unverified-company-candidate"),
    );
  if (view === "policy")
    records = records.filter((r) => r.category === "policy");
  if (view === "technology")
    records = records.filter((r) => r.category === "technology");
  if (view === "global") records = records.filter((r) => r.country !== "KR");
  if (view === "watchlist") records = records.filter((r) => r.saved);
  if (view === "pipeline") records = records.filter((r) => r.stage !== "inbox");
  const current = navigation.find((n) => n.id === view) ?? navigation[0];
  const detail = state.records.find((r) => r.id === selected);
  const pending = collect.isPending || mutate.isPending;
  const managed = [
    "research",
    "manage",
    "institutions",
    "sources",
    "documents",
    "reports",
    "notifications",
    "settings",
  ].includes(view);
  const activeSources = state.sources.filter(
    (s) => s.enabled && s.connector !== "none" && s.configured !== false,
  );
  const heartbeat =
    state.lastSchedulerAt &&
    now - Date.parse(state.lastSchedulerAt) < 12 * 60000;
  const due = state.records
    .filter(
      (r) =>
        r.saved &&
        r.deadline &&
        Date.parse(r.deadline) > now &&
        Date.parse(r.deadline) - now < 7 * 86400000,
    )
    .sort((a, b) => Date.parse(a.deadline!) - Date.parse(b.deadline!));
  const lastDataUpdate = state.publishedAt ?? state.lastSchedulerAt;
  async function refreshView() {
    try {
      await query.refetch({ throwOnError: true });
      setNotice(
        t(
          "최신 수집 자료를 불러왔습니다. 자동 수집은 PC 수집기에서 실행됩니다.",
          "Latest collected data loaded. Automatic collection runs on the PC worker.",
        ),
      );
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : t("자료를 새로 불러오지 못했습니다.", "Could not refresh data."),
      );
    }
  }
  function exportCsv() {
    const fields = [
      "title",
      "category",
      "agency",
      "url",
      "publishedAt",
      "deadline",
      "collectedAt",
      "owner",
      "stage",
    ] as const;
    downloadText(
      "\uFEFF" +
        [
          fields.join(","),
          ...records.map((r) =>
            fields
              .map(
                (f) =>
                  '"' +
                  String(r[f] ?? "")
                    .replace(/"/g, '""')
                    .replace(/^[=+@-]/, "'$&") +
                  '"',
              )
              .join(","),
          ),
        ].join("\r\n"),
      "trust-radar.csv",
    );
  }
  return (
    <Shell
      publicMode={mode === "public"}
      view={view}
      search={search}
      setSearch={(value) => {
        setSearch(value);
        if (view === "overview" && value) setOverviewTab("all");
      }}
      local={local}
      unread={state.notifications.filter((n) => !n.read).length}
    >
      <div className="page-heading">
        <div>
          <h1>{t(current.ko, current.en)}</h1>
        </div>
        <div className="heading-actions">
          {!managed && view !== "decks" && (
            <Button onClick={exportCsv}>
              <Download size={14} />
              {t("내보내기", "Export")}
            </Button>
          )}
          {[
            "overview",
            "sources",
            "opportunities",
            "investment",
            "policy",
            "technology",
            "global",
            "competitors",
            "news",
          ].includes(view) && (
            <>
              {lastDataUpdate && (
                <span
                  className="refresh-observed"
                  data-testid="last-data-refresh"
                  title={new Date(lastDataUpdate).toLocaleString(
                    lang === "ko" ? "ko-KR" : "en-US",
                    { timeZone: "Asia/Seoul" },
                  )}
                >
                  {t("자료 갱신", "Data updated")}{" "}
                  {new Intl.DateTimeFormat(lang === "ko" ? "ko-KR" : "en-US", {
                    month: "numeric",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "Asia/Seoul",
                  }).format(new Date(lastDataUpdate))}
                </span>
              )}
              <Button
                variant="default"
                disabled={pending || query.isFetching}
                title={t(
                  "자동 수집한 최신 자료를 다시 불러옵니다. 실제 수집은 PC 수집기에서 실행됩니다.",
                  "Reload the latest collected data. Collection runs on the PC worker.",
                )}
                onClick={() => void refreshView()}
              >
                <RefreshCw
                  size={14}
                  className={query.isFetching ? "spin" : ""}
                />
                {query.isFetching ? "Refreshing…" : "Refresh"}
              </Button>
            </>
          )}
        </div>
      </div>
      {view === "sources" && (
        <div className={`collection-strip ${heartbeat ? "healthy" : ""}`}>
          <span className={`status ${heartbeat ? "success" : "pending"}`}>
            <i />
            {heartbeat
              ? t("자동 수집 실행 중", "Scheduler active")
              : t("자동 수집 미연결", "Scheduler disconnected")}
          </span>
          <span className="strip-divider" />
          <span>
            {activeSources.length}
            {t("개 소스 수집기 준비", " connectors ready")}
          </span>
          <span className="strip-spacer" />
          <Link href="/sources">
            {t("수집 상태 확인", "Collection status")}
            <ChevronRight size={13} />
          </Link>
        </div>
      )}
      {notice && (
        <div className="notice" role="status">
          <span>{notice}</span>
          <button
            aria-label={t("메시지 닫기", "Dismiss message")}
            onClick={() => setNotice("")}
          >
            ×
          </button>
        </div>
      )}
      {view === "competitors" && (
        <div className="view-tabs company-tabs">
          {[
            ["profiles", t("기업 정보", "Company profiles")],
            ["updates", t("수집된 동향", "Collected updates")],
            ["companies", t("기업 관리", "Manage companies")],
            ["candidates", t("신생 업체 후보", "Emerging company candidates")],
          ].map(([id, n]) => (
            <button
              key={id}
              className={companyTab === id ? "selected" : ""}
              onClick={() => setCompanyTab(id)}
            >
              {n}
              {id === "companies" && <span>{state.companies.length}</span>}
            </button>
          ))}
        </div>
      )}
      {view === "overview" && (
        <div className="dashboard-mode">
          <button
            className={overviewTab === "summary" ? "selected" : ""}
            onClick={() => setOverviewTab("summary")}
          >
            {t("대시보드", "Dashboard")}
          </button>
          <button
            className={overviewTab === "all" ? "selected" : ""}
            onClick={() => setOverviewTab("all")}
          >
            {t("정보 검색", "Search intelligence")}
          </button>
        </div>
      )}
      {view === "overview" && overviewTab === "summary" ? (
        <OverviewDashboard
          state={state}
          onSelect={setSelected}
          now={now || query.dataUpdatedAt}
          onShowAll={() => setOverviewTab("all")}
        />
      ) : ["research", "manage"].includes(view) ? (
        <HubView view={view} />
      ) : view === "sources" ? (
        <SourcesView
          state={state}
          collect={(id) => collect.mutate(id)}
          busy={pending}
          action={action}
          canAdmin={canAdmin}
        />
      ) : view === "institutions" ? (
        <InstitutionsView
          state={state}
          search={search}
          onSelect={setSelected}
        />
      ) : view === "decks" ? (
        <Suspense fallback={null}>
          <IRDeckWorkspace
            state={state}
            search={search}
            canWrite={canWrite || !!query.data.permissions?.irWrite}
          />
        </Suspense>
      ) : view === "documents" ? (
        <Suspense fallback={null}>
          <DocumentLibrary
            state={state}
            search={search}
            onUpload={(body) => mutate.mutate({ url: "/api/documents", body })}
            busy={pending}
            canWrite={canWrite}
          />
        </Suspense>
      ) : view === "opportunities" ? (
        <Suspense fallback={null}>
          <OpportunityWorkspace
            state={state}
            search={search}
            now={now || query.dataUpdatedAt}
            onSelect={setSelected}
            onSave={(r) =>
              action({ action: "record", id: r.id, patch: { saved: !r.saved } })
            }
            action={action}
            canWrite={canWrite}
            canAdmin={canAdmin}
          />
        </Suspense>
      ) : view === "reports" ? (
        <ReportsWorkspace
          state={state}
          action={action}
          canWrite={canWrite}
          canAdmin={canAdmin}
        />
      ) : view === "notifications" ? (
        <NotificationsView
          state={state}
          action={action}
          onSelect={setSelected}
          canWrite={canWrite}
        />
      ) : view === "settings" ? (
        <SettingsView
          state={state}
          local={local}
          action={action}
          canAdmin={canAdmin}
          email={actor.email}
        />
      ) : view === "competitors" && companyTab === "profiles" ? (
        <Suspense fallback={null}>
          <CompanyInformation
            state={state}
            search={search}
            onSelect={setSelected}
            action={action}
            canAdmin={canAdmin}
          />
        </Suspense>
      ) : view === "competitors" && companyTab === "companies" ? (
        <CompaniesView
          companies={state.companies}
          action={action}
          onMonitor={(id) =>
            mutate.mutate({ url: "/api/monitor", body: { companyId: id } })
          }
          busy={pending}
          canAdmin={canAdmin}
        />
      ) : [
          "news",
          "opportunities",
          "competitors",
          "investment",
          "policy",
          "technology",
          "global",
          "watchlist",
        ].includes(view) ? (
        <CardList
          key={view + "-" + companyTab}
          view={view}
          records={records}
          sources={state.sources}
          search={search}
          onSelect={setSelected}
          onSave={(r) =>
            action({ action: "record", id: r.id, patch: { saved: !r.saved } })
          }
          canWrite={canWrite}
        />
      ) : (
        <div className={view === "overview" ? "overview-grid" : ""}>
          <IntelligenceTable
            key={view}
            records={records}
            sources={state.sources}
            search={search}
            onSelect={setSelected}
            onSave={(r) =>
              action({ action: "record", id: r.id, patch: { saved: !r.saved } })
            }
            view={view}
            canWrite={canWrite}
          />
          {view === "overview" && (
            <aside className="research-rail">
              <section>
                <div className="rail-heading">
                  <h2>
                    <Clock3 size={15} />
                    {t("관심 사업 마감", "Saved deadlines")}
                  </h2>
                  <Link
                    href="/pipeline"
                    aria-label={t("지원 현황 열기", "Open pipeline")}
                  >
                    <ArrowUpRight size={14} />
                  </Link>
                </div>
                {due.length ? (
                  due.slice(0, 5).map((r) => (
                    <button
                      className="deadline-item"
                      key={r.id}
                      onClick={() => setSelected(r.id)}
                    >
                      <strong>{r.title}</strong>
                      <span>{formatDate(r.deadline, lang)}</span>
                    </button>
                  ))
                ) : (
                  <p className="rail-empty">
                    {t(
                      "7일 이내 마감하는 관심 사업이 없습니다.",
                      "No saved opportunities close in the next 7 days.",
                    )}
                  </p>
                )}
              </section>
              <section>
                <div className="rail-heading">
                  <h2>
                    <Database size={15} />
                    {t("수집 현황", "Source health")}
                  </h2>
                  <Link
                    href="/sources"
                    aria-label={t("모든 소스 열기", "View all sources")}
                  >
                    <ArrowUpRight size={14} />
                  </Link>
                </div>
                {activeSources.map((s) => (
                  <div className="rail-source" key={s.id}>
                    <span
                      className={`health-dot ${s.error ? "error" : s.lastSuccess ? "success" : ""}`}
                    />
                    <span>
                      <strong>{s.name}</strong>
                      <small>
                        {s.error
                          ? t("수집 실패", "Collection failed")
                          : s.lastSuccess
                            ? formatDate(s.lastSuccess, lang)
                            : t("수집 대기", "Awaiting collection")}
                      </small>
                    </span>
                    <span>
                      {s.intervalMinutes}
                      {t("분", "m")}
                    </span>
                  </div>
                ))}
                <Link href="/sources" className="rail-footer">
                  {state.sources.filter((s) => s.connector === "none").length}
                  {t("개 소스 연결 대기", " sources pending")}
                  <ChevronRight size={13} />
                </Link>
              </section>
              <section>
                <div className="rail-heading">
                  <h2>
                    <ShieldCheck size={15} />
                    {t("업무 바로가기", "Workspace")}
                  </h2>
                </div>
                <Link className="quick-link" href="/opportunities">
                  {t("지원 · 입주 기회 찾기", "Find grants & office programs")}
                  <ArrowUpRight size={13} />
                </Link>
                <Link className="quick-link" href="/competitors">
                  {t("경쟁사 추적 목록", "Competitor watchlist")}
                  <ArrowUpRight size={13} />
                </Link>
                <Link className="quick-link" href="/documents">
                  {t("IR · 제품 자료 보기", "IR & product documents")}
                  <ArrowUpRight size={13} />
                </Link>
              </section>
            </aside>
          )}
        </div>
      )}
      {detail && (
        <DetailPanel
          key={detail.id}
          record={detail}
          source={state.sources.find((s) => s.id === detail.sourceId)}
          onClose={() => setSelected(null)}
          onUpdate={(patch) =>
            action({ action: "record", id: detail.id, patch })
          }
          canWrite={canWrite}
        />
      )}
      <footer className="workspace-footer">
        <span>
          <LockIcon />
          {local
            ? t(
                "로컬 환경 · 기기 내 저장",
                "Local environment · stored on this device",
              )
            : mode === "public"
              ? t(
                  view === "decks" && query.data.permissions?.irWrite
                    ? "IR 덱 작업 가능 · 공개 접속"
                    : "공개 열람 · 수정은 관리 PC에서",
                  view === "decks" && query.data.permissions?.irWrite
                    ? "IR editing enabled · public access"
                    : "Public reading · editing on management PC",
                )
              : t(
                  "비공개 · 승인된 사용자 전용",
                  "Private · approved users only",
                )}
        </span>
        <span>
          {t("화면 자동 갱신 30초", "UI refresh every 30 seconds")}
          {query.isFetching && <Loader2 size={11} className="spin" />}
        </span>
      </footer>
    </Shell>
  );
}
function LockIcon() {
  return <ShieldCheck size={12} />;
}
