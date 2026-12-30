"use client";

import { ExternalLink } from "lucide-react";
import { CSB_HOME_URL, GF340_GUIDE_URL } from "@/lib/csb/checklist";
import type { UiDict } from "@/lib/csb/i18n";
import type { Lang } from "@/lib/csb/types";

export default function Footer({ t, lang }: { t: UiDict; lang: Lang }) {
  return (
    <footer className="mt-10 border-t border-slate-200/80 bg-white/60">
      <div className="mx-auto w-full max-w-[1400px] space-y-3 px-4 py-6 text-[11px] leading-relaxed text-ink-500 sm:px-6 lg:px-8">
        <p>{t.footerSource}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="font-bold text-ink-600">{t.footerLinks}：</span>
          <a
            href={CSB_HOME_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-royal-600 hover:underline"
          >
            {t.footerLinkVacancies}
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href={GF340_GUIDE_URL[lang]}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-royal-600 hover:underline"
          >
            {t.footerLinkGf340}
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href="https://data.gov.hk/tc-data/dataset/csb-vacancies"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-royal-600 hover:underline"
          >
            data.gov.hk
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
        <p className="text-[10.5px] text-ink-400">
          © 2026 GovJobPulse HK · 香港政府筍工實況通 · MIT License · {t.footerNote}
        </p>
      </div>
    </footer>
  );
}
