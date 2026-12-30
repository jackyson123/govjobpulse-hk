/**
 * 空缺統計（純函數）：頂部總覽卡、部門榜、薪金區間分佈都靠呢度計。
 */
import type { DeptCount, EduLevel, PayBand, Vacancy, VacancyStats } from "./types";
import { EDU_LEVEL_ORDER } from "./parse";

export const DAY_MS = 86_400_000;
export const URGENT_WINDOW_MS = 7 * DAY_MS;

/** 仲喺截止期限內而又 7 日內到期 */
export function isUrgent(v: Vacancy, nowMs: number): boolean {
  if (v.endAt === null) return false;
  const rem = v.endAt - nowMs;
  return rem > 0 && rem <= URGENT_WINDOW_MS;
}

export function isExpired(v: Vacancy, nowMs: number): boolean {
  return v.endAt !== null && v.endAt <= nowMs;
}

const MONTHLY_BANDS: { key: string; min: number; max: number | null; tc: string; en: string }[] = [
  { key: "m1", min: 0, max: 20_000, tc: "少於 $20,000", en: "Under $20,000" },
  { key: "m2", min: 20_000, max: 30_000, tc: "$20,000–29,999", en: "$20,000–29,999" },
  { key: "m3", min: 30_000, max: 45_000, tc: "$30,000–44,999", en: "$30,000–44,999" },
  { key: "m4", min: 45_000, max: 70_000, tc: "$45,000–69,999", en: "$45,000–69,999" },
  { key: "m5", min: 70_000, max: 100_000, tc: "$70,000–99,999", en: "$70,000–99,999" },
  { key: "m6", min: 100_000, max: null, tc: "$100,000 或以上", en: "$100,000 or above" },
];

const HOURLY_BANDS: { key: string; min: number; max: number | null; tc: string; en: string }[] = [
  { key: "h1", min: 0, max: 80, tc: "少於 $80", en: "Under $80" },
  { key: "h2", min: 80, max: 150, tc: "$80–149", en: "$80–149" },
  { key: "h3", min: 150, max: 300, tc: "$150–299", en: "$150–299" },
  { key: "h4", min: 300, max: null, tc: "$300 或以上", en: "$300 or above" },
];

function bandOf(value: number, bands: { min: number; max: number | null }[]): number {
  for (let i = 0; i < bands.length; i++) {
    const b = bands[i];
    const underMax = b.max === null || value < b.max;
    if (value >= b.min && underMax) return i;
  }
  return bands.length - 1;
}

export function buildPayBands(vacancies: Vacancy[], mode: "monthly" | "hourly"): PayBand[] {
  const defs = mode === "monthly" ? MONTHLY_BANDS : HOURLY_BANDS;
  const counts = defs.map(() => 0);
  for (const v of vacancies) {
    const value = mode === "monthly" ? v.monthly : v.hourly;
    if (value === null) continue;
    counts[bandOf(value, defs)] += 1;
  }
  return defs.map((d, i) => ({
    key: d.key,
    label: { tc: d.tc, en: d.en },
    count: counts[i],
    min: d.min,
    max: d.max,
  }));
}

export function computeStats(vacancies: Vacancy[], nowMs: number): VacancyStats {
  const byLevel: Record<EduLevel, number> = {
    junior: 0,
    secondary: 0,
    subdegree: 0,
    degree: 0,
    professional: 0,
    other: 0,
  };
  const deptMap = new Map<string, DeptCount>();
  const monthlies: number[] = [];
  let civil = 0;
  let ncsc = 0;
  let other = 0;
  let urgent7d = 0;
  let openEnded = 0;
  let hourlyCount = 0;

  for (const v of vacancies) {
    if (v.category === "civil") civil += 1;
    else if (v.category === "ncsc") ncsc += 1;
    else other += 1;

    if (isUrgent(v, nowMs)) urgent7d += 1;
    if (v.openEnded) openEnded += 1;

    for (const lvl of v.levels) byLevel[lvl] += 1;

    const key = v.dept.tc || `#${v.id}`;
    const existing = deptMap.get(key);
    if (existing) existing.count += 1;
    else deptMap.set(key, { key, dept: v.dept, count: 1 });

    if (v.monthly !== null) monthlies.push(v.monthly);
    if (v.hourly !== null) hourlyCount += 1;
  }

  const byDept = Array.from(deptMap.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
  });

  let avgMonthly: number | null = null;
  let medianMonthly: number | null = null;
  if (monthlies.length > 0) {
    const sum = monthlies.reduce((acc, n) => acc + n, 0);
    avgMonthly = Math.round(sum / monthlies.length);
    const sorted = [...monthlies].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    medianMonthly =
      sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  }

  // 確保 byLevel 有晒 6 個 key（EduLevel 順序）
  const orderedLevels = {} as Record<EduLevel, number>;
  for (const lvl of EDU_LEVEL_ORDER) orderedLevels[lvl] = byLevel[lvl];

  return {
    total: vacancies.length,
    civil,
    ncsc,
    other,
    urgent7d,
    openEnded,
    avgMonthly,
    medianMonthly,
    deptCount: deptMap.size,
    monthlyCount: monthlies.length,
    hourlyCount,
    byLevel: orderedLevels,
    byDept,
    monthlyBands: buildPayBands(vacancies, "monthly"),
    hourlyBands: buildPayBands(vacancies, "hourly"),
  };
}
