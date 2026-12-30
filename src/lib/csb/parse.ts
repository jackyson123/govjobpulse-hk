/**
 * 公務員事務局官方 JSON 解析（含 UTF-8 BOM 處理）＋空缺正規化。
 *
 * 官方檔案：https://www.csb.gov.hk/datagovhk/gov-vacancies/gov-job-vacancies-tc.json
 *           https://www.csb.gov.hk/datagovhk/gov-vacancies/gov-job-vacancies-en.json
 * 兩個檔案開頭都有 UTF-8 BOM（\uFEFF）同 CRLF，必須先 stripBom 再 JSON.parse。
 */
import { computeStats } from "./stats";
import type {
  Bilingual,
  Category,
  EduLevel,
  ParsedCsb,
  RawCsbDoc,
  RawVacancy,
  Vacancy,
  VacancyFeed,
} from "./types";

const HKT_OFFSET_MINUTES = 480;
const OPEN_ENDED_YEAR = 2099;

/** 移除開頭 UTF-8 BOM（只限頭一個 \uFEFF） */
export function stripBom(text: string): string {
  if (text.charCodeAt(0) === 0xfeff) return text.slice(1);
  return text;
}

/** 解析官方 JSON：stripBom → JSON.parse → 基本結構檢查 */
export function parseCsbJson(text: string): ParsedCsb {
  const cleaned = stripBom(text).trim();
  if (!cleaned) throw new Error("CSB JSON 係空嘅");
  const doc = JSON.parse(cleaned) as RawCsbDoc;
  if (!doc || !Array.isArray(doc.common)) throw new Error("CSB JSON 格式唔啱：缺少 common");
  const vacancyBlock = doc.common.find((item) => Array.isArray(item.vacancies));
  const timestampBlock = doc.common.find((item) => typeof item.timestamp === "string");
  const languageBlock = doc.common.find((item) => typeof item.language === "string");
  return {
    timestamp: timestampBlock?.timestamp ? String(timestampBlock.timestamp).trim() : null,
    language: languageBlock?.language ? String(languageBlock.language).trim() : null,
    vacancies: vacancyBlock?.vacancies ?? [],
  };
}

/**
 * 將官方 "YYYY-MM-DD HH:mm:ss"（香港時間）轉做 epoch ms，唔受伺服器時區影響。
 */
export function parseCsbDate(value: string | null | undefined): number | null {
  if (!value) return null;
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(value.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4] ?? "0");
  const minute = Number(m[5] ?? "0");
  const second = Number(m[6] ?? "0");
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) {
    return null;
  }
  const utc = Date.UTC(year, month - 1, day, hour, minute, second);
  if (!Number.isFinite(utc)) return null;
  const check = new Date(utc);
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return utc - HKT_OFFSET_MINUTES * 60_000;
}

/** 官方用 2099-12-31 代表「長期招聘／無特定截止日期」 */
export function isOpenEndedDate(value: string | null | undefined): boolean {
  if (!value) return true;
  const year = Number(value.trim().slice(0, 4));
  if (!Number.isFinite(year)) return true;
  if (year >= OPEN_ENDED_YEAR) return true;
  return parseCsbDate(value) === null;
}

