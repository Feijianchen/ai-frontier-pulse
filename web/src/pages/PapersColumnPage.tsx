import { useMemo, useState } from 'react';
import { CalendarClock, FileText, Search, Sparkles } from 'lucide-react';
import type { IssueData, PaperItem, PapersIndex, SavedBookmark } from '../types';
import { PaperCard } from '../components/Cards';
import { CompactPaperRow } from '../components/CompactRows';

const PAGE_SIZE = 20;

interface PapersColumnPageProps {
  issue: IssueData | null;
  selectedDate: string | null;
  papers: PapersIndex | null;
  loading: boolean;
  isRead: (id: string) => boolean;
  isBookmarked: (id: string) => boolean;
  onToggleRead: (id: string) => void;
  onToggleBookmark: (b: Omit<SavedBookmark, 'saved_at'>) => void;
}

function diffDays(later: string, earlier: string): number {
  const a = new Date(`${later}T00:00:00Z`).getTime();
  const b = new Date(`${earlier}T00:00:00Z`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.max(0, Math.round((a - b) / 86400000));
}

export function PapersColumnPage({
  issue,
  selectedDate,
  papers,
  loading,
  isRead,
  isBookmarked,
  onToggleRead,
  onToggleBookmark,
}: PapersColumnPageProps) {
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState('ALL');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const activeDate = selectedDate || issue?.date || '';

  const spotlight = useMemo((): {
    items: PaperItem[];
    dayLabel: string;
    isStayDay: boolean;
    publishedDate: string | null;
  } => {
    if (issue && issue.papers.length > 0) {
      return {
        items: issue.papers.map((p) => ({
          ...p,
          issue_date: issue.date,
          issue_number: issue.issue_number,
        })),
        dayLabel: '精读第 1/2 天 · 本期新上',
        isStayDay: false,
        publishedDate: issue.date,
      };
    }
    const all = papers?.items || [];
    const prior = all
      .filter((p) => p.issue_date && (!activeDate || p.issue_date <= activeDate))
      .sort((a, b) => String(b.issue_date || '').localeCompare(String(a.issue_date || '')));
    if (prior.length === 0) {
      return { items: [], dayLabel: '暂无精读论文', isStayDay: false, publishedDate: null };
    }
    const newestDate = String(prior[0].issue_date);
    const sameDay = prior.filter((p) => p.issue_date === newestDate);
    const dayNum = activeDate ? diffDays(activeDate, newestDate) + 1 : 2;
    return {
      items: sameDay,
      dayLabel: `精读第 ${Math.min(dayNum, 2)}/2 天 · 持续精读中（发布于 ${newestDate}）`,
      isStayDay: true,
      publishedDate: newestDate,
    };
  }, [issue, papers, activeDate]);

  const spotlightIds = useMemo(
    () => new Set(spotlight.items.map((p) => p.id)),
    [spotlight.items],
  );
  const isFiltering = query.trim().length > 0 || domain !== 'ALL';

  const archiveFiltered = useMemo(() => {
    const all = papers?.items || [];
    const q = query.trim().toLowerCase();
    return all.filter((p) => {
      // Avoid duplicating today's spotlight paper in the past archive unless actively searching/filtering
      if (!isFiltering && spotlightIds.has(p.id)) return false;
      if (domain !== 'ALL' && p.domain !== domain) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.core_intuition.toLowerCase().includes(q) ||
        p.domain.toLowerCase().includes(q) ||
        (p.arxiv_id || '').toLowerCase().includes(q)
      );
    });
  }, [papers, query, domain, isFiltering, spotlightIds]);

  const visibleArchive = archiveFiltered.slice(0, visibleCount);
  const remaining = archiveFiltered.length - visibleArchive.length;

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
          <FileText className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">前沿论文精读</h1>
          <p className="text-sm text-[var(--fg-subtle)]">
            每 2 天精选 1 篇高信号论文 · 往期精简折叠展示，点击任意一行展开全文拆解
          </p>
        </div>
      </div>

      {/* Spotlight Section (Elevated Magazine Focus) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              spotlight.isStayDay
                ? 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
                : 'bg-blue-600 text-white'
            }`}
          >
            {spotlight.isStayDay ? (
              <CalendarClock className="h-3.5 w-3.5" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {spotlight.dayLabel}
          </span>
          <span className="section-eyebrow">Today&apos;s Spotlight</span>
        </div>

        {loading ? (
          <div className="h-56 animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
        ) : spotlight.items.length === 0 ? (
          <div className="card p-8 text-center text-sm text-[var(--fg-muted)]">
            暂无可展示的精读论文。
          </div>
        ) : (
          <div className="grid gap-4">
            {spotlight.items.map((p) => (
              <PaperCard
                key={p.id}
                paper={p}
                read={isRead(p.id)}
                bookmarked={isBookmarked(p.id)}
                onToggleRead={onToggleRead}
                onToggleBookmark={onToggleBookmark}
              />
            ))}
          </div>
        )}
      </section>

      {/* Past Papers Archive (Compact Expandable List) */}
      <section className="space-y-3 pt-2 border-t border-[var(--border)]">
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
          <div className="flex items-baseline gap-2">
            <h2 className="text-base font-bold tracking-tight">往期精读论文</h2>
            <span className="text-xs text-[var(--fg-subtle)]">
              {isFiltering ? `匹配 ${archiveFiltered.length} 篇` : `共 ${archiveFiltered.length} 篇历史存档`}
            </span>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-subtle)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="检索标题 / arXiv ID…"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1.5 pl-8 pr-3 text-xs text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {papers && papers.domains.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {['ALL', ...papers.domains].map((d) => (
              <button
                key={d}
                onClick={() => {
                  setDomain(d);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${
                  domain === d
                    ? 'border-indigo-500 bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] text-[var(--fg-subtle)] hover:text-[var(--fg)]'
                }`}
              >
                {d === 'ALL' ? '全部领域' : d}
              </button>
            ))}
          </div>
        )}

        {archiveFiltered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)]/40 px-4 py-6 text-center text-xs text-[var(--fg-muted)]">
            {isFiltering ? '没有匹配的论文记录。' : '其余论文都在上方「当前精读」中展示。'}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="archive-list">
              {visibleArchive.map((p) => (
                <CompactPaperRow
                  key={`arch-${p.id}`}
                  paper={p}
                  read={isRead(p.id)}
                  bookmarked={isBookmarked(p.id)}
                  onToggleRead={onToggleRead}
                  onToggleBookmark={onToggleBookmark}
                />
              ))}
            </div>
            {remaining > 0 && (
              <div className="text-center">
                <button
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-2 text-xs font-semibold hover:border-indigo-400 cursor-pointer"
                >
                  加载更多（剩余 {remaining} 篇）
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
