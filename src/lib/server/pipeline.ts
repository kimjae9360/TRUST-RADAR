import { createHash, randomUUID } from "node:crypto";
import { canonicalize, type Incoming, type Workspace } from "../domain";
import { statedDeadline } from "../stated-period";
export const hashText = (text: string) =>
  createHash("sha256").update(text).digest("hex");
const evidence = (r: Incoming) => ({
  title: r.title,
  url: canonicalize(r.url),
  summary: r.summary,
  agency: r.agency,
  publishedAt: r.publishedAt,
  deadline: r.deadline,
  budget: r.budget,
  eligibility: r.eligibility,
  documents: r.documents ?? [],
  schedule: r.schedule ?? [],
  exhibition: r.exhibition,
});
export function ingest(
  state: Workspace,
  items: Incoming[],
  now = new Date().toISOString(),
) {
  let added = 0,
    changed = 0;
  for (let item of items) {
    const url = canonicalize(item.url);
    const previous = state.records.find((r) => canonicalize(r.url) === url);
    if (
      previous?.schedule?.length &&
      (!item.schedule ||
        (!item.schedule.length && item.sourceId !== "manual-research"))
    )
      item = { ...item, schedule: previous.schedule };
    if (!item.deadline && item.category === "opportunity" && item.country === "KR") {
      const stated = statedDeadline(item.summary, item.publishedAt);
      if (stated) item = { ...item, deadline: stated };
    }
    const hash = hashText(JSON.stringify(evidence(item)));
    const version = {
      hash,
      title: item.title,
      summary: item.summary,
      observedAt: now,
      snapshot: structuredClone({ ...item, url }),
    };
    if (previous) {
      // A title-only feed must not replace a record another source filled in.
      const titleOnly =
        item.sourceId === "kisa-notices" && previous.sourceId !== "kisa-notices";
      previous.lastSeenAt = now;
      previous.sourceIds = [
        ...new Set([
          ...(previous.sourceIds ?? [previous.sourceId]),
          item.sourceId,
        ]),
      ];
      if (item.topic === "unverified-company-candidate")
        previous.topic = item.topic;
      if (titleOnly) continue;
      if (
        previous.hash === hash ||
        hashText(JSON.stringify(evidence(previous))) === hash
      ) {
        previous.hash = hash;
        continue;
      }
      const primarySource = previous.sourceId;
      Object.assign(previous, item, {
        sourceId: primarySource,
        url,
        hash,
        collectedAt: now,
        versions: [...previous.versions, version],
      });
      changed++;
    } else {
      state.records.push({
        ...item,
        url,
        id: randomUUID(),
        hash,
        collectedAt: now,
        lastSeenAt: now,
        versions: [version],
        saved: false,
        stage: "inbox",
        owner: "",
        notes: "",
        participation: "unknown",
        sourceIds: [item.sourceId],
      });
      added++;
    }
  }
  return { added, changed };
}
