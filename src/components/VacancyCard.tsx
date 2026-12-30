"use client";

import {
  Bookmark,
  Building2,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileText,
  Phone,
  Mail,
} from "lucide-react";
import { buildDocChecklist, CSB_HOME_URL, GF340_GUIDE_URL } from "@/lib/csb/checklist";
import { countdownText, getCountdown, salaryParts } from "@/lib/csb/format";
import { CATEGORY_SHORT, EDU_LABEL, STATUS_LABEL, pick, type UiDict } from "@/lib/csb/i18n";
import { TRACKER_STATUSES } from "@/lib/csb/tracker";
import type { Lang, TrackerStatus, Vacancy } from "@/lib/csb/types";

interface VacancyCardProps {
  v: Vacancy;
  lang: Lang;
  t: UiDict;
  now: number | null;
  index: number;
  expanded: boolean;
  onToggleExpand: () => void;
  tracked: boolean;
  status?: TrackerStatus;
  onToggleTrack: () => void;
  onChangeStatus: (status: TrackerStatus) => void;
}

const CATEGORY_STYLE: Record<Vacancy["category"], string> = {
  civil: "border-royal-200 bg-royal-50 text-royal-700",
  ncsc: "border-gold-200 bg-gold-50 text-gold-800",
  other: "border-slate-200 bg-slate-50 text-ink-600",
};

function Section({
  title,
  children,
  testId,
}: {
  title: string;
  children: React.ReactNode;
  testId?: string;
}) {
  return (
    <div data-testid={testId}>
      <h4 className="text-[11px] font-bold uppercase tracking-wider text-royal-700">{title}</h4>
      <div className="mt-1 text-[13px] leading-relaxed text-ink-700 sm:text-sm">{children}</div>
    </div>
  );
}

