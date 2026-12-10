import { test, expect } from "@playwright/test";
test("upload an original deck, classify it by company, trash and restore with its file intact", async ({
  page,
  request,
}) => {
  const headers = { Origin: "http://127.0.0.1:3100" };
  const base = await (
    await request.post("/api/decks", {
      headers,
      data: { action: "create", title: "TEST ONLY original export" },
    })
  ).json();
  const bytes = await (
    await request.get("/api/decks/export?id=" + base.deck.id)
  ).body();
  await page.goto("/decks");
  await page
    .getByRole("button", { name: "기존 덱 업로드", exact: true })
    .click();
  await page
    .getByLabel("덱 이름", { exact: true })
    .fill("TEST ONLY 업체별 업로드");
  await page
    .getByLabel("업체·기관명", { exact: true })
    .fill("TEST ONLY 테스트은행");
  await page.getByLabel("용도", { exact: true }).fill("투자 미팅");
  await page
    .getByLabel("기존 덱 파일", { exact: true })
    .setInputFiles({
      name: "test-only-original.pptx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      buffer: bytes,
    });
  await page
    .getByRole("button", { name: "업로드하고 보관", exact: true })
    .click();
  await expect(
    page.getByRole("link", { name: "연결된 원본 다운로드", exact: true }),
  ).toBeVisible();
  let deck = (await (await request.get("/api/decks")).json()).decks.find(
    (d: { title: string }) => d.title === "TEST ONLY 업체별 업로드",
  );
  const originalId = deck.versions[0].sourceDocumentId;
  expect(deck.organization).toBe("TEST ONLY 테스트은행");
  expect(deck.purpose).toBe("투자 미팅");
  expect(
    await (await request.get("/api/documents?id=" + originalId)).body(),
  ).toEqual(bytes);
  await page
    .getByLabel("업체·기관명", { exact: true })
    .fill("TEST ONLY 협업은행");
  await page
    .getByRole("button", { name: "업체 정보 저장", exact: true })
    .click();
  await expect
    .poll(async () => {
      deck = (await (await request.get("/api/decks")).json()).decks.find(
        (d: { id: string }) => d.id === deck.id,
      );
      return deck.organization;
    })
    .toBe("TEST ONLY 협업은행");
  await page.goto("/decks");
  await page.getByLabel("업체별 덱 필터").selectOption("TEST ONLY 협업은행");
  const row = page
    .locator(".ir-deck-list-item")
    .filter({ hasText: "TEST ONLY 업체별 업로드" });
  await expect(row).toBeVisible();
  page.on("dialog", (d) => d.accept());
  await row.getByRole("button", { name: "삭제", exact: true }).click();
  await expect(row).toHaveCount(0);
  await page.getByLabel("IR 상태 필터").selectOption("trash");
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "복원", exact: true }).click();
  await expect(row).toHaveCount(0);
  await page.getByLabel("IR 상태 필터").selectOption("active");
  await expect(row).toBeVisible();
  expect(
    await (await request.get("/api/documents?id=" + originalId)).body(),
  ).toEqual(bytes);
});
test("dashboard summary buttons reveal the exact records and open details", async ({
  page,
}) => {
  // Fixtures carry a fixed 2026-12-10 deadline, so pin the browser clock before it.
  await page.clock.setFixedTime(new Date("2026-12-04T00:00:00Z"));
  await page.goto("/");
  await page.locator(".briefing-stats > button").first().click();
  const panel = page.locator("#dashboard-stat-detail");
  await expect(panel).toBeVisible();
  await expect(panel.locator(".briefing-program-row").first()).toBeVisible();
  await panel.locator(".briefing-program-row").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "닫기", exact: true })
    .click();
});
