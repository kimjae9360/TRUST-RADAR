import { describe, expect, it } from "vitest";
import type { Intelligence } from "../src/lib/domain";
import {
  calendarDays,
  koreanDayKey,
  opportunityEvents,
  shiftMonth,
} from "../src/lib/opportunity-calendar";
import {
  opportunityStatus,
  relevantOpportunity,
} from "../src/lib/intelligence-index";
import { programEventSchedule } from "../src/lib/server/opportunity-boards";
import { emptyState } from "../src/lib/domain";
import { ingest } from "../src/lib/server/pipeline";

const record = (patch: Partial<Intelligence> = {}): Intelligence => ({
  id: "test",
  title: "[테스트 전용] 금융권 모집",
  url: "https://example.com/notice",
  summary: "",
  category: "opportunity",
  country: "KR",
  agency: "테스트 기관",
  sourceId: "test",
  publishedAt: null,
  deadline: null,
  collectedAt: "2026-12-04T00:00:00Z",
  lastSeenAt: "2026-12-04T00:00:00Z",
  hash: "test",
  versions: [],
  saved: false,
  stage: "inbox",
  owner: "",
  notes: "",
  participation: "unknown",
  ...patch,
});
describe("opportunity calendar", () => {
  it("uses Korean dates at UTC midnight boundaries", () => {
    expect(koreanDayKey(Date.parse("2026-12-03T15:01:00Z"))).toBe("2026-12-04");
    expect(koreanDayKey(Date.parse("2026-12-03T14:59:00Z"))).toBe("2026-12-03");
  });
  it("builds Monday-first month grids including leap days and year transitions", () => {
    const days = calendarDays("2028-02");
    expect(days).toHaveLength(42);
    expect(days[0]).toBe("2028-01-31");
    expect(days).toContain("2028-02-29");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
  });
  it("keeps date-only deadlines on their source day and excludes unknown dates", () => {
    expect(
      opportunityEvents([record({ deadline: "2026-12-08" })])[0],
    ).toMatchObject({ date: "2026-12-08", kind: "deadline", recordId: "test" });
    expect(
      opportunityEvents([
        record({
          publishedAt: "2026-12-01T00:00:00Z",
          summary: "지원기간 2027년 2월~6월",
        }),
      ]),
    ).toEqual([]);
    expect(opportunityEvents([record({ deadline: "2026-02-30" })])).toEqual([]);
  });
  it("deduplicates explicit deadline schedules and distinguishes events and tentative results", () => {
    const events = opportunityEvents([
      record({
        deadline: "2026-12-08",
        schedule: [
          {
            date: "2026-12-08",
            kind: "deadline",
            label: "신청 마감",
            certainty: "confirmed",
            sourceUrl: "https://example.com/notice",
          },
          {
            date: "2026-12-11",
            time: "15:00",
            kind: "event",
            label: "협업 성과공유회",
            certainty: "confirmed",
            sourceUrl: "https://example.com/notice",
          },
          {
            date: "2027-01-21",
            kind: "result",
            label: "예정 결과",
            certainty: "tentative",
            sourceUrl: "https://example.com/notice",
          },
        ],
      }),
    ]);
    expect(events).toHaveLength(3);
    expect(events.find((e) => e.kind === "event")?.time).toBe("15:00");
    expect(events.find((e) => e.kind === "result")?.certainty).toBe(
      "tentative",
    );
  });
  it("includes financial accelerators without security keywords but excludes foreign and unrelated programs", () => {
    for (const title of [
      "KDB NextONE 14기",
      "우리 디노랩 서울 8기",
      "신한퓨처스랩 신규 모집",
      "KB스타터스 모집",
      "하나원큐 애자일랩",
      "NH오픈비즈니스허브",
      "DGB 피움랩",
    ])
      expect(relevantOpportunity(record({ title })), title).toBe(true);
    expect(
      relevantOpportunity(record({ title: "일반 식품기업 홍보영상 지원" })),
    ).toBe(false);
    expect(
      relevantOpportunity(record({ title: "KDB NextONE", country: "GLOBAL" })),
    ).toBe(false);
  });
  it("does not confuse a future application deadline with an already closed call", () => {
    const now = Date.parse("2026-12-04T00:00:00Z");
    expect(
      opportunityStatus(
        record({
          title: "KDB NextONE 12월 18일 접수 마감",
          deadline: "2026-12-18",
        }),
        now,
      ),
    ).toBe("open");
    expect(
      opportunityStatus(
        record({ title: "(모집 마감) 핀테크 보안 지원사업" }),
        now,
      ),
    ).toBe("closed");
    expect(
      opportunityStatus(
        record({ title: "모집 마감 · 핀테크 보안 지원사업" }),
        now,
      ),
    ).toBe("closed");
  });
  it("only places explicitly labeled event dates on the calendar, without guessing next year", () => {
    expect(
      programEventSchedule(
        "행사일시 : '26. 12. 4.(금) 13:00 ~ 17:00",
        "https://example.com/notice",
        "2026-11-27T00:00:00+09:00",
      ),
    ).toMatchObject([{ date: "2026-12-04", time: "13:00", kind: "event" }]);
    expect(
      programEventSchedule(
        "지원기간 : 2027.02.01~2027.06.30",
        "https://example.com/notice",
        null,
      ),
    ).toEqual([]);
    expect(
      programEventSchedule(
        "일시 : 3월 9일 13:00",
        "https://example.com/notice",
        "2026-11-27T00:00:00+09:00",
      ),
    ).toEqual([]);
  });
  it("preserves verified schedules when a discovery listing has no dates", () => {
    const state = emptyState();
    const r = record({
      schedule: [
        {
          date: "2026-12-11",
          kind: "event",
          label: "행사",
          certainty: "confirmed",
          sourceUrl: "https://example.com/notice",
        },
      ],
    });
    state.records = [r];
    ingest(state, [{ ...r, sourceId: "bank-programs", schedule: [] }]);
    expect(state.records[0].schedule).toEqual(r.schedule);
    ingest(state, [{ ...r, sourceId: "manual-research", schedule: [] }]);
    expect(state.records[0].schedule).toEqual([]);
  });
});
