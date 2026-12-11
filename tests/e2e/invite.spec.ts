import { test, expect } from "@playwright/test";

// The hosted-style server on 3101 has public reading off; its answers are faked here.
test("says it is working while an invite is accepted, then loads again", async ({
  page,
}) => {
  let release = () => {};
  const accepted = new Promise<void>((resolve) => (release = resolve));
  let reads = 0;
  await page.route("**/api/workspace", (route) => {
    reads++;
    return route.fulfill({
      status: 401,
      json: { error: "초대 링크로 접속하세요." },
    });
  });
  await page.route("**/api/access", async (route) => {
    await accepted;
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("http://127.0.0.1:3101/");
  await expect(
    page.getByRole("heading", { name: "초대 링크로 접속해 주세요" }),
  ).toBeVisible();
  // A link pasted into the open page only changes the hash.
  await page.evaluate(() => (window.location.hash = "manage=test-token"));
  await expect(
    page.getByRole("heading", { name: "초대를 확인하고 있습니다" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "연결 다시 확인" }),
  ).toHaveCount(0);
  const before = reads;
  release();
  await expect.poll(() => reads).toBeGreaterThan(before);
});

test("does not use up an invite inside KakaoTalk's browser", async ({
  browser,
}) => {
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (Linux; Android) Mobile KAKAOTALK/26.10.2 (INAPP)",
  });
  const page = await context.newPage();
  let accepted = 0;
  await page.route("**/api/workspace", (route) =>
    route.fulfill({ status: 401, json: { error: "초대 링크로 접속하세요." } }),
  );
  await page.route("**/api/access", (route) => {
    accepted++;
    return route.fulfill({ json: { ok: true } });
  });
  // The hand-off to another app interrupts the load event.
  await page.goto("http://127.0.0.1:3101/#manage=test-token", {
    waitUntil: "commit",
  });
  await expect(page.getByText("Chrome 주소창에 붙여 넣으세요")).toBeVisible();
  expect(accepted).toBe(0);
  await context.close();
});
