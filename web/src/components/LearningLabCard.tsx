import { useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  FlaskConical,
  Terminal,
} from 'lucide-react';
import type { LearningLabItem, SavedBookmark } from '../types';
import { difficultyStyle } from '../lib/format';

export function LearningLabCard({
  lab,
  issueDate,
  done,
  bookmarked,
  onToggleDone,
  onToggleBookmark,
}: {
  lab: LearningLabItem;
  issueDate: string;
  done: boolean;
  bookmarked: boolean;
  onToggleDone: (cid: string) => void;
  onToggleBookmark: (b: Omit<SavedBookmark, 'saved_at'>) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [showOutput, setShowOutput] = useState(true);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(lab.code_snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <article className="card overflow-hidden">
      <div className="border-b border-[var(--border)] bg-gradient-to-r from-indigo-500/8 via-violet-500/6 to-transparent p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-semibold text-white ${
                lab.type === 'hot_topic_lab'
                  ? 'bg-violet-600'
                  : lab.type === 'mini_project'
                    ? 'bg-amber-600'
                    : 'bg-indigo-600'
              }`}
            >
              <FlaskConical className="h-3.5 w-3.5" />
              {lab.type === 'mini_project'
                ? '周末迷你项目'
                : lab.type === 'hot_topic_lab'
                  ? '热点专题实验'
                  : '核心路线微实验'}
            </span>
            <span className="rounded-md bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 text-xs text-[var(--fg-muted)]">
              {lab.module_name}
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 text-xs font-medium ${difficultyStyle(
                lab.difficulty,
              )}`}
            >
              {lab.difficulty}
            </span>
            {lab.code_verified && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Python 实测零报错
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onToggleDone(lab.curriculum_id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                done
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-indigo-400 hover:text-[var(--fg)]'
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              {done ? '已打卡完成' : '标记完成'}
            </button>
            <button
              onClick={() =>
                onToggleBookmark({
                  id: lab.id,
                  kind: 'lab',
                  title: lab.title,
                  subtitle: lab.module_name,
                  issue_date: issueDate,
                })
              }
              title={bookmarked ? '取消收藏' : '收藏实验'}
              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                bookmarked
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-600 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-subtle)] hover:text-[var(--fg)]'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        <h3 className="mt-3 text-lg font-bold tracking-tight sm:text-xl">{lab.title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">{lab.summary}</p>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        <div>
          <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
            核心知识点拆解
          </h4>
          <ul className="space-y-2 text-sm leading-relaxed text-[var(--fg-muted)]">
            {lab.concepts.map((c, idx) => (
              <li key={idx} className="flex gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Code block */}
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-slate-100">
          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 py-2 text-xs">
            <span className="font-mono text-slate-300">
              {lab.curriculum_id}.py · Python 3 标准库零依赖
            </span>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
              {copied ? '已复制' : '复制代码'}
            </button>
          </div>
          <pre className="overflow-x-auto p-4 text-xs leading-6 sm:text-[13px]">
            <code>{lab.code_snippet}</code>
          </pre>

          {lab.verified_stdout && (
            <div className="border-t border-slate-800 bg-slate-900/60">
              <button
                onClick={() => setShowOutput((v) => !v)}
                className="flex w-full items-center justify-between px-4 py-2 text-xs text-emerald-400 hover:bg-slate-900 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Terminal className="h-3.5 w-3.5" />
                  CI / 校验器实测输出 (stdout)
                </span>
                {showOutput ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
              {showOutput && (
                <pre className="overflow-x-auto border-t border-slate-800/80 px-4 py-3 text-xs leading-relaxed text-emerald-200/90">
                  <code>{lab.verified_stdout}</code>
                </pre>
              )}
            </div>
          )}
        </div>

        {lab.extension_tasks && lab.extension_tasks.length > 0 && (
          <div className="rounded-xl bg-[var(--surface-subtle)] p-4">
            <div className="mb-2 text-xs font-semibold text-[var(--fg)]">动手扩展挑战</div>
            <ol className="space-y-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
              {lab.extension_tasks.map((task, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                    0{idx + 1}
                  </span>
                  <span>{task}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </article>
  );
}
