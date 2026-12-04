import { describe, it, expect } from "vitest";
import {
  canonicalize,
  matchTerms,
  emptyState,
  safePublicUrl,
  validateFile,
  relevantRecord,
} from "../src/lib/domain";
import { ingest } from "../src/lib/server/pipeline";
describe("evidence pipeline", () => {
  it("merges cross-source citations without creating false change versions", () => {
    const s = emptyState();
    const item = {
      title: "New Zero Trust startup",
      url: "https://example.com/article",
      summary: "Launch announcement",
      sourceId: "startup-global",
      agency: "News publisher",
      country: "GLOBAL",
      category: "competitor" as const,
      publishedAt: null,
      deadline: null,
      topic: "unverified-company-candidate",
    };
    ingest(s, [item]);
    ingest(s, [{ ...item, sourceId: "news-global", category: "news" }]);
    expect(s.records).toHaveLength(1);
    expect(s.records[0].versions).toHaveLength(1);
    expect(s.records[0].sourceIds).toEqual(["startup-global", "news-global"]);
  });
  it("keeps explicit zero trust search evidence but excludes unrelated medical grant headlines", () => {
    const s = emptyState();
    ingest(s, [
      {
        title: "HIV clinical trial",
        summary: "Administrative cybersecurity clauses",
        url: "https://example.com/medical",
        sourceId: "grants",
        agency: "TEST",
        country: "US",
        category: "opportunity",
        publishedAt: null,
        deadline: null,
      },
      {
        title: "Naval research BAA",
        summary: "Zero trust research",
        url: "https://example.com/zt",
        sourceId: "grants",
        agency: "TEST",
        country: "US",
        category: "opportunity",
        publishedAt: null,
        deadline: null,
        topic: "zero-trust-query",
      },
    ]);
    expect(s.records.filter(relevantRecord)).toHaveLength(1);
    s.records[0].saved = true;
    expect(s.records.filter(relevantRecord)).toHaveLength(2);
  });
  it("retains deadline-only changes as reconstructable source evidence", () => {
    const state = emptyState();
    const original = {
      title: "Grant",
      url: "https://example.com/grant",
      summary: "Apply",
      sourceId: "x",
      category: "opportunity" as const,
      country: "KR",
      agency: "Agency",
      publishedAt: null,
      deadline: "2026-12-01",
      eligibility: "SME",
    };
    ingest(state, [original]);
    ingest(state, [{ ...original, deadline: "2026-12-10" }]);
    expect(state.records[0].versions[0].snapshot?.deadline).toBe("2026-12-01");
    expect(state.records[0].versions[1].snapshot?.deadline).toBe("2026-12-10");
  });
  it("deduplicates tracking URLs and records genuine content changes only", () => {
    const state = emptyState();
    const record = {
      title: "Zero trust guidance",
      url: "https://www.nist.gov/test?utm_source=email",
      summary: "Device trust",
      sourceId: "nist",
      category: "policy" as const,
      country: "US",
      publishedAt: null,
      deadline: null,
      agency: "NIST",
    };
    expect(ingest(state, [record], "2026-11-30T00:00:00Z")).toEqual({
      added: 1,
      changed: 0,
    });
    expect(
      ingest(
        state,
        [{ ...record, url: "https://www.nist.gov/test" }],
        "2026-11-30T01:00:00Z",
      ),
    ).toEqual({ added: 0, changed: 0 });
    ingest(
      state,
      [{ ...record, summary: "Updated device trust" }],
      "2026-11-30T02:00:00Z",
    );
    expect(state.records).toHaveLength(1);
    expect(state.records[0].versions).toHaveLength(2);
    expect(state.records[0].publishedAt).toBeNull();
  });
  it("preserves identity-relevant query values and explains matching", () => {
    expect(canonicalize("https://example.com/a?id=3&utm_campaign=x#part")).toBe(
      "https://example.com/a?id=3",
    );
    expect(matchTerms("ZTNA and device trust")).toEqual([
      "ZTNA",
      "Device Trust",
    ]);
  });
  it("rejects private networks, credentials and unsafe protocols", () => {
    for (const url of [
      "http://127.0.0.1",
      "https://192.168.1.1",
      "https://[::1]",
      "https://user:pass@example.com",
      "file:///etc/passwd",
      "https://localhost",
    ])
      expect(safePublicUrl(url)).toBe(false);
    expect(safePublicUrl("https://www.nist.gov")).toBe(true);
  });
  it("rejects disguised binaries and oversized uploads", () => {
    expect(() => validateFile("evil.pdf", Buffer.from("MZxxx"))).toThrow();
    expect(() =>
      validateFile("large.txt", Buffer.alloc(10 * 1024 * 1024 + 1)),
    ).toThrow();
    expect(validateFile("note.txt", Buffer.from("hello"))).toBe("text");
  });
});
