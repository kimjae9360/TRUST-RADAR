import { mkdirSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import {
  companies,
  connectedBoards,
  sources,
  stoppedSources,
} from "../catalog";
import { emptyState, type Workspace } from "../domain";
import { ApiError } from "./auth";
import { companyNewsSource } from "../company-news";
import { statedDeadline } from "../stated-period";
function initial(): Workspace {
  return {
    ...emptyState(),
    companies: structuredClone(companies),
    sources: structuredClone(sources).map((s) => ({
      ...s,
      intervalMinutes: s.intervalMinutes,
    })),
  };
}
function evolve(state: Workspace) {
  for (const company of state.companies) {
    const ref = companyNewsSource(company);
    const existing = state.sources.find((s) => s.id === ref.id);
    if (!existing) state.sources.push(ref);
    else {
      existing.companyName = company.name;
      if (!company.watching) existing.enabled = false;
    }
  }
  for (const s of state.sources.filter((s) => s.connector === "company-news"))
    if (!state.companies.some((c) => c.id === s.companyId)) s.enabled = false;
  for (const ref of sources) {
    const existing = state.sources.find((s) => s.id === ref.id);
    if (!existing) state.sources.push(structuredClone(ref));
    else if (ref.id === "bizinfo") existing.connector = "bizinfo";
    else if (
      connectedBoards.includes(ref.id) &&
      existing.connector === "none"
    )
      Object.assign(existing, structuredClone(ref));
  }
  for (const s of state.sources)
    if (stoppedSources.includes(s.id)) s.enabled = false;
  // Notices stored before the period was read from their text.
  for (const r of state.records)
    if (!r.deadline && r.category === "opportunity" && r.country === "KR")
      r.deadline = statedDeadline(r.summary, r.publishedAt);
  return state;
}
export function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new ApiError(503, "운영 DB 환경변수가 없습니다.");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
async function sqlite() {
  const { DatabaseSync } = await import("node:sqlite");
  const file = path.resolve(process.env.RADAR_DB_PATH ?? "./data/radar.sqlite");
  mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(
    "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL, revision INTEGER NOT NULL)",
  );
  db.prepare("INSERT OR IGNORE INTO workspace VALUES(1,?,0)").run(
    JSON.stringify(initial()),
  );
  return db;
}
// The workspace is one row of a few MB and the database meters every byte read
// from it. A warm server keeps the last copy and asks only for the revision.
let cached: { revision: number; json: string } | undefined;
export async function readState(local: boolean): Promise<Workspace> {
  if (local) {
    const db = await sqlite();
    try {
      const row = db
        .prepare("SELECT payload,revision FROM workspace WHERE id=1")
        .get() as { payload: string; revision: number };
      return evolve({ ...JSON.parse(row.payload), revision: row.revision });
    } finally {
      db.close();
    }
  }
  let entry = cached;
  if (!entry || (await readRevision(false)) !== entry.revision) {
    const { data, error } = await adminClient()
      .from("workspace_state")
      .select("payload,revision")
      .eq("id", 1)
      .single();
    if (error)
      throw new ApiError(
        503,
        "DB 스키마와 초기 workspace_state 설정을 확인하세요.",
      );
    entry = { revision: data.revision, json: JSON.stringify(data.payload) };
    cached = entry;
  }
  // Parsed on every call, so a caller can edit its copy freely.
  return evolve({
    ...initial(),
    ...JSON.parse(entry.json),
    revision: entry.revision,
  });
}
export async function readRevision(local: boolean): Promise<number> {
  if (local) {
    const db = await sqlite();
    try {
      return (
        db.prepare("SELECT revision FROM workspace WHERE id=1").get() as {
          revision: number;
        }
      ).revision;
    } finally {
      db.close();
    }
  }
  const { data, error } = await adminClient()
    .from("workspace_state")
    .select("revision")
    .eq("id", 1)
    .single();
  if (error) throw new ApiError(503, "DB 버전을 확인할 수 없습니다.");
  return data.revision;
}
export async function mutateState<T>(
  local: boolean,
  fn: (state: Workspace) => T,
): Promise<T> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const state = await readState(local);
    const revision = state.revision;
    const result = fn(state);
    state.revision++;
    if (local) {
      const db = await sqlite();
      try {
        const r = db
          .prepare(
            "UPDATE workspace SET payload=?,revision=? WHERE id=1 AND revision=?",
          )
          .run(JSON.stringify(state), state.revision, revision);
        if (r.changes) return result;
      } finally {
        db.close();
      }
    } else {
      const { data, error } = await adminClient()
        .from("workspace_state")
        .update({ payload: state, revision: state.revision })
        .eq("id", 1)
        .eq("revision", revision)
        .select("revision");
      if (error) throw new ApiError(503, error.message);
      if (data?.length) {
        cached = { revision: state.revision, json: JSON.stringify(state) };
        return result;
      }
    }
  }
  throw new ApiError(409, "다른 변경과 충돌했습니다. 다시 시도하세요.");
}
export function audit(state: Workspace, action: string, actor: string) {
  state.audit.unshift({
    id: crypto.randomUUID(),
    action,
    actor,
    at: new Date().toISOString(),
  });
  state.audit = state.audit.slice(0, 2000);
}
