import { useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import type { PapersIndex, ReposIndex, SavedBookmark } from '../types';
import { GithubRepoCard, PaperCard } from '../components/Cards';

interface ArchiveSearchPageProps {
  papers: PapersIndex | null;
  repos: ReposIndex | null;
  isRead: (id: string) => boolean;
  isBookmarked: (id: string) => boolean;
  onToggleRead: (id: string) => void;
  onToggleBookmark: (b: Omit<SavedBookmark, 'saved_at'>) => void;
}

export function ArchiveSearchPage({
  papers,
  repos,
  isRead,
  isBookmarked,
  onToggleRead,
  onToggleBookmark,
}: ArchiveSearchPageProps) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'all' | 'papers' | 'repos'>('all');
  const [domain, setDomain] = useState<string>('ALL');

  const allDomains = useMemo(() => {
    const set = new Set<string>();
    papers?.domains.forEach((d) => set.add(d));
    repos?.domains.forEach((d) => set.add(d));
    return Array.from(set).sort();
  }, [papers, repos]);

  const q = query.trim().toLowerCase();

  const matchedPapers = useMemo(() => {
    if (!papers || tab === 'repos') return [];
    return papers.items.filter((p) => {
      if (domain !== 'ALL' && p.domain !== domain) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.core_intuition.toLowerCase().includes(q) ||
        p.domain.toLowerCase().includes(q) ||
        (p.arxiv_id || '').toLowerCase().includes(q)
      );
    });
  }, [papers, tab, domain, q]);

  const matchedRepos = useMemo(() => {
    if (!repos || tab === 'papers') return [];
    return repos.items.filter((r) => {
      if (domain !== 'ALL' && r.domain !== domain) return false;
      if (!q) return true;
      return (
        r.full_name.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.domain.toLowerCase().includes(q) ||
        (r.language || '').toLowerCase().includes(q)
      );
    });
  }, [repos, tab, domain, q]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
          <BookOpen className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">论文与 GitHub 检索库</h1>
          <p className="text-sm text-[var(--fg-subtle)]">
            全文检索往期全部精选论文（{papers?.count ?? 0}）与核验开源项目（{repos?.count ?? 0}）
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="card p-4 space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-subtle)]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索标题、关键词、arXiv ID、仓库名或编程语言…"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] py-2.5 pl-10 pr-4 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-indigo-500 focus:bg-[var(--surface)] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {([
              ['all', '全部'],
              ['papers', `论文 (${papers?.count ?? 0})`],
              ['repos', `开源 (${repos?.count ?? 0})`],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['ALL', ...allDomains].map((d) => (
              <button
                key={d}
                onClick={() => setDomain(d)}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${
                  domain === d
                    ? 'border-indigo-500 bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] text-[var(--fg-subtle)] hover:text-[var(--fg)]'
                }`}
              >
                {d === 'ALL' ? '全领域' : d}
              </button>
            ))}
          </div>
        </div>
      </div>

      {matchedPapers.length === 0 && matchedRepos.length === 0 ? (
        <div className="card p-10 text-center text-sm text-[var(--fg-muted)]">
          没有匹配 “{query}” 的内容，换个关键词试试。
        </div>
      ) : (
        <div className="space-y-6">
          {matchedPapers.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-[var(--fg-muted)]">
                论文 ({matchedPapers.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {matchedPapers.map((p) => (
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
            </section>
          )}
          {matchedRepos.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-[var(--fg-muted)]">
                GitHub 项目 ({matchedRepos.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {matchedRepos.map((r) => (
                  <GithubRepoCard
                    key={r.id}
                    repo={r}
                    read={isRead(r.id)}
                    bookmarked={isBookmarked(r.id)}
                    onToggleRead={onToggleRead}
                    onToggleBookmark={onToggleBookmark}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
