/** Folds reports of one incident by several outlets into a single entry. */
import type { Intelligence } from "./domain";

// Words every incident headline shares; without them the names of the parties decide.
const GENERIC =
  /해킹|개인정보|유출|보안|사고|피해|발생|외부|회원|일부|이용자|고객|정보|속보|단독|종합|대규모|[0-9]+만?\s*(?:명|건)/g;
// Only incident reports are folded; other headlines such as weekly series stay separate.
const INCIDENT = /해킹|유출|랜섬|침해|공격|탈취|뚫/;
const SAME_STORY = 0.37;
const WINDOW = 3 * 86400000;

function bigrams(title: string) {
  const text = title
    .replace(/\s[-|]\s[^-|]{1,30}$/, "")
    .replace(/\[[^\]]*\]/g, "")
    .toLowerCase()
    .replace(GENERIC, "")
    .replace(/[^0-9a-z가-힣]/g, "");
  return new Set(
    Array.from({ length: Math.max(0, text.length - 1) }, (_, i) => text.slice(i, i + 2)),
  );
}

const similarity = (a: Set<string>, b: Set<string>) => {
  let shared = 0;
  for (const x of a) if (b.has(x)) shared++;
  return (2 * shared) / (a.size + b.size || 1);
};

/** Keeps the given order: the first report of each story leads its group. */
export function groupNews(records: Intelligence[]) {
  const groups: { lead: Intelligence; others: Intelligence[]; key: Set<string>; at: number }[] = [];
  for (const record of records) {
    const key = bigrams(record.title);
    const at = Date.parse(record.publishedAt ?? record.collectedAt);
    const found = INCIDENT.test(record.title)
      ? groups.find(
          (g) =>
            INCIDENT.test(g.lead.title) &&
            Math.abs(g.at - at) <= WINDOW &&
            similarity(g.key, key) >= SAME_STORY,
        )
      : undefined;
    if (found) found.others.push(record);
    else groups.push({ lead: record, others: [], key, at });
  }
  return groups.map(({ lead, others }) => ({ lead, others }));
}
