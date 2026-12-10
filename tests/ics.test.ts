import { describe, expect, it } from "vitest";
import { calendarFile, deadlineCalendar } from "../src/lib/ics";
import type { Intelligence } from "../src/lib/domain";

const record = {
  id: "abc",
  title: "공고, 제목; 테스트",
  agency: "기관",
  deadline: "2026-12-31T18:00:00+09:00",
  url: "https://example.com/a",
};

describe("deadlineCalendar", () => {
  it("makes an all-day event on the deadline date", () => {
    const ics = deadlineCalendar(record)!;
    expect(ics).toContain("DTSTART;VALUE=DATE:20261231");
    expect(ics).toContain("DTEND;VALUE=DATE:20270101");
    expect(ics).toContain("SUMMARY:[마감] 공고\\, 제목\\; 테스트");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
  it("returns nothing without a usable deadline", () => {
    expect(deadlineCalendar({ ...record, deadline: null })).toBeNull();
    expect(deadlineCalendar({ ...record, deadline: "곧" })).toBeNull();
  });
});

describe("calendarFile", () => {
  it("puts every upcoming deadline in one file with a day-before alarm", () => {
    const item = (id: string, deadline: string) =>
      ({ id, title: `정보보호, 지원; ${"긴 제목 ".repeat(12)}`, url: record.url, deadline }) as Intelligence;
    const { text, count } = calendarFile(
      [item("a", "2026-12-31"), item("b", "2026-12-01")],
      Date.parse("2026-12-10T00:00:00Z"),
    );
    expect(count).toBe(1);
    expect(text).toContain("DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101");
    expect(text).toContain("TRIGGER:-P1D");
    for (const line of text.split("\r\n"))
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
});
