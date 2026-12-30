import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildDocChecklist, CSB_HOME_URL, GF340_GUIDE_URL } from "@/lib/csb/checklist";
import { buildVacancy, parseCsbJson } from "@/lib/csb/parse";
import {
  TRACKER_KEY,
  addTracked,
  countByStatus,
  parseTracker,
  removeTracked,
  serializeTracker,
  setTrackedStatus,
} from "@/lib/csb/tracker";

const fixtureDir = path.join(process.cwd(), "tests", "fixtures");
const tc = parseCsbJson(readFileSync(path.join(fixtureDir, "csb-tc-sample.json"), "utf8"));
const en = parseCsbJson(readFileSync(path.join(fixtureDir, "csb-en-sample.json"), "utf8"));
const enById = new Map(en.vacancies.map((v) => [v.jobid, v]));
const vacancy = (id: number) => buildVacancy(tc.vacancies.find((v) => v.jobid === id)!, enById.get(id));

describe("本機追蹤板（localStorage 資料操作）", () => {
  it("addTracked 一撳加入「打算申請」，重覆加入唔變", () => {
    const t0 = 1_000;
    const m1 = addTracked({}, 50528, t0);
    expect(m1["50528"]).toEqual({ status: "plan", savedAt: t0, updatedAt: t0 });
    const m2 = addTracked(m1, 50528, 2_000);
    expect(m2).toBe(m1);
  });

  it("setTrackedStatus 更新狀態同 updatedAt；未追蹤就直接加", () => {
    const m1 = addTracked({}, 50528, 1_000);
    const m2 = setTrackedStatus(m1, 50528, "submitted", 2_000);
    expect(m2["50528"].status).toBe("submitted");
    expect(m2["50528"].savedAt).toBe(1_000);
    expect(m2["50528"].updatedAt).toBe(2_000);
    const same = setTrackedStatus(m2, 50528, "submitted", 3_000);
    expect(same).toBe(m2);
    const m3 = setTrackedStatus(m2, 50498, "interview", 4_000);
    expect(m3["50498"]).toEqual({ status: "interview", savedAt: 4_000, updatedAt: 4_000 });
  });

  it("removeTracked 移除指定 id，唔改原物件", () => {
    const m1 = addTracked(addTracked({}, 1, 10), 2, 20);
    const m2 = removeTracked(m1, 1);
    expect(Object.keys(m2)).toEqual(["2"]);
    expect(Object.keys(m1)).toEqual(["1", "2"]);
    expect(removeTracked(m2, 999)).toBe(m2);
  });

  it("countByStatus 計三個狀態", () => {
    let m = addTracked({}, 1, 1);
    m = addTracked(m, 2, 1);
    m = setTrackedStatus(m, 2, "submitted", 2);
    m = addTracked(m, 3, 1, "interview");
    expect(countByStatus(m)).toEqual({ plan: 1, submitted: 1, interview: 1 });
  });

  it("serialize → parse round-trip", () => {
    let m = addTracked({}, 50528, 111);
    m = setTrackedStatus(m, 50528, "interview", 222);
    const raw = serializeTracker(m);
    expect(parseTracker(raw)).toEqual(m);
  });

  it("parseTracker 對壞資料、舊格式、非法狀態、非數字 key 都安全", () => {
    expect(parseTracker(null)).toEqual({});
    expect(parseTracker("")).toEqual({});
    expect(parseTracker("not json")).toEqual({});
    expect(parseTracker("[1,2,3]")).toEqual({});
    expect(parseTracker('"text"')).toEqual({});
    expect(
      parseTracker(
        JSON.stringify({
          123: { status: "plan", savedAt: 5, updatedAt: 6 },
          abc: { status: "plan", savedAt: 5, updatedAt: 6 },
          456: { status: "bogus", savedAt: 5, updatedAt: 6 },
          789: { status: "interview", savedAt: "x", updatedAt: 7 },
        }),
      ),
    ).toEqual({
      123: { status: "plan", savedAt: 5, updatedAt: 6 },
      789: { status: "interview", savedAt: 0, updatedAt: 7 },
    });
  });

  it("localStorage key 有版本 suffix", () => {
    expect(TRACKER_KEY).toBe("govjobpulse-hk:tracker:v1");
  });
});

describe("G.F. 340 申請指南清單", () => {
  it("CSB 官方連結常數", () => {
    expect(CSB_HOME_URL).toBe("https://www.csb.gov.hk");
    expect(GF340_GUIDE_URL.tc).toContain("csb.gov.hk");
    expect(GF340_GUIDE_URL.en).toContain("csb.gov.hk");
  });

  it("用 G.F. 340 嘅職位（50498 司法機構 二級工人）有 G.F. 340、學歷、經驗、證明文件遞交途徑", () => {
    const v = vacancy(50498);
    expect(v.gf340).toBe(true);
    const tcList = buildDocChecklist(v, "tc");
    const joined = tcList.join("\n");
    expect(joined).toContain("G.F. 340 網上申請系統");
    expect(joined).toContain("https://www.csb.gov.hk");
    expect(joined).toContain("學歷證書");
    expect(joined).toContain("證明文件遞交途徑");
    expect(joined).toContain(v.submitDocLink);
    expect(joined).toContain("網上申請編號");
    expect(tcList.length).toBeGreaterThanOrEqual(5);

    const enList = buildDocChecklist(v, "en");
    expect(enList.join("\n")).toContain("G.F. 340");
    expect(enList.join("\n")).toContain(v.submitDocLink);
    expect(enList[0]).not.toBe(tcList[0]);
  });

  it("部門網上系統職位（45117 教育局 臨時教師）用 onlineFormUrl，唔會叫人交 G.F. 340", () => {
    const v = vacancy(45117);
    expect(v.gf340).toBe(false);
    expect(v.onlineForm).toBe(true);
    const list = buildDocChecklist(v, "tc").join("\n");
    expect(list).toContain(v.onlineFormUrl);
    expect(list).not.toContain("G.F. 340 網上申請系統");
  });

  it("有工作經驗要求嘅職位會列明年數", () => {
    const v = vacancy(50553);
    expect(v.expFrom).toBeGreaterThan(0);
    const list = buildDocChecklist(v, "tc").join("\n");
    expect(list).toContain(`${v.expFrom} 年`);
    const enList = buildDocChecklist(v, "en").join("\n");
    expect(enList).toContain(`${v.expFrom} year`);
  });

  it("清單每項都係非空字串", () => {
    for (const id of [34217, 44633, 45117, 50498, 50528, 50543, 50553, 50560]) {
      for (const lang of ["tc", "en"] as const) {
        const list = buildDocChecklist(vacancy(id), lang);
        expect(list.length).toBeGreaterThanOrEqual(4);
        for (const item of list) expect(item.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