function VacancyDetail({
  v,
  lang,
  t,
  tracked,
  status,
  onChangeStatus,
}: {
  v: Vacancy;
  lang: Lang;
  t: UiDict;
  tracked: boolean;
  status?: TrackerStatus;
  onChangeStatus: (status: TrackerStatus) => void;
}) {
  const checklist = buildDocChecklist(v, lang);
  const academic = lang === "tc" ? v.academicTc : v.academicEn.length > 0 ? v.academicEn : v.academicTc;
  const term = pick(v.term, lang);
  const benefit = pick(v.benefit, lang);
  const appNotes = pick(v.appNotes, lang);
  const newspaper = pick(v.newspaper, lang);
  const enquiryAddr = pick(v.enquiryAddr, lang);

  return (
    <div data-testid="detail-panel" className="detail-enter mt-3 space-y-3 border-t border-slate-100 pt-3">
      <Section title={t.entryReq} testId="detail-entry-req">
        <p className="official-text">{pick(v.entryReq, lang) || "—"}</p>
        {academic.length > 0 && (
          <p className="mt-1.5 text-xs text-ink-500">
            {lang === "tc" ? "官方學歷欄位：" : "Official academic field: "}
            {academic.join("、")}
          </p>
        )}
        {v.expFrom > 0 && (
          <p className="mt-1 text-xs text-ink-500">
            {t.experience}：{t.experienceYears.replace("{years}", String(v.expFrom))}
          </p>
        )}
      </Section>

      <Section title={t.duties} testId="detail-duties">
        <p className="official-text">{pick(v.duties, lang) || "—"}</p>
      </Section>

      <Section title={t.appMethod} testId="detail-apply">
        <p className="official-text">{pick(v.appMethod, lang) || "—"}</p>

        <div
          data-testid="gf340-guide"
          className="mt-2 rounded-xl border border-royal-200 bg-royal-50/70 p-3"
        >
          <p className="flex items-center gap-1.5 text-[13px] font-bold text-royal-800">
            <FileText className="h-4 w-4" aria-hidden="true" />
            {t.gf340Title}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {v.gf340 && (
              <a
                data-testid="gf340-link"
                href={GF340_GUIDE_URL[lang]}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-royal-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-chip transition hover:bg-royal-700 sm:text-xs"
              >
                {t.gf340Button}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
            {v.onlineForm && v.onlineFormUrl && (
              <a
                data-testid="online-form-link"
                href={v.onlineFormUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-royal-300 bg-white px-3 py-1.5 text-[11px] font-bold text-royal-700 transition hover:bg-royal-50 sm:text-xs"
              >
                {t.onlineFormButton}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
            <a
              href={CSB_HOME_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-ink-600 transition hover:border-royal-300 hover:text-royal-700 sm:text-xs"
            >
              csb.gov.hk
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>

          <p className="mt-2.5 text-[11px] font-bold uppercase tracking-wider text-ink-500">
            {t.checklistTitle}
          </p>
          <ul className="mt-1.5 space-y-1" data-testid="doc-checklist">
            {checklist.map((item, i) => (
              <li key={i} className="flex gap-1.5 text-[12.5px] leading-snug text-ink-700">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                <span className="min-w-0 flex-1 official-text">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {v.applyEmail && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-600">
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <a href={`mailto:${v.applyEmail}`} className="break-all font-semibold text-royal-700 hover:underline">
              {v.applyEmail}
            </a>
          </p>
        )}
      </Section>

      <details className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5">
        <summary className="cursor-pointer text-[12px] font-bold text-ink-600">
          {t.term} / {t.benefit} / {t.notesTitle}
        </summary>
        <div className="mt-2 space-y-2.5">
          {term && (
            <Section title={t.term}>
              <p className="official-text">{term}</p>
            </Section>
          )}
          {benefit && (
            <Section title={t.benefit}>
              <p className="official-text">{benefit}</p>
            </Section>
          )}
          {appNotes && (
            <Section title={t.notesTitle}>
              <p className="official-text">{appNotes}</p>
            </Section>
          )}
        </div>
      </details>

      <div className="grid grid-cols-1 gap-x-4 gap-y-2 text-xs text-ink-600 sm:grid-cols-2">
        <div>
          <span className="font-bold text-ink-500">{t.pubDate}：</span>
          <span>{v.pubDate || "—"}</span>
        </div>
        {v.division && (
          <div>
            <span className="font-bold text-ink-500">{t.division}：</span>
            <span>{pick(v.division, lang)}</span>
          </div>
        )}
        {v.enquiryTel && (
          <div className="flex items-center gap-1.5">
            <Phone className="h-3.5 w-3.5 text-ink-400" aria-hidden="true" />
            <span className="font-bold text-ink-500">{t.enquiry}：</span>
            <a href={`tel:${v.enquiryTel.replace(/[^\d+]/g, "")}`} className="font-semibold text-royal-700 hover:underline">
              {v.enquiryTel}
            </a>
          </div>
        )}
        {enquiryAddr && (
          <div>
            <span className="font-bold text-ink-500">{t.enquiry}：</span>
            <span className="official-text">{enquiryAddr}</span>
          </div>
        )}
        {newspaper && (
          <div className="sm:col-span-2">
            <span className="font-bold text-ink-500">{t.newspaper}：</span>
            <span className="official-text">{newspaper}</span>
          </div>
        )}
        {v.deptUrl && (
          <div className="sm:col-span-2">
            <a
              href={v.deptUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 break-all font-semibold text-royal-700 hover:underline"
            >
              {pick(v.dept, lang)} · {lang === "tc" ? "部門網頁" : "department page"}
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          </div>
        )}
        {v.attachName && (
          <div className="sm:col-span-2">
            <span className="font-bold text-ink-500">{t.attachment}：</span>
            <span>{v.attachName}</span>
          </div>
        )}
      </div>

      <div
        data-testid="card-status-picker"
        className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-2"
      >
        <Bookmark className="h-3.5 w-3.5 text-royal-500" aria-hidden="true" />
        {TRACKER_STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            data-testid={`status-${s}`}
            aria-pressed={tracked && status === s}
            onClick={() => onChangeStatus(s)}
            className="status-btn rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-ink-600 transition active:scale-95 hover:border-royal-300 sm:text-xs"
          >
            {pick(STATUS_LABEL[s], lang)}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function VacancyCard({
  v,
  lang,
  t,
  now,
  index,
  expanded,
  onToggleExpand,
  tracked,
  status,
  onToggleTrack,
  onChangeStatus,
}: VacancyCardProps) {
  const cd = getCountdown(v, now);
  const urgent = cd.urgent;
  const salaries = salaryParts(v, lang);
  const hourlyOnly = v.monthly === null && v.hourly !== null;
  const division = pick(v.division, lang);

  const deadlineText =
    cd.state === "open"
      ? t.openEnded
      : cd.state === "expired"
        ? `${t.deadline} ${v.endLabel} · ${t.expired}`
        : cd.state === "pending"
          ? `${t.deadline} ${v.endLabel}`
          : `${t.deadline} ${v.endLabel} · ${countdownText(cd, lang)}`;

  return (
    <article
      data-testid="vacancy-card"
      data-id={v.id}
      data-category={v.category}
      data-urgent={urgent ? "true" : "false"}
      data-tracked={tracked ? "true" : "false"}
      data-gf340={v.gf340 ? "true" : "false"}
      data-expired={cd.state === "expired" ? "true" : "false"}
      className="vacancy-card gj-card gj-card-hover animate-riseIn overflow-hidden p-4 sm:p-5"
      style={{ animationDelay: `${Math.min(index, 10) * 35}ms` }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] font-bold sm:text-[11px] ${CATEGORY_STYLE[v.category]}`}
          >
            {pick(CATEGORY_SHORT[v.category], lang)}
          </span>
          {urgent && (
            <span
              data-testid="urgent-badge"
              className="inline-flex items-center gap-1 rounded-full border border-gold-300 bg-gold-100 px-2 py-0.5 text-[10.5px] font-extrabold text-gold-800 sm:text-[11px]"
            >
              ⚠ {t.urgentBadge} · {countdownText(cd, lang)}
            </span>
          )}
          {v.openEnded && (
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10.5px] font-semibold text-ink-500 sm:text-[11px]">
              ♾ {t.openEnded}
            </span>
          )}
          {cd.state === "expired" && (
            <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10.5px] font-bold text-rose-600 sm:text-[11px]">
              {t.expired}
            </span>
          )}
        </div>

        <button
          type="button"
          data-testid="track-btn"
          aria-pressed={tracked}
          aria-label={tracked ? t.untrack : t.track}
          onClick={onToggleTrack}
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border transition active:scale-90 ${
            tracked
              ? "border-royal-600 bg-royal-600 text-white shadow-chip"
              : "border-slate-200 bg-white text-ink-400 hover:border-royal-400 hover:text-royal-600"
          }`}
        >
          <Bookmark className="h-4 w-4" fill={tracked ? "currentColor" : "none"} aria-hidden="true" />
        </button>
      </div>

      <h3
        data-testid="job-title"
        className="mt-2 text-[16px] font-extrabold leading-snug text-ink-900 sm:text-lg [overflow-wrap:anywhere]"
      >
        {pick(v.title, lang)}
      </h3>

      <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] text-ink-600">
        <Building2 className="h-3.5 w-3.5 shrink-0 text-ink-400" aria-hidden="true" />
        <span data-testid="job-dept" className="font-semibold text-ink-700">
          {pick(v.dept, lang)}
        </span>
        {division && <span className="text-ink-400">· {division}</span>}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <p data-testid="job-salary" className="flex flex-wrap items-baseline gap-x-2">
          {salaries.length > 0 ? (
            salaries.map((s, i) => (
              <span
                key={i}
                className={
                  i === 0
                    ? `text-[17px] font-extrabold tabular-nums leading-none sm:text-[19px] ${
                        hourlyOnly ? "text-gold-700" : "text-royal-700"
                      }`
                    : "text-[13px] font-semibold tabular-nums text-ink-500"
                }
              >
                {s}
              </span>
            ))
          ) : (
            <span className="text-sm text-ink-500">—</span>
          )}
        </p>
        <p
          data-testid="job-deadline"
          className={`text-[11.5px] font-semibold sm:text-xs ${
            urgent ? "text-gold-700" : cd.state === "expired" ? "text-rose-500" : "text-ink-500"
          }`}
        >
          {deadlineText}
        </p>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {v.levels.map((l) => (
          <span
            key={l}
            className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-medium text-ink-600 sm:text-[11px]"
          >
            {pick(EDU_LABEL[l], lang)}
          </span>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid="expand-btn"
          aria-expanded={expanded}
          onClick={onToggleExpand}
          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11.5px] font-bold text-ink-700 shadow-chip transition active:scale-95 hover:border-royal-300 hover:text-royal-700 sm:text-xs"
        >
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          {expanded ? t.hideDetail : t.viewDetail}
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>

        {tracked && status && (
          <span
            data-testid="card-status-chip"
            className="inline-flex items-center gap-1 rounded-full bg-royal-50 px-2.5 py-1 text-[11px] font-bold text-royal-700"
          >
            <Bookmark className="h-3 w-3" fill="currentColor" aria-hidden="true" />
            {pick(STATUS_LABEL[status], lang)}
          </span>
        )}
      </div>

      {expanded && (
        <VacancyDetail
          v={v}
          lang={lang}
          t={t}
          tracked={tracked}
          status={status}
          onChangeStatus={onChangeStatus}
        />
      )}
    </article>
  );
}
