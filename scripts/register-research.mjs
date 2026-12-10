// 수집한 항목을 로컬 TRUST RADAR에 등록한다. 사용법은 docs/CODEX-COLLECTION.md 참고.
//   node scripts/register-research.mjs data/collect/2026-12-10.json
//   node scripts/register-research.mjs --find 핀테크
//   node scripts/register-research.mjs --companies
//   node scripts/register-research.mjs --no-deadline
import { readFileSync } from "node:fs";

const base = "http://127.0.0.1:3000";
const [first, second] = process.argv.slice(2);
if (!first) {
  console.error(
    "사용법: register-research.mjs <파일.json> | --find <검색어> | --companies | --no-deadline",
  );
  process.exit(1);
}

if (first === "--companies") {
  const { state } = await (await fetch(`${base}/api/workspace`)).json();
  for (const c of state.companies)
    console.log(`${c.id} | ${c.name} | ${c.url}`);
} else if (first === "--no-deadline") {
  // 마감일도, "예산 소진 시까지" 같은 사유도 없는 국내 공고. 원문 확인 대상이다.
  const { state } = await (await fetch(`${base}/api/workspace`)).json();
  const found = state.records.filter(
    (r) =>
      r.category === "opportunity" &&
      r.country === "KR" &&
      !r.deadline &&
      !r.exhibition &&
      !/모집\s*완료|예산\s*소진|상시|추후\s*공지|사업별\s*상이|선착순|모집\s*마감|입주 현황/.test(
        `${r.title} ${r.summary}`,
      ),
  );
  for (const r of found) console.log(`${r.title} | ${r.url}`);
  console.log(`${found.length}건`);
} else if (first === "--find") {
  const { state } = await (await fetch(`${base}/api/workspace`)).json();
  const word = (second ?? "").toLowerCase();
  const found = state.records.filter((r) =>
    `${r.title} ${r.agency} ${/[./]/.test(word) ? r.url : ""}`
      .toLowerCase()
      .includes(word),
  );
  for (const r of found.slice(0, 40))
    console.log(
      [r.category, r.deadline?.slice(0, 10) ?? "-", r.title, r.url].join(" | "),
    );
  console.log(`${found.length}건`);
} else {
  const items = JSON.parse(readFileSync(first, "utf8").replace(/^﻿/, ""));
  let failed = 0;
  for (const item of items) {
    const action = item.action ?? "research-register";
    const label = item.title ?? item.name;
    if (!["research-register", "company-add"].includes(action)) {
      console.log(`거부 | ${label} | 허용하지 않는 action: ${action}`);
      failed++;
      continue;
    }
    const response = await fetch(`${base}/api/workspace`, {
      method: "POST",
      headers: { Origin: base, "Content-Type": "application/json" },
      body: JSON.stringify({ ...item, action }),
    });
    if (!response.ok) failed++;
    console.log(
      response.ok
        ? `등록 | ${label}`
        : `실패 ${response.status} | ${label} | ${await response.text()}`,
    );
  }
  console.log(`전체 ${items.length}건 · 실패 ${failed}건`);
  process.exitCode = failed ? 1 : 0;
}
