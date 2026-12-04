import { describe, it, expect } from "vitest";
import { parseRss } from "../src/lib/server/collect";
import { sources } from "../src/lib/catalog";
describe("official feeds", () => {
  it("reads typed Atom text, selects alternate links and preserves date absence", () => {
    const xml =
      '<feed><entry><title type="text">Zero Trust Draft</title><summary type="html">&lt;p&gt;Identity management&lt;/p&gt;</summary><link rel="self" href="https://csrc.nist.gov/api/1"/><link rel="alternate" href="https://csrc.nist.gov/pubs/1"/></entry></feed>';
    const rows = parseRss(
      xml,
      sources.find((s) => s.id === "nist")!,
    );
    expect(rows[0].title).toBe("Zero Trust Draft");
    expect(rows[0].summary).toBe("Identity management");
    expect(rows[0].url).toBe("https://csrc.nist.gov/pubs/1");
    expect(rows[0].publishedAt).toBeNull();
  });
  it("accepts valid empty feeds without claiming a parser failure", () => {
    expect(
      parseRss(
        "<rss><channel><title>Empty</title></channel></rss>",
        sources[0],
      ),
    ).toEqual([]);
  });
  it("rejects entity payloads", () => {
    expect(() =>
      parseRss(
        '<!DOCTYPE rss [<!ENTITY x SYSTEM "file:///etc/passwd">]><rss/>',
        sources[0],
      ),
    ).toThrow();
  });
});
