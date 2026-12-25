import { useMemo, useState } from 'react';
import { Calendar, Compass, ShieldCheck } from 'lucide-react';
import type { IssueData, SavedBookmark, VendorNewsItem, VendorsIndex } from '../types';
import { VendorNewsCard } from '../components/Cards';
import { CompactVendorRow } from '../components/CompactRows';
import { changeTypeLabel } from '../lib/format';

const PAGE_SIZE = 25;

interface VendorsColumnPageProps {
  issue: IssueData | null;
  vendors: VendorsIndex | null;
  loading: boolean;
  isRead: (id: string) => boolean;
  isBookmarked: (id: string) => boolean;
  onToggleRead: (id: string) => void;
  onToggleBookmark: (b: Omit<SavedBookmark, 'saved_at'>) => void;
}

export function VendorsColumnPage({
  issue,
  vendors,
  loading,
  isRead,
  isBookmarked,
  onToggleRead,
  onToggleBookmark,
}: VendorsColumnPageProps) {
  const [view, setView] = useState<'current' | 'timeline'>('current');
  const [vendorFilter, setVendorFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  const filteredTimeline = useMemo(() => {
    if (!vendors) return [];
    return vendors.items.filter((item) => {
      if (vendorFilter !== 'ALL' && item.vendor !== vendorFilter) return false;
      if (typeFilter !== 'ALL' && item.change_type !== typeFilter) return false;
      return true;
    });
  }, [vendors, vendorFilter, typeFilter]);

  const visibleTimeline = filteredTimeline.slice(0, visibleCount);
  const remaining = filteredTimeline.length - visibleTimeline.length;

  const groupedByDate = useMemo(() => {
    const map = new Map<string, VendorNewsItem[]>();
    visibleTimeline.forEach((item) => {
      const key = item.issue_date || item.date;
      const list = map.get(key) || [];
      list.push(item);
      map.set(key, list);
    });
    return Array.from(map.entries());
  }, [visibleTimeline]);

  const currentItems = issue?.vendor_news || [];
  const ver = issue?.verification;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <Compass className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">大模型厂商与基础设施动态</h1>
            <p className="text-sm text-[var(--fg-subtle)]">
              仅收录官方博客 / GitHub Release 一手消息 · 点击往期任意一行即可展开详情
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 text-xs font-semibold">
          <button
            onClick={() => setView('current')}
            className={`rounded-lg px-3 py-1.5 transition-colors cursor-pointer ${
              view === 'current'
                ? 'bg-indigo-600 text-white'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
            }`}
          >
            本期动态 ({currentItems.length})
          </button>
          <button
            onClick={() => setView('timeline')}
            className={`rounded-lg px-3 py-1.5 transition-colors cursor-pointer ${
              view === 'timeline'
                ? 'bg-indigo-600 text-white'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
            }`}
          >
            全部时间线 ({vendors?.count ?? 0})
          </button>
        </div>
      </div>

      {view === 'current' ? (
        loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-52 animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
            <div className="h-52 animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
          </div>
        ) : (
          <div className="space-y-6">
            {issue && (
              <div className="rounded-2xl border border-[var(--border)] bg-gradient-to-r from-indigo-600/[0.06] via-[var(--surface)] to-violet-600/[0.04] px-5 py-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  <span>本期导读 · {issue.date}</span>
                  <span className="text-[var(--fg-subtle)] font-normal">· 约 {issue.reading_time_min} 分钟</span>
                </div>
                <h2 className="mt-1 text-lg font-bold tracking-tight sm:text-xl">{issue.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-[var(--fg-muted)]">{issue.summary}</p>
              </div>
            )}

            {currentItems.length === 0 ? (
              <div className="card p-8 text-center text-sm text-[var(--fg-muted)]">
                本期无重大官方模型或接口变更 — 坚持宁缺毋滥，不凑数。
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {currentItems.map((item) => (
                  <VendorNewsCard
                    key={item.id}
                    item={{ ...item, issue_date: issue?.date, issue_number: issue?.issue_number }}
                    read={isRead(item.id)}
                    bookmarked={isBookmarked(item.id)}
                    onToggleRead={onToggleRead}
                    onToggleBookmark={onToggleBookmark}
                  />
                ))}
              </div>
            )}

            {ver && (
              <details className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)]/40 px-4 py-3 text-xs text-[var(--fg-subtle)]">
                <summary className="cursor-pointer font-semibold text-[var(--fg-muted)] flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  本期审校与校验详情
                  {typeof ver.url_checks_total === 'number' &&
                    `（URL ${ver.url_checks_passed}/${ver.url_checks_total} · GitHub ${ver.github_verified_count ?? 0} · arXiv ${ver.papers_verified_count ?? 0}${ver.code_verified ? ' · 代码实测通过' : ''}）`}
                </summary>
                <p className="mt-2 leading-relaxed">{ver.fact_check_notes}</p>
              </details>
            )}
          </div>
        )
      ) : (
        <div className="space-y-5">
          {vendors && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-[var(--fg-subtle)] mr-0.5">厂商</span>
                {['ALL', ...vendors.vendors].map((v) => (
                  <button
                    key={v}
                    onClick={() => {
                      setVendorFilter(v);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      vendorFilter === v
                        ? 'bg-indigo-600 text-white'
                        : 'bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                    }`}
                  >
                    {v === 'ALL' ? '全部' : v}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-[var(--fg-subtle)] mr-0.5">类型</span>
                {['ALL', ...vendors.change_types].map((t) => (
                  <button
                    key={t}
                    onClick={() => {
                      setTypeFilter(t);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      typeFilter === t
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                    }`}
                  >
                    {t === 'ALL' ? '全部' : changeTypeLabel(t)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {groupedByDate.length === 0 ? (
            <div className="card p-8 text-center text-sm text-[var(--fg-muted)]">
              当前筛选条件下暂无记录。
            </div>
          ) : (
            <div className="space-y-4">
              {groupedByDate.map(([dateKey, items]) => (
                <div key={dateKey} className="space-y-1.5">
                  <div className="flex items-center gap-1.5 px-1 text-[11px] font-mono font-semibold text-[var(--fg-subtle)]">
                    <Calendar className="h-3 w-3 text-indigo-500" />
                    <span>{dateKey}</span>
                    <span className="font-sans font-normal">({items.length} 条)</span>
                  </div>
                  <div className="archive-list">
                    {items.map((item) => (
                      <CompactVendorRow
                        key={item.id}
                        item={item}
                        read={isRead(item.id)}
                        bookmarked={isBookmarked(item.id)}
                        onToggleRead={onToggleRead}
                        onToggleBookmark={onToggleBookmark}
                      />
                    ))}
                  </div>
                </div>
              ))}
              {remaining > 0 && (
                <div className="text-center pt-1">
                  <button
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-2 text-xs font-semibold hover:border-indigo-400 cursor-pointer"
                  >
                    加载更多（剩余 {remaining} 条）
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
