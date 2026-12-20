import { useMemo, useRef, useState } from 'react';
import {
  Archive,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FlaskConical,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CurriculumTopic,
  IssueSummary,
  LearningIndex,
  PapersIndex,
  ReposIndex,
  SavedBookmark,
  UserState,
  VendorsIndex,
} from '../types';
import { GithubRepoCard, PaperCard, VendorNewsCard } from '../components/Cards';
import { difficultyStyle } from '../lib/format';
import type { RouteKey } from '../components/Navbar';

export type ArchiveHubTab = 'archive' | 'saved';
export type ArchiveFilterType = 'all' | 'issues' | 'vendors' | 'papers' | 'repos' | 'labs';

const PAGE_SIZE = 20;

const KIND_LABEL: Record<SavedBookmark['kind'], string> = {
  vendor: '厂商动态',
  paper: '论文',
  repo: 'GitHub',
  lab: '学习实验',
};

interface ArchiveSavedPageProps {
  initialHubTab?: ArchiveHubTab;
  issues: IssueSummary[];
  vendors: VendorsIndex | null;
  papers: PapersIndex | null;
  repos: ReposIndex | null;
  learning: LearningIndex | null;
  userState: UserState;
  isRead: (id: string) => boolean;
  isBookmarked: (id: string) => boolean;
  onToggleRead: (id: string) => void;
  onToggleBookmark: (b: Omit<SavedBookmark, 'saved_at'>) => void;
  onSetNote: (id: string, text: string) => void;
  onExport: () => void;
  onImport: (jsonText: string) => boolean;
  onOpenIssueDate: (date: string, targetRoute?: RouteKey) => void;
}

