const base = "http://127.0.0.1:3000";
const r = await fetch(`${base}/api/collect`, {
  method: "POST",
  headers: { Origin: base, "Content-Type": "application/json" },
  body: "{}",
});
console.log("COLLECTION", r.status, await r.text());
const s = await fetch(`${base}/api/workspace`).then((r) => r.json());
console.log("RECORDS", s.state?.records.length);
console.log(
  "SOURCES",
  s.state?.sources
    .filter((s) => s.connector !== "none")
    .map((s) => ({ id: s.id, success: s.lastSuccess, error: s.error })),
);
console.log(
  "DOCUMENT LINKS",
  s.state?.records.flatMap((r) => r.documents ?? []).length,
);
