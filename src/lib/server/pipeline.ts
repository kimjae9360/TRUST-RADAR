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
/** Board pages print a view counter next to the post: it is not part of the notice. */
const withoutCounters = (summary: string) =>
  summary.replace(/\s*조회수\s*:\s*[\d,]+/g, "").replace(/ \d+(?= 최고관리자 )/g, "");
/** Equal when only a view counter, the publish time or the order of the listed applicants moved. */
const fingerprint = (r: Incoming) =>
  hashText(
    JSON.stringify(
      evidence({
        ...r,
        publishedAt: "",
        summary: withoutCounters(r.summary),
        eligibility: r.eligibility?.split(", ").sort().join(", "),
      }),
    ),
  );
/** Drops versions that repeat an earlier one from the same source, and keeps the latest 20. */
const compact = (versions: Workspace["records"][number]["versions"]) => {
  const seen = new Set<string>();
  return versions
    .filter((v) => {
      if (!v.snapshot) return true;
      const key = v.snapshot.sourceId + fingerprint(v.snapshot);
      return !seen.has(key) && Boolean(seen.add(key));
    })
    .slice(-20);
};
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
    item = { ...item, summary: withoutCounters(item.summary) };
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
      previous.versions = compact(previous.versions);
      const print = fingerprint(item);
      const mine = previous.versions
        .filter((v) => v.snapshot?.sourceId === item.sourceId)
        .map((v) => fingerprint(v.snapshot!));
      // The last change came from another source and this one still says what it said before.
      const unchangedSource =
        previous.versions.at(-1)?.snapshot?.sourceId !== item.sourceId &&
        mine.at(-1) === print;
      if (previous.hash === hash || fingerprint(previous) === print || unchangedSource) {
        previous.summary = withoutCounters(previous.summary);
        previous.hash = hash;
        continue;
      }
      // A page that rotates between texts already seen is shown as is, without another version.
      const repeat = mine.includes(print);
      const primarySource = previous.sourceId;
      Object.assign(previous, item, {
        sourceId: primarySource,
        url,
        hash,
        collectedAt: repeat ? previous.collectedAt : now,
        versions: repeat ? previous.versions : [...previous.versions, version].slice(-20),
      });
      if (!repeat) changed++;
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
