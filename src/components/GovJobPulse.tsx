"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { AlertTriangle } from "lucide-react";
import FilterBar from "./FilterBar";
import Footer from "./Footer";
import Header from "./Header";
import StatStrip from "./StatStrip";
import TrackerPanel from "./TrackerPanel";
import VacancyCard from "./VacancyCard";
import { DEFAULT_FILTERS, filterVacancies, type FilterState } from "@/lib/csb/filter";
import { formatHktDateTime } from "@/lib/csb/format";
import { UI } from "@/lib/csb/i18n";
import { isUrgent } from "@/lib/csb/stats";
import {
  LANG_KEY,
  TRACKER_KEY,
  addTracked,
  parseTracker,
  removeTracked,
  serializeTracker,
  setTrackedStatus,
  type TrackerMap,
} from "@/lib/csb/tracker";
import type { Lang, TrackerStatus, VacancyFeed } from "@/lib/csb/types";

// Recharts 較大：lazy load，唔阻住手機首屏（First Load JS 細 ~100 kB）
const ChartsPanel = dynamic(() => import("./ChartsPanel"), {
  ssr: false,
  loading: () => (
    <div className="space-y-4" data-testid="charts-loading">
      <div className="gj-card h-[366px] animate-pulse bg-slate-100/70" />
      <div className="gj-card h-[286px] animate-pulse bg-slate-100/70" />
    </div>
  ),
});

interface GovJobPulseProps {
  initialFeed: VacancyFeed;
}

