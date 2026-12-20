import { useMemo, useState } from 'react';
import { Compass } from 'lucide-react';
import type { SavedBookmark, VendorsIndex } from '../types';
import { VendorNewsCard } from '../components/Cards';
import { changeTypeLabel } from '../lib/format';

interface VendorRadarPageProps {
  data: VendorsIndex | null;
  isRead: (id: string) => boolean;
  isBookmarked: (id: string) => boolean;
  onToggleRead: (id: string) => void;
  onToggleBookmark: (b: Omit<SavedBookmark, 'saved_at'>) => void;
}

export function VendorRadarPage({
  data,
  isRead,
  isBookmarked,
  onToggleRead,
  onToggleBookmark,
}: VendorRadarPageProps) {
  const [vendorFilter, setVendorFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [visibleCount, setVisibleCount] = useState<number>(20);

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.items.filter((item) => {
      if (vendorFilter !== 'ALL' && item.vendor !== vendorFilter) return false;
      if (typeFilter !== 'ALL' && item.change_type !== typeFilter) return false;
      return true;
    });
  }, [data, vendorFilter, typeFilter]);

  const visibleItems = filtered.slice(0, visibleCount);
  const remaining = filtered.length - visibleItems.length;

  if (!data) {
    return <div className="card p-10 text-center text-[var(--fg-muted)]">加载厂商时间线中…</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <Compass className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">大模型厂商变更雷达</h1>
            <p className="text-sm text-[var(--fg-subtle)]">
              按时间线追踪官方模型发布、SDK 与推理基建更新（共 {data.count} 条一手记录）
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[var(--fg-subtle)] mr-1">厂商：</span>
          {['ALL', ...data.vendors].map((v) => (
            <button
              key={v}
              onClick={() => {
                setVendorFilter(v);
                setVisibleCount(20);
              }}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                vendorFilter === v
                  ? 'bg-indigo-600 text-white'
                  : 'bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
              }`}
            >
              {v === 'ALL' ? '全部厂商' : v}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[var(--fg-subtle)] mr-1">类型：</span>
          {['ALL', ...data.change_types].map((t) => (
            <button
              key={t}
              onClick={() => {
                setTypeFilter(t);
                setVisibleCount(20);
              }}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                typeFilter === t
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
              }`}
            >
              {t === 'ALL' ? '全部变更' : changeTypeLabel(t)}
            </button>
          ))}
        </div>
      </div>

      {/* Timeline */}
      {filtered.length === 0 ? (
        <div className="card p-8 text-center text-sm text-[var(--fg-muted)]">
          当前筛选条件下暂无记录。
        </div>
      ) : (
        <div className="space-y-5">
          <div className="relative space-y-5 pl-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-[var(--border)]">
            {visibleItems.map((item) => (
              <div key={item.id} className="relative">
                <span className="absolute -left-[22px] top-6 h-3 w-3 rounded-full border-2 border-[var(--surface)] bg-indigo-600" />
                <VendorNewsCard
                  item={item}
                  read={isRead(item.id)}
                  bookmarked={isBookmarked(item.id)}
                  onToggleRead={onToggleRead}
                  onToggleBookmark={onToggleBookmark}
                />
              </div>
            ))}
          </div>
          {remaining > 0 && (
            <div className="text-center">
              <button
                onClick={() => setVisibleCount((c) => c + 20)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-xs font-semibold text-[var(--fg)] hover:border-indigo-400 cursor-pointer"
              >
                加载更多（剩余 {remaining} 条）
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
