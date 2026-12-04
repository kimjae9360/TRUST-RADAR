import { test, expect } from "@playwright/test";

test("dashboard exhibitions lead to a filtered calendar; company coverage provides named search links", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-04T00:00:00Z"));
  await page.goto("/");
  const events = page.getByRole("region", {
    name: "국내 박람회·행사",
    exact: true,
  });
  await expect(
    events.getByText("[테스트 전용] SECON 보안 박람회", { exact: true }),
  ).toBeVisible();
  await events.getByRole("link", { name: "행사 달력" }).click();
  await expect(
    page.getByRole("button", { name: "박람회·행사", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "카드", exact: true }).click();
  await expect(page.locator(".program-card")).toHaveCount(1);
  await page
    .getByRole("checkbox", { name: "박람회 제외", exact: true })
    .check();
  await expect(
    page.getByRole("button", { name: "전체", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page
      .locator(".program-card")
      .filter({ hasText: "[테스트 전용] SECON 보안 박람회" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "박람회·행사", exact: true }).click();
  await expect(
    page.getByRole("checkbox", { name: "박람회 제외", exact: true }),
  ).not.toBeChecked();
  await expect(page.locator(".exhibition-card-dates")).toContainText(
    "테스트 장소",
  );
  await page.locator(".record-title").click();
  await expect(
    page.getByRole("dialog").getByRole("heading", { name: "박람회·행사 일정" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "닫기", exact: true }).click();
  await page.goto("/competitors?company=genians");
  await page.getByRole("tab", { name: /뉴스·동향/ }).click();
  const naver = page.getByRole("link", { name: "네이버 뉴스 검색" });
  expect(
    new URL((await naver.getAttribute("href"))!).searchParams.get("where"),
  ).toBe("news");
  await expect(
    page.getByRole("link", { name: "구글 뉴스 검색" }),
  ).toHaveAttribute("href", /tbm=nws/);
  await expect(
    page.getByText("회사별 자동 검색 수집 대기", { exact: true }),
  ).toBeVisible();
});
