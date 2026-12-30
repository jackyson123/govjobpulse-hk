import { NextResponse } from "next/server";
import { getVacancyFeed } from "@/lib/csb/feed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const preferredRegion = "hkg1";
export const maxDuration = 30;

/**
 * GET /api/vacancies
 * 即時抓取公務員事務局官方繁中＋英文職位空缺 JSON（UTF-8 BOM），合併成雙語 feed。
 * 成功：200 { source: "live", updatedAt, fetchedAtMs, count, stats, vacancies[] }
 * 上游失敗：503 { source: "unavailable", error, ... }（清楚標示，唔會假裝 live）
 */
export async function GET() {
  const feed = await getVacancyFeed();
  const live = feed.source === "live";
  return NextResponse.json(feed, {
    status: live ? 200 : 503,
    headers: {
      "Cache-Control": live
        ? "public, s-maxage=300, stale-while-revalidate=600"
        : "no-store",
    },
  });
}
