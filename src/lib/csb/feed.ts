/**
 * 伺服器端抓取公務員事務局官方即時空缺 JSON（每小時更新、UTF-8 BOM）。
 * 成功 → source: "live"；超時／錯誤 → source: "unavailable"（唔會假裝 live）。
 */
import { buildFeed, buildUnavailableFeed, parseCsbJson } from "./parse";
import type { ParsedCsb, VacancyFeed } from "./types";

export const CSB_TC_URL = "https://www.csb.gov.hk/datagovhk/gov-vacancies/gov-job-vacancies-tc.json";
export const CSB_EN_URL = "https://www.csb.gov.hk/datagovhk/gov-vacancies/gov-job-vacancies-en.json";

/** 官方每小時更新，伺服器快取 5 分鐘（減輕上游負擔兼保持足夠新鮮） */
export const CACHE_TTL_MS = 5 * 60 * 1000;
const FAILURE_TTL_MS = 15 * 1000;
const UPSTREAM_TIMEOUT_MS = 12_000;

interface CacheEntry {
  at: number;
  feed: VacancyFeed;
}

let cache: CacheEntry | null = null;

async function fetchJsonText(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
      headers: {
        Accept: "application/json, text/plain, */*",
        "User-Agent": "GovJobPulseHK/1.0 (+https://govjobpulse-hk.vercel.app)",
      },
    });
    if (!res.ok) throw new Error(`公務員事務局回應 HTTP ${res.status}`);
    return await res.text();
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("公務員事務局資料逾時");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function getVacancyFeed(opts: { now?: number; force?: boolean } = {}): Promise<VacancyFeed> {
  const now = opts.now ?? Date.now();
  if (!opts.force && cache) {
    const ttl = cache.feed.source === "live" ? CACHE_TTL_MS : FAILURE_TTL_MS;
    if (now - cache.at < ttl) return cache.feed;
  }

  try {
    const [tcText, enText] = await Promise.all([
      fetchJsonText(CSB_TC_URL),
      fetchJsonText(CSB_EN_URL).catch(() => null),
    ]);
    const tc = parseCsbJson(tcText);
    if (tc.vacancies.length === 0) throw new Error("官方 JSON 暫時未有職位空缺");
    let en: ParsedCsb | null = null;
    if (enText) {
      try {
        en = parseCsbJson(enText);
      } catch {
        en = null;
      }
    }
    const feed = buildFeed(tc, en, now);
    cache = { at: now, feed };
    return feed;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const feed = buildUnavailableFeed(now, message);
    cache = { at: now, feed };
    return feed;
  }
}

export function clearFeedCache(): void {
  cache = null;
}
