"use client";

import { RotateCcw, Search, Sparkles, X } from "lucide-react";
import { EDU_LABEL, CATEGORY_LABEL, pick, type UiDict } from "@/lib/csb/i18n";
import { EDU_LEVEL_ORDER } from "@/lib/csb/parse";
import type { FilterState, SortKey } from "@/lib/csb/filter";
import type { Category, EduLevel, Lang, VacancyStats } from "@/lib/csb/types";

interface FilterBarProps {
  t: UiDict;
  lang: Lang;
  filters: FilterState;
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  stats: VacancyStats;
  highlight: boolean;
  onHighlight: (value: boolean) => void;
  trackedCount: number;
}

function Switch({
  testId,
  checked,
  onChange,
  label,
}: {
  testId: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      data-testid={testId}
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] font-semibold transition active:scale-95 sm:text-xs ${
        checked
          ? "border-royal-300 bg-white text-royal-700 shadow-chip"
          : "border-slate-200 bg-white/70 text-ink-500 hover:border-royal-200"
      }`}
    >
      <span
        className={`relative inline-flex h-3.5 w-6 shrink-0 items-center rounded-full transition-colors ${
          checked ? "bg-royal-600" : "bg-slate-300"
        }`}
        aria-hidden="true"
      >
        <span
          className={`absolute h-2.5 w-2.5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-[13px]" : "translate-x-[2px]"
          }`}
        />
      </span>
      {label}
    </button>
  );
}

const CATEGORIES: ("all" | Category)[] = ["all", "civil", "ncsc", "other"];

export default function FilterBar({
  t,
  lang,
  filters,
  onChange,
  onReset,
  stats,
  highlight,
  onHighlight,
  trackedCount,
}: FilterBarProps) {
  const catCount = (c: "all" | Category) =>
    c === "all" ? stats.total : c === "civil" ? stats.civil : c === "ncsc" ? stats.ncsc : stats.other;

  const eduOptions: ("all" | EduLevel)[] = ["all", ...EDU_LEVEL_ORDER];
  const eduCount = (e: "all" | EduLevel) => (e === "all" ? stats.total : stats.byLevel[e] ?? 0);

  const pill = (active: boolean) =>
    `inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition active:scale-95 sm:px-3 sm:text-xs ${
      active
        ? "border-royal-600 bg-royal-600 text-white shadow-chip"
        : "border-slate-200 bg-white text-ink-600 hover:border-royal-300 hover:text-royal-700"
    }`;

  const sortOptions: { key: SortKey; label: string }[] = [
    { key: "deadline", label: t.sortDeadline },
    { key: "salaryDesc", label: t.sortSalaryDesc },
    { key: "salaryAsc", label: t.sortSalaryAsc },
    { key: "newest", label: t.sortNewest },
  ];

  return (
    <section className="gj-card space-y-3 p-3 sm:p-4" data-testid="filter-bar">
      {/* Row 1: search + department + sort */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
            aria-hidden="true"
          />
          <input
            data-testid="search-input"
            type="search"
            value={filters.query}
            onChange={(e) => onChange({ query: e.target.value })}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-9 text-sm text-ink-800 placeholder:text-ink-400 focus:border-royal-400 focus:outline-none"
          />
          {filters.query.length > 0 && (
            <button
              type="button"
              data-testid="search-clear"
              onClick={() => onChange({ query: "" })}
              aria-label={t.clearSearch}
              className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-ink-400 transition hover:bg-slate-100 hover:text-ink-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="sm:col-span-3">
          <select
            data-testid="dept-select"
            aria-label={t.deptLabel}
            value={filters.dept}
            onChange={(e) => onChange({ dept: e.target.value })}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-ink-700 focus:border-royal-400 focus:outline-none sm:text-sm"
          >
            <option value="all">{t.deptAll}</option>
            {stats.byDept.map((d) => (
              <option key={d.key} value={d.key}>
                {pick(d.dept, lang)} ({d.count})
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            data-testid="sort-select"
            aria-label={t.sortLabel}
            value={filters.sort}
            onChange={(e) => onChange({ sort: e.target.value as SortKey })}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-ink-700 focus:border-royal-400 focus:outline-none sm:text-sm"
          >
            {sortOptions.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Row 2: category pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 hidden text-[10px] font-bold uppercase tracking-wider text-ink-400 sm:inline">
          {t.categoryLabel}
        </span>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            data-testid={`cat-${c}`}
            aria-pressed={filters.category === c}
            onClick={() => onChange({ category: c })}
            className={pill(filters.category === c)}
          >
            {c === "all" ? t.all : pick(CATEGORY_LABEL[c], lang)}
            <span
              className={`rounded-full px-1.5 text-[10px] font-bold tabular-nums ${
                filters.category === c ? "bg-white/20 text-white" : "bg-slate-100 text-ink-500"
              }`}
            >
              {catCount(c)}
            </span>
          </button>
        ))}
      </div>

      {/* Row 3: education pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 hidden text-[10px] font-bold uppercase tracking-wider text-ink-400 sm:inline">
          {t.eduLabel}
        </span>
        {eduOptions.map((e) => (
          <button
            key={e}
            type="button"
            data-testid={`edu-${e}`}
            aria-pressed={filters.education === e}
            onClick={() => onChange({ education: e })}
            className={pill(filters.education === e)}
          >
            {e === "all" ? t.eduAll : pick(EDU_LABEL[e], lang)}
            <span
              className={`rounded-full px-1.5 text-[10px] font-bold tabular-nums ${
                filters.education === e ? "bg-white/20 text-white" : "bg-slate-100 text-ink-500"
              }`}
            >
              {eduCount(e)}
            </span>
          </button>
        ))}
      </div>

      {/* Row 4: salary spotlight */}
      <div
        data-testid="salary-spotlight"
        className="rounded-2xl border border-gold-200 bg-gradient-to-r from-gold-50 via-white to-royal-50 p-2.5 sm:p-3"
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-ink-800 sm:text-sm">
            <Sparkles className="h-4 w-4 text-gold-500" aria-hidden="true" />
            {t.spotlightTitle}
          </span>
          <span className="hidden text-[11px] text-ink-500 md:inline">{t.spotlightHint}</span>

          <div className="ml-auto inline-flex rounded-full border border-slate-200 bg-white p-0.5 shadow-chip">
            <button
              type="button"
              data-testid="pay-monthly"
              aria-pressed={filters.payMode === "monthly"}
              onClick={() => onChange({ payMode: "monthly" })}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition sm:text-xs ${
                filters.payMode === "monthly" ? "bg-royal-600 text-white" : "text-ink-600 hover:text-royal-700"
              }`}
            >
              {t.monthly}
            </button>
            <button
              type="button"
              data-testid="pay-hourly"
              aria-pressed={filters.payMode === "hourly"}
              onClick={() => onChange({ payMode: "hourly" })}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition sm:text-xs ${
                filters.payMode === "hourly" ? "bg-gold-500 text-white" : "text-ink-600 hover:text-gold-700"
              }`}
            >
              {t.hourly}
            </button>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Switch
            testId="urgent-highlight-toggle"
            checked={highlight}
            onChange={onHighlight}
            label={t.urgentHighlight}
          />
          <Switch
            testId="urgent-only-toggle"
            checked={filters.urgentOnly}
            onChange={(v) => onChange({ urgentOnly: v })}
            label={t.urgentOnly}
          />
          <Switch
            testId="tracked-only-toggle"
            checked={filters.trackedOnly}
            onChange={(v) => onChange({ trackedOnly: v })}
            label={`${t.trackedOnly} (${trackedCount})`}
          />
          <button
            type="button"
            data-testid="reset-filters"
            onClick={onReset}
            className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-royal-600 underline-offset-2 hover:underline sm:text-xs"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            {t.reset}
          </button>
        </div>
      </div>
    </section>
  );
}
