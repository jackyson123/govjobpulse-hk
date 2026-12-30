import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildFeed,
  buildUnavailableFeed,
  buildVacancy,
  classifyCategory,
  cleanOfficialText,
  formatHktMinutes,
  isOpenEndedDate,
  levelsFromAcademic,
  parseCsbDate,
  parseCsbJson,
  stripBom,
} from "@/lib/csb/parse";
import type { ParsedCsb } from "@/lib/csb/types";

const fixtureDir = path.join(process.cwd(), "tests", "fixtures");
const tcText = readFileSync(path.join(fixtureDir, "csb-tc-sample.json"), "utf8");
const enText = readFileSync(path.join(fixtureDir, "csb-en-sample.json"), "utf8");
const tc = parseCsbJson(tcText);
const en = parseCsbJson(enText);

// 2026-12-30 09:07:39 HKT
const NOW = Date.UTC(2026, 11, 30, 1, 7, 39);

describe("UTF-8 BOM + JSON 解析", () => {
  it("官方 fixture 開頭真係有 BOM，原生 JSON.parse 會失敗", () => {
    expect(tcText.charCodeAt(0)).toBe(0xfeff);
    expect(() => JSON.parse(tcText)).toThrow();
  });

  it("stripBom 只剔頭一個 \\uFEFF", () => {
    expect(stripBom("\uFEFF{}")).toBe("{}");
    expect(stripBom("\uFEFF\uFEFF{}")).toBe("\uFEFF{}");
    expect(stripBom("plain")).toBe("plain");
    expect(stripBom("")).toBe("");
  });

  it("parseCsbJson 處理 BOM + CRLF，讀到 timestamp、language 同 8 筆空缺", () => {
    expect(tc.timestamp).toBe("2026-12-30 08:15:00");
    expect(tc.language).toBe("tc");
    expect(tc.vacancies).toHaveLength(8);
    expect(en.language).toBe("en");
    expect(en.vacancies).toHaveLength(8);
  });

  it("空字串／錯格式會 throw", () => {
    expect(() => parseCsbJson("")).toThrow();
    expect(() => parseCsbJson('{"foo":1}')).toThrow();
    expect(() => parseCsbJson("not json")).toThrow();
  });
});

describe("日期解析（香港時間 → epoch）", () => {
  it("parseCsbDate 將 HKT 字串轉 epoch（唔受伺服器時區影響）", () => {
    expect(parseCsbDate("2026-12-31 18:00:00")).toBe(Date.UTC(2026, 11, 31, 10, 0, 0));
    expect(parseCsbDate("2027-01-01")).toBe(Date.UTC(2026, 11, 31, 16, 0, 0));
    expect(parseCsbDate("2099-12-31 23:59:00")).toBe(Date.UTC(2099, 11, 31, 15, 59, 0));
  });

  it("無效日期回 null", () => {
    expect(parseCsbDate(null)).toBeNull();
    expect(parseCsbDate("")).toBeNull();
    expect(parseCsbDate("abc")).toBeNull();
    expect(parseCsbDate("2026-02-30 10:00:00")).toBeNull();
    expect(parseCsbDate("2026-13-01 10:00:00")).toBeNull();
    expect(parseCsbDate("2026-12-31 25:00:00")).toBeNull();
  });

  it("2099 代表長期招聘（無特定截止日期）", () => {
    expect(isOpenEndedDate("2099-12-31 23:59:00")).toBe(true);
    expect(isOpenEndedDate(null)).toBe(true);
    expect(isOpenEndedDate("")).toBe(true);
    expect(isOpenEndedDate("garbage")).toBe(true);
    expect(isOpenEndedDate("2027-01-03 18:00:00")).toBe(false);
  });

  it("formatHktMinutes 格式化返香港時間", () => {
    const ms = parseCsbDate("2026-12-31 18:00:00");
    expect(ms).not.toBeNull();
    expect(formatHktMinutes(ms as number)).toBe("2026-12-31 18:00");
  });
});

