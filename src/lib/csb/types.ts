/**
 * 香港政府筍工實況通 · GovJobPulse HK
 * 型別定義（公務員事務局官方職位空缺 JSON 正規化後嘅前端／API 共用結構）
 */

export type Lang = "tc" | "en";

export interface Bilingual {
  tc: string;
  en: string;
}

/** 公務員職位 / 非公務員合約 (NCSC) / 其他政府職位 */
export type Category = "civil" | "ncsc" | "other";

/** 學歷要求級別（對應官方 academic 欄位） */
export type EduLevel = "junior" | "secondary" | "subdegree" | "degree" | "professional" | "other";

/** 公務員事務局 gov-job-vacancies JSON 內每筆空缺嘅原始欄位 */
export interface RawVacancy {
  academic?: string[] | null;
  applyemail?: string | null;
  appmethod?: string | null;
  appnotes?: string | null;
  appterm?: string | null;
  attachfilename?: string | null;
  benefit?: string | null;
  ccyd?: number | null;
  ccyh?: number | null;
  ccym?: string | null;
  deptnamejve?: string | null;
  depturl?: string | null;
  division?: string | null;
  duties?: string | null;
  enddate?: string | null;
  enqaddr?: string | null;
  enqtel?: string | null;
  entreq?: string | null;
  entrypay?: string | null;
  ernotes?: string | null;
  expfrom?: number | null;
  expto?: number | null;
  isapplyemail?: string | null;
  iscs?: string | null;
  isgf340?: string | null;
  isonlineform?: string | null;
  issubmitdocument?: string | null;
  jobid?: number | null;
  jobname?: string | null;
  jobnature?: string | null;
  minpayd?: number | null;
  minpayh?: number | null;
  minpaym?: number | null;
  newspaper?: string | null;
  onlineformurl?: string | null;
  pubdate?: string | null;
  submitdocumentlink?: string | null;
}

export interface RawCommonItem {
  vacancies?: RawVacancy[];
  timestamp?: string;
  language?: string;
}

export interface RawCsbDoc {
  common: RawCommonItem[];
}

export interface ParsedCsb {
  timestamp: string | null;
  language: string | null;
  vacancies: RawVacancy[];
}

/** 正規化後嘅職位空缺（中英雙語、時間為 epoch ms、純資料冇 locale 格式） */
export interface Vacancy {
  id: number;
  title: Bilingual;
  dept: Bilingual;
  division: Bilingual;
  category: Category;
  levels: EduLevel[];
  academicTc: string[];
  academicEn: string[];
  monthly: number | null;
  hourly: number | null;
  daily: number | null;
  payText: Bilingual;
  openEnded: boolean;
  /** 截止時間（epoch ms，香港時間解讀）；長期招聘為 null */
  endAt: number | null;
  /** 截止日期文字 "YYYY-MM-DD HH:mm"（長期招聘為空字串） */
  endLabel: string;
  pubDate: string;
  pubAt: number | null;
  term: Bilingual;
  entryReq: Bilingual;
  duties: Bilingual;
  appMethod: Bilingual;
  appNotes: Bilingual;
  benefit: Bilingual;
  gf340: boolean;
  onlineForm: boolean;
  onlineFormUrl: string;
  applyEmail: string;
  submitDoc: boolean;
  submitDocLink: string;
  deptUrl: string;
  enquiryTel: string;
  enquiryAddr: Bilingual;
  expFrom: number;
  newspaper: Bilingual;
  attachName: string | null;
}

export interface DeptCount {
  key: string;
  dept: Bilingual;
  count: number;
}

export interface PayBand {
  key: string;
  label: Bilingual;
  count: number;
  min: number;
  max: number | null;
}

export interface VacancyStats {
  total: number;
  civil: number;
  ncsc: number;
  other: number;
  urgent7d: number;
  openEnded: number;
  avgMonthly: number | null;
  medianMonthly: number | null;
  deptCount: number;
  monthlyCount: number;
  hourlyCount: number;
  byLevel: Record<EduLevel, number>;
  byDept: DeptCount[];
  monthlyBands: PayBand[];
  hourlyBands: PayBand[];
}

export type FeedSource = "live" | "unavailable";

export interface VacancyFeed {
  source: FeedSource;
  language: "tc+en";
  /** 官方 JSON 內 timestamp（香港時間 "YYYY-MM-DD HH:mm:ss"） */
  updatedAt: string | null;
  updatedAtMs: number | null;
  /** 伺服器抓取時間（epoch ms） */
  fetchedAtMs: number;
  count: number;
  stats: VacancyStats;
  vacancies: Vacancy[];
  error?: string;
}

export type PayMode = "monthly" | "hourly";
export type TrackerStatus = "plan" | "submitted" | "interview";
