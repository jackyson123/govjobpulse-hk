import { describe, expect, it } from "vitest";
import {
  DEFAULT_FILTERS,
  filterVacancies,
  matchesQuery,
  salaryOf,
  sortVacancies,
  type FilterState,
} from "@/lib/csb/filter";
import { DAY_MS, computeStats } from "@/lib/csb/stats";
import { addTracked, type TrackerMap } from "@/lib/csb/tracker";
import type { Vacancy } from "@/lib/csb/types";

const NOW = Date.UTC(2026, 11, 30, 1, 7, 39); // 2026-12-30 09:07:39 HKT

function make(overrides: Partial<Vacancy> & { id: number }): Vacancy {
  return {
    title: { tc: `職位${overrides.id}`, en: `Post ${overrides.id}` },
    dept: { tc: "測試署", en: "Test Dept" },
    division: { tc: "", en: "" },
    category: "civil",
    levels: ["degree"],
    academicTc: ["學士學位"],
    academicEn: ["Degree"],
    monthly: 30000,
    hourly: null,
    daily: null,
    payText: { tc: "", en: "" },
    openEnded: false,
    endAt: NOW + 10 * DAY_MS,
    endLabel: "2027-01-09 09:07",
    pubDate: "2026-12-20",
    pubAt: NOW - 10 * DAY_MS,
    term: { tc: "", en: "" },
    entryReq: { tc: "", en: "" },
    duties: { tc: "", en: "" },
    appMethod: { tc: "", en: "" },
    appNotes: { tc: "", en: "" },
    benefit: { tc: "", en: "" },
    gf340: true,
    onlineForm: false,
    onlineFormUrl: "",
    applyEmail: "",
    submitDoc: false,
    submitDocLink: "",
    deptUrl: "",
    enquiryTel: "",
    enquiryAddr: { tc: "", en: "" },
    expFrom: 0,
    newspaper: { tc: "", en: "" },
    attachName: null,
    ...overrides,
  };
}

// A：公務員・學位・警務處・月薪 53,055・2 日後截止（急單）
const A = make({
  id: 1,
  title: { tc: "督察", en: "Inspector" },
  dept: { tc: "香港警務處", en: "Hong Kong Police Force" },
  category: "civil",
  levels: ["degree", "subdegree"],
  academicTc: ["學士學位", "副學士或高級文憑"],
  monthly: 53055,
  endAt: NOW + 2 * DAY_MS,
  pubAt: NOW - 3 * DAY_MS,
});

// B：NCSC・專業資格・衞生署・月薪 139,825・長期招聘
const B = make({
  id: 2,
  title: { tc: "合約醫生", en: "Contract Doctor" },
  dept: { tc: "衞生署", en: "Department of Health" },
  category: "ncsc",
  levels: ["professional"],
  academicTc: ["專業資格"],
  monthly: 139825,
  openEnded: true,
  endAt: null,
  endLabel: "",
  pubAt: NOW - 1 * DAY_MS,
});

// C：公務員・DSE 中五・警務處・月薪 29,520・30 日後截止
const C = make({
  id: 3,
  title: { tc: "警員", en: "Police Constable" },
  dept: { tc: "香港警務處", en: "Hong Kong Police Force" },
  category: "civil",
  levels: ["secondary"],
  academicTc: ["香港中學文憑考試成績"],
  monthly: 29520,
  endAt: NOW + 30 * DAY_MS,
  pubAt: NOW - 2 * DAY_MS,
});

// D：NCSC・時薪 117.5・警務處・長期招聘
const D = make({
  id: 4,
  title: { tc: "輔警警員", en: "Auxiliary Police Officer" },
  dept: { tc: "香港警務處", en: "Hong Kong Police Force" },
  category: "ncsc",
  levels: ["secondary"],
  monthly: null,
  hourly: 117.5,
  openEnded: true,
  endAt: null,
  endLabel: "",
  pubAt: NOW - 5 * DAY_MS,
});

// E：其他政府・學位 + 中五・教育局・月薪 35,780・已截止
const E = make({
  id: 5,
  title: { tc: "臨時教師", en: "Temporary Teacher" },
  dept: { tc: "教育局", en: "Education Bureau" },
  category: "other",
  levels: ["degree", "secondary"],
  academicTc: ["學士學位", "香港中學文憑考試成績"],
  monthly: 35780,
  endAt: NOW - 1 * DAY_MS,
  pubAt: NOW - 4 * DAY_MS,
});

