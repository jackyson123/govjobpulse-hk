/**
 * G.F. 340 申請指南：證明文件清單（按職位實際申請方式產生）。
 */
import type { Lang, Vacancy } from "./types";

export const CSB_HOME_URL = "https://www.csb.gov.hk";
export const GF340_GUIDE_URL: Record<Lang, string> = {
  tc: "https://www.csb.gov.hk/tc_chi/recruit/application/330.html",
  en: "https://www.csb.gov.hk/english/recruit/application/330.html",
};

/** 按職位欄位產生證明文件清單（純函數） */
export function buildDocChecklist(v: Vacancy, lang: Lang): string[] {
  const tc = lang === "tc";
  const items: string[] = [];

  if (v.gf340) {
    items.push(
      tc
        ? "透過公務員事務局「G.F. 340 網上申請系統」遞交申請（https://www.csb.gov.hk）"
        : "Submit via the Civil Service Bureau G.F. 340 On-line Application System (https://www.csb.gov.hk)",
    );
  } else if (v.onlineForm) {
    items.push(
      tc
        ? `透過招聘部門網上系統遞交申請${v.onlineFormUrl ? `：${v.onlineFormUrl}` : ""}`
        : `Apply via the recruiting department's online system${v.onlineFormUrl ? `: ${v.onlineFormUrl}` : ""}`,
    );
  } else {
    items.push(tc ? "按招聘廣告指定嘅方式遞交申請表格" : "Submit the application form as specified in the recruitment advertisement");
  }

  const needsAcademic = v.levels.some((l) => l !== "other");
  if (needsAcademic) {
    items.push(
      tc
        ? "學歷證書及修業成績表副本（如職位要求）"
        : "Copies of academic certificates and transcripts (if required)",
    );
  }
  if (v.expFrom > 0) {
    items.push(
      tc
        ? `相關工作經驗證明文件副本（職位要求約 ${v.expFrom} 年經驗）`
        : `Proof of relevant working experience (about ${v.expFrom} year(s) required)`,
    );
  } else {
    items.push(tc ? "相關工作經驗證明文件副本（如有）" : "Proof of relevant working experience (if any)");
  }
  if (v.applyEmail) {
    items.push(tc ? `申請電郵：${v.applyEmail}` : `Application e-mail: ${v.applyEmail}`);
  }
  if (v.submitDoc && v.submitDocLink) {
    items.push(
      tc ? `證明文件遞交途徑：${v.submitDocLink}` : `Submission channel for supporting documents: ${v.submitDocLink}`,
    );
  }
  items.push(
    tc
      ? "喺申請表及證明文件副本註明申請職位名稱同網上申請編號"
      : "Quote the post title and online application number on the form and supporting documents",
  );
  if (v.gf340 || v.onlineForm) {
    items.push(
      tc
        ? "保留網上申請編號及確認電郵，日後查詢／更改資料要用"
        : "Keep the online application number and acknowledgement e-mail for future enquiries/amendments",
    );
  }
  return items;
}
