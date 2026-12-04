import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { emptyState, type Incoming } from "../../src/lib/domain";
import { sources, companies } from "../../src/lib/catalog";
import { ingest } from "../../src/lib/server/pipeline";
export default function setup() {
  mkdirSync("data", { recursive: true });
  const state = emptyState();
  state.sources = structuredClone(sources);
  state.companies = structuredClone(companies);
  const fixtures: Incoming[] = Array.from({ length: 31 }, (_, i) => ({
    title: `[테스트 전용] 제로트러스트 자료 ${String(i).padStart(2, "0")}`,
    summary: `E2E FIXTURE ONLY. Zero trust ZTNA document ${i}`,
    url: `https://example.com/test-fixture/${i}`,
    category: (
      [
        "opportunity",
        "policy",
        "competitor",
        "technology",
        "investment",
        "news",
      ] as const
    )[i % 6],
    ...(i === 5
      ? {
          topic: "security-incident-report",
          summary:
            "Stolen credentials enabled lateral movement. E2E FIXTURE ONLY.",
        }
      : {}),
    country: i % 6 === 0 || i % 2 ? "KR" : "US",
    agency: "테스트 기관",
    sourceId: "grants",
    ...(i === 0
      ? {
          companyId: "genians",
          documents: [
            {
              title: "TEST ONLY company IR document",
              url: "https://example.com/test-fixture/company-ir.pdf",
            },
            ...Array.from({ length: 12 }, (_, n) => ({
              title: `TEST ONLY additional company document ${n}`,
              url: `https://example.com/test-fixture/company-${n}.pdf`,
            })),
          ],
        }
      : {}),
    publishedAt: "2026-11-20T00:00:00Z",
    deadline: i % 5 === 0 ? "2026-12-10T00:00:00Z" : null,
    ...(i === 6
      ? {
          title: "[테스트 전용] SECON 보안 박람회",
          exhibition: {
            startDate: "2027-03-17",
            endDate: "2027-03-19",
            venue: "테스트 장소 · 실제 행사 아님",
          },
          schedule: [
            {
              date: "2027-03-17",
              kind: "event" as const,
              label: "행사 시작",
              certainty: "confirmed" as const,
              sourceUrl: "https://example.com/test-fixture/6",
            },
          ],
        }
      : {}),
  }));
  ingest(state, fixtures, "2026-11-30T00:00:00Z");
  const db = new DatabaseSync("data/e2e.sqlite");
  db.exec(
    "CREATE TABLE IF NOT EXISTS workspace(id INTEGER PRIMARY KEY,payload TEXT NOT NULL,revision INTEGER NOT NULL)",
  );
  db.prepare("INSERT OR REPLACE INTO workspace VALUES(1,?,0)").run(
    JSON.stringify(state),
  );
  db.close();
}