/** epoch ms → 香港時間 "YYYY-MM-DD HH:mm"（固定數字格式，唔用 toLocaleString） */
export function formatHktMinutes(ms: number): string {
  const d = new Date(ms + HKT_OFFSET_MINUTES * 60_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

/** 官方 academic（繁中）→ 學歷級別 */
const EDU_MAP: Record<string, EduLevel> = {
  小六或以下: "junior",
  中一: "junior",
  中二: "junior",
  中三: "junior",
  中四: "junior",
  中五: "secondary",
  香港中學文憑考試成績: "secondary",
  香港中學會考成績: "secondary",
  香港高級程度會考成績: "secondary",
  證書: "subdegree",
  文憑或高級證書: "subdegree",
  副學士或高級文憑: "subdegree",
  已註冊專上學院文憑: "subdegree",
  學士學位: "degree",
  榮譽學士學位: "degree",
  碩士學位或以上學歷: "degree",
  學位文憑或學位證書: "degree",
  博士學位: "degree",
  專業資格: "professional",
};

export const EDU_LEVEL_ORDER: EduLevel[] = [
  "junior",
  "secondary",
  "subdegree",
  "degree",
  "professional",
  "other",
];

/**
 * 將官方 academic 字串陣列對應到學歷級別。
 * 一個職位列出多個可接受學歷（OR 關係）→ 每個級別都會 match 到。
 * 完全對應唔到（例如「其他: 不適用」）→ ["other"]。
 */
export function levelsFromAcademic(academic: string[] | null | undefined): EduLevel[] {
  const out = new Set<EduLevel>();
  for (const raw of academic ?? []) {
    const key = String(raw).trim();
    const level = EDU_MAP[key];
    if (level) out.add(level);
  }
  if (out.size === 0) out.add("other");
  return EDU_LEVEL_ORDER.filter((l) => out.has(l));
}

/** 公務員職位 (iscs=Y)／非公務員合約 NCSC（iscs=N 且用 G.F. 340）／其他政府職位（部門自己系統） */
export function classifyCategory(raw: RawVacancy): Category {
  if (String(raw.iscs ?? "").toUpperCase() === "Y") return "civil";
  if (String(raw.isgf340 ?? "").toUpperCase() === "Y") return "ncsc";
  return "other";
}

function toPositiveNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) && value > 0 ? value : null;
  if (typeof value === "string") {
    const n = Number(value.replace(/,/g, "").trim());
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  return null;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

/**
 * 官方欄位有時帶 HTML（例如 appterm 內嘅 <a href="...">）。轉做安全純文字：
 * <a href="X">T</a> → "T (X)"；<br>/</p> → 換行；其餘標籤剔走；常見 entity 解碼。
 */
export function cleanOfficialText(input: string | null | undefined): string {
  if (!input) return "";
  let s = String(input).replace(/\r\n?/g, "\n");
  s = s.replace(/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, label: string) => {
    const text = label.replace(/<[^>]+>/g, "").trim();
    return text ? `${text} (${href.trim()})` : href.trim();
  });
  s = s.replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>\s*>/gi, "\n");
  s = s.replace(/<[^>]+>/g, "");
  s = s.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (whole, body: string) => {
    if (body.startsWith("#x") || body.startsWith("#X")) {
      const code = parseInt(body.slice(2), 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    if (body.startsWith("#")) {
      const code = parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    const named = NAMED_ENTITIES[body.toLowerCase()];
    return named ?? whole;
  });
  s = s
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return s;
}

function bilingual(tc: string, en: string): Bilingual {
  const t = tc.trim();
  const e = en.trim();
  return { tc: t, en: e || t };
}

function rawAcademic(raw: RawVacancy | undefined): string[] {
  const list = raw?.academic;
  return Array.isArray(list) ? list.map((x) => String(x).trim()).filter(Boolean) : [];
}

/** 合併 TC + EN 同一 jobid 嘅官方記錄 → 正規化 Vacancy */
export function buildVacancy(tc: RawVacancy, en?: RawVacancy): Vacancy {
  const id = Number(tc.jobid);
  const endRaw = asString(tc.enddate);
  const openEnded = isOpenEndedDate(endRaw);
  const endAt = openEnded ? null : parseCsbDate(endRaw);
  const pubDate = asString(tc.pubdate).trim();
  const pubAt = parseCsbDate(pubDate);
  return {
    id,
    title: bilingual(asString(tc.jobname), asString(en?.jobname)),
    dept: bilingual(asString(tc.deptnamejve), asString(en?.deptnamejve)),
    division: bilingual(asString(tc.division), asString(en?.division)),
    category: classifyCategory(tc),
    levels: levelsFromAcademic(rawAcademic(tc)),
    academicTc: rawAcademic(tc),
    academicEn: rawAcademic(en),
    monthly: toPositiveNumber(tc.minpaym),
    hourly: toPositiveNumber(tc.minpayh),
    daily: toPositiveNumber(tc.minpayd),
    payText: bilingual(cleanOfficialText(asString(tc.entrypay)), cleanOfficialText(asString(en?.entrypay))),
    openEnded,
    endAt,
    endLabel: endAt !== null ? formatHktMinutes(endAt) : "",
    pubDate,
    pubAt,
    term: bilingual(cleanOfficialText(asString(tc.appterm)), cleanOfficialText(asString(en?.appterm))),
    entryReq: bilingual(cleanOfficialText(asString(tc.entreq)), cleanOfficialText(asString(en?.entreq))),
    duties: bilingual(cleanOfficialText(asString(tc.duties)), cleanOfficialText(asString(en?.duties))),
    appMethod: bilingual(
      cleanOfficialText(asString(tc.appmethod)),
      cleanOfficialText(asString(en?.appmethod)),
    ),
    appNotes: bilingual(cleanOfficialText(asString(tc.appnotes)), cleanOfficialText(asString(en?.appnotes))),
    benefit: bilingual(cleanOfficialText(asString(tc.benefit)), cleanOfficialText(asString(en?.benefit))),
    gf340: String(tc.isgf340 ?? "").toUpperCase() === "Y",
    onlineForm: String(tc.isonlineform ?? "").toUpperCase() === "Y",
    onlineFormUrl: asString(tc.onlineformurl).trim(),
    applyEmail: asString(tc.applyemail).trim(),
    submitDoc: String(tc.issubmitdocument ?? "").toUpperCase() === "Y",
    submitDocLink: asString(tc.submitdocumentlink).trim(),
    deptUrl: asString(tc.depturl).trim(),
    enquiryTel: asString(tc.enqtel).trim(),
    enquiryAddr: bilingual(asString(tc.enqaddr), asString(en?.enqaddr)),
    expFrom: Number.isFinite(Number(tc.expfrom)) ? Math.max(0, Number(tc.expfrom)) : 0,
    newspaper: bilingual(cleanOfficialText(asString(tc.newspaper)), cleanOfficialText(asString(en?.newspaper))),
    attachName: tc.attachfilename ? String(tc.attachfilename).trim() : null,
  };
}

export function emptyStats() {
  return {
    total: 0,
    civil: 0,
    ncsc: 0,
    other: 0,
    urgent7d: 0,
    openEnded: 0,
    avgMonthly: null as number | null,
    medianMonthly: null as number | null,
    deptCount: 0,
    monthlyCount: 0,
    hourlyCount: 0,
    byLevel: { junior: 0, secondary: 0, subdegree: 0, degree: 0, professional: 0, other: 0 },
    byDept: [],
    monthlyBands: [],
    hourlyBands: [],
  };
}

/** TC + EN 兩份官方 JSON → 合併 feed（按 jobid 配對；EN 缺失時用 TC 頂上） */
export function buildFeed(tc: ParsedCsb, en: ParsedCsb | null, nowMs: number): VacancyFeed {
  const enById = new Map<number, RawVacancy>();
  for (const row of en?.vacancies ?? []) {
    const id = Number(row.jobid);
    if (Number.isFinite(id)) enById.set(id, row);
  }
  const seen = new Set<number>();
  const vacancies: Vacancy[] = [];
  for (const row of tc.vacancies) {
    const id = Number(row.jobid);
    if (!Number.isFinite(id) || seen.has(id)) continue;
    seen.add(id);
    vacancies.push(buildVacancy(row, enById.get(id)));
  }
  vacancies.sort((a, b) => a.id - b.id);
  const stats = computeStats(vacancies, nowMs);
  return {
    source: "live",
    language: "tc+en",
    updatedAt: tc.timestamp,
    updatedAtMs: parseCsbDate(tc.timestamp),
    fetchedAtMs: nowMs,
    count: vacancies.length,
    stats,
    vacancies,
  };
}

/** 上游失敗時嘅回應：清楚標示 unavailable，唔會假裝 live */
export function buildUnavailableFeed(nowMs: number, error: string): VacancyFeed {
  return {
    source: "unavailable",
    language: "tc+en",
    updatedAt: null,
    updatedAtMs: null,
    fetchedAtMs: nowMs,
    count: 0,
    stats: emptyStats(),
    vacancies: [],
    error,
  };
}
