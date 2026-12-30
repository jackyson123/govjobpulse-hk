import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

const HYDRATION_PATTERN = /hydrat|did not match|server-rendered|Text content does not match/i;
const BRAND = "香港政府筍工實況通";

interface FeedVacancy {
  id: number;
  title: { tc: string; en: string };
  dept: { tc: string; en: string };
  division: { tc: string; en: string };
  category: "civil" | "ncsc" | "other";
  levels: string[];
  monthly: number | null;
  hourly: number | null;
  endAt: number | null;
  openEnded: boolean;
  academicTc: string[];
  academicEn: string[];
}

interface FeedStats {
  total: number;
  civil: number;
  ncsc: number;
  other: number;
  urgent7d: number;
  avgMonthly: number | null;
  deptCount: number;
  monthlyCount: number;
  hourlyCount: number;
  byLevel: Record<string, number>;
  byDept: { key: string; dept: { tc: string; en: string }; count: number }[];
}

interface Feed {
  source: string;
  updatedAt: string | null;
  fetchedAtMs: number;
  count: number;
  stats: FeedStats;
  vacancies: FeedVacancy[];
}

function fmt(n: number): string {
  return String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function collectProblems(page: Page) {
  const problems: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") problems.push(`console: ${msg.text()}`);
    if (msg.type() === "warning" && HYDRATION_PATTERN.test(msg.text())) {
      problems.push(`hydration: ${msg.text()}`);
    }
  });
  page.on("pageerror", (err) => problems.push(`pageerror: ${err.message}`));
  return problems;
}

async function getFeed(request: APIRequestContext, baseURL: string | undefined): Promise<Feed> {
  const res = await request.get(`${baseURL ?? ""}/api/vacancies`);
  expect(res.status()).toBe(200);
  const feed = (await res.json()) as Feed;
  expect(feed.source).toBe("live");
  expect(feed.count).toBe(feed.vacancies.length);
  expect(feed.count).toBeGreaterThan(0);
  return feed;
}

async function gotoApp(page: Page, total: number) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("vacancy-card").first()).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("vacancy-card")).toHaveCount(total, { timeout: 30_000 });
  // lazy-loaded Recharts 圖表
  await page.waitForSelector("svg.recharts-surface", { timeout: 30_000 });
  await page.waitForTimeout(700);
}

async function assertNoOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    const width = doc.clientWidth;
    const insideScroller = (el: Element) => {
      let node: Element | null = el.parentElement;
      while (node) {
        const ox = getComputedStyle(node).overflowX;
        if (ox === "auto" || ox === "scroll" || ox === "hidden") return true;
        node = node.parentElement;
      }
      return false;
    };
    const wide = Array.from(document.querySelectorAll<HTMLElement>("body *"))
      .filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        return r.right > width + 2 && !insideScroller(el);
      })
      .slice(0, 5)
      .map((el) => `${el.tagName}.${(el.getAttribute("class") ?? "").slice(0, 48)}`);
    return { scrollWidth: doc.scrollWidth, clientWidth: width, wide };
  });
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);
  expect(overflow.wide).toEqual([]);
}

