import { describe, expect, it } from "vitest";
import {
  countdownText,
  formatHKD,
  formatHktClock,
  formatHktDateTime,
  formatInt,
  getCountdown,
  salaryParts,
} from "@/lib/csb/format";
import { DAY_MS, isExpired, isUrgent } from "@/lib/csb/stats";
import type { Vacancy } from "@/lib/csb/types";

const NOW = Date.UTC(2026, 11, 30, 1, 7, 39); // 2026-12-30 09:07:39 HKT

function makeVacancy(overrides: Partial<Vacancy>): Vacancy {
  return {
    id: 1,
    title: { tc: "測試職位", en: "Test Post" },
    dept: { tc: "測試署", en: "Test Department" },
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
    endAt: NOW + 3 * DAY_MS,
    endLabel: "2027-01-02 09:07",
    pubDate: "2026-12-20",
    pubAt: Date.UTC(2026, 11, 19, 16, 0, 0),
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

describe("數字格式（唔用 toLocaleString）", () => {
  it("formatInt 加千分位", () => {
    expect(formatInt(0)).toBe("0");
    expect(formatInt(999)).toBe("999");
    expect(formatInt(1000)).toBe("1,000");
    expect(formatInt(35780)).toBe("35,780");
    expect(formatInt(1234567)).toBe("1,234,567");
    expect(formatInt(-1234)).toBe("-1,234");
  });

  it("formatHKD", () => {
    expect(formatHKD(35780)).toBe("HK$35,780");
    expect(formatHKD(117.5)).toBe("HK$117.5");
    expect(formatHKD(56.2)).toBe("HK$56.2");
    expect(formatHKD(468)).toBe("HK$468");
    expect(formatHKD(1234567)).toBe("HK$1,234,567");
  });

  it("formatHktClock / formatHktDateTime 固定用 HKT", () => {
    expect(formatHktClock(Date.UTC(2026, 11, 30, 0, 15))).toBe("08:15 HKT");
    expect(formatHktDateTime(Date.UTC(2026, 11, 30, 0, 15))).toBe("2026-12-30 08:15 HKT");
    expect(formatHktDateTime(Date.UTC(2026, 11, 31, 16, 5))).toBe("2027-01-01 00:05 HKT");
  });
});

describe("截止倒數", () => {
  it("長期招聘 / 冇截止日期 → open", () => {
    expect(getCountdown(makeVacancy({ openEnded: true, endAt: null }), NOW).state).toBe("open");
    expect(getCountdown(makeVacancy({ openEnded: false, endAt: null }), NOW).state).toBe("open");
  });

  it("now=null（SSR 首屏）→ pending，hydrate 後先計", () => {
    const cd = getCountdown(makeVacancy({}), null);
    expect(cd).toEqual({ state: "pending", urgent: false, days: 0, hours: 0 });
    expect(countdownText(cd, "tc")).toBe("—");
  });

  it("已過截止 → expired", () => {
    const v = makeVacancy({ endAt: NOW - 1 });
    const cd = getCountdown(v, NOW);
    expect(cd.state).toBe("expired");
    expect(countdownText(cd, "tc")).toBe("已截止");
    expect(countdownText(cd, "en")).toBe("Closed");
    expect(isExpired(v, NOW)).toBe(true);
    expect(isUrgent(v, NOW)).toBe(false);
  });

  it("7 日內（包括第 7 日邊界）→ urgent", () => {
    const exact = makeVacancy({ endAt: NOW + 7 * DAY_MS });
    expect(getCountdown(exact, NOW).urgent).toBe(true);
    expect(isUrgent(exact, NOW)).toBe(true);
    const justOver = makeVacancy({ endAt: NOW + 7 * DAY_MS + 1 });
    expect(getCountdown(justOver, NOW).urgent).toBe(false);
    expect(isUrgent(justOver, NOW)).toBe(false);
  });

  it("剩 2.5 日 → 顯示「剩 3 日」；剩 20 小時 → 顯示「剩 20 小時」", () => {
    const twoHalf = makeVacancy({ endAt: NOW + 2.5 * DAY_MS });
    const cd = getCountdown(twoHalf, NOW);
    expect(cd.state).toBe("active");
    expect(cd.days).toBe(3);
    expect(countdownText(cd, "tc")).toBe("剩 3 日");
    expect(countdownText(cd, "en")).toBe("3 d left");

    const subDay = makeVacancy({ endAt: NOW + 20 * 3_600_000 });
    const cd2 = getCountdown(subDay, NOW);
    expect(cd2.days).toBe(1);
    expect(cd2.hours).toBe(20);
    expect(countdownText(cd2, "tc")).toBe("剩 20 小時");
    expect(countdownText(cd2, "en")).toBe("20 h left");
  });

  it("countdownText 長期招聘字眼", () => {
    const cd = getCountdown(makeVacancy({ openEnded: true, endAt: null }), NOW);
    expect(countdownText(cd, "tc")).toBe("長期招聘");
    expect(countdownText(cd, "en")).toBe("Open-ended");
  });
});

describe("薪金顯示", () => {
  it("月薪、時薪、日薪各自加單位", () => {
    expect(salaryParts(makeVacancy({ monthly: 35780, hourly: null }), "tc")).toEqual(["HK$35,780/月"]);
    expect(salaryParts(makeVacancy({ monthly: null, hourly: 468 }), "tc")).toEqual(["HK$468/時"]);
    expect(salaryParts(makeVacancy({ monthly: null, hourly: 117.5 }), "en")).toEqual(["HK$117.5/hr"]);
    expect(salaryParts(makeVacancy({ monthly: null, hourly: null, daily: 1000 }), "tc")).toEqual([
      "HK$1,000/日",
    ]);
    expect(salaryParts(makeVacancy({ monthly: 30000, hourly: 150 }), "tc")).toEqual([
      "HK$30,000/月",
      "HK$150/時",
    ]);
  });
});