describe("學歷級別對應", () => {
  it("逐個官方學歷對應到 5+1 級", () => {
    expect(levelsFromAcademic(["小六或以下"])).toEqual(["junior"]);
    expect(levelsFromAcademic(["中四"])).toEqual(["junior"]);
    expect(levelsFromAcademic(["香港中學文憑考試成績", "香港中學會考成績"])).toEqual(["secondary"]);
    expect(levelsFromAcademic(["中五"])).toEqual(["secondary"]);
    expect(levelsFromAcademic(["副學士或高級文憑", "證書"])).toEqual(["subdegree"]);
    expect(levelsFromAcademic(["文憑或高級證書"])).toEqual(["subdegree"]);
    expect(levelsFromAcademic(["學士學位", "教學證書"])).toEqual(["degree"]);
    expect(levelsFromAcademic(["榮譽學士學位"])).toEqual(["degree"]);
    expect(
      levelsFromAcademic(["碩士學位或以上學歷", "學位文憑或學位證書", "專業資格", "榮譽學士學位", "學士學位"]),
    ).toEqual(["degree", "professional"]);
    expect(levelsFromAcademic(["專業資格"])).toEqual(["professional"]);
  });

  it("對應唔到或者空白 → other", () => {
    expect(levelsFromAcademic(["其他: 不適用"])).toEqual(["other"]);
    expect(levelsFromAcademic(["其他: 能操流利粵語"])).toEqual(["other"]);
    expect(levelsFromAcademic([])).toEqual(["other"]);
    expect(levelsFromAcademic(null)).toEqual(["other"]);
  });
});

describe("類別分類（公務員 / NCSC / 其他政府）", () => {
  const byId = new Map(tc.vacancies.map((v) => [v.jobid, v]));
  it("iscs=Y → civil", () => {
    expect(classifyCategory(byId.get(50498)!)).toBe("civil");
    expect(classifyCategory(byId.get(50543)!)).toBe("civil"); // civil 但用部門網上系統
  });
  it("iscs=N + isgf340=Y → ncsc", () => {
    expect(classifyCategory(byId.get(34217)!)).toBe("ncsc");
    expect(classifyCategory(byId.get(44633)!)).toBe("ncsc");
  });
  it("iscs=N + isgf340=N → other", () => {
    expect(classifyCategory(byId.get(45117)!)).toBe("other");
  });
});

describe("官方文字清理", () => {
  it("將 <a href> 轉做「文字 (網址)」、<br> 轉換行、strip 其他標籤", () => {
    const raw = '詳情請參閱教育局網頁 <a href="https://www.edb.gov.hk/x">教育局</a>。<br><b>注意</b>　&amp; 查詢';
    expect(cleanOfficialText(raw)).toBe("詳情請參閱教育局網頁 教育局 (https://www.edb.gov.hk/x)。\n注意　& 查詢");
  });
  it("解碼 numeric entity、保留純文字、收斂多餘空行", () => {
    expect(cleanOfficialText("A&#39;B &quot;C&quot; &lt;D&gt;")).toBe("A'B \"C\" <D>");
    expect(cleanOfficialText("hello\r\n\r\n\r\n\r\nworld  \r\n")).toBe("hello\n\nworld");
    expect(cleanOfficialText(null)).toBe("");
  });
});

describe("buildVacancy 合併 TC + EN", () => {
  const enById = new Map(en.vacancies.map((v) => [v.jobid, v]));
  const raw34217 = tc.vacancies.find((v) => v.jobid === 34217)!;

  it("長期招聘：openEnded=true、endAt=null、endLabel=\"\"", () => {
    const v = buildVacancy(raw34217, enById.get(34217));
    expect(v.id).toBe(34217);
    expect(v.openEnded).toBe(true);
    expect(v.endAt).toBeNull();
    expect(v.endLabel).toBe("");
    expect(v.monthly).toBe(139825);
    expect(v.hourly).toBeNull();
    expect(v.category).toBe("ncsc");
    expect(v.levels).toEqual(["professional"]);
    expect(v.gf340).toBe(true);
    expect(v.title.en.length).toBeGreaterThan(0);
    expect(v.title.en).not.toBe(v.title.tc);
    expect(v.dept.en.length).toBeGreaterThan(0);
  });

  it("時薪職位：hourly 有值、monthly=null", () => {
    const v = buildVacancy(
      tc.vacancies.find((x) => x.jobid === 44633)!,
      enById.get(44633),
    );
    expect(v.monthly).toBeNull();
    expect(v.hourly).toBe(468);
    expect(v.openEnded).toBe(true);
  });

  it("有限期職位：endAt 正確、endLabel 係 HKT 字串", () => {
    const v = buildVacancy(
      tc.vacancies.find((x) => x.jobid === 50498)!,
      enById.get(50498),
    );
    expect(v.openEnded).toBe(false);
    expect(v.endAt).toBe(Date.UTC(2026, 11, 31, 10, 0, 0));
    expect(v.endLabel).toBe("2026-12-31 18:00");
    expect(v.monthly).toBe(15480);
    expect(v.category).toBe("civil");
    expect(v.levels).toEqual(["junior"]);
    expect(v.submitDoc).toBe(true);
    expect(v.submitDocLink).toContain("@");
    expect(v.pubDate).toBe("2026-12-18");
    expect(v.pubAt).toBe(Date.UTC(2026, 11, 17, 16, 0, 0));
  });

  it("其他政府職位：onlineForm + onlineFormUrl，冇 gf340", () => {
    const v = buildVacancy(
      tc.vacancies.find((x) => x.jobid === 45117)!,
      enById.get(45117),
    );
    expect(v.category).toBe("other");
    expect(v.gf340).toBe(false);
    expect(v.onlineForm).toBe(true);
    expect(v.onlineFormUrl).toContain("edb.gov.hk");
    expect(v.levels).toEqual(["degree"]);
  });

  it("缺英文記錄時 fallback 用 TC", () => {
    const v = buildVacancy(raw34217, undefined);
    expect(v.title.en).toBe(v.title.tc);
    expect(v.dept.en).toBe(v.dept.tc);
  });
});

