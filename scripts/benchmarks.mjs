import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
await fs.mkdir("docs/screenshots/references", { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
for (const [name, url] of [
  ["linear", "https://linear.app/features"],
  ["attio", "https://attio.com/"],
  ["crunchbase", "https://www.crunchbase.com"],
  ["feedly", "https://feedly.com/market-intelligence"],
  ["vercel", "https://vercel.com/docs"],
  ["pitchbook", "https://pitchbook.com/products/desktop"],
]) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
    await page.screenshot({ path: `docs/screenshots/references/${name}.png` });
    console.log(name, await page.title());
  } catch (e) {
    console.log(name, e.message);
  }
  await page.close();
}
await browser.close();
