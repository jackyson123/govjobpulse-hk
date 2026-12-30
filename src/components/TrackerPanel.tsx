"use client";

import { Bookmark, CheckCircle2, ClipboardList, Trash2, X } from "lucide-react";
import { countdownText, getCountdown } from "@/lib/csb/format";
import { STATUS_LABEL, pick, type UiDict } from "@/lib/csb/i18n";
import { TRACKER_STATUSES, countByStatus, type TrackerMap } from "@/lib/csb/tracker";
import type { Lang, TrackerStatus, Vacancy } from "@/lib/csb/types";

interface TrackerPanelProps {
  t: UiDict;
  lang: Lang;
  tracker: TrackerMap;
  vacancies: Vacancy[];
  now: number | null;
  trackedOnly: boolean;
  onToggleTrackedOnly: () => void;
  onChangeStatus: (id: number, status: TrackerStatus) => void;
  onRemove: (id: number) => void;
  onClearAll: () => void;
}

export default function TrackerPanel({
  t,
  lang,
  tracker,
  vacancies,
  now,
  trackedOnly,
  onToggleTrackedOnly,
  onChangeStatus,
  onRemove,
  onClearAll,
}: TrackerPanelProps) {
  const counts = countByStatus(tracker);
  const byId = new Map(vacancies.map((v) => [String(v.id), v]));
  const items = Object.entries(tracker)
    .map(([id, entry]) => ({ id, entry, vacancy: byId.get(id) }))
    .sort((a, b) => b.entry.updatedAt - a.entry.updatedAt);

  return (
    <section data-testid="tracker-panel" className="gj-card min-w-0 p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-[13px] font-extrabold text-ink-800 sm:text-sm">
          <ClipboardList className="h-4 w-4 text-royal-600" aria-hidden="true" />
          {t.trackerTitle}
        </h3>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-ink-500">
          {t.trackerSavedNote}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
        {TRACKER_STATUSES.map((s) => (
          <span
            key={s}
            data-testid={`tracker-count-${s}`}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-ink-600"
          >
            {pick(STATUS_LABEL[s], lang)}
            <span className="tabular-nums font-extrabold text-royal-700">{counts[s]}</span>
          </span>
        ))}
        <button
          type="button"
          data-testid="tracker-filter-btn"
          aria-pressed={trackedOnly}
          onClick={onToggleTrackedOnly}
          className={`ml-auto rounded-full border px-2 py-0.5 text-[11px] font-bold transition active:scale-95 ${
            trackedOnly
              ? "border-royal-600 bg-royal-600 text-white"
              : "border-slate-200 bg-white text-ink-600 hover:border-royal-300 hover:text-royal-700"
          }`}
        >
          {t.trackedOnly} ({items.length})
        </button>
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-ink-500">{t.trackerHint}</p>

      {items.length === 0 ? (
        <p
          data-testid="tracker-empty"
          className="mt-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-3 py-3 text-center text-xs text-ink-500"
        >
          <Bookmark className="mx-auto mb-1 h-4 w-4 text-ink-300" aria-hidden="true" />
          {t.trackerEmpty}
        </p>
      ) : (
        <>
          <ul className="mt-2.5 space-y-2">
            {items.map(({ id, entry, vacancy }) => {
              const numId = Number(id);
              const title = vacancy ? pick(vacancy.title, lang) : `#${id}`;
              const dept = vacancy ? pick(vacancy.dept, lang) : "";
              const cd = vacancy ? getCountdown(vacancy, now) : null;
              return (
                <li
                  key={id}
                  data-testid="tracker-item"
                  data-id={id}
                  data-status={entry.status}
                  className="rounded-xl border border-slate-200 bg-white p-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-bold leading-snug text-ink-800 [overflow-wrap:anywhere]">
                        {title}
                      </p>
                      <p className="text-[11px] text-ink-500">
                        {dept}
                        {cd && ` · ${countdownText(cd, lang)}`}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="tracker-remove"
                      onClick={() => onRemove(numId)}
                      aria-label={t.untrack}
                      className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-ink-400 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {TRACKER_STATUSES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        data-testid={`tracker-status-${s}`}
                        aria-pressed={entry.status === s}
                        onClick={() => onChangeStatus(numId, s)}
                        className="status-btn rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10.5px] font-semibold text-ink-600 transition active:scale-95 hover:border-royal-300"
                      >
                        {pick(STATUS_LABEL[s], lang)}
                      </button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {items.length} {t.chartsUnit}
            </span>
            <button
              type="button"
              data-testid="tracker-clear"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-500 hover:underline"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              {t.trackerClear}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
