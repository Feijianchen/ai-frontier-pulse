import { useMemo, useState } from 'react';
import { GitBranch, Search } from 'lucide-react';
import type { IssueData, ReposIndex, SavedBookmark } from '../types';
import { GithubRepoCard } from '../components/Cards';
import { CompactRepoRow } from '../components/CompactRows';

const PAGE_SIZE = 20;

interface ReposColumnPageProps {
  issue: IssueData | null;
  repos: ReposIndex | null;
  loading: boolean;
  isRead: (id: string) => boolean;
  isBookmarked: (id: string) => boolean;
  onToggleRead: (id: string) => void;
  onToggleBookmark: (b: Omit<SavedBookmark, 'saved_at'>) => void;
}

export function ReposColumnPage({
  issue,
  repos,
  loading,
  isRead,
  isBookmarked,
  onToggleRead,
  onToggleBookmark,
}: ReposColumnPageProps) {
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState('ALL');
  const [lang, setLang] = useState('ALL');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const currentRepos = issue?.github_projects || [];
  const currentIds = useMemo(() => new Set(currentRepos.map((r) => r.id)), [currentRepos]);
  const isFiltering = query.trim().length > 0 || domain !== 'ALL' || lang !== 'ALL';

  const languages = useMemo(() => {
    const set = new Set<string>();
    repos?.items.forEach((r) => {
      if (r.language) set.add(r.language);
    });
    return Array.from(set).sort();
  }, [repos]);

  const filtered = useMemo(() => {
    const all = repos?.items || [];
    const q = query.trim().toLowerCase();
    return all.filter((r) => {
      // Avoid duplicating today's featured repos in the past list unless actively searching/filtering
      if (!isFiltering && currentIds.has(r.id)) return false;
      if (domain !== 'ALL' && r.domain !== domain) return false;
      if (lang !== 'ALL' && r.language !== lang) return false;
      if (!q) return true;
      return (
        r.full_name.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.domain.toLowerCase().includes(q) ||
        (r.language || '').toLowerCase().includes(q)
      );
    });
  }, [repos, query, domain, lang, isFiltering, currentIds]);

  const visible = filtered.slice(0, visibleCount);
  const remaining = filtered.length - visible.length;

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400">
          <GitBranch className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">GitHub 开源推荐</h1>
          <p className="text-sm text-[var(--fg-subtle)]">
            Star / 协议 / 活跃度实时核验 · 往期精简折叠列表，点击任意行展开源码切入点
          </p>
        </div>
      </div>

      {/* Current Issue Repos (Featured Cards) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold tracking-tight">
            本期精选项目 ({currentRepos.length})
          </h2>
          <span className="section-eyebrow">Featured Today</span>
        </div>
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-52 animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
            <div className="h-52 animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
          </div>
        ) : currentRepos.length === 0 ? (
          <div className="card p-8 text-center text-sm text-[var(--fg-muted)]">
            本期暂无新增通过严选门禁的开源项目。
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {currentRepos.map((r) => (
              <GithubRepoCard
                key={r.id}
                repo={{ ...r, issue_date: issue?.date, issue_number: issue?.issue_number }}
                read={isRead(r.id)}
                bookmarked={isBookmarked(r.id)}
                onToggleRead={onToggleRead}
                onToggleBookmark={onToggleBookmark}
              />
            ))}
          </div>
        )}
      </section>

      {/* Past Repo Vault (Compact Expandable List) */}
      <section className="space-y-3 pt-2 border-t border-[var(--border)]">
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
          <div className="flex items-baseline gap-2">
            <h2 className="text-base font-bold tracking-tight">往期开源宝库</h2>
            <span className="text-xs text-[var(--fg-subtle)]">
              {isFiltering ? `匹配 ${filtered.length} 个` : `共 ${filtered.length} 个历史存档`}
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
              placeholder="检索仓库名 / 语言…"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1.5 pl-8 pr-3 text-xs text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {repos && repos.domains.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[var(--fg-subtle)]">领域</span>
              {['ALL', ...repos.domains].map((d) => (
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
                  {d === 'ALL' ? '全部' : d}
                </button>
              ))}
            </div>
          )}
          {languages.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[var(--fg-subtle)]">语言</span>
              {['ALL', ...languages].map((l) => (
                <button
                  key={l}
                  onClick={() => {
                    setLang(l);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium cursor-pointer ${
                    lang === l
                      ? 'border-teal-500 bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                      : 'border-[var(--border)] text-[var(--fg-subtle)] hover:text-[var(--fg)]'
                  }`}
                >
                  {l === 'ALL' ? '全部' : l}
                </button>
              ))}
            </div>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)]/40 px-4 py-6 text-center text-xs text-[var(--fg-muted)]">
            {isFiltering ? '没有匹配的开源项目。' : '暂无更多往期开源项目。'}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="archive-list">
              {visible.map((r) => (
                <CompactRepoRow
                  key={`arch-${r.id}`}
                  repo={r}
                  read={isRead(r.id)}
                  bookmarked={isBookmarked(r.id)}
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
                  加载更多（剩余 {remaining} 个）
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
