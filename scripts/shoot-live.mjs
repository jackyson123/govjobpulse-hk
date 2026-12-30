/**
 * 上線實測（Vercel live URL）：
 *   BASE=https://govjobpulse-hk.vercel.app OUT=downloads PREFIX=govjobpulse-hk node scripts/shoot-live.mjs
 *
 * - 檢查 /api/vacancies：200、source="live"、有官方職位數據、region header（hkg1）
 * - 三個視口（1440×900 / 980×1400 / 390×844）：0 console error、0 hydration、0 水平溢出、
 *   左上角中文品牌、統計卡同 API 一致、Recharts 2 張圖
 * - 桌面操作檢查：類別／學歷／部門／搜尋／薪金排序／時薪制／急單／詳情＋G.F. 340／追蹤板持久化／English
 * - 儲存 downloads/{PREFIX}-{desktop,tablet,mobile}.png
 */
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const BASE = process.env.BASE ?? "https://govjobpulse-hk.vercel.app";
const OUT = resolve(process.env.OUT ?? "downloads");
const PREFIX = process.env.PREFIX ?? "govjobpulse-hk";
const REPORT = resolve(process.env.REPORT ?? "/workspace/work/govjob/live-report.json");
const HYDRATION_PATTERN = /hydrat|did not match|server-rendered|Text content does not match/i;
const BRAND = "香港政府筍工實況通";

const targets = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 980, height: 1400 },
  { name: "mobile", width: 390, height: 844 },
];

mkdirSync(OUT, { recursive: true });
const fmt = (n) => String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

let failed = false;
const report = { base: BASE, at: new Date().toISOString(), api: null, viewports: [], desktopChecks: null };

// ---------- API ----------
let feed = null;
try {
  const t0 = Date.now();
  const res = await fetch(`${BASE}/api/vacancies`);
  const ms = Date.now() - t0;
  const body = await res.json();
  feed = body;
  report.api = {
    status: res.status,
    ms,
    source: body.source,
    updatedAt: body.updatedAt,
    fetchedAtMs: body.fetchedAtMs,
    count: body.count,
    stats: body.stats
      ? {
          total: body.stats.total,
          civil: body.stats.civil,
          ncsc: body.stats.ncsc,
          other: body.stats.other,
          urgent7d: body.stats.urgent7d,
          avgMonthly: body.stats.avgMonthly,
          deptCount: body.stats.deptCount,
          monthlyCount: body.stats.monthlyCount,
          hourlyCount: body.stats.hourlyCount,
          topDept: body.stats.byDept?.[0]?.dept?.tc,
          topDeptCount: body.stats.byDept?.[0]?.count,
        }
      : null,
    bytes: Buffer.byteLength(JSON.stringify(body)),
    cacheControl: res.headers.get("cache-control"),
    vercelId: res.headers.get("x-vercel-id"),
    vercelCache: res.headers.get("x-vercel-cache"),
  };
  console.log("API", JSON.stringify(report.api));
  const consistent =
    body.source === "live" &&
    body.count > 0 &&
    body.count === body.vacancies?.length &&
    body.stats.total === body.count &&
    body.stats.civil + body.stats.ncsc + body.stats.other === body.count;
  if (res.status !== 200 || !consistent) failed = true;
  if (!/hkg1/.test(report.api.vercelId ?? "")) console.log("WARN: x-vercel-id does not show hkg1");
} catch (err) {
  console.log("API FAILED", err instanceof Error ? err.message : String(err));
  failed = true;
}

const browser = await chromium.launch();
let desktop = null;
let desktopProblems = [];