// F：公務員・小六・司法機構・月薪 15,480・剛好 7 日後截止（急單邊界）
const F = make({
  id: 6,
  title: { tc: "二級工人", en: "Workman II" },
  dept: { tc: "司法機構", en: "Judiciary" },
  category: "civil",
  levels: ["junior"],
  academicTc: ["小六或以下"],
  monthly: 15480,
  endAt: NOW + 7 * DAY_MS,
  pubAt: null,
});

const ALL = [F, E, D, C, B, A];
const ids = (list: Vacancy[]) => list.map((v) => v.id);

function withFilters(patch: Partial<FilterState>): FilterState {
  return { ...DEFAULT_FILTERS, ...patch };
}

describe("篩選邏輯", () => {
  it("預設（全部）按截止日期排：急單 → 限期 → 已截止 → 長期招聘", () => {
    const out = filterVacancies(ALL, DEFAULT_FILTERS, NOW);
    expect(ids(out)).toEqual([1, 6, 3, 5, 2, 4]);
  });

  it("類別篩選：公務員 / NCSC / 其他政府", () => {
    expect(ids(filterVacancies(ALL, withFilters({ category: "civil" }), NOW))).toEqual([1, 6, 3]);
    expect(ids(filterVacancies(ALL, withFilters({ category: "ncsc" }), NOW))).toEqual([2, 4]);
    expect(ids(filterVacancies(ALL, withFilters({ category: "other" }), NOW))).toEqual([5]);
  });

  it("學歷篩選：一個職位接受多個學歷（OR）→ 每個級別都 match", () => {
    expect(ids(filterVacancies(ALL, withFilters({ education: "degree" }), NOW))).toEqual([1, 5]);
    expect(ids(filterVacancies(ALL, withFilters({ education: "subdegree" }), NOW))).toEqual([1]);
    expect(ids(filterVacancies(ALL, withFilters({ education: "secondary" }), NOW))).toEqual([3, 5, 4]);
    expect(ids(filterVacancies(ALL, withFilters({ education: "professional" }), NOW))).toEqual([2]);
    expect(ids(filterVacancies(ALL, withFilters({ education: "junior" }), NOW))).toEqual([6]);
    expect(ids(filterVacancies(ALL, withFilters({ education: "other" }), NOW))).toEqual([]);
  });

  it("部門篩選：用 dept.tc 做 key", () => {
    const out = filterVacancies(ALL, withFilters({ dept: "香港警務處" }), NOW);
    expect(ids(out)).toEqual([1, 3, 4]);
  });

  it("急單篩選：只留未過期而 7 日內截止（1 同 6；已截止嘅 5 唔算）", () => {
    const out = filterVacancies(ALL, withFilters({ urgentOnly: true }), NOW);
    expect(ids(out)).toEqual([1, 6]);
  });

  it("關鍵字：繁中、英文、jobid、多字詞 AND", () => {
    expect(ids(filterVacancies(ALL, withFilters({ query: "醫生" }), NOW))).toEqual([2]);
    expect(ids(filterVacancies(ALL, withFilters({ query: "doctor" }), NOW))).toEqual([2]);
    expect(ids(filterVacancies(ALL, withFilters({ query: "警務處 督察" }), NOW))).toEqual([1]);
    expect(ids(filterVacancies(ALL, withFilters({ query: "police constable" }), NOW))).toEqual([3]);
    expect(ids(filterVacancies(ALL, withFilters({ query: "4" }), NOW))).toEqual([4]);
    expect(filterVacancies(ALL, withFilters({ query: "唔存在嘅字" }), NOW)).toHaveLength(0);
    expect(matchesQuery(A, "  ")).toBe(true);
  });

  it("組合篩選：類別 + 學歷 + 搜尋", () => {
    const out = filterVacancies(
      ALL,
      withFilters({ category: "civil", education: "secondary", query: "警" }),
      NOW,
    );
    expect(ids(out)).toEqual([3]);
  });

  it("追蹤篩選：只留已收藏", () => {
    const tracker: TrackerMap = addTracked(addTracked({}, 2, NOW), 5, NOW);
    const out = filterVacancies(ALL, withFilters({ trackedOnly: true }), NOW, tracker);
    expect(ids(out)).toEqual([5, 2]);
  });

  it("冇 tracked 資料時 trackedOnly 唔會爆", () => {
    expect(filterVacancies(ALL, withFilters({ trackedOnly: true }), NOW)).toEqual([]);
  });
});

