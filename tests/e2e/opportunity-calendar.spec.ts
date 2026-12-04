import { test, expect } from "@playwright/test";

test("opportunities show a named calendar, selected-day evidence, month navigation and card view", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-04T00:00:00Z"));
  await page.goto("/opportunities");
  const calendar = page.getByRole("region", { name: "사업 기회 월간 달력" });
  await expect(calendar).toBeVisible();
  await expect(
    calendar.getByRole("heading", { name: "2026년 12월" }),
  ).toBeVisible();
  await expect(calendar.locator(".calendar-event-chip").first()).toContainText(
    "신청 마감",
  );
  await calendar.getByRole("button", { name: /2026년 12월 10일, / }).click();
  await expect(page.locator(".opportunity-date-agenda h3")).toContainText(
    "12월 10일",
  );
  await expect(page.locator(".calendar-agenda-item")).not.toHaveCount(0);
  await page.locator(".calendar-agenda-item").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "닫기", exact: true }).click();
  await calendar.getByRole("button", { name: "다음 달", exact: true }).click();
  await expect(
    calendar.getByRole("heading", { name: "2027년 1월" }),
  ).toBeVisible();
  await calendar.getByRole("button", { name: "오늘", exact: true }).click();
  await expect(
    calendar.getByRole("heading", { name: "2026년 12월" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "카드", exact: true }).click();
  await expect(page.locator(".program-card").first()).toBeVisible();
  await page
    .getByRole("tab", { name: "지원기관·프로그램", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "KDB NextONE", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "우리 디노랩", exact: true }),
  ).toBeVisible();
});

test("schedule input rejects impossible dates and persists separate deadline and event dates", async ({
  request,
}) => {
  const base = "http://127.0.0.1:3100";
  const original = (
    await (await request.get("/api/workspace")).json()
  ).state.records.find(
    (r: { url: string }) => r.url === "https://example.com/test-fixture/0",
  );
  const evidence = {
    action: "research-register",
    title: original.title,
    url: original.url,
    summary:
      "테스트 전용 가상 자료입니다. 실제 사업 공고가 아니며 E2E 전용 데이터베이스에만 저장합니다.",
    agency: "테스트 기관",
    category: "opportunity",
    country: "KR",
    publishedAt: null,
    deadline: "2026-12-10",
  };
  const event = {
    date: "2026-02-30",
    kind: "event",
    label: "테스트 행사",
    certainty: "confirmed",
    sourceUrl: evidence.url,
  };
  expect(
    (
      await request.post("/api/workspace", {
        headers: { Origin: base },
        data: { ...evidence, schedule: [event] },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/api/workspace", {
        headers: { Origin: base },
        data: {
          ...evidence,
          exhibition: {
            startDate: "2027-03-19",
            endDate: "2027-03-17",
            venue: "테스트 장소",
          },
        },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/api/workspace", {
        headers: { Origin: base },
        data: {
          ...evidence,
          schedule: [{ ...event, date: "2026-12-11", time: "15:00" }],
        },
      })
    ).status(),
  ).toBe(200);
  const state = (await (await request.get("/api/workspace")).json()).state;
  expect(
    state.records.find((r: { url: string }) => r.url === evidence.url)
      .schedule[0],
  ).toMatchObject({ date: "2026-12-11", time: "15:00", kind: "event" });
});

test("reference layout keeps local search, saved filters and mobile navigation usable", async ({
  page,
}) => {
  await page.goto("/opportunities");
  await page.getByRole("button", { name: "카드", exact: true }).click();
  await page
    .getByRole("searchbox", { name: "사업 공고 검색", exact: true })
    .fill("자료 12");
  await page.getByRole("button", { name: "검색", exact: true }).click();
  await expect(page.locator(".program-card")).toHaveCount(1);
  await expect(page.locator(".program-card")).toContainText("자료 12");
  await page.locator(".program-card-heading button").click();
  await page
    .getByRole("checkbox", { name: "관심 공고만", exact: true })
    .check();
  await expect(page.locator(".program-card")).toHaveCount(1);
  await page
    .getByRole("combobox", { name: "사업 정렬", exact: true })
    .selectOption("published");
  await expect(page.locator(".program-card")).toHaveCount(1);
  await page.getByRole("button", { name: "초기화", exact: true }).click();
  await expect(page.locator(".program-card")).toHaveCount(6);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "메뉴 열기", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "모바일 메뉴" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "모바일 메뉴" })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole("button", { name: "메뉴 열기", exact: true }),
  ).toBeFocused();
  await page.getByRole("button", { name: "메뉴 열기", exact: true }).click();
  await page
    .getByRole("dialog", { name: "모바일 메뉴" })
    .getByRole("link", { name: "경쟁사", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "경쟁사", exact: true, level: 1 }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("opportunity detail stage chips, checklist and pipeline tab persist", async ({
  page,
}) => {
  await page.goto("/opportunities");
  await page.getByRole("button", { name: "카드", exact: true }).click();
  await page.locator(".program-card .record-title").first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog
    .getByRole("group", { name: "빠른 상태 변경" })
    .getByRole("button", { name: "검토 중", exact: true })
    .click();
  await dialog
    .getByRole("button", { name: "기본 서류 불러오기", exact: true })
    .click();
  await dialog
    .locator(".detail-checklist input[type=checkbox]")
    .first()
    .check();
  await dialog.getByRole("button", { name: "닫기", exact: true }).click();
  await page.reload();
  await page.getByRole("tab", { name: /진행 중인 지원/ }).click();
  await expect(page.locator(".pipeline-row-card").first()).toContainText(
    "서류 1/4",
  );
  const title = await page
    .locator(".pipeline-row-card .record-title")
    .first()
    .innerText();
  await page.locator(".pipeline-row-card .record-title").first().click();
  await page
    .getByRole("dialog")
    .getByRole("group", { name: "빠른 상태 변경" })
    .getByRole("button", { name: "종료", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "닫기", exact: true })
    .click();
  await expect(
    page.locator(".pipeline-row-card").filter({ hasText: title }),
  ).toHaveCount(0);
  await page.getByRole("tab", { name: /종료된 지원/ }).click();
  await expect(
    page.locator(".pipeline-row-card").filter({ hasText: title }),
  ).toBeVisible();
  await expect(
    page
      .locator(".pipeline-row-card")
      .filter({ hasText: title })
      .getByRole("link", { name: "제출자료 준비" }),
  ).toHaveCount(0);
});