test("首頁載入：左上角中文品牌、官方實時徽章、統計卡、圖表、零 error / hydration / 溢出", async ({
  page,
  request,
  baseURL,
}) => {
  const problems = collectProblems(page);
  const feed = await getFeed(request, baseURL);
  await gotoApp(page, feed.count);

  // 左上角中文標題
  const brand = page.locator("header h1");
  await expect(brand).toHaveText(BRAND);
  const box = await brand.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeLessThan(120);
  expect(box!.y).toBeLessThan(90);

  // 官方實時來源 + 更新時間
  const badge = page.getByTestId("mode-badge");
  await expect(badge).toHaveAttribute("data-mode", "live");
  await expect(badge).toContainText("官方實時");
  await expect(page.getByTestId("source-line")).toContainText("公務員事務局");
  await expect(page.getByTestId("updated-at")).toContainText("HKT");
  await expect(page.getByTestId("updated-at")).toContainText("更新");

  // 四張總覽卡同 API 統計一致
  await expect(page.getByTestId("stat-total")).toContainText(fmt(feed.stats.total));
  await expect(page.getByTestId("stat-urgent")).toContainText(fmt(feed.stats.urgent7d));
  if (feed.stats.avgMonthly !== null) {
    await expect(page.getByTestId("stat-avg")).toContainText(`HK$${fmt(feed.stats.avgMonthly)}`);
  }
  await expect(page.getByTestId("stat-depts")).toContainText(fmt(feed.stats.deptCount));

  // 預設顯示全部職位，按截止日期排（第一張係最急嗰張）
  await expect(page.getByTestId("result-count")).toHaveText(`顯示 ${feed.count} / ${feed.count} 個職位`);
  await expect(page.getByTestId("vacancy-card")).toHaveCount(feed.count);
  const urgencies = await page
    .locator('[data-testid="vacancy-card"]')
    .evaluateAll((els) => els.map((el) => el.getAttribute("data-urgent")));
  const firstUrgentIndex = urgencies.indexOf("true");
  const lastUrgentIndex = urgencies.lastIndexOf("true");
  if (firstUrgentIndex >= 0) {
    // 急單集中喺頭（未計已截止排後面）
    expect(lastUrgentIndex - firstUrgentIndex + 1).toBe(urgencies.slice(firstUrgentIndex, lastUrgentIndex + 1).filter((x) => x === "true").length);
    expect(firstUrgentIndex).toBe(0);
  }

  // 圖表：部門橫條圖 + 薪金區間分佈
  await expect(page.getByTestId("dept-chart")).toBeVisible();
  await expect(page.getByTestId("pay-chart")).toBeVisible();
  expect(await page.locator("svg.recharts-surface").count()).toBe(2);

  // 追蹤板（未有任何收藏）
  await expect(page.getByTestId("tracker-panel")).toBeVisible();
  await expect(page.getByTestId("tracker-empty")).toBeVisible();

  await assertNoOverflow(page);
  expect(problems).toEqual([]);
});

