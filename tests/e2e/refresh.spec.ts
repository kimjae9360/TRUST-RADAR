import { test, expect } from "@playwright/test";
test("public Refresh reloads collected data without starting hosted collection", async ({
  page,
  request,
}) => {
  const fixture = await (await request.get("/api/workspace")).json();
  let reads = 0,
    collections = 0;
  await page.route("**/api/workspace", (route) => {
    reads++;
    return route.fulfill({
      json: {
        ...fixture,
        actor: { id: "public-reader", role: "viewer", email: "" },
        mode: "public",
        state: { ...fixture.state, publishedAt: "2026-12-04T08:25:43Z" },
      },
    });
  });
  await page.route("**/api/collect", (route) => {
    collections++;
    return route.abort();
  });
  await page.goto("/");
  const button = page.getByRole("button", { name: "Refresh", exact: true });
  await expect(button).toBeEnabled();
  await expect(page.getByTestId("last-data-refresh")).toContainText(
    "자료 갱신",
  );
  const before = reads;
  await button.click();
  await expect.poll(() => reads).toBeGreaterThan(before);
  await expect(page.getByRole("status")).toContainText(
    "최신 수집 자료를 불러왔습니다.",
  );
  expect(collections).toBe(0);
  await expect(
    page.getByRole("button", { name: "지금 수집", exact: true }),
  ).toHaveCount(0);
});
