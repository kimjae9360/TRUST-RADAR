import { test, expect } from "@playwright/test";
test("support and weekly reports render and download", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-04T00:00:00Z"));
  for (const [path, button, extension] of [
    ["/support", /보고서 받기/, ".md"],
    ["/weekly", /Word로 받기/, ".docx"],
  ] as const) {
    await page.goto(path);
    if (path === "/support")
      await expect(page.getByRole("tab", { name: "우리 회사 추천" })).toHaveAttribute("aria-selected", "true");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: button }).click(),
    ]);
    expect(download.suggestedFilename().endsWith(extension)).toBe(true);
    await page.getByRole("button", { name: /카카오톡 요약/ }).click();
    await expect(page.locator(".kakao-panel li").first()).toContainText("[1/");
  }
});
