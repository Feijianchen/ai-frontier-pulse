import { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Code2,
  FlaskConical,
  Lock,
  Sparkles,
} from 'lucide-react';
import type { IssueData, LearningIndex, SavedBookmark } from '../types';
import { LearningLabCard } from '../components/LearningLabCard';
import { difficultyStyle } from '../lib/format';

interface LearningLabPageProps {
  issue: IssueData | null;
  loading: boolean;
  data: LearningIndex | null;
  completedLabs: string[];
  isBookmarked: (id: string) => boolean;
  onToggleBookmark: (b: Omit<SavedBookmark, 'saved_at'>) => void;
  onToggleLabDone: (cid: string) => void;
  onOpenIssueDate: (date: string) => void;
}

export function LearningLabPage({
  issue,
  loading,
  data,
  completedLabs,
  isBookmarked,
  onToggleBookmark,
  onToggleLabDone,
  onOpenIssueDate,
}: LearningLabPageProps) {
  const activeModuleId = useMemo(() => {
    if (!data) return 'm1';
    const current = data.modules.find((m) => m.topics.some((t) => !t.published));
    return current?.id || data.modules[0]?.id || 'm1';
  }, [data]);

  const [openModules, setOpenModules] = useState<Record<string, boolean>>({});
  const isModuleOpen = (id: string) =>
    id in openModules ? openModules[id] : id === activeModuleId;

  const toggleModule = (id: string) => {
    setOpenModules((prev) => ({
      ...prev,
      [id]: !isModuleOpen(id),
    }));
  };

  if (!data) {
    return <div className="card p-10 text-center text-[var(--fg-muted)]">加载学习路线中…</div>;
  }

  const pubPct = data.total_topics > 0 ? Math.round((data.published_count / data.total_topics) * 100) : 0;
  const hotLabs = data.hot_labs || [];
  const coreDoneCount = completedLabs.filter((cid) => !cid.startsWith('hot-')).length;
  const hotDoneCount = completedLabs.filter((cid) => cid.startsWith('hot-')).length;
  const corePct = data.total_topics > 0 ? Math.round((coreDoneCount / data.total_topics) * 100) : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
            <Code2 className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">AI 学习实验室</h1>
            <p className="text-sm text-[var(--fg-subtle)]">
              一/二/四/五 核心微实验 · 周六 迷你项目 · 周三/周日 热点专题实验
            </p>
          </div>
        </div>
      </div>

      {/* Current Issue Interactive Lab (Spotlight) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold tracking-tight">本期可运行实验</h2>
          <span className="section-eyebrow">Today&apos;s Lab</span>
        </div>
        {loading ? (
          <div className="h-64 animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
        ) : issue?.learning_lab ? (
          <LearningLabCard
            lab={issue.learning_lab}
            issueDate={issue.date}
            done={completedLabs.includes(issue.learning_lab.curriculum_id)}
            bookmarked={isBookmarked(issue.learning_lab.id)}
            onToggleDone={onToggleLabDone}
            onToggleBookmark={onToggleBookmark}
          />
        ) : (
          <div className="card p-6 text-sm text-[var(--fg-muted)]">本期暂无学习实验内容。</div>
        )}
      </section>

      {/* Compact Progress Strip */}
      <section className="space-y-4 pt-2 border-t border-[var(--border)]">
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-base font-bold tracking-tight">8 大核心基石路线图</h2>
            <span className="text-xs text-[var(--fg-subtle)]">默认仅展开当前进行中的模块</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
            <span className="text-indigo-600 dark:text-indigo-400">
              已解锁 {data.published_count}/{data.total_topics} ({pubPct}%)
            </span>
            <span className="text-emerald-600 dark:text-emerald-400">
              已打卡 {coreDoneCount}/{data.total_topics} ({corePct}%)
            </span>
          </div>
        </div>

        {/* Slim dual progress bar */}
        <div className="relative h-2 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-indigo-500/35 transition-all duration-300"
            style={{ width: `${Math.max(pubPct, data.published_count > 0 ? 3 : 0)}%` }}
          />
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${Math.max(corePct, coreDoneCount > 0 ? 3 : 0)}%` }}
          />
        </div>

        {/* Collapsible 8-Module Accordion */}
        <div className="archive-list">
          {data.modules.map((mod, mIdx) => {
            const open = isModuleOpen(mod.id);
            const modPub = mod.topics.filter((t) => t.published).length;
            const modDone = mod.topics.filter((t) => completedLabs.includes(t.id)).length;
            return (
              <div key={mod.id}>
                <button
                  onClick={() => toggleModule(mod.id)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-[var(--surface-subtle)]/65 transition-colors cursor-pointer"
                >
                  <span className="shrink-0 rounded-md bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white dark:bg-slate-100 dark:text-slate-900">
                    M{mIdx + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-bold text-[var(--fg)]">
                    {mod.name}
                  </span>
                  <span className="hidden sm:inline-block text-[11px] font-mono text-[var(--fg-subtle)]">
                    解锁 {modPub}/{mod.topics.length}
                  </span>
                  <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                    打卡 {modDone}/{mod.topics.length}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--fg-subtle)] transition-transform duration-150 ${
                      open ? 'rotate-180 text-indigo-500' : ''
                    }`}
                  />
                </button>

                {open && (
                  <div className="border-t border-[var(--border)] bg-[var(--surface-subtle)]/25 divide-y divide-[var(--border)]">
                    {mod.topics.map((topic) => {
                      const done = completedLabs.includes(topic.id);
                      return (
                        <div
                          key={topic.id}
                          className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 px-4 py-2.5 sm:pl-12 text-xs hover:bg-[var(--surface-subtle)]/60 transition-colors"
                        >
                          {topic.published ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                              <FlaskConical className="h-2.5 w-2.5" />
                              已解锁
                            </span>
                          ) : (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] text-[var(--fg-subtle)]">
                              <Lock className="h-2.5 w-2.5" />
                              待推送
                            </span>
                          )}
                          <span className="min-w-0 flex-1 truncate text-xs sm:text-[13px] font-medium text-[var(--fg)]">
                            {topic.title}
                          </span>
                          <span
                            className={`hidden md:inline-block shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${difficultyStyle(
                              topic.difficulty,
                            )}`}
                          >
                            {topic.difficulty}
                          </span>
                          <span className="hidden lg:inline-block shrink-0 text-[10px] text-[var(--fg-subtle)]">
                            {topic.type === 'mini_project' ? '迷你项目' : '微实验'}
                          </span>
                          {topic.published && topic.published_info && (
                            <button
                              onClick={() => onOpenIssueDate(topic.published_info!.issue_date)}
                              className="shrink-0 font-semibold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                            >
                              #{String(topic.published_info.issue_number).padStart(3, '0')} →
                            </button>
                          )}
                          <button
                            onClick={() => onToggleLabDone(topic.id)}
                            className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                              done
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                                : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--fg-muted)] hover:border-emerald-400'
                            }`}
                          >
                            <Check className="h-3 w-3" />
                            {done ? '完成' : '打卡'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Track 2: Dynamic Hot-Topic Labs (Compact List) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-600 text-white">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <h2 className="text-base font-bold">热点专题实验库（无限轨）</h2>
          </div>
          <span className="text-xs font-mono text-[var(--fg-subtle)]">
            已累积 {hotLabs.length} 篇 · 已打卡 {hotDoneCount}
          </span>
        </div>

        {hotLabs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)]/40 px-4 py-5 text-center text-xs text-[var(--fg-muted)]">
            将于下一个周三 / 周日（或 32 讲完成后）自动开始累积。
          </div>
        ) : (
          <div className="archive-list">
            {hotLabs.map((hl) => {
              const done = completedLabs.includes(hl.curriculum_id);
              return (
                <div
                  key={hl.curriculum_id}
                  className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 px-4 py-3 text-xs hover:bg-[var(--surface-subtle)]/60 transition-colors"
                >
                  <span className="shrink-0 font-mono text-[11px] text-[var(--fg-subtle)]">
                    {hl.issue_date}
                  </span>
                  <span className="shrink-0 rounded-md bg-violet-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    热点专题
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--fg)]">
                    {hl.title}
                  </span>
                  <span
                    className={`hidden sm:inline-block shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${difficultyStyle(
                      hl.difficulty,
                    )}`}
                  >
                    {hl.difficulty}
                  </span>
                  <button
                    onClick={() => onOpenIssueDate(hl.issue_date)}
                    className="shrink-0 font-semibold text-violet-600 hover:underline dark:text-violet-400 cursor-pointer"
                  >
                    打开 →
                  </button>
                  <button
                    onClick={() => onToggleLabDone(hl.curriculum_id)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                      done
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--fg-muted)] hover:border-emerald-400'
                    }`}
                  >
                    <Check className="h-3 w-3" />
                    {done ? '完成' : '打卡'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
