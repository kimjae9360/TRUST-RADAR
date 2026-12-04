import type { Workspace } from "../domain";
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
      else if(key==='reports' && rows[index].status!=='reviewed')rows[index]=value;
      else if (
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
