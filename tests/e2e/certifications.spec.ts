import { test, expect } from "@playwright/test";
test("procurement guides separate requirements and retain preparation records", async ({
  page,
  request,
}) => {
  await page.goto("/documents");
  await page.getByRole("link", { name: "인증 가이드", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "인증 가이드", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("navigation", { name: "가이드 목차" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "비교표" }).click();
  await expect(
    page.getByRole("table", { name: "한눈에 비교" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "가이드북" }).click();
  await page.goto("/certifications?guide=gs");
  await expect(
    page.getByRole("heading", { level: 2, name: "GS 소프트웨어 품질인증" }),
  ).toBeVisible();
  await expect(page.locator(".cert-detail")).toContainText(
    "연중 수시 접수(상시)",
  );
  await page.getByRole("checkbox").first().check();
  await page.getByLabel("진행 단계").selectOption("preparing");
  await page.getByLabel("담당", { exact: true }).fill("TEST ONLY owner");
  await page.getByLabel("내부 목표일 · 접수 마감 아님").fill("2027-01-15");
  await page.getByRole("button", { name: "준비 기록 저장" }).click();
  await expect(page.getByRole("status")).toContainText("저장했습니다");
  await page.reload();
  await expect(page.getByRole("checkbox").first()).toBeChecked();
  await expect(page.getByLabel("담당", { exact: true })).toHaveValue(
    "TEST ONLY owner",
  );
  await expect(page.getByLabel("진행 단계")).toHaveValue(
    "preparing",
  );
  await page.goto("/certifications?guide=csap");
  await expect(page.locator(".cert-detail")).toContainText(
    "설치형 소프트웨어 제품 인증이 아니라",
  );
  const base = "http://127.0.0.1:3100";
  const data = {
    action: "certification-plan",
    id: "gs",
    stage: "research",
    owner: "",
    targetDate: null,
    notes: "",
    checked: ["not-a-document"],
  };
  expect(
    (
      await request.post("/api/workspace", { headers: { Origin: base }, data })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/api/workspace", {
        headers: { Origin: base },
        data: { ...data, checked: [], targetDate: "2026-02-31" },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("http://127.0.0.1:3101/api/workspace", {
        headers: { Origin: "http://127.0.0.1:3101" },
        data: { ...data, checked: [] },
      })
    ).status(),
  ).toBe(401);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/certifications?guide=gs");
  await expect(
    page.getByRole("heading", { level: 2, name: "GS 소프트웨어 품질인증" }),
  ).toBeVisible();
});
