"use client";

import { AlertTriangle, Briefcase, Building2, Coins } from "lucide-react";
import { formatHKD, formatInt } from "@/lib/csb/format";
import { fill, type UiDict } from "@/lib/csb/i18n";
import type { VacancyStats } from "@/lib/csb/types";

interface StatStripProps {
  stats: VacancyStats;
  urgentCount: number;
  urgentOnly: boolean;
  onToggleUrgent: () => void;
  t: UiDict;
}

export default function StatStrip({ stats, urgentCount, urgentOnly, onToggleUrgent, t }: StatStripProps) {
  return (
    <section data-testid="stat-strip" className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
      <div data-testid="stat-total" className="gj-card p-3 sm:p-4">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-royal-50 text-royal-600">
            <Briefcase className="h-4 w-4" aria-hidden="true" />
          </span>
          <p className="text-[11px] font-semibold text-ink-500 sm:text-xs">{t.statTotal}</p>
        </div>
        <p className="mt-2 text-2xl font-extrabold tabular-nums leading-none text-ink-900 sm:text-3xl">
          {formatInt(stats.total)}
        </p>
        <p className="mt-1.5 text-[10px] leading-snug text-ink-500 sm:text-[11px]">
          {fill(t.statTotalSub, { civil: stats.civil, ncsc: stats.ncsc, other: stats.other })}
        </p>
      </div>

      <button
        type="button"
        data-testid="stat-urgent"
        aria-pressed={urgentOnly}
        onClick={onToggleUrgent}
        className={`gj-card p-3 text-left transition active:scale-[0.98] sm:p-4 ${
          urgentOnly ? "border-gold-400 bg-gold-50/80 ring-1 ring-gold-300" : "hover:border-gold-300"
        }`}
      >
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gold-100 text-gold-700">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </span>
          <p className="text-[11px] font-semibold text-ink-500 sm:text-xs">{t.statUrgent}</p>
        </div>
        <p className="mt-2 text-2xl font-extrabold tabular-nums leading-none text-gold-700 sm:text-3xl">
          {formatInt(urgentCount)}
        </p>
        <p className="mt-1.5 text-[10px] leading-snug text-ink-500 sm:text-[11px]">
          {urgentOnly ? t.statUrgentSub : t.statUrgentSubOff}
        </p>
      </button>

      <div data-testid="stat-avg" className="gj-card p-3 sm:p-4">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
            <Coins className="h-4 w-4" aria-hidden="true" />
          </span>
          <p className="text-[11px] font-semibold text-ink-500 sm:text-xs">{t.statAvg}</p>
        </div>
        <p className="mt-2 text-2xl font-extrabold tabular-nums leading-none text-ink-900 sm:text-3xl">
          {stats.avgMonthly !== null ? formatHKD(stats.avgMonthly) : "—"}
        </p>
        <p className="mt-1.5 text-[10px] leading-snug text-ink-500 sm:text-[11px]">
          {fill(t.statAvgSub, { count: stats.monthlyCount })}
        </p>
      </div>

      <div data-testid="stat-depts" className="gj-card p-3 sm:p-4">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-slate-100 text-ink-600">
            <Building2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <p className="text-[11px] font-semibold text-ink-500 sm:text-xs">{t.statDept}</p>
        </div>
        <p className="mt-2 text-2xl font-extrabold tabular-nums leading-none text-ink-900 sm:text-3xl">
          {formatInt(stats.deptCount)}
        </p>
        <p className="mt-1.5 text-[10px] leading-snug text-ink-500 sm:text-[11px]">{t.statDeptSub}</p>
      </div>
    </section>
  );
}
