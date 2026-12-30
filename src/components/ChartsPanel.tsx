"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatInt } from "@/lib/csb/format";
import { fill, pick, type UiDict } from "@/lib/csb/i18n";
import type { Lang, PayMode, VacancyStats } from "@/lib/csb/types";

interface ChartsPanelProps {
  stats: VacancyStats;
  lang: Lang;
  payMode: PayMode;
  t: UiDict;
}

const SHORT_BAND: Record<string, string> = {
  m1: "<20k",
  m2: "20–30k",
  m3: "30–45k",
  m4: "45–70k",
  m5: "70–100k",
  m6: "100k+",
  h1: "<80",
  h2: "80–150",
  h3: "150–300",
  h4: "300+",
};

function shortDept(name: string, lang: Lang): string {
  const max = lang === "tc" ? 10 : 21;
  if (name.length <= max) return name;
  return `${name.slice(0, max - 1).trimEnd()}…`;
}

function fullLabel(label: unknown, payload: ReadonlyArray<{ payload?: unknown }>): string {
  const item = payload && payload.length > 0 ? payload[0]?.payload : undefined;
  if (item && typeof item === "object" && "full" in item) {
    const full = (item as { full?: unknown }).full;
    if (typeof full === "string" && full) return full;
  }
  return String(label ?? "");
}

const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: "1px solid #e2e8f0",
  fontSize: 12,
  boxShadow: "0 12px 28px -18px rgba(30,27,75,0.35)",
};

export default function ChartsPanel({ stats, lang, payMode, t }: ChartsPanelProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const deptData = useMemo(
    () =>
      stats.byDept.slice(0, 10).map((d) => ({
        name: shortDept(pick(d.dept, lang), lang),
        full: pick(d.dept, lang),
        count: d.count,
      })),
    [stats.byDept, lang],
  );

  const bands = payMode === "monthly" ? stats.monthlyBands : stats.hourlyBands;
  const payData = useMemo(
    () =>
      bands.map((b) => ({
        key: b.key,
        short: SHORT_BAND[b.key] ?? b.key,
        full: pick(b.label, lang),
        count: b.count,
      })),
    [bands, lang],
  );

  const paySub =
    payMode === "monthly"
      ? fill(t.chartsPaySubMonthly, { count: stats.monthlyCount })
      : fill(t.chartsPaySubHourly, { count: stats.hourlyCount });

  return (
    <div className="space-y-4">
      <section data-testid="dept-chart" className="gj-card min-w-0 p-3 sm:p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-[13px] font-extrabold text-ink-800 sm:text-sm">{t.chartsDeptTitle}</h3>
          <span className="shrink-0 text-[10px] text-ink-400">{t.chartsDeptSub}</span>
        </div>
        <div className="mt-2 h-[310px] w-full min-w-0">
          {mounted && deptData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={deptData}
                layout="vertical"
                margin={{ top: 2, right: 22, left: 2, bottom: 0 }}
                barCategoryGap={5}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: "#64748b" }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={104}
                  interval={0}
                  tick={{ fontSize: 10, fill: "#334155" }}
                />
                <Tooltip
                  labelFormatter={fullLabel}
                  formatter={(value) => [formatInt(Number(value)), t.chartsUnit]}
                  contentStyle={TOOLTIP_STYLE}
                  cursor={{ fill: "rgba(79,70,229,0.06)" }}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} fill="#6366f1" animationDuration={500} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full animate-pulse rounded-xl bg-slate-100" />
          )}
        </div>
      </section>

      <section data-testid="pay-chart" className="gj-card min-w-0 p-3 sm:p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-[13px] font-extrabold text-ink-800 sm:text-sm">{t.chartsPayTitle}</h3>
          <span className="shrink-0 text-[10px] text-ink-400">{paySub}</span>
        </div>
        <div className="mt-2 h-[230px] w-full min-w-0">
          {mounted && payData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={payData} margin={{ top: 4, right: 6, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="short" interval={0} tick={{ fontSize: 10, fill: "#334155" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#64748b" }} />
                <Tooltip
                  labelFormatter={fullLabel}
                  formatter={(value) => [formatInt(Number(value)), t.chartsUnit]}
                  contentStyle={TOOLTIP_STYLE}
                  cursor={{ fill: "rgba(79,70,229,0.06)" }}
                />
                <Bar
                  dataKey="count"
                  radius={[6, 6, 0, 0]}
                  fill="#6366f1"
                  animationDuration={500}
                >
                  {payData.map((entry, i) => (
                    <Cell
                      key={entry.key}
                      fill={payMode === "hourly" ? (i === payData.length - 1 ? "#d97706" : "#f59e0b") : i === payData.length - 1 ? "#d97706" : "#6366f1"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full animate-pulse rounded-xl bg-slate-100" />
          )}
        </div>
      </section>
    </div>
  );
}