describe("buildFeed（官方 8 筆樣本）", () => {
  const feed = buildFeed(tc, en, NOW);

  it("來源標記 live、更新時間同 epoch 正確", () => {
    expect(feed.source).toBe("live");
    expect(feed.updatedAt).toBe("2026-12-30 08:15:00");
    expect(feed.updatedAtMs).toBe(Date.UTC(2026, 11, 30, 0, 15, 0));
    expect(feed.fetchedAtMs).toBe(NOW);
    expect(feed.count).toBe(8);
    expect(feed.vacancies.map((v) => v.id)).toEqual([...feed.vacancies.map((v) => v.id)].sort((a, b) => a - b));
  });

  it("統計：總數 8、公務員 3、NCSC 4、其他 1", () => {
    expect(feed.stats.total).toBe(8);
    expect(feed.stats.civil).toBe(3);
    expect(feed.stats.ncsc).toBe(4);
    expect(feed.stats.other).toBe(1);
    expect(feed.stats.civil + feed.stats.ncsc + feed.stats.other).toBe(feed.stats.total);
  });

  it("統計：7 日內截止急單 2 筆（50498 同 50560）、長期招聘 3 筆", () => {
    expect(feed.stats.urgent7d).toBe(2);
    expect(feed.stats.openEnded).toBe(3);
  });

  it("統計：平均月薪 57,286、中位數 37,585、時薪職位 1 個、6 個部門", () => {
    expect(feed.stats.monthlyCount).toBe(7);
    expect(feed.stats.hourlyCount).toBe(1);
    expect(feed.stats.avgMonthly).toBe(57286);
    expect(feed.stats.medianMonthly).toBe(37585);
    expect(feed.stats.deptCount).toBe(6);
    expect(feed.stats.byDept[0].count).toBe(2);
  });

  it("學歷分佈同薪金區間加總一致", () => {
    expect(feed.stats.byLevel.degree).toBe(5);
    expect(feed.stats.byLevel.professional).toBe(3);
    expect(feed.stats.byLevel.junior).toBe(1);
    expect(feed.stats.byLevel.secondary).toBe(1);
    const mSum = feed.stats.monthlyBands.reduce((a, b) => a + b.count, 0);
    const hSum = feed.stats.hourlyBands.reduce((a, b) => a + b.count, 0);
    expect(mSum).toBe(feed.stats.monthlyCount);
    expect(hSum).toBe(feed.stats.hourlyCount);
  });

  it("EN 缺失時仍然 live（EN 用 TC 頂上）", () => {
    const onlyTc: ParsedCsb = { ...tc, language: "tc" };
    const f = buildFeed(onlyTc, null, NOW);
    expect(f.source).toBe("live");
    expect(f.count).toBe(8);
    expect(f.vacancies[0].title.en).toBe(f.vacancies[0].title.tc);
  });

  it("buildUnavailableFeed 清楚標示 unavailable，唔會扮 live", () => {
    const f = buildUnavailableFeed(NOW, "timeout");
    expect(f.source).toBe("unavailable");
    expect(f.count).toBe(0);
    expect(f.vacancies).toEqual([]);
    expect(f.error).toBe("timeout");
    expect(f.stats.total).toBe(0);
  });
});