describe("排序邏輯", () => {
  it("薪金高→低（月薪制）：null 排最後，tie-break 用 id", () => {
    expect(ids(sortVacancies(ALL, "salaryDesc", "monthly", NOW))).toEqual([2, 1, 5, 3, 6, 4]);
  });

  it("薪金低→高（月薪制）", () => {
    expect(ids(sortVacancies(ALL, "salaryAsc", "monthly", NOW))).toEqual([6, 3, 5, 1, 2, 4]);
  });

  it("薪金高→低（時薪制）：唯一有時薪嘅 D 排第一", () => {
    expect(ids(sortVacancies(ALL, "salaryDesc", "hourly", NOW))).toEqual([4, 1, 2, 3, 5, 6]);
  });

  it("最新刊登：pubAt 新→舊，null 最後", () => {
    expect(ids(sortVacancies(ALL, "newest", "monthly", NOW))).toEqual([2, 3, 1, 5, 4, 6]);
  });

  it("salaryOf 按月薪制／時薪制揀數", () => {
    expect(salaryOf(A, "monthly")).toBe(53055);
    expect(salaryOf(A, "hourly")).toBeNull();
    expect(salaryOf(D, "hourly")).toBe(117.5);
  });

  it("排序唔會改動原本陣列", () => {
    const copy = [...ALL];
    sortVacancies(ALL, "salaryDesc", "monthly", NOW);
    expect(ALL).toEqual(copy);
  });
});

describe("統計 computeStats", () => {
  const stats = computeStats(ALL, NOW);

  it("總數、類別、部門數", () => {
    expect(stats.total).toBe(6);
    expect(stats.civil).toBe(3);
    expect(stats.ncsc).toBe(2);
    expect(stats.other).toBe(1);
    expect(stats.deptCount).toBe(4);
    expect(stats.civil + stats.ncsc + stats.other).toBe(stats.total);
  });

  it("急單（7 日內）同長期招聘", () => {
    expect(stats.urgent7d).toBe(2);
    expect(stats.openEnded).toBe(2);
  });

  it("平均／中位月薪、月薪／時薪職位數", () => {
    // 月薪：53055, 139825, 29520, 35780, 15480 → sum 273,660 → mean 54,732
    expect(stats.monthlyCount).toBe(5);
    expect(stats.hourlyCount).toBe(1);
    expect(stats.avgMonthly).toBe(54732);
    expect(stats.medianMonthly).toBe(35780);
  });

  it("部門榜：警務處 3 個排第一", () => {
    expect(stats.byDept[0].key).toBe("香港警務處");
    expect(stats.byDept[0].count).toBe(3);
    expect(stats.byDept.map((d) => d.count)).toEqual([3, 1, 1, 1]);
  });

  it("學歷分佈", () => {
    expect(stats.byLevel.degree).toBe(2);
    expect(stats.byLevel.subdegree).toBe(1);
    expect(stats.byLevel.secondary).toBe(3);
    expect(stats.byLevel.professional).toBe(1);
    expect(stats.byLevel.junior).toBe(1);
    expect(stats.byLevel.other).toBe(0);
  });

  it("薪金區間：每筆月薪／時薪職位都入到一個 band", () => {
    const m = Object.fromEntries(stats.monthlyBands.map((b) => [b.key, b.count]));
    expect(m).toEqual({ m1: 1, m2: 1, m3: 1, m4: 1, m5: 0, m6: 1 });
    expect(stats.monthlyBands.reduce((a, b) => a + b.count, 0)).toBe(stats.monthlyCount);
    const h = Object.fromEntries(stats.hourlyBands.map((b) => [b.key, b.count]));
    expect(h).toEqual({ h1: 0, h2: 1, h3: 0, h4: 0 });
    expect(stats.hourlyBands.reduce((a, b) => a + b.count, 0)).toBe(stats.hourlyCount);
  });

  it("空列表唔會爆", () => {
    const empty = computeStats([], NOW);
    expect(empty.total).toBe(0);
    expect(empty.avgMonthly).toBeNull();
    expect(empty.medianMonthly).toBeNull();
    expect(empty.byDept).toEqual([]);
  });
});