test("多維篩選：類別、學歷、部門、搜尋、薪金排序、時薪制、急單高亮", async ({ page, request, baseURL }) => {
  const problems = collectProblems(page);
  const feed = await getFeed(request, baseURL);
  const { stats, vacancies } = feed;
  await gotoApp(page, feed.count);

  const result = page.getByTestId("result-count");
  const cards = page.getByTestId("vacancy-card");

  // ---- 類別：公務員職位 ----
  await page.getByTestId("cat-civil").click();
  await expect(page.getByTestId("cat-civil")).toHaveAttribute("aria-pressed", "true");
  await expect(result).toHaveText(`顯示 ${stats.civil} / ${feed.count} 個職位`);
  await expect(cards).toHaveCount(stats.civil);
  expect(await page.locator('[data-testid="vacancy-card"]:not([data-category="civil"])').count()).toBe(0);

  // ---- 學歷：公務員 + 大學學位（組合篩選）----
  const civilDegree = vacancies.filter((v) => v.category === "civil" && v.levels.includes("degree")).length;
  await page.getByTestId("edu-degree").click();
  await expect(page.getByTestId("edu-degree")).toHaveAttribute("aria-pressed", "true");
  await expect(result).toHaveText(`顯示 ${civilDegree} / ${feed.count} 個職位`);

  // ---- NCSC 類別（同大學學位）----
  const ncscDegree = vacancies.filter((v) => v.category === "ncsc" && v.levels.includes("degree")).length;
  await page.getByTestId("cat-ncsc").click();
  await expect(result).toHaveText(`顯示 ${ncscDegree} / ${feed.count} 個職位`);

  // ---- 重設 ----
  await page.getByTestId("reset-filters").click();
  await expect(result).toHaveText(`顯示 ${feed.count} / ${feed.count} 個職位`);

  // ---- 部門下拉 ----
  const topDept = stats.byDept[0];
  await page.getByTestId("dept-select").selectOption(topDept.key);
  await expect(result).toHaveText(`顯示 ${topDept.count} / ${feed.count} 個職位`);
  const firstDeptText = await cards.first().getByTestId("job-dept").textContent();
  expect(firstDeptText?.trim()).toBe(topDept.dept.tc);
  await page.getByTestId("dept-select").selectOption("all");
  await expect(result).toHaveText(`顯示 ${feed.count} / ${feed.count} 個職位`);

  // ---- 關鍵字搜尋 ----
  const doctor = vacancies.filter(
    (v) =>
      v.title.tc.includes("醫生") ||
      v.dept.tc.includes("醫生") ||
      v.division.tc.includes("醫生") ||
      v.academicTc.join(" ").includes("醫生"),
  );
  expect(doctor.length).toBeGreaterThan(0);
  await page.getByTestId("search-input").fill("醫生");
  await expect(result).toHaveText(`顯示 ${doctor.length} / ${feed.count} 個職位`);
  await page.getByTestId("search-clear").click();
  await expect(result).toHaveText(`顯示 ${feed.count} / ${feed.count} 個職位`);

  // ---- 排序：薪金高→低（月薪制）----
  await page.getByTestId("sort-select").selectOption("salaryDesc");
  await page.waitForTimeout(300);
  const salaryTexts = await page
    .locator('[data-testid="vacancy-card"] [data-testid="job-salary"]')
    .allTextContents();
  const monthly = salaryTexts.map((txt) => {
    const m = /HK\$([\d,]+(?:\.[\d]+)?)\/月/.exec(txt);
    return m ? Number(m[1].replace(/,/g, "")) : null;
  });
  const firstNull = monthly.indexOf(null);
  const monthlyValues = firstNull === -1 ? monthly : monthly.slice(0, firstNull);
  expect(monthlyValues.length).toBe(stats.monthlyCount);
  for (let i = 1; i < monthlyValues.length; i++) {
    expect(monthlyValues[i - 1]!).toBeGreaterThanOrEqual(monthlyValues[i]!);
  }
  if (firstNull !== -1) {
    expect(monthly.slice(firstNull).every((x) => x === null)).toBe(true);
  }

  // ---- 筍工薪金透視：轉時薪制 + 薪金高→低 ----
  await page.getByTestId("pay-hourly").click();
  await expect(page.getByTestId("pay-hourly")).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(400);
  const hourlyTexts = await page
    .locator('[data-testid="vacancy-card"] [data-testid="job-salary"]')
    .allTextContents();
  expect(hourlyTexts[0]).toContain("/時");
  const hourly = hourlyTexts.map((txt) => {
    const m = /HK\$([\d,]+(?:\.[\d]+)?)\/時/.exec(txt);
    return m ? Number(m[1].replace(/,/g, "")) : null;
  });
  const firstHourlyNull = hourly.indexOf(null);
  const hourlyValues = firstHourlyNull === -1 ? hourly : hourly.slice(0, firstHourlyNull);
  expect(hourlyValues.length).toBe(stats.hourlyCount);
  for (let i = 1; i < hourlyValues.length; i++) {
    expect(hourlyValues[i - 1]!).toBeGreaterThanOrEqual(hourlyValues[i]!);
  }
  await page.getByTestId("pay-monthly").click();
  await page.getByTestId("sort-select").selectOption("deadline");

  // ---- 急單高亮開關 ----
  const list = page.getByTestId("vacancy-list");
  await expect(list).toHaveAttribute("data-urgent-highlight", "on");
  await page.getByTestId("urgent-highlight-toggle").click();
  await expect(list).toHaveAttribute("data-urgent-highlight", "off");
  await page.getByTestId("urgent-highlight-toggle").click();
  await expect(list).toHaveAttribute("data-urgent-highlight", "on");

  // ---- 只睇 7 日內截止急單（撳總覽卡或開關）----
  if (stats.urgent7d > 0) {
    await page.getByTestId("stat-urgent").click();
    await expect(page.getByTestId("stat-urgent")).toHaveAttribute("aria-pressed", "true");
    await expect(result).toHaveText(`顯示 ${stats.urgent7d} / ${feed.count} 個職位`);
    await expect(cards).toHaveCount(stats.urgent7d);
    expect(await page.locator('[data-testid="vacancy-card"]:not([data-urgent="true"])').count()).toBe(0);
    await page.getByTestId("urgent-only-toggle").click();
    await expect(result).toHaveText(`顯示 ${feed.count} / ${feed.count} 個職位`);
  }

  // ---- 空狀態 + 重設 ----
  await page.getByTestId("search-input").fill("肯定唔存在嘅職位xyz");
  await expect(page.getByTestId("empty-state")).toBeVisible();
  await expect(result).toHaveText(`顯示 0 / ${feed.count} 個職位`);
  await page.getByTestId("empty-reset").click();
  await expect(cards.first()).toBeVisible();
  await expect(result).toHaveText(`顯示 ${feed.count} / ${feed.count} 個職位`);

  await assertNoOverflow(page);
  expect(problems).toEqual([]);
});

