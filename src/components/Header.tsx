"use client";

import { Briefcase, RefreshCw } from "lucide-react";
import type { Lang, FeedSource } from "@/lib/csb/types";
import type { UiDict } from "@/lib/csb/i18n";

interface HeaderProps {
  lang: Lang;
  onToggleLang: () => void;
  mode: FeedSource;
  refreshing: boolean;
  onRefresh: () => void;
  t: UiDict;
}

export default function Header({ lang, onToggleLang, mode, refreshing, onRefresh, t }: HeaderProps) {
  const live = mode === "live";
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between gap-2 px-4 py-2.5 sm:gap-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="brand-tile grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-royal-600 to-gold-500 text-white shadow-gold sm:h-11 sm:w-11">
            <Briefcase className="h-[18px] w-[18px] sm:h-5 sm:w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="whitespace-nowrap text-[16px] font-extrabold leading-tight tracking-tight text-ink-900 sm:text-[21px]">
              香港政府筍工實況通
            </h1>
            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-royal-600 sm:text-[11px]">
              {t.subtitle}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <span
            data-testid="mode-badge"
            data-mode={mode}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] font-bold sm:px-2.5 sm:text-xs ${
              live
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            <span className="relative flex h-2 w-2" aria-hidden="true">
              {live && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />}
              <span className={`relative inline-flex h-2 w-2 rounded-full ${live ? "bg-emerald-500" : "bg-rose-500"}`} />
            </span>
            <span className="whitespace-nowrap">{live ? t.liveBadge : t.unavailableBadge}</span>
          </span>

          <button
            type="button"
            data-testid="lang-toggle"
            onClick={onToggleLang}
            aria-label={lang === "tc" ? "Switch to English" : "切換至繁體中文"}
            className="h-8 rounded-full border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-ink-700 shadow-chip transition active:scale-95 hover:border-royal-300 hover:text-royal-700 sm:text-xs"
          >
            {t.langToggle}
          </button>

          <button
            type="button"
            data-testid="refresh-button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label={t.refresh}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-royal-600 px-2.5 text-[11px] font-bold text-white shadow-gold transition active:scale-95 hover:bg-royal-700 disabled:opacity-70 sm:px-3 sm:text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
            <span className="hidden sm:inline">{refreshing ? t.refreshing : t.refresh}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