for (const t of targets) {
  const context = await browser.newContext({
    viewport: { width: t.width, height: t.height },
    locale: "zh-HK",
    timezoneId: "Asia/Hong_Kong",
    deviceScaleFactor: 2,
    isMobile: t.width < 700,
    hasTouch: t.width < 1000,
  });
  const page = await context.newPage();
  const problems = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") problems.push(`console: ${msg.text()}`);
    if (msg.type() === "warning" && HYDRATION_PATTERN.test(msg.text())) problems.push(`hydration: ${msg.text()}`);
  });
  page.on("pageerror", (err) => problems.push(`pageerror: ${err.message}`));

  let status = 0;
  try {
    const res = await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 90_000 });
    status = res?.status() ?? 0;
    await page.getByTestId("vacancy-card").first().waitFor({ state: "visible", timeout: 90_000 });
    await page.waitForSelector("svg.recharts-surface", { timeout: 45_000 });
    await page.waitForTimeout(1800);

    const metrics = await page.evaluate(() => {
      const doc = document.documentElement;
      const h1 = document.querySelector("header h1");
      const rect = h1?.getBoundingClientRect();
      return {
        scrollWidth: doc.scrollWidth,
        clientWidth: doc.clientWidth,
        brand: h1?.textContent ?? "",
        brandLeft: rect ? Math.round(rect.x) : -1,
        brandTop: rect ? Math.round(rect.y) : -1,
        mode: document.querySelector('[data-testid="mode-badge"]')?.getAttribute("data-mode") ?? "",
        updated: document.querySelector('[data-testid="updated-at"]')?.textContent ?? "",
        result: document.querySelector('[data-testid="result-count"]')?.textContent ?? "",
        cards: document.querySelectorAll('[data-testid="vacancy-card"]').length,
        charts: document.querySelectorAll("svg.recharts-surface").length,
        statTotal: document.querySelector('[data-testid="stat-total"]')?.textContent ?? "",
        statUrgent: document.querySelector('[data-testid="stat-urgent"]')?.textContent ?? "",
        statAvg: document.querySelector('[data-testid="stat-avg"]')?.textContent ?? "",
        statDepts: document.querySelector('[data-testid="stat-depts"]')?.textContent ?? "",
        title: document.title,
      };
    });

    const wide = await page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      const insideScroller = (el) => {
        let node = el.parentElement;
        while (node) {
          const ox = getComputedStyle(node).overflowX;
          if (ox === "auto" || ox === "scroll" || ox === "hidden") return true;
          node = node.parentElement;
        }
        return false;
      };
      return Array.from(document.querySelectorAll("body *"))
        .filter((el) => {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return false;
          return r.right > width + 2 && !insideScroller(el);
        })
        .slice(0, 5)
        .map((el) => `${el.tagName}.${(el.getAttribute("class") ?? "").slice(0, 48)}`);
    });

    const overflow = metrics.scrollWidth > metrics.clientWidth + 1;
    const ok =
      status === 200 &&
      problems.length === 0 &&
      !overflow &&
      wide.length === 0 &&
      metrics.brand === BRAND &&
      metrics.mode === "live" &&
      metrics.cards === (feed?.count ?? -1) &&
      metrics.charts === 2 &&
      metrics.statTotal.includes(fmt(feed?.stats?.total ?? 0)) &&
      metrics.statUrgent.includes(fmt(feed?.stats?.urgent7d ?? 0));
    if (!ok) failed = true;

    const shot = `${OUT}/${PREFIX}-${t.name}.png`;
    await page.screenshot({ path: shot, fullPage: false });
    const entry = { viewport: `${t.width}x${t.height}`, name: t.name, status, ok, overflow, wide, problems, shot, ...metrics };
    report.viewports.push(entry);
    console.log(JSON.stringify(entry));

    if (t.name === "desktop") {
      desktop = { page, context };
      desktopProblems = problems;
    } else await context.close();
  } catch (err) {
    failed = true;
    report.viewports.push({ viewport: `${t.width}x${t.height}`, name: t.name, status, ok: false, error: String(err), problems });
    console.log("VIEWPORT FAILED", t.name, String(err));
    await context.close();
  }
}

