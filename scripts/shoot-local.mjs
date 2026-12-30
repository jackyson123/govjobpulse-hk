/**
 * 本機 production build 截圖＋量度（dev 驗收用）。
 *   node scripts/shoot-local.mjs
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE ?? "http://127.0.0.1:3510";
const OUT = process.env.OUT ?? "/workspace/work/govjob/shots";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const targets = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 980, height: 1400 },
  { name: "mobile", width: 390, height: 844 },
];
for (const t of targets) {
  const ctx = await browser.newContext({
    viewport: { width: t.width, height: t.height },
    locale: "zh-HK",
    timezoneId: "Asia/Hong_Kong",
    deviceScaleFactor: 1,
    isMobile: t.width < 700,
    hasTouch: t.width < 1000,
  });
  const page = await ctx.newPage();
  const logs = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") logs.push(`${m.type()}: ${m.text()}`);
  });
  page.on("pageerror", (e) => logs.push(`pageerror: ${e.message}`));
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.getByTestId("vacancy-card").first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(1800);
  const metrics = await page.evaluate(() => {
    const doc = document.documentElement;
    const h1 = document.querySelector("header h1");
    const r = h1?.getBoundingClientRect();
    return {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      brand: h1?.textContent,
      brandLeft: r ? Math.round(r.x) : -1,
      brandTop: r ? Math.round(r.y) : -1,
      cards: document.querySelectorAll('[data-testid="vacancy-card"]').length,
      svgs: document.querySelectorAll("svg.recharts-surface").length,
      result: document.querySelector('[data-testid="result-count"]')?.textContent,
      updated: document.querySelector('[data-testid="updated-at"]')?.textContent,
      mode: document.querySelector('[data-testid="mode-badge"]')?.getAttribute("data-mode"),
    };
  });
  await page.screenshot({ path: `${OUT}/local-${t.name}.png` });
  await page.screenshot({ path: `${OUT}/local-${t.name}-full.png`, fullPage: true });
  console.log(t.name, JSON.stringify(metrics), "logs:", JSON.stringify(logs));
  await ctx.close();
}
await browser.close();