export function ArchiveSavedPage({
  initialHubTab = 'archive',
  issues,
  vendors,
  papers,
  repos,
  learning,
  userState,
  isRead,
  isBookmarked,
  onToggleRead,
  onToggleBookmark,
  onSetNote,
  onExport,
  onImport,
  onOpenIssueDate,
}: ArchiveSavedPageProps) {
  const [hubTab, setHubTab] = useState<ArchiveHubTab>(initialHubTab);
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<ArchiveFilterType>('all');
  const [month, setMonth] = useState<string>('ALL');
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_SIZE);
  const fileRef = useRef<HTMLInputElement>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = onImport(text);
    setImportMsg(ok ? '已成功导入本地备份！' : '导入失败：文件不是有效的 JSON 备份。');
    setTimeout(() => setImportMsg(null), 3000);
    e.target.value = '';
  };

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

  const q = query.trim().toLowerCase();

  const matchedIssues = useMemo(() => {
    if (filterType !== 'all' && filterType !== 'issues') return [];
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
  }, [issues, filterType, month, q]);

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
    if (!vendors || (filterType !== 'all' && filterType !== 'vendors')) return [];
    return vendors.items.filter((v) => {
      if (month !== 'ALL' && (v.issue_date || v.date).slice(0, 7) !== month) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.vendor.toLowerCase().includes(q) ||
        v.summary.toLowerCase().includes(q)
      );
    });
  }, [vendors, filterType, month, q]);

  const matchedPapers = useMemo(() => {
    if (!papers || (filterType !== 'all' && filterType !== 'papers')) return [];
    return papers.items.filter((p) => {
      const im = (p.issue_date || p.published_at || '').slice(0, 7);
      if (month !== 'ALL' && im !== month) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.core_intuition.toLowerCase().includes(q) ||
        (p.arxiv_id || '').toLowerCase().includes(q)
      );
    });
  }, [papers, filterType, month, q]);

  const matchedRepos = useMemo(() => {
    if (!repos || (filterType !== 'all' && filterType !== 'repos')) return [];
    return repos.items.filter((r) => {
      if (month !== 'ALL' && (r.issue_date || '').slice(0, 7) !== month) return false;
      if (!q) return true;
      return (
        r.full_name.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        (r.language || '').toLowerCase().includes(q)
      );
    });
  }, [repos, filterType, month, q]);

  const matchedLabs = useMemo(() => {
    if (filterType !== 'all' && filterType !== 'labs') return [];
    return allLabTopics.filter((t) => {
      if (filterType === 'all' && !q && !t.published) return false;
      if (month !== 'ALL' && (!t.published_info || !t.published_info.issue_date.startsWith(month))) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.module_name.toLowerCase().includes(q) ||
        t.learning_objectives.some((o) => o.toLowerCase().includes(q))
      );
    });
  }, [allLabTopics, filterType, month, q]);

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
            {hubTab === 'archive' ? <Archive className="h-5 w-5" /> : <Bookmark className="h-5 w-5" />}
          </span>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">归档检索与收藏笔记</h1>
            <p className="text-sm text-[var(--fg-subtle)]">
              每天独立 JSON 永久存档 · 个人收藏与笔记存于浏览器本地（支持 JSON 导入/导出）
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 text-xs font-semibold">
          <button
            onClick={() => setHubTab('archive')}
            className={`rounded-lg px-3 py-1.5 transition-colors cursor-pointer ${
              hubTab === 'archive'
                ? 'bg-indigo-600 text-white'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
            }`}
          >
            历期归档 ({issues.length})
          </button>
          <button
            onClick={() => setHubTab('saved')}
            className={`rounded-lg px-3 py-1.5 transition-colors cursor-pointer ${
              hubTab === 'saved'
                ? 'bg-indigo-600 text-white'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
            }`}
          >
            收藏笔记 ({userState.bookmarks.length})
          </button>
        </div>
      </div>

      {hubTab === 'archive' ? (
        <div className="space-y-6">
          <div className="card p-4 space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-subtle)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisibleLimit(PAGE_SIZE);
                }}
                placeholder="全文检索历期日报、厂商动态、论文、arXiv ID、GitHub 仓库或实验主题…"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] py-2.5 pl-10 pr-4 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-indigo-500 focus:bg-[var(--surface)] focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {([
                ['all', '全部'],
                ['issues', `日报 (${issues.length})`],
                ['vendors', `厂商 (${vendors?.count ?? 0})`],
                ['papers', `论文 (${papers?.count ?? 0})`],
                ['repos', `开源 (${repos?.count ?? 0})`],
                ['labs', `实验 (${allLabTopics.filter((t) => t.published).length})`],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => {
                    setFilterType(key);
                    setVisibleLimit(PAGE_SIZE);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    filterType === key
                      ? 'bg-indigo-600 text-white'
                      : 'bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[var(--fg-subtle)]">月份：</span>
              {['ALL', ...allMonths].map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setMonth(m);
                    setVisibleLimit(PAGE_SIZE);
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
          </div>

          {totalMatches === 0 ? (
            <div className="card p-10 text-center text-sm text-[var(--fg-muted)]">
              没有找到匹配内容{query ? ` “${query}”` : ''}。
            </div>
          ) : (
            <div className="space-y-8">
              {groupedIssues.length > 0 && (
                <section className="space-y-3">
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
                              <span className="font-mono text-xs text-[var(--fg-subtle)]">{iss.date}</span>
                              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--fg-subtle)]">
                                <Clock className="h-3 w-3" />约 {iss.reading_time_min} 分钟
                              </span>
                              {iss.verified && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                  <ShieldCheck className="h-3 w-3" />已核验
                                </span>
                              )}
                            </div>
                            <h3 className="text-base font-bold leading-snug">{iss.title}</h3>
                            <p className="text-xs text-[var(--fg-muted)] line-clamp-2">{iss.summary}</p>
                            <div className="flex flex-wrap gap-2 text-[11px] text-[var(--fg-subtle)]">
                              <button onClick={() => onOpenIssueDate(iss.date, 'vendors')} className="hover:text-indigo-500 cursor-pointer">
                                厂商 {iss.counts.vendor_news}
                              </button>
                              <span>·</span>
                              <button onClick={() => onOpenIssueDate(iss.date, 'papers')} className="hover:text-indigo-500 cursor-pointer">
                                论文 {iss.counts.papers}
                              </button>
                              <span>·</span>
                              <button onClick={() => onOpenIssueDate(iss.date, 'repos')} className="hover:text-indigo-500 cursor-pointer">
                                开源 {iss.counts.github_projects}
                              </button>
                              <span>·</span>
                              <button onClick={() => onOpenIssueDate(iss.date, 'lab')} className="hover:text-indigo-500 cursor-pointer">
                                实验 {iss.counts.learning_lab}
                              </button>
                            </div>
                          </div>
                          <button
                            onClick={() => onOpenIssueDate(iss.date, 'vendors')}
                            className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                          >
                            切换到本期 →
                          </button>
                        </article>
                      ))}
                    </div>
                  ))}
                </section>
              )}

              {matchedVendors.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-sm font-bold text-[var(--fg-muted)]">厂商动态 ({matchedVendors.length})</h2>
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

              {matchedPapers.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-sm font-bold text-[var(--fg-muted)]">论文 ({matchedPapers.length})</h2>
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

              {matchedRepos.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-sm font-bold text-[var(--fg-muted)]">GitHub 开源 ({matchedRepos.length})</h2>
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

              {matchedLabs.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-sm font-bold text-[var(--fg-muted)]">学习实验 ({matchedLabs.length})</h2>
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
                          <span className={`rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${difficultyStyle(topic.difficulty)}`}>
                            {topic.difficulty}
                          </span>
                        </div>
                        <h3 className="text-base font-bold leading-snug">{topic.title}</h3>
                        <p className="text-xs text-[var(--fg-muted)]">
                          {topic.published_info?.summary || topic.learning_objectives.join('；')}
                        </p>
                        {topic.published && topic.published_info && (
                          <div className="mt-auto pt-2 flex items-center justify-between border-t border-[var(--border)] text-xs">
                            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              #{String(topic.published_info.issue_number).padStart(3, '0')} · {topic.published_info.issue_date}
                            </span>
                            <button
                              onClick={() => onOpenIssueDate(topic.published_info!.issue_date, 'lab')}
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
                <div className="text-center">
                  <button
                    onClick={() => setVisibleLimit((v) => v + PAGE_SIZE)}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-xs font-semibold hover:border-indigo-400 cursor-pointer"
                  >
                    加载更多（每类当前显示前 {visibleLimit} 条）
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: '已读条目', value: userState.readIds.length },
                { label: '已收藏', value: userState.bookmarks.length },
                { label: '已完成实验', value: userState.completedLabs.length },
                { label: '笔记条数', value: Object.keys(userState.notes).length },
              ].map((stat) => (
                <div key={stat.label} className="card p-3.5 text-center">
                  <div className="font-mono text-xl font-extrabold text-indigo-600 dark:text-indigo-400">
                    {stat.value}
                  </div>
                  <div className="text-[11px] text-[var(--fg-subtle)]">{stat.label}</div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onExport}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold hover:border-indigo-400 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                导出备份
              </button>
              <button
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                导入备份
              </button>
              <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleFile} />
            </div>
          </div>

          {importMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              {importMsg}
            </div>
          )}

          {userState.bookmarks.length === 0 ? (
            <div className="card p-10 text-center space-y-2 text-[var(--fg-muted)]">
              <p className="text-sm font-medium">还没有收藏任何条目</p>
              <p className="text-xs text-[var(--fg-subtle)]">
                在各专栏任意卡片右上角点击书签图标，即可在此沉淀笔记。
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {userState.bookmarks.map((bm) => (
                <article key={bm.id} className="card p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                          {KIND_LABEL[bm.kind]}
                        </span>
                        <span className="text-xs text-[var(--fg-subtle)]">{bm.subtitle}</span>
                      </div>
                      <h3 className="text-base font-bold">{bm.title}</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      {bm.url && (
                        <a
                          href={bm.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-[var(--surface-subtle)] dark:text-indigo-400"
                        >
                          原文 <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      <button
                        onClick={() => onToggleBookmark(bm)}
                        title="移除收藏"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--fg-subtle)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <textarea
                    value={userState.notes[bm.id] || ''}
                    onChange={(e) => onSetNote(bm.id, e.target.value)}
                    rows={2}
                    placeholder="写下你的理解、疑问或后续想复现的思路（自动保存在本地）…"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 text-xs leading-relaxed text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-indigo-500 focus:bg-[var(--surface)] focus:outline-none"
                  />
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
