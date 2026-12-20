import { Check, CheckCircle2, Code2, FlaskConical, Lock, Sparkles } from 'lucide-react';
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
  if (!data) {
    return <div className="card p-10 text-center text-[var(--fg-muted)]">加载学习路线中…</div>;
  }

  const pct = data.total_topics > 0 ? Math.round((completedLabs.length / data.total_topics) * 100) : 0;
  const pubPct = data.total_topics > 0 ? Math.round((data.published_count / data.total_topics) * 100) : 0;
  const hotLabs = data.hot_labs || [];
  const coreDoneCount = completedLabs.filter((cid) => !cid.startsWith('hot-')).length;
  const hotDoneCount = completedLabs.filter((cid) => cid.startsWith('hot-')).length;
  const corePct = data.total_topics > 0 ? Math.round((coreDoneCount / data.total_topics) * 100) : 0;
  void pct;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
            <Code2 className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">AI 学习实验室</h1>
            <p className="text-sm text-[var(--fg-subtle)]">
              双轨制排期：一/二/四/五 核心微实验 · 周六 迷你项目 · 周三/周日 热点专题实验（32 讲完成后自动无限扩展）
            </p>
          </div>
        </div>
      </div>

      {/* Current Issue Interactive Lab */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight">
          本期可运行微实验 / 迷你项目
        </h2>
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

      {/* Progress Summary */}
      <div className="card p-5 grid gap-5 sm:grid-cols-3">
        <div>
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <span className="text-[var(--fg-muted)]">核心路线个人打卡</span>
            <span className="font-mono text-emerald-600 dark:text-emerald-400">
              {coreDoneCount} / {data.total_topics} ({corePct}%)
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300"
              style={{ width: `${Math.max(corePct, coreDoneCount > 0 ? 4 : 0)}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <span className="text-[var(--fg-muted)]">核心路线已解锁</span>
            <span className="font-mono text-indigo-600 dark:text-indigo-400">
              {data.published_count} / {data.total_topics} ({pubPct}%)
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
              style={{ width: `${Math.max(pubPct, data.published_count > 0 ? 4 : 0)}%` }}
            />
          </div>
        </div>

        <div className="flex flex-col justify-center rounded-xl bg-[var(--surface-subtle)] px-4 py-2.5">
          <div className="text-[11px] font-medium text-[var(--fg-subtle)]">热点专题实验库（无限轨）</div>
          <div className="mt-0.5 flex items-baseline gap-2">
            <span className="font-mono text-lg font-extrabold text-violet-600 dark:text-violet-400">
              {hotLabs.length}
            </span>
            <span className="text-xs text-[var(--fg-muted)]">篇已发布 · 已打卡 {hotDoneCount}</span>
          </div>
        </div>
      </div>

      {/* Modules Grid */}
      <div className="space-y-5">
        {data.modules.map((mod, mIdx) => {
          const modDone = mod.topics.filter((t) => completedLabs.includes(t.id)).length;
          return (
            <section key={mod.id} className="card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white dark:bg-slate-100 dark:text-slate-900">
                      M{mIdx + 1}
                    </span>
                    <h2 className="text-base font-bold sm:text-lg">{mod.name}</h2>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--fg-subtle)]">{mod.summary}</p>
                </div>
                <span className="font-mono text-xs text-[var(--fg-muted)]">
                  已完成 {modDone}/{mod.topics.length}
                </span>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {mod.topics.map((topic) => {
                  const done = completedLabs.includes(topic.id);
                  return (
                    <div
                      key={topic.id}
                      className={`rounded-xl border p-4 flex flex-col gap-2.5 transition-colors ${
                        topic.published
                          ? 'border-indigo-200 bg-indigo-50/40 dark:border-indigo-500/30 dark:bg-indigo-500/[0.06]'
                          : 'border-[var(--border)] bg-[var(--surface-subtle)]/50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {topic.published ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                              <FlaskConical className="h-3 w-3" />
                              已解锁
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 text-[11px] text-[var(--fg-subtle)]">
                              <Lock className="h-3 w-3" />
                              待推送
                            </span>
                          )}
                          <span
                            className={`rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${difficultyStyle(
                              topic.difficulty,
                            )}`}
                          >
                            {topic.difficulty}
                          </span>
                          <span className="text-[11px] text-[var(--fg-subtle)]">
                            {topic.type === 'mini_project' ? '迷你项目' : '微实验'}
                          </span>
                        </div>
                        <button
                          onClick={() => onToggleLabDone(topic.id)}
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                            done
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                              : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--fg-muted)] hover:border-emerald-400'
                          }`}
                        >
                          <Check className="h-3 w-3" />
                          {done ? '完成' : '打卡'}
                        </button>
                      </div>

                      <h3 className="text-sm font-bold leading-snug">{topic.title}</h3>

                      <ul className="space-y-1 text-xs text-[var(--fg-muted)]">
                        {topic.learning_objectives.map((obj, idx) => (
                          <li key={idx} className="flex gap-1.5">
                            <span className="text-indigo-500">•</span>
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>

                      {topic.published && topic.published_info && (
                        <div className="mt-auto pt-2 flex items-center justify-between border-t border-indigo-200/60 dark:border-indigo-500/20 text-xs">
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-3 w-3" />
                            #{String(topic.published_info.issue_number).padStart(3, '0')} · {topic.published_info.issue_date}
                          </span>
                          <button
                            onClick={() => onOpenIssueDate(topic.published_info!.issue_date)}
                            className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                          >
                            打开实验 →
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Track 2: Dynamic Hot-Topic & Advanced Labs */}
      <section className="card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-600 text-white">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-base font-bold sm:text-lg">热点专题 &amp; 进阶实验库（无限扩展轨）</h2>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--fg-subtle)]">
              每周三、周日自动围绕当周新模型/重磅论文生成独立可运行实验；全部 32 讲核心基石解锁完毕后，每日自动无缝切换到本轨道持续更新。
            </p>
          </div>
          <span className="font-mono text-xs text-[var(--fg-muted)]">
            已累积 {hotLabs.length} 篇
          </span>
        </div>

        {hotLabs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)]/50 p-6 text-center text-xs text-[var(--fg-muted)]">
            暂无已发布的热点专题实验 — 将于下一个周三 / 周日（或 32 讲完成后）自动开始累积。
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {hotLabs.map((hl) => {
              const done = completedLabs.includes(hl.curriculum_id);
              return (
                <div
                  key={hl.curriculum_id}
                  className="rounded-xl border border-violet-200 bg-violet-50/40 p-4 flex flex-col gap-2.5 dark:border-violet-500/30 dark:bg-violet-500/[0.06]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-violet-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                        热点专题
                      </span>
                      <span
                        className={`rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${difficultyStyle(
                          hl.difficulty,
                        )}`}
                      >
                        {hl.difficulty}
                      </span>
                      <span className="text-[11px] text-[var(--fg-subtle)]">{hl.module_name}</span>
                    </div>
                    <button
                      onClick={() => onToggleLabDone(hl.curriculum_id)}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                        done
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--fg-muted)] hover:border-emerald-400'
                      }`}
                    >
                      <Check className="h-3 w-3" />
                      {done ? '完成' : '打卡'}
                    </button>
                  </div>
                  <h3 className="text-sm font-bold leading-snug">{hl.title}</h3>
                  <p className="text-xs leading-relaxed text-[var(--fg-muted)]">{hl.summary}</p>
                  <div className="mt-auto pt-2 flex items-center justify-between border-t border-violet-200/60 dark:border-violet-500/20 text-xs">
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" />
                      #{String(hl.issue_number).padStart(3, '0')} · {hl.issue_date}
                    </span>
                    <button
                      onClick={() => onOpenIssueDate(hl.issue_date)}
                      className="font-semibold text-violet-600 hover:underline dark:text-violet-400 cursor-pointer"
                    >
                      打开实验 →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