// ---------- desktop interaction checks (live) ----------
if (desktop && feed) {
  const { page, context } = desktop;
  const checks = {};
  try {
    checks.tcResult = await page.getByTestId("result-count").textContent();

    await page.getByTestId("cat-civil").click();
    await page.waitForTimeout(250);
    checks.civilResult = await page.getByTestId("result-count").textContent();
    await page.getByTestId("edu-degree").click();
    await page.waitForTimeout(250);
    checks.civilDegreeResult = await page.getByTestId("result-count").textContent();
    await page.getByTestId("reset-filters").click();
    await page.waitForTimeout(250);

    const topDept = feed.stats.byDept[0];
    await page.getByTestId("dept-select").selectOption(topDept.key);
    await page.waitForTimeout(250);
    checks.topDept = { key: topDept.key, count: topDept.count, result: await page.getByTestId("result-count").textContent() };
    await page.getByTestId("dept-select").selectOption("all");
    await page.waitForTimeout(200);

    await page.getByTestId("search-input").fill("醫生");
    await page.waitForTimeout(300);
    checks.searchDoctor = await page.getByTestId("result-count").textContent();
    await page.getByTestId("search-clear").click();
    await page.waitForTimeout(200);

    await page.getByTestId("sort-select").selectOption("salaryDesc");
    await page.waitForTimeout(300);
    checks.topSalary = await page.locator('[data-testid="vacancy-card"] [data-testid="job-salary"]').first().textContent();
    await page.getByTestId("pay-hourly").click();
    await page.waitForTimeout(300);
    checks.topHourly = await page.locator('[data-testid="vacancy-card"] [data-testid="job-salary"]').first().textContent();
    await page.getByTestId("pay-monthly").click();
    await page.getByTestId("sort-select").selectOption("deadline");
    await page.waitForTimeout(200);

    await page.getByTestId("stat-urgent").click();
    await page.waitForTimeout(250);
    checks.urgentResult = await page.getByTestId("result-count").textContent();
    await page.getByTestId("stat-urgent").click();
    await page.waitForTimeout(200);

    // 詳情 + G.F. 340
    const gfCard = page.locator('[data-testid="vacancy-card"][data-gf340="true"]').first();
    checks.gfCardId = await gfCard.getAttribute("data-id");
    await gfCard.getByTestId("expand-btn").click();
    await page.waitForTimeout(400);
    checks.gf340Link = await gfCard.getByTestId("gf340-link").getAttribute("href");
    checks.checklistCount = await gfCard.locator('[data-testid="doc-checklist"] li').count();
    await gfCard.getByTestId("detail-panel").scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/${PREFIX}-desktop-detail.png` });

    // 追蹤板：收藏 → 改狀態 → reload 持久化
    await gfCard.getByTestId("track-btn").click();
    await gfCard.getByTestId("status-submitted").click();
    await page.waitForTimeout(300);
    checks.trackerPlanAfterBookmark = await page.getByTestId("tracker-count-plan").textContent();
    checks.trackerSubmitted = await page.getByTestId("tracker-count-submitted").textContent();
    await page.getByTestId("tracker-panel").scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${OUT}/${PREFIX}-desktop-tracker.png` });

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByTestId("vacancy-card").first().waitFor({ state: "visible", timeout: 90_000 });
    await page.waitForSelector("svg.recharts-surface", { timeout: 45_000 });
    await page.waitForTimeout(1200);
    checks.trackerAfterReload = await page.getByTestId("tracker-count-submitted").textContent();
    checks.trackerItemsAfterReload = await page.getByTestId("tracker-item").count();
    const stored = await page.evaluate(() => window.localStorage.getItem("govjobpulse-hk:tracker:v1"));
    checks.trackerStored = Boolean(stored && stored.includes(String(checks.gfCardId)));
    await page.getByTestId("tracker-remove").click();
    await page.waitForTimeout(200);
    checks.trackerCleared = await page.getByTestId("tracker-empty").isVisible();

    // English
    await page.getByTestId("lang-toggle").click();
    await page.waitForTimeout(300);
    checks.enResult = await page.getByTestId("result-count").textContent();
    checks.enBrand = await page.locator("header h1").textContent();
    await page.screenshot({ path: `${OUT}/${PREFIX}-desktop-en.png` });
    await page.getByTestId("lang-toggle").click();
    await page.waitForTimeout(200);

    // 重新整理（/api/vacancies）
    await page.getByTestId("refresh-button").click();
    await page.waitForTimeout(1200);
    checks.refreshMode = await page.getByTestId("mode-badge").getAttribute("data-mode");

    checks.problems = desktopProblems.slice();
    const s = feed.stats;
    const okChecks =
      checks.tcResult === `顯示 ${feed.count} / ${feed.count} 個職位` &&
      checks.civilResult === `顯示 ${s.civil} / ${feed.count} 個職位` &&
      checks.topDept.result === `顯示 ${topDept.count} / ${feed.count} 個職位` &&
      /\d+/.test(checks.searchDoctor ?? "") &&
      (checks.topSalary ?? "").includes("/月") &&
      (checks.topHourly ?? "").includes("/時") &&
      checks.urgentResult === `顯示 ${s.urgent7d} / ${feed.count} 個職位` &&
      /csb\.gov\.hk/.test(checks.gf340Link ?? "") &&
      (checks.checklistCount ?? 0) >= 4 &&
      /1/.test(checks.trackerAfterReload ?? "") &&
      checks.trackerItemsAfterReload === 1 &&
      checks.trackerStored === true &&
      checks.trackerCleared === true &&
      (checks.enResult ?? "").startsWith("Showing ") &&
      checks.enBrand === BRAND &&
      checks.refreshMode === "live" &&
      checks.problems.length === 0;
    checks.ok = okChecks;
    if (!okChecks) failed = true;
  } catch (err) {
    checks.ok = false;
    checks.error = String(err);
    failed = true;
  }
  report.desktopChecks = checks;
  console.log("CHECKS", JSON.stringify(checks));
  await context.close();
}

await browser.close();
writeFileSync(REPORT, JSON.stringify(report, null, 2));
console.log(failed ? "LIVE CHECK: FAILED" : "LIVE CHECK: ALL OK");
process.exit(failed ? 1 : 0);
