/**
 * 純文字／數字格式（固定格式，唔用 toLocaleString，避免 Vercel SSR hydration mismatch）。
 */
import { DAY_MS, URGENT_WINDOW_MS } from "./stats";
import type { Lang, Vacancy } from "./types";

/** 1234567 → "1,234,567" */
export function formatInt(value: number): string {
  const sign = value < 0 ? "-" : "";
  const digits = String(Math.trunc(Math.abs(value)));
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** 月薪／時薪金額 → "HK$35,780"（有小數先顯示小數，最多 2 位） */
export function formatHKD(value: number): string {
  if (Number.isInteger(value)) return `HK$${formatInt(value)}`;
  const fixed = value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  const [whole, frac] = fixed.split(".");
  return `HK$${formatInt(Number(whole))}${frac ? `.${frac}` : ""}`;
}

/** epoch ms → 香港時間 "HH:mm HKT" */
export function formatHktClock(ms: number): string {
  const d = new Date(ms + 8 * 3_600_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} HKT`;
}

/** epoch ms → 香港時間 "YYYY-MM-DD HH:mm HKT" */
export function formatHktDateTime(ms: number): string {
  const d = new Date(ms + 8 * 3_600_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} HKT`;
}

export interface CountdownInfo {
  /** open = 長期招聘；expired = 已截止；active = 有截止日期；pending = 未 mount（SSR 首屏） */
  state: "open" | "expired" | "active" | "pending";
  urgent: boolean;
  days: number;
  hours: number;
}

/** 截止倒數（純函數，nowMs = null 時回 pending，保證 SSR/CSR 首屏一致） */
export function getCountdown(v: Vacancy, nowMs: number | null): CountdownInfo {
  if (v.openEnded || v.endAt === null) {
    return { state: "open", urgent: false, days: 0, hours: 0 };
  }
  if (nowMs === null) {
    return { state: "pending", urgent: false, days: 0, hours: 0 };
  }
  const rem = v.endAt - nowMs;
  if (rem <= 0) return { state: "expired", urgent: false, days: 0, hours: 0 };
  const days = Math.ceil(rem / DAY_MS);
  const hours = Math.ceil(rem / 3_600_000);
  return { state: "active", urgent: rem <= URGENT_WINDOW_MS, days, hours };
}

/** 倒數文字（只喺 client mount 後先叫，nowMs 已經有值） */
export function countdownText(info: CountdownInfo, lang: Lang): string {
  if (info.state === "open") return lang === "tc" ? "長期招聘" : "Open-ended";
  if (info.state === "expired") return lang === "tc" ? "已截止" : "Closed";
  if (info.state === "pending") return "—";
  if (info.days <= 1) {
    return lang === "tc" ? `剩 ${Math.max(1, info.hours)} 小時` : `${Math.max(1, info.hours)} h left`;
  }
  return lang === "tc" ? `剩 ${info.days} 日` : `${info.days} d left`;
}

/** 金額顯示：月薪 "HK$35,780/月"，時薪 "HK$468/時"，日薪 "HK$1,000/日" */
export function salaryParts(v: Vacancy, lang: Lang): string[] {
  const out: string[] = [];
  const m = lang === "tc" ? "月" : "mo";
  const h = lang === "tc" ? "時" : "hr";
  const d = lang === "tc" ? "日" : "day";
  if (v.monthly !== null) out.push(`${formatHKD(v.monthly)}/${m}`);
  if (v.hourly !== null) out.push(`${formatHKD(v.hourly)}/${h}`);
  if (v.daily !== null) out.push(`${formatHKD(v.daily)}/${d}`);
  return out;
}
