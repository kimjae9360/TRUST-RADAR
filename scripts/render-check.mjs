import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
await fs.mkdir("docs/screenshots", { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({
  viewport: { width: 1512, height: 982 },
  deviceScaleFactor: 1,
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto("http://127.0.0.1:3000", {
  waitUntil: "networkidle",
  timeout: 90000,
});
await page.screenshot({
  path: "docs/screenshots/overview-light.png",
  fullPage: true,
});
console.log((await page.locator("body").innerText()).slice(0, 3000));
console.log("ERRORS", errors);
await page.getByRole("textbox", { name: "전체 검색" }).fill("800-207");
if (await page.locator(".record-title").count()) {
  await page.locator(".record-title").first().click();
  await page.screenshot({
    path: "docs/screenshots/detail-evidence.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "닫기", exact: true }).click();
}
await page.getByRole("textbox", { name: "전체 검색" }).fill("");
for (const view of [
  "news", "opportunities",
  "competitors",
  "documents",
  "institutions",
  "sources",
]) {
  await page.goto(`http://127.0.0.1:3000/${view}`, {
    waitUntil: "networkidle",
  });
  if (view === "competitors")
    await page.getByRole("button", { name: "추적 기업" }).click();
  await page.screenshot({
    path: `docs/screenshots/${view}-light.png`,
    fullPage: true,
  });
}
await page.goto("http://127.0.0.1:3000", { waitUntil: "networkidle" });
await page.getByRole("button", { name: "다크 모드", exact: true }).click();
await page.screenshot({
  path: "docs/screenshots/overview-dark.png",
  fullPage: true,
});
await page.getByRole("button", { name: "라이트 모드", exact: true }).click();
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({
  path: "docs/screenshots/mobile-light.png",
  fullPage: true,
});
console.log(
  "MOBILE OVERFLOW",
  await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
);
console.log("FINAL ERRORS", errors);
await page.setViewportSize({width:1512,height:982});
await page.goto('http://127.0.0.1:3000/competitors',{waitUntil:'networkidle'});
await page.getByRole('button',{name:'기업 정보 · 문서',exact:true}).click();
await page.screenshot({path:'docs/screenshots/company-directory.png',fullPage:true});
await page.locator('.company-directory-card').filter({hasText:'Genians'}).click();
await page.screenshot({path:'docs/screenshots/company-profile.png',fullPage:true});
await browser.close();

