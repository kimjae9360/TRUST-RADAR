import { describe, it, expect } from "vitest";
import { certificationGuides } from "../src/lib/certifications";
import { emptyState, safePublicUrl } from "../src/lib/domain";
import { mergeCollectedBase } from "../src/lib/server/sync-merge";
describe("procurement preparation", () => {
  it("retains distinct product/service/organization scopes and source-backed documents", () => {
    expect(new Set(certificationGuides.map((g) => g.id)).size).toBe(
      certificationGuides.length,
    );
    for (const g of certificationGuides) {
      expect(g.sources.length).toBeGreaterThan(0);
      expect(g.sources.every((s) => safePublicUrl(s.url))).toBe(true);
      expect(new Set(g.documents.map((d) => d.id)).size).toBe(
        g.documents.length,
      );
    }
    expect(certificationGuides.find((g) => g.id === "gs")?.scope).toBe(
      "product",
    );
    expect(certificationGuides.find((g) => g.id === "csap")?.scope).toBe(
      "service",
    );
    expect(certificationGuides.find((g) => g.id === "isms-p")?.scope).toBe(
      "organization",
    );
  });
  it("covers security, quality, procurement and overseas routes with a comparison summary", () => {
    const categories = new Set(certificationGuides.map((g) => g.category));
    expect([...categories].sort()).toEqual([
      "overseas",
      "procurement",
      "quality",
      "security",
    ]);
    for (const id of ["gs", "kcmvp", "iso27001", "zero-trust-korea", "excellent-procurement"]) {
      expect(certificationGuides.some((g) => g.id === id)).toBe(true);
    }
    for (const g of certificationGuides) {
      expect(g.brief, g.id).toBeTruthy();
      for (const text of Object.values(g.brief!)) {
        expect(text.length, g.id).toBeGreaterThan(0);
        expect(text.length, g.id).toBeLessThanOrEqual(40);
      }
      expect(g.steps.length, g.id).toBeGreaterThan(0);
    }
  });
  it("does not overwrite newer preparation decisions with an old PC copy", () => {
    const s = emptyState();
    s.certificationPlans = [
      {
        id: "gs",
        stage: "preparing",
        owner: "operator",
        targetDate: null,
        checked: [],
        notes: "current evidence",
        updatedAt: "2026-12-09T02:00:00Z",
      },
    ];
    mergeCollectedBase(s, {
      certificationPlans: [
        {
          ...s.certificationPlans[0],
          notes: "old",
          updatedAt: "2026-12-09T01:00:00Z",
        },
      ],
    });
    expect(s.certificationPlans[0].notes).toBe("current evidence");
    mergeCollectedBase(s, {
      certificationPlans: [
        {
          ...s.certificationPlans[0],
          notes: "new verified progress",
          updatedAt: "2026-12-09T03:00:00Z",
        },
      ],
    });
    expect(s.certificationPlans[0].notes).toBe("new verified progress");
  });
});