export default function GovJobPulse({ initialFeed }: GovJobPulseProps) {
  const [feed, setFeed] = useState<VacancyFeed>(initialFeed);
  const [lang, setLang] = useState<Lang>("tc");
  const [filters, setFilters] = useState<FilterState>({ ...DEFAULT_FILTERS });
  const [highlight, setHighlight] = useState(true);
  const [now, setNow] = useState<number | null>(null);
  const [tracker, setTracker] = useState<TrackerMap>({});
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [ready, setReady] = useState(false);

  // mount 後先讀 localStorage / 設定計時器（SSR 首屏 = now null，保證 hydration 一致）
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    try {
      const storedLang = window.localStorage.getItem(LANG_KEY);
      if (storedLang === "tc" || storedLang === "en") setLang(storedLang);
      setTracker(parseTracker(window.localStorage.getItem(TRACKER_KEY)));
    } catch {
      // localStorage 唔可用時照用預設
    }
    setReady(true);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(TRACKER_KEY, serializeTracker(tracker));
    } catch {
      // ignore
    }
  }, [tracker, ready]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
    document.documentElement.lang = lang === "tc" ? "zh-HK" : "en";
  }, [lang, ready]);

  const t = UI[lang];
  const live = feed.source === "live";
  const effectiveNow = now ?? feed.fetchedAtMs;

  const urgentCount = useMemo(
    () => feed.vacancies.filter((v) => isUrgent(v, effectiveNow)).length,
    [feed.vacancies, effectiveNow],
  );

  const filtered = useMemo(
    () => filterVacancies(feed.vacancies, filters, effectiveNow, tracker),
    [feed.vacancies, filters, effectiveNow, tracker],
  );

  const trackedCount = Object.keys(tracker).length;

  const updateFilters = useCallback((patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters({ ...DEFAULT_FILTERS });
  }, []);

  const toggleTrack = useCallback((id: number) => {
    setTracker((prev) => (prev[String(id)] ? removeTracked(prev, id) : addTracked(prev, id, Date.now())));
  }, []);

  const changeStatus = useCallback((id: number, status: TrackerStatus) => {
    setTracker((prev) => setTrackedStatus(prev, id, status, Date.now()));
  }, []);

  const removeTracker = useCallback((id: number) => {
    setTracker((prev) => removeTracked(prev, id));
  }, []);

  const clearTracker = useCallback(() => {
    setTracker({});
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/vacancies", { cache: "no-store" });
      const data = (await res.json()) as VacancyFeed;
      if (data && Array.isArray(data.vacancies)) {
        setFeed(data);
        setNow(Date.now());
      }
    } catch {
      // 網絡失敗：保留現有 feed，唔會扮更新成功
    } finally {
      setRefreshing(false);
    }
  }, []);

  const sourceLine = live
    ? lang === "tc"
      ? "資料來源：公務員事務局官方即時空缺"
      : "Source: Civil Service Bureau live vacancies"
    : t.unavailableBadge;

  return (
    <div className="app-bg min-h-screen">
      <Header
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === "tc" ? "en" : "tc"))}
        mode={feed.source}
        refreshing={refreshing}
        onRefresh={refresh}
        t={t}
      />

      <main className="mx-auto w-full max-w-[1400px] px-4 pb-8 pt-3 sm:px-6 lg:px-8">
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-500">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`inline-flex h-2 w-2 rounded-full ${live ? "bg-emerald-500" : "bg-rose-500"}`}
              aria-hidden="true"
            />
            <span data-testid="source-line" className="font-semibold text-ink-600">
              {sourceLine}
            </span>
          </span>
          {feed.updatedAtMs !== null && (
            <span data-testid="updated-at">
              {t.updatedPrefix} {formatHktDateTime(feed.updatedAtMs)}
            </span>
          )}
          <span className="tabular-nums">
            {feed.count} {t.showingSuffix}
          </span>
        </div>

        <StatStrip
          stats={feed.stats}
          urgentCount={urgentCount}
          urgentOnly={filters.urgentOnly}
          onToggleUrgent={() => updateFilters({ urgentOnly: !filters.urgentOnly })}
          t={t}
        />

        {!live && (
          <div
            role="alert"
            data-testid="unavailable-banner"
            className="mt-4 flex flex-col gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
          >
            <p className="flex items-center gap-2 font-bold">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              {t.unavailableTitle}
            </p>
            <p className="text-[13px] leading-relaxed">{t.unavailableBody}</p>
            {feed.error && (
              <p className="text-[11px] text-rose-500">
                {lang === "tc" ? "技術訊息" : "Technical detail"}: {feed.error}
              </p>
            )}
            <button
              type="button"
              data-testid="retry-button"
              onClick={refresh}
              disabled={refreshing}
              className="self-start rounded-full bg-rose-600 px-3 py-1.5 text-xs font-bold text-white transition active:scale-95 hover:bg-rose-700 disabled:opacity-60"
            >
              {t.retry}
            </button>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
          <section className="min-w-0 space-y-3 lg:col-span-8">
            <FilterBar
              t={t}
              lang={lang}
              filters={filters}
              onChange={updateFilters}
              onReset={resetFilters}
              stats={feed.stats}
              highlight={highlight}
              onHighlight={setHighlight}
              trackedCount={trackedCount}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <p data-testid="result-count" className="text-[13px] font-semibold text-ink-700">
                {t.showingPrefix}{" "}
                <span className="font-extrabold tabular-nums text-royal-700">{filtered.length}</span> /{" "}
                <span className="tabular-nums">{feed.count}</span> {t.showingSuffix}
              </p>
              <span className="text-[11px] text-ink-400">{t.listTitle}</span>
            </div>

            {filtered.length === 0 ? (
              <div
                data-testid="empty-state"
                className="gj-card flex flex-col items-center gap-2 px-6 py-12 text-center"
              >
                <AlertTriangle className="h-7 w-7 text-ink-300" aria-hidden="true" />
                <p className="text-sm font-bold text-ink-700">
                  {filters.trackedOnly && trackedCount === 0 ? t.noTracked : t.noResults}
                </p>
                <p className="text-xs text-ink-500">{t.noResultsHint}</p>
                <button
                  type="button"
                  data-testid="empty-reset"
                  onClick={resetFilters}
                  className="mt-1 rounded-full bg-royal-600 px-4 py-1.5 text-xs font-bold text-white transition active:scale-95 hover:bg-royal-700"
                >
                  {t.reset}
                </button>
              </div>
            ) : (
              <div
                data-testid="vacancy-list"
                data-urgent-highlight={highlight ? "on" : "off"}
                className="space-y-3"
              >
                {filtered.map((v, i) => (
                  <VacancyCard
                    key={v.id}
                    v={v}
                    lang={lang}
                    t={t}
                    now={now}
                    index={i}
                    expanded={expandedId === v.id}
                    onToggleExpand={() => setExpandedId((prev) => (prev === v.id ? null : v.id))}
                    tracked={Boolean(tracker[String(v.id)])}
                    status={tracker[String(v.id)]?.status}
                    onToggleTrack={() => toggleTrack(v.id)}
                    onChangeStatus={(status) => changeStatus(v.id, status)}
                  />
                ))}
              </div>
            )}
          </section>

          <aside className="min-w-0 space-y-4 lg:col-span-4">
            <TrackerPanel
              t={t}
              lang={lang}
              tracker={tracker}
              vacancies={feed.vacancies}
              now={now}
              trackedOnly={filters.trackedOnly}
              onToggleTrackedOnly={() => updateFilters({ trackedOnly: !filters.trackedOnly })}
              onChangeStatus={changeStatus}
              onRemove={removeTracker}
              onClearAll={clearTracker}
            />
            <ChartsPanel stats={feed.stats} lang={lang} payMode={filters.payMode} t={t} />
          </aside>
        </div>
      </main>

      <Footer t={t} lang={lang} />
    </div>
  );
}
