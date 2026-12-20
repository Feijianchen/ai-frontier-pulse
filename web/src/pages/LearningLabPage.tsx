import { Check, CheckCircle2, Code2, FlaskConical, Lock } from 'lucide-react';
import type { LearningIndex } from '../types';
import { difficultyStyle } from '../lib/format';

interface LearningLabPageProps {
  data: LearningIndex | null;
  completedLabs: string[];
  onToggleLabDone: (cid: string) => void;
  onOpenIssueDate: (date: string) => void;
}

export function LearningLabPage({
  data,
  completedLabs,
  onToggleLabDone,
  onOpenIssueDate,
}: LearningLabPageProps) {
  if (!data) {
    return <div className="card p-10 text-center text-[var(--fg-muted)]">加载学习路线中…</div>;
  }

  const pct = data.total_topics > 0 ? Math.round((completedLabs.length / data.total_topics) * 100) : 0;
  const pubPct = data.total_topics > 0 ? Math.round((data.published_count / data.total_topics) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
            <Code2 className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">AI 专业大三成长路线图</h1>
            <p className="text-sm text-[var(--fg-subtle)]">
              8 大核心模块 · {data.total_topics} 个循序渐进微实验与周末迷你项目（去重推进，拒绝碎片化）
            </p>
          </div>
        </div>
      </div>

      {/* Progress Summary */}
      <div className="card p-5 grid gap-5 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <span className="text-[var(--fg-muted)]">个人打卡完成度</span>
            <span className="font-mono text-emerald-600 dark:text-emerald-400">
              {completedLabs.length} / {data.total_topics} ({pct}%)
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300"
              style={{ width: `${Math.max(pct, completedLabs.length > 0 ? 4 : 0)}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <span className="text-[var(--fg-muted)]">日报已连载解锁</span>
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
    </div>
  );
}
