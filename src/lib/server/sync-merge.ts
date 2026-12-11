import type { Workspace } from "../domain";
/** The database meters every read, so the server itself refuses a PC that syncs too often. */
export const SYNC_MIN_GAP_MS = 3_600_000;
export function syncedTooRecently(
  publishedAt: string | undefined,
  now = Date.now(),
) {
  return Boolean(publishedAt) && now - Date.parse(publishedAt!) < SYNC_MIN_GAP_MS;
}
export function mergeCollectedRows(
  state: Workspace,
  part: "records" | "documents",
  incoming: { id: string }[],
) {
  const rows = state[part] as unknown as Record<string, unknown>[];
  for (const value of incoming) {
    const index = rows.findIndex((r) => r.id === value.id);
    if (index < 0) {
      rows.push(value);
      continue;
    }
    const existing = rows[index];
    const keep: Record<string, unknown> = {};
    for (const key of part === "records"
      ? ["saved", "stage", "owner", "notes", "participation", "checklist"]
      : ["previewDocumentId"])
      if (key in existing) keep[key] = existing[key];
    // The PC app is where 지원함/안 함 is chosen; keep an online choice only when the PC has none.
    if ((value as { decision?: string }).decision === undefined && existing.decision !== undefined)
      keep.decision = existing.decision;
    rows[index] = { ...value, ...keep };
  }
  return rows.length;
}
export function mergeCollectedBase(
  state: Workspace,
  input: Record<string, unknown>,
) {
  for (const key of [
    "sources",
    "companies",
    "reports",
    "irDecks",
    "notifications",
    "certificationPlans",
  ]) {
    const incoming = input[key];
    if (!Array.isArray(incoming)) continue;
    const rows = ((state as unknown as Record<string, unknown>)[key] ??
      []) as Record<string, unknown>[];
    for (const value of incoming as Record<string, unknown>[]) {
      const index = rows.findIndex((r) => r.id === value.id);
      if (index < 0) rows.push(value);
      else if (key === "sources")
        rows[index] = { ...value, enabled: rows[index].enabled };
      else if (key === "companies")
        rows[index] = { ...value, watching: rows[index].watching };
      else if (key === "notifications")
        rows[index] = { ...value, read: rows[index].read };
      else if (
        key === "certificationPlans" &&
        String(value.updatedAt) > String(rows[index].updatedAt)
      )
        rows[index] = value;
      else if (key === "reports") {
        const existing = rows[index];
        const noteSource =
          value.executionNotes !== undefined &&
          (existing.executionNotes === undefined ||
            String(value.executionNotesUpdatedAt ?? "") >
              String(existing.executionNotesUpdatedAt ?? ""))
            ? value
            : existing;
        const feedback =
          noteSource.executionNotes !== undefined
            ? {
                executionNotes: noteSource.executionNotes,
                executionNotesUpdatedAt: noteSource.executionNotesUpdatedAt,
              }
            : {};
        // Never replace an analysis with a draft or an older/same version.
        if (
          existing.status !== "reviewed" ||
          (value.status === "reviewed" &&
            Number(value.version ?? 0) > Number(existing.version ?? 0))
        ) {
          rows[index] = {
            ...value,
            ...feedback,
          };
        } else rows[index] = { ...existing, ...feedback };
      } else if (
        key === "irDecks" &&
        String(value.updatedAt) > String(rows[index].updatedAt)
      )
        rows[index] = value;
    }
    Object.assign(state, { [key]: rows });
  }
  for (const key of ["logs", "lastSchedulerAt", "productEvidence"])
    if (key in input) Object.assign(state, { [key]: input[key] });
}
