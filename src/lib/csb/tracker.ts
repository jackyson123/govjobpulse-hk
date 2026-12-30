/**
 * 本機申請追蹤板（localStorage）。純資料操作，方便單元測試。
 */
import type { TrackerStatus } from "./types";

export interface TrackerEntry {
  status: TrackerStatus;
  savedAt: number;
  updatedAt: number;
}

export type TrackerMap = Record<string, TrackerEntry>;

export const TRACKER_KEY = "govjobpulse-hk:tracker:v1";
export const LANG_KEY = "govjobpulse-hk:lang:v1";
export const TRACKER_STATUSES: TrackerStatus[] = ["plan", "submitted", "interview"];

function isStatus(value: unknown): value is TrackerStatus {
  return value === "plan" || value === "submitted" || value === "interview";
}

/** 安全解析 localStorage 字串（壞資料／舊格式 → 空追蹤板） */
export function parseTracker(raw: string | null | undefined): TrackerMap {
  if (!raw) return {};
  try {
    const obj = JSON.parse(raw) as unknown;
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return {};
    const out: TrackerMap = {};
    for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
      if (!/^\d+$/.test(key)) continue;
      if (!val || typeof val !== "object") continue;
      const entry = val as Record<string, unknown>;
      if (!isStatus(entry.status)) continue;
      const savedAt = Number(entry.savedAt);
      const updatedAt = Number(entry.updatedAt);
      out[key] = {
        status: entry.status,
        savedAt: Number.isFinite(savedAt) ? savedAt : 0,
        updatedAt: Number.isFinite(updatedAt) ? updatedAt : 0,
      };
    }
    return out;
  } catch {
    return {};
  }
}

export function serializeTracker(map: TrackerMap): string {
  return JSON.stringify(map);
}

export function addTracked(map: TrackerMap, id: number, nowMs: number, status: TrackerStatus = "plan"): TrackerMap {
  const key = String(id);
  if (map[key]) return map;
  return { ...map, [key]: { status, savedAt: nowMs, updatedAt: nowMs } };
}

export function setTrackedStatus(
  map: TrackerMap,
  id: number,
  status: TrackerStatus,
  nowMs: number,
): TrackerMap {
  const key = String(id);
  if (!map[key]) return addTracked(map, id, nowMs, status);
  if (map[key].status === status) return map;
  return { ...map, [key]: { ...map[key], status, updatedAt: nowMs } };
}

export function removeTracked(map: TrackerMap, id: number): TrackerMap {
  const key = String(id);
  if (!map[key]) return map;
  const next = { ...map };
  delete next[key];
  return next;
}

export function countByStatus(map: TrackerMap): Record<TrackerStatus, number> {
  const counts: Record<TrackerStatus, number> = { plan: 0, submitted: 0, interview: 0 };
  for (const entry of Object.values(map)) counts[entry.status] += 1;
  return counts;
}
