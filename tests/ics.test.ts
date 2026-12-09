import { describe, expect, it } from "vitest";
import { deadlineCalendar } from "../src/lib/ics";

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
