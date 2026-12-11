"use client";
import { Suspense, useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  RefreshCw,
  ChevronRight,
  Loader2,
} from "lucide-react";
import type { Workspace } from "@/lib/domain";
import { fitVerdict } from "@/lib/intelligence-index";
import { relevantRecord } from "@/lib/domain";
import { navigation, groupOf } from "@/lib/navigation";
import { useLocale } from "./context";
import { AccessGate } from "./access-gate";
import { Shell } from "./shell";
import { SectionTabs } from "./section-tabs";
import { InstitutionsView } from "./institutions-view";
import { HomeWorkspace as OverviewDashboard } from "./home-workspace";
import { DocumentLibrary } from "./document-library";
import { IRDeckWorkspace } from "./ir-deck-workspace";
import { OpportunityWorkspace } from "./opportunity-workspace";
import { ReportsWorkspace } from "./reports-workspace";
import { CertificationWorkspace } from "./certification-workspace";
import {
  competitorNews,
  domesticSecurityNews,
  relatedCompanies,
  relevantOpportunity,
} from "@/lib/intelligence-index";
import { CardList } from "./card-list";
import { HubView } from "./hub-view";
import { SupportReportWorkspace } from "./support-report-workspace";
import { isAlert } from "@/lib/alerts";
import { WeeklyReportWorkspace } from "./weekly-report-workspace";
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
    headers: {
      "X-Accept-Body": "gzip",
      ...(workspaceCache ? { "If-None-Match": workspaceCache.etag } : {}),
    },
  });
  if (response.status === 304 && workspaceCache) return workspaceCache.data;
  const data = await (
    response.headers.get("content-type") === "application/gzip"
      ? new Response(
          response.body!.pipeThrough(new DecompressionStream("gzip")),
        )
      : response
  ).json();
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
    view === "companies" ? "companies" : "updates",
  );
  const [notice, setNotice] = useState("");
  const [now, setNow] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const query = useQuery<Payload>({
    queryKey: ["workspace"],
    queryFn: fetchWorkspace,
    // The web copy changes hourly and every request costs hosting quota.
    refetchInterval: (q) =>
      q.state.data?.mode === "local" ? 30_000 : 300_000,
    retry: false,
  });
  // Accepting an invite rewrites the workspace and can take ten seconds on a cold
  // start, so the screen says it is working instead of looking refused.
  const join = useMutation({
    mutationFn: async (token: string) => {
      const response = await fetch("/api/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (!response.ok) throw new Error((await response.json()).error);
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["workspace"] });
      setNotice("초대가 확인되었습니다. 관리자 권한으로 접속했습니다.");
    },
    onError: (e) => setNotice(e.message),
  });
  const acceptInvite = join.mutate;
  useEffect(() => {
    // Also on hashchange: pasting a link into an open page does not reload it.
    const read = () => {
      const token = new URLSearchParams(window.location.hash.slice(1)).get(
        "manage",
      );
      if (!token) return;
      // KakaoTalk's own browser keeps its cookies to itself and the link works
      // once, so hand it to the phone's browser before using it.
      if (/KAKAOTALK/i.test(navigator.userAgent)) {
        window.location.href =
          "kakaotalk://web/openExternal?url=" +
          encodeURIComponent(window.location.href);
        setNotice(
          "카카오톡 안에서는 로그인이 유지되지 않아 기본 브라우저로 넘깁니다. 열리지 않으면 링크를 길게 눌러 복사한 뒤 Chrome 주소창에 붙여 넣으세요.",
        );
        return;
      }
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
      acceptInvite(token);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [acceptInvite, setNotice]);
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
      <div className="loading-page" role="status" aria-live="polite">
        <Loader2 size={22} />
        <p>{t("워크스페이스 여는 중…", "Opening workspace…")}</p>
        <div className="loading-skeleton" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
      </div>
    );
  if (!query.data && (join.isPending || query.error))
    return (
      <AccessGate
        pending={join.isPending}
        message={notice || query.error?.message || ""}
        onSuccess={() => client.invalidateQueries({ queryKey: ["workspace"] })}
      />
    );
  const { actor, mode } = query.data;
  const state = {
    ...query.data.state,
    notifications: query.data.state.notifications.filter(isAlert),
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
  const showIr = mode !== "public" || !!query.data.permissions?.irWrite;
  const canWrite = actor.role !== "viewer";
  const canAdmin = actor.role === "admin";
  const action = (body: Record<string, unknown>) =>
    mutate.mutate({ url: "/api/workspace", body });
  let records = state.records;
  if (view === "news")
    records = records.filter(
      (r) => domesticSecurityNews(r) || competitorNews(r),
    );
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
  if (view === "companies")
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
  // The support report lists notices that the filtered state leaves out.
  const detail =
    state.records.find((r) => r.id === selected) ??
    query.data.state.records.find((r) => r.id === selected);
  const pending = collect.isPending || mutate.isPending;
  const group = groupOf(view);
  const pageTitle =
    group && group.views.length > 1
      ? t(group.ko, group.en)
      : t(current.ko, current.en);
  const overviewTab = search ? "all" : "summary";
  const activeSources = state.sources.filter(
    (s) => s.enabled && s.connector !== "none" && s.configured !== false,
  );
  const heartbeat =
    state.lastSchedulerAt &&
    now - Date.parse(state.lastSchedulerAt) < 12 * 60000;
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
      setSearch={setSearch}
      notifications={state.notifications}
      onOpenNotification={setSelected}
      onReadAll={
        canWrite ? () => action({ action: "notifications-read" }) : undefined
      }
    >
      <div className="page-heading">
        <div>
          <h1>{pageTitle}</h1>
        </div>
        <div className="heading-actions">
          {[
            "overview",
            "sources",
            "opportunities",
            "support",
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
      <SectionTabs view={view} showIr={showIr} />
      {view === "companies" && (
        <div className="view-tabs company-tabs">
          {[
            ["companies", t("추적 기업", "Tracked companies")],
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
      {view === "overview" && overviewTab === "summary" ? (
        <OverviewDashboard
          state={state}
          onSelect={setSelected}
          now={now || query.dataUpdatedAt}
        />
      ) : ["research", "manage"].includes(view) ? (
        <HubView
          view={view}
          mode={mode}
          local={local}
          lastDataUpdate={lastDataUpdate}
          heartbeat={!!heartbeat}
          sourceCount={activeSources.length}
        />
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
      ) : view === "decks" && !showIr ? (
        <p className="inline-empty">
          {t("IR 자료는 사내에서만 볼 수 있습니다.", "IR materials are available internally only.")}
        </p>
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
      ) : view === "opportunities" || view === "support" ? (
        <Suspense fallback={null}>
          <OpportunityWorkspace
            key={view}
            initialTab={view === "support" ? "support" : "open"}
            recommended={
              <SupportReportWorkspace state={query.data.state} now={now || query.dataUpdatedAt} onSelect={setSelected} />
            }
            state={state}
            search={search}
            now={now || query.dataUpdatedAt}
            onSelect={setSelected}
            onSave={(r) =>
              action({ action: "record", id: r.id, patch: { saved: !r.saved } })
            }
            action={action}
            canWrite={canWrite}
            showIr={showIr}
            canAdmin={canAdmin}
          />
        </Suspense>
      ) : view === "weekly" ? (
        <WeeklyReportWorkspace state={state} now={now || query.dataUpdatedAt} onSelect={setSelected} />
      ) : view === "certifications" ? (
        <CertificationWorkspace
          state={state}
          search={search}
          action={action}
          canAdmin={canAdmin}
        />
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
          onExport={exportCsv}
        />
      ) : view === "competitors" ? (
        <Suspense fallback={null}>
          <CompanyInformation
            state={state}
            search={search}
            onSelect={setSelected}
            action={action}
            canAdmin={canAdmin}
          />
        </Suspense>
      ) : view === "companies" && companyTab === "companies" ? (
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
          "companies",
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
          showIr={showIr}
          fit={fitVerdict(detail, state.settings.businessProfile, now || query.dataUpdatedAt)}
        />
      )}
    </Shell>
  );
}
