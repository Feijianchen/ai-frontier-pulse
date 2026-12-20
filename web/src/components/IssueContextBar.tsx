import { Archive, Calendar, ChevronLeft, ChevronRight, ShieldCheck } from 'lucide-react';
import type { IssueSummary } from '../types';

interface IssueContextBarProps {
  issues: IssueSummary[];
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
  onOpenArchive: () => void;
}

export function IssueContextBar({
  issues,
  selectedDate,
  onSelectDate,
  onOpenArchive,
}: IssueContextBarProps) {
  if (issues.length === 0) return null;

  const activeDate = selectedDate || issues[0].date;
  const currentIdx = issues.findIndex((s) => s.date === activeDate);
  const current = currentIdx >= 0 ? issues[currentIdx] : issues[0];
  const newerIssue = currentIdx > 0 ? issues[currentIdx - 1] : null;
  const olderIssue = currentIdx >= 0 && currentIdx < issues.length - 1 ? issues[currentIdx + 1] : null;

  return (
    <div className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/65">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
            #{String(current.issue_number).padStart(3, '0')}
          </span>
          <span className="inline-flex items-center gap-1 font-mono font-medium text-[var(--fg-muted)]">
            <Calendar className="h-3.5 w-3.5 text-indigo-500" />
            {current.date}
          </span>
          {current.verified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:text-emerald-300">
              <ShieldCheck className="h-3 w-3" />
              零幻觉校验通过
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            disabled={!olderIssue}
            onClick={() => olderIssue && onSelectDate(olderIssue.date)}
            title={olderIssue ? `上一期：${olderIssue.date}` : '已是创刊号'}
            className="inline-flex h-7 items-center gap-0.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-[11px] font-medium text-[var(--fg-muted)] hover:border-indigo-400 hover:text-[var(--fg)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">上一期</span>
          </button>
          <select
            value={current.date}
            onChange={(e) => onSelectDate(e.target.value)}
            aria-label="切换期刊日期"
            className="h-7 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-[11px] font-mono font-medium text-[var(--fg)] focus:border-indigo-500 focus:outline-none"
          >
            {issues.map((s) => (
              <option key={s.date} value={s.date}>
                #{String(s.issue_number).padStart(3, '0')} · {s.date}
              </option>
            ))}
          </select>
          <button
            disabled={!newerIssue}
            onClick={() => newerIssue && onSelectDate(newerIssue.date)}
            title={newerIssue ? `下一期：${newerIssue.date}` : '已是最新一期'}
            className="inline-flex h-7 items-center gap-0.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-[11px] font-medium text-[var(--fg-muted)] hover:border-indigo-400 hover:text-[var(--fg)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <span className="hidden sm:inline">下一期</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onOpenArchive}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-indigo-200 bg-[var(--accent-soft)] px-2 text-[11px] font-semibold text-[var(--accent)] hover:border-indigo-400 cursor-pointer"
          >
            <Archive className="h-3 w-3" />
            <span>归档 ({issues.length})</span>
          </button>
        </div>
      </div>
    </div>
  );
}
