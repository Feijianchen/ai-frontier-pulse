import { useMemo, useState } from 'react';
import {
  Archive,
  Calendar,
  CheckCircle2,
  Clock,
  FlaskConical,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type {
  CurriculumTopic,
  IssueSummary,
  LearningIndex,
  PapersIndex,
  ReposIndex,
  SavedBookmark,
  VendorsIndex,
} from '../types';
import { GithubRepoCard, PaperCard, VendorNewsCard } from '../components/Cards';
import { difficultyStyle } from '../lib/format';

export type ArchiveTab = 'all' | 'issues' | 'vendors' | 'papers' | 'repos' | 'labs';

const PAGE_SIZE = 20;

interface ArchiveSearchPageProps {
  issues: IssueSummary[];
  vendors: VendorsIndex | null;
  papers: PapersIndex | null;
  repos: ReposIndex | null;
  learning: LearningIndex | null;
  initialTab?: ArchiveTab;
  isRead: (id: string) => boolean;
  isBookmarked: (id: string) => boolean;
  onToggleRead: (id: string) => void;
  onToggleBookmark: (b: Omit<SavedBookmark, 'saved_at'>) => void;
  onOpenIssueDate: (date: string, sectionId?: string) => void;
}

export function ArchiveSearchPage({
  issues,
  vendors,
  papers,
  repos,
  learning,
  initialTab = 'all',
  isRead,
  isBookmarked,
  onToggleRead,
  onToggleBookmark,
  onOpenIssueDate,
}: ArchiveSearchPageProps) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<ArchiveTab>(initialTab);
  const [month, setMonth] = useState<string>('ALL');
  const [domain, setDomain] = useState<string>('ALL');
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_SIZE);

  const allMonths = useMemo(() => {
    const set = new Set<string>();
    issues.forEach((i) => set.add(i.date.slice(0, 7)));
    vendors?.items.forEach((v) => set.add((v.issue_date || v.date).slice(0, 7)));
    papers?.items.forEach((p) => {
      const d = p.issue_date || p.published_at;
      if (d) set.add(d.slice(0, 7));
    });
    repos?.items.forEach((r) => {
      if (r.issue_date) set.add(r.issue_date.slice(0, 7));
    });
    learning?.hot_labs?.forEach((h) => {
      if (h.issue_date) set.add(h.issue_date.slice(0, 7));
    });
    return Array.from(set).filter((m) => /^\d{4}-\d{2}$/.test(m)).sort().reverse();
  }, [issues, vendors, papers, repos, learning]);

  const allDomains = useMemo(() => {
    const set = new Set<string>();
    papers?.domains.forEach((d) => set.add(d));
    repos?.domains.forEach((d) => set.add(d));
    return Array.from(set).sort();
  }, [papers, repos]);

  const allLabTopics: CurriculumTopic[] = useMemo(() => {
    if (!learning) return [];
    const core = learning.modules.flatMap((m) => m.topics);
    const hot: CurriculumTopic[] = (learning.hot_labs || []).map((hl) => ({
      id: hl.curriculum_id,
      module_id: 'hot',
      module_name: hl.module_name || '热点专题实验',
      title: hl.title,
      type: hl.type || 'hot_topic_lab',
      difficulty: hl.difficulty || '进阶',
      prerequisites: [],
      learning_objectives: hl.concepts || [],
      published: true,
      published_info: {
        issue_date: hl.issue_date,
        issue_number: hl.issue_number,
        title: hl.title,
        type: hl.type,
        difficulty: hl.difficulty,
        code_verified: hl.code_verified,
        summary: hl.summary,
      },
    }));
    return [...hot, ...core];
  }, [learning]);

  const publishedLabCount = useMemo(
    () => allLabTopics.filter((t) => t.published).length,
    [allLabTopics],
  );

  const q = query.trim().toLowerCase();

  const matchedIssues = useMemo(() => {
    if (tab !== 'all' && tab !== 'issues') return [];
    return issues.filter((iss) => {
      if (month !== 'ALL' && !iss.date.startsWith(month)) return false;
      if (!q) return true;
      return (
        iss.title.toLowerCase().includes(q) ||
        iss.summary.toLowerCase().includes(q) ||
        iss.date.includes(q) ||
        `#${iss.issue_number}`.includes(q)
      );
    });
  }, [issues, tab, month, q]);

  const groupedIssues = useMemo(() => {
    const map = new Map<string, IssueSummary[]>();
    matchedIssues.slice(0, visibleLimit).forEach((iss) => {
      const m = iss.date.slice(0, 7);
      const list = map.get(m) || [];
      list.push(iss);
      map.set(m, list);
    });
    return Array.from(map.entries());
  }, [matchedIssues, visibleLimit]);

  const matchedVendors = useMemo(() => {
    if (!vendors || (tab !== 'all' && tab !== 'vendors')) return [];
    return vendors.items.filter((v) => {
      const itemMonth = (v.issue_date || v.date).slice(0, 7);
      if (month !== 'ALL' && itemMonth !== month) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.vendor.toLowerCase().includes(q) ||
        v.summary.toLowerCase().includes(q) ||
        v.change_type.toLowerCase().includes(q) ||
        (v.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [vendors, tab, month, q]);

  const matchedPapers = useMemo(() => {
    if (!papers || (tab !== 'all' && tab !== 'papers')) return [];
    return papers.items.filter((p) => {
      const itemMonth = (p.issue_date || p.published_at || '').slice(0, 7);
      if (month !== 'ALL' && itemMonth !== month) return false;
      if (domain !== 'ALL' && p.domain !== domain) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.core_intuition.toLowerCase().includes(q) ||
        p.domain.toLowerCase().includes(q) ||
        (p.arxiv_id || '').toLowerCase().includes(q)
      );
    });
  }, [papers, tab, month, domain, q]);

  const matchedRepos = useMemo(() => {
    if (!repos || (tab !== 'all' && tab !== 'repos')) return [];
    return repos.items.filter((r) => {
      const itemMonth = (r.issue_date || '').slice(0, 7);
      if (month !== 'ALL' && itemMonth !== month) return false;
      if (domain !== 'ALL' && r.domain !== domain) return false;
      if (!q) return true;
      return (
        r.full_name.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.domain.toLowerCase().includes(q) ||
        (r.language || '').toLowerCase().includes(q)
      );
    });
  }, [repos, tab, month, domain, q]);

  const matchedLabs = useMemo(() => {
    if (tab !== 'all' && tab !== 'labs') return [];
    return allLabTopics.filter((t) => {
      if (tab === 'all' && !q && !t.published) return false;
      if (month !== 'ALL') {
        if (!t.published_info || !t.published_info.issue_date.startsWith(month)) return false;
      }
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.module_name.toLowerCase().includes(q) ||
        t.learning_objectives.some((o) => o.toLowerCase().includes(q)) ||
        (t.published_info?.summary || '').toLowerCase().includes(q)
      );
    });
  }, [allLabTopics, tab, month, q]);

  const totalMatches =
    matchedIssues.length +
    matchedVendors.length +
    matchedPapers.length +
    matchedRepos.length +
    matchedLabs.length;

  const hasMore =
    matchedIssues.length > visibleLimit ||
    matchedVendors.length > visibleLimit ||
    matchedPapers.length > visibleLimit ||
    matchedRepos.length > visibleLimit ||
    matchedLabs.length > visibleLimit;

  const resetLimit = () => setVisibleLimit(PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
          <Archive className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">历期归档与全站检索</h1>
          <p className="text-sm text-[var(--fg-subtle)]">
            每天独立 JSON 永久存档于 Git 仓库 · 按月分组 + 分页加载，覆盖全部 5 类内容（共 {issues.length} 期）
          </p>
        </div>
      </div>

      {/* Unified Search & Filters */}
      <div className="card p-4 space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-subtle)]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              resetLimit();
            }}
            placeholder="全文检索历期日报、厂商动态、论文标题、arXiv ID、GitHub 仓库或实验主题…"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] py-2.5 pl-10 pr-4 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-indigo-500 focus:bg-[var(--surface)] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {([
            ['all', '全部'],
            ['issues', `历期日报 (${issues.length})`],
            ['vendors', `厂商动态 (${vendors?.count ?? 0})`],
            ['papers', `论文 (${papers?.count ?? 0})`],
            ['repos', `开源 (${repos?.count ?? 0})`],
            ['labs', `学习实验 (${publishedLabCount}/${allLabTopics.length})`],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => {
                setTab(key);
                resetLimit();
              }}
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

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[var(--fg-subtle)]">月份：</span>
            {['ALL', ...allMonths].map((m) => (
              <button
                key={m}
                onClick={() => {
                  setMonth(m);
                  resetLimit();
                }}
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium cursor-pointer ${
                  month === m
                    ? 'border-indigo-500 bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] text-[var(--fg-subtle)] hover:text-[var(--fg)]'
                }`}
              >
                {m === 'ALL' ? '全部月份' : m}
              </button>
            ))}
          </div>

          {allDomains.length > 0 && (tab === 'all' || tab === 'papers' || tab === 'repos') && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[var(--fg-subtle)]">领域：</span>
              {['ALL', ...allDomains].map((d) => (
                <button
                  key={d}
                  onClick={() => {
                    setDomain(d);
                    resetLimit();
                  }}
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
          )}
        </div>
      </div>

      {totalMatches === 0 ? (
        <div className="card p-10 text-center text-sm text-[var(--fg-muted)]">
          当前筛选条件下没有找到匹配内容{query ? ` “${query}”` : ''}。
        </div>
      ) : (
        <div className="space-y-8">
          {/* 1. Daily Issues grouped by month */}
          {groupedIssues.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-sm font-bold text-[var(--fg-muted)]">
                历期日报存档 ({matchedIssues.length})
              </h2>
              {groupedIssues.map(([mKey, list]) => (
                <div key={mKey} className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold text-[var(--fg-subtle)]">
                    <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                    <span>{mKey}</span>
                    <span className="font-sans font-normal">({list.length} 期)</span>
                  </div>
                  <div className="grid gap-3">
                    {list.map((iss) => (
                      <article
                        key={iss.date}
                        className="card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                              #{String(iss.issue_number).padStart(3, '0')}
                            </span>
                            <span className="font-mono text-xs text-[var(--fg-subtle)]">
                              {iss.date}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--fg-subtle)]">
                              <Clock className="h-3 w-3" />约 {iss.reading_time_min} 分钟
                            </span>
                            {iss.verified && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                <ShieldCheck className="h-3 w-3" />
                                已核验
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-bold leading-snug">{iss.title}</h3>
                          <p className="text-xs leading-relaxed text-[var(--fg-muted)] line-clamp-2">
                            {iss.summary}
                          </p>
                          <div className="flex flex-wrap gap-2 pt-0.5 text-[11px] text-[var(--fg-subtle)]">
                            <span>厂商 {iss.counts.vendor_news}</span>
                            <span>·</span>
                            <span>论文 {iss.counts.papers}</span>
                            <span>·</span>
                            <span>开源 {iss.counts.github_projects}</span>
                            <span>·</span>
                            <span>实验 {iss.counts.learning_lab}</span>
                          </div>
                        </div>
                        <button
                          onClick={() => onOpenIssueDate(iss.date)}
                          className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer"
                        >
                          阅读本期 →
                        </button>
                      </article>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* 2. Vendor News */}
          {matchedVendors.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-[var(--fg-muted)]">
                厂商动态 ({matchedVendors.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {matchedVendors.slice(0, visibleLimit).map((item) => (
                  <VendorNewsCard
                    key={item.id}
                    item={item}
                    read={isRead(item.id)}
                    bookmarked={isBookmarked(item.id)}
                    onToggleRead={onToggleRead}
                    onToggleBookmark={onToggleBookmark}
                  />
                ))}
              </div>
            </section>
          )}

          {/* 3. Papers */}
          {matchedPapers.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-[var(--fg-muted)]">
                论文 ({matchedPapers.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {matchedPapers.slice(0, visibleLimit).map((p) => (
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

          {/* 4. GitHub Repos */}
          {matchedRepos.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-[var(--fg-muted)]">
                GitHub 项目 ({matchedRepos.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {matchedRepos.slice(0, visibleLimit).map((r) => (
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

          {/* 5. Learning Labs */}
          {matchedLabs.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-[var(--fg-muted)]">
                学习实验与专题 ({matchedLabs.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {matchedLabs.slice(0, visibleLimit).map((topic) => (
                  <article key={topic.id} className="card p-5 flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          topic.published
                            ? 'bg-indigo-600 text-white'
                            : 'bg-[var(--surface-subtle)] text-[var(--fg-subtle)] border border-[var(--border)]'
                        }`}
                      >
                        <FlaskConical className="h-3 w-3" />
                        {topic.published ? '已发布' : '待解锁'}
                      </span>
                      <span className="text-xs text-[var(--fg-subtle)]">{topic.module_name}</span>
                      <span
                        className={`rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${difficultyStyle(
                          topic.difficulty,
                        )}`}
                      >
                        {topic.difficulty}
                      </span>
                    </div>
                    <h3 className="text-base font-bold leading-snug">{topic.title}</h3>
                    <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
                      {topic.published_info?.summary || topic.learning_objectives.join('；')}
                    </p>
                    {topic.published && topic.published_info && (
                      <div className="mt-auto pt-2 flex items-center justify-between border-t border-[var(--border)] text-xs">
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          #{String(topic.published_info.issue_number).padStart(3, '0')} · {topic.published_info.issue_date}
                        </span>
                        <button
                          onClick={() => onOpenIssueDate(topic.published_info!.issue_date, 'sec-lab')}
                          className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                        >
                          打开实验 →
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}

          {hasMore && (
            <div className="text-center pt-2">
              <button
                onClick={() => setVisibleLimit((v) => v + PAGE_SIZE)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-xs font-semibold text-[var(--fg)] hover:border-indigo-400 cursor-pointer"
              >
                加载更多（每类当前显示前 {visibleLimit} 条）
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
