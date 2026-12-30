/**
 * 多維篩選＋排序（純函數，Vitest 直接測）。
 */
import { isUrgent } from "./stats";
import type { Category, EduLevel, PayMode, Vacancy } from "./types";
import type { TrackerMap } from "./tracker";

export type SortKey = "deadline" | "salaryDesc" | "salaryAsc" | "newest";

export interface FilterState {
  category: "all" | Category;
  education: "all" | EduLevel;
  dept: "all" | string;
  query: string;
  urgentOnly: boolean;
  trackedOnly: boolean;
  sort: SortKey;
  payMode: PayMode;
}

export const DEFAULT_FILTERS: FilterState = {
  category: "all",
  education: "all",
  dept: "all",
  query: "",
  urgentOnly: false,
  trackedOnly: false,
  sort: "deadline",
  payMode: "monthly",
};

export function salaryOf(v: Vacancy, payMode: PayMode): number | null {
  return payMode === "monthly" ? v.monthly : v.hourly;
}

/** 搜尋：職位／部門／分部／學歷原文（中英雙語都搵）＋ jobid；多字詞 AND */
export function matchesQuery(v: Vacancy, query: string): boolean {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = [
    v.title.tc,
    v.title.en,
    v.dept.tc,
    v.dept.en,
    v.division.tc,
    v.division.en,
    v.academicTc.join(" "),
    v.academicEn.join(" "),
    String(v.id),
  ]
    .join("\n")
    .toLowerCase();
  return tokens.every((t) => haystack.includes(t));
}

export function filterVacancies(
  list: Vacancy[],
  f: FilterState,
  nowMs: number,
  tracked?: TrackerMap,
): Vacancy[] {
  const filtered = list.filter((v) => {
    if (f.category !== "all" && v.category !== f.category) return false;
    if (f.education !== "all" && !v.levels.includes(f.education)) return false;
    if (f.dept !== "all" && v.dept.tc !== f.dept) return false;
    if (f.urgentOnly && !isUrgent(v, nowMs)) return false;
    if (f.trackedOnly && !(tracked && tracked[String(v.id)])) return false;
    if (!matchesQuery(v, f.query)) return false;
    return true;
  });
  return sortVacancies(filtered, f.sort, f.payMode, nowMs);
}

function compareId(a: Vacancy, b: Vacancy): number {
  return a.id - b.id;
}

/** 排序：截止日期（進行中 → 已截止 → 長期招聘）、薪金（按月薪／時薪）、最新刊登 */
export function sortVacancies(
  list: Vacancy[],
  sort: SortKey,
  payMode: PayMode,
  nowMs: number,
): Vacancy[] {
  const arr = [...list];
  if (sort === "deadline") {
    const rank = (v: Vacancy) => {
      if (v.endAt === null) return 2;
      return v.endAt <= nowMs ? 1 : 0;
    };
    arr.sort((a, b) => {
      const ra = rank(a);
      const rb = rank(b);
      if (ra !== rb) return ra - rb;
      if (ra !== 2 && a.endAt !== null && b.endAt !== null && a.endAt !== b.endAt) {
        return a.endAt - b.endAt;
      }
      return compareId(a, b);
    });
    return arr;
  }
  if (sort === "salaryDesc" || sort === "salaryAsc") {
    const dir = sort === "salaryDesc" ? -1 : 1;
    arr.sort((a, b) => {
      const sa = salaryOf(a, payMode);
      const sb = salaryOf(b, payMode);
      if (sa === null && sb === null) return compareId(a, b);
      if (sa === null) return 1;
      if (sb === null) return -1;
      if (sa !== sb) return (sa - sb) * dir;
      return compareId(a, b);
    });
    return arr;
  }
  // newest
  arr.sort((a, b) => {
    if (a.pubAt === null && b.pubAt === null) return compareId(b, a);
    if (a.pubAt === null) return 1;
    if (b.pubAt === null) return -1;
    if (a.pubAt !== b.pubAt) return b.pubAt - a.pubAt;
    return compareId(b, a);
  });
  return arr;
}