test("詳情展開、G.F. 340 申請指南、證明文件清單、本機追蹤板可持久化", async ({ page, request, baseURL }) => {
  const problems = collectProblems(page);
  const feed = await getFeed(request, baseURL);
  await gotoApp(page, feed.count);

  const result = page.getByTestId("result-count");
  const gfCard = page.locator('[data-testid="vacancy-card"][data-gf340="true"]').first();
  await expect(gfCard).toBeVisible();
  const cardId = await gfCard.getAttribute("data-id");

  // 展開詳情
  const expand = gfCard.getByTestId("expand-btn");
  await expect(expand).toHaveAttribute("aria-expanded", "false");
  await expand.click();
  await expect(expand).toHaveAttribute("aria-expanded", "true");
  const detail = gfCard.getByTestId("detail-panel");
  await expect(detail).toBeVisible();
  expect(((await gfCard.getByTestId("detail-entry-req").textContent()) ?? "").trim().length).toBeGreaterThan(8);
  expect(((await gfCard.getByTestId("detail-duties").textContent()) ?? "").trim().length).toBeGreaterThan(5);
  expect(((await gfCard.getByTestId("detail-apply").textContent()) ?? "").trim().length).toBeGreaterThan(10);

  // G.F. 340 申請指南
  const guide = gfCard.getByTestId("gf340-guide");
  await expect(guide).toContainText("G.F. 340 申請指南");
  const link = gfCard.getByTestId("gf340-link");
  await expect(link).toHaveAttribute("href", /csb\.gov\.hk/);
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toContainText("G.F. 340");
  const checklist = gfCard.locator('[data-testid="doc-checklist"] li');
  expect(await checklist.count()).toBeGreaterThanOrEqual(4);
  await expect(gfCard.getByTestId("doc-checklist")).toContainText("網上申請編號");

  // 一撳收藏 → 打算申請
  const trackBtn = gfCard.getByTestId("track-btn");
  await expect(trackBtn).toHaveAttribute("aria-pressed", "false");
  await trackBtn.click();
  await expect(trackBtn).toHaveAttribute("aria-pressed", "true");
  await expect(gfCard).toHaveAttribute("data-tracked", "true");
  await expect(page.getByTestId("tracker-count-plan")).toContainText("1");
  await expect(page.getByTestId("tracker-item")).toHaveCount(1);
  await expect(gfCard.getByTestId("card-status-chip")).toContainText("打算申請");

  // 改狀態 → 已交 G.F. 340
  await gfCard.getByTestId("status-submitted").click();
  await expect(gfCard.getByTestId("card-status-chip")).toContainText("已交 G.F. 340");
  await expect(page.getByTestId("tracker-count-submitted")).toContainText("1");
  await expect(page.getByTestId("tracker-count-plan")).toContainText("0");
  await expect(page.getByTestId("tracker-item").first()).toHaveAttribute("data-status", "submitted");

  // 喺追蹤板改狀態 → 等面試
  await page.getByTestId("tracker-item").first().getByTestId("tracker-status-interview").click();
  await expect(page.getByTestId("tracker-count-interview")).toContainText("1");
  await expect(gfCard.getByTestId("card-status-chip")).toContainText("等面試");

  // localStorage 持久化：reload 之後仍然喺度
  const stored = await page.evaluate(() => window.localStorage.getItem("govjobpulse-hk:tracker:v1"));
  expect(stored).toContain(`"${cardId}"`);
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("vacancy-card").first()).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("vacancy-card")).toHaveCount(feed.count, { timeout: 30_000 });
  await expect(page.getByTestId("tracker-count-interview")).toContainText("1");
  await expect(page.getByTestId("tracker-item")).toHaveCount(1);
  const reloadedCard = page.locator(`[data-testid="vacancy-card"][data-id="${cardId}"]`);
  await expect(reloadedCard).toHaveAttribute("data-tracked", "true");

  // 只睇我嘅追蹤
  await page.getByTestId("tracker-filter-btn").click();
  await expect(result).toHaveText(`顯示 1 / ${feed.count} 個職位`);
  await expect(page.getByTestId("vacancy-card")).toHaveCount(1);

  // 移除追蹤 → 空狀態
  await page.getByTestId("tracker-remove").click();
  await expect(page.getByTestId("tracker-empty")).toBeVisible();
  await expect(page.getByTestId("empty-state")).toBeVisible();
  await page.getByTestId("tracker-filter-btn").click();
  await expect(page.getByTestId("vacancy-card")).toHaveCount(feed.count, { timeout: 30_000 });

  await assertNoOverflow(page);
  expect(problems).toEqual([]);
});

test("English 切換：介面英文、職位英文名、品牌保留中文", async ({ page, request, baseURL }) => {
  const problems = collectProblems(page);
  const feed = await getFeed(request, baseURL);
  await gotoApp(page, feed.count);

  const firstTitle = page.getByTestId("job-title").first();
  const tcTitle = (await firstTitle.textContent()) ?? "";

  await page.getByTestId("lang-toggle").click();
  await expect(page.getByTestId("result-count")).toHaveText(`Showing ${feed.count} / ${feed.count} posts`);
  await expect(page.locator("header h1")).toHaveText(BRAND);
  await expect(page.getByTestId("mode-badge")).toContainText("Official live");
  await expect(page.getByTestId("stat-total")).toContainText("Live vacancies");
  await expect(page.getByTestId("cat-civil")).toContainText("Civil Service");
  await expect(page.getByTestId("pay-hourly")).toContainText("Hourly");

  const sorted = [...feed.vacancies].sort((a, b) => {
    const rank = (v: FeedVacancy) => (v.openEnded || v.endAt === null ? 2 : v.endAt <= feed.fetchedAtMs ? 1 : 0);
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    if (ra !== 2 && a.endAt !== null && b.endAt !== null && a.endAt !== b.endAt) return a.endAt - b.endAt;
    return a.id - b.id;
  });
  const enTitle = (await firstTitle.textContent()) ?? "";
  expect(enTitle).toBe(sorted[0].title.en);
  if (sorted[0].title.en !== sorted[0].title.tc) expect(enTitle).not.toBe(tcTitle);

  // 展開詳情見英文 + G.F. 340 英文連結
  const gfCard = page.locator('[data-testid="vacancy-card"][data-gf340="true"]').first();
  await gfCard.getByTestId("expand-btn").click();
  await expect(gfCard.getByTestId("gf340-guide")).toContainText("G.F. 340 application guide");
  await expect(gfCard.getByTestId("gf340-link")).toHaveAttribute("href", /csb\.gov\.hk\/english/);

  await page.getByTestId("lang-toggle").click();
  await expect(page.getByTestId("result-count")).toHaveText(`顯示 ${feed.count} / ${feed.count} 個職位`);
  await expect(page.locator("header h1")).toHaveText(BRAND);

  await assertNoOverflow(page);
  expect(problems).toEqual([]);
});
