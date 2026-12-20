import {
  Archive,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Compass,
  FlaskConical,
  FileText,
  GitBranch,
  ShieldCheck,
} from 'lucide-react';
import type { IssueData, IssueSummary, SavedBookmark } from '../types';
import { GithubRepoCard, PaperCard, VendorNewsCard } from '../components/Cards';
import { LearningLabCard } from '../components/LearningLabCard';

interface DailyIssuePageProps {
  issue: IssueData | null;
  issues: IssueSummary[];
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
  onOpenArchive: () => void;
  loading: boolean;
  isRead: (id: string) => boolean;
  isBookmarked: (id: string) => boolean;
  isLabDone: (cid: string) => boolean;
  onToggleRead: (id: string) => void;
  onToggleBookmark: (b: Omit<SavedBookmark, 'saved_at'>) => void;
  onToggleLabDone: (cid: string) => void;
}

export function DailyIssuePage({
  issue,
  issues,
  selectedDate,
  onSelectDate,
  onOpenArchive,
  loading,
  isRead,
  isBookmarked,
  isLabDone,
  onToggleRead,
  onToggleBookmark,
  onToggleLabDone,
}: DailyIssuePageProps) {
  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-44 animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-52 animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
          <div className="h-52 animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
        </div>
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="card p-10 text-center text-[var(--fg-muted)]">
        暂无已发布的日报数据。
      </div>
    );
  }

  const jumpTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const ver = issue.verification;
  // issues are sorted newest -> oldest
  const currentIdx = issues.findIndex((s) => s.date === (selectedDate || issue.date));
  const newerIssue = currentIdx > 0 ? issues[currentIdx - 1] : null;
  const olderIssue = currentIdx >= 0 && currentIdx < issues.length - 1 ? issues[currentIdx + 1] : null;

  return (
    <div className="space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-gradient-to-br from-indigo-600/[0.08] via-[var(--surface)] to-violet-600/[0.06] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-indigo-600 px-3 py-1 font-mono text-xs font-bold text-white">
              ISSUE #{String(issue.issue_number).padStart(3, '0')}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--fg-muted)]">
              <Calendar className="h-3.5 w-3.5" />
              {issue.date}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--fg-muted)]">
              <Clock className="h-3.5 w-3.5" />约 {issue.reading_time_min} 分钟
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              disabled={!olderIssue}
              onClick={() => olderIssue && onSelectDate(olderIssue.date)}
              title={olderIssue ? `上一期：${olderIssue.date}` : '已是创刊号'}
              className="inline-flex h-8 items-center gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-xs font-medium text-[var(--fg-muted)] hover:border-indigo-400 hover:text-[var(--fg)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">上一期</span>
            </button>
            <select
              value={selectedDate || issue.date}
              onChange={(e) => onSelectDate(e.target.value)}
              aria-label="选择期数日期"
              className="h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-mono font-medium text-[var(--fg)] focus:border-indigo-500 focus:outline-none"
            >
              {issues.map((s) => (
                <option key={s.date} value={s.date}>
                  #{String(s.issue_number).padStart(3, '0')} · {s.date}
                </option>
              ))}
            </select>
            <button
              disabled={!newerIssue}
              onClick={() => newerIssue && onSelectDate(newerIssue.date)}
              title={newerIssue ? `下一期：${newerIssue.date}` : '已是最新一期'}
              className="inline-flex h-8 items-center gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-xs font-medium text-[var(--fg-muted)] hover:border-indigo-400 hover:text-[var(--fg)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <span className="hidden sm:inline">下一期</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onOpenArchive}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-indigo-200 bg-[var(--accent-soft)] px-2.5 text-xs font-semibold text-[var(--accent)] hover:border-indigo-400 cursor-pointer"
            >
              <Archive className="h-3.5 w-3.5" />
              <span>历期归档 ({issues.length})</span>
            </button>
          </div>
        </div>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl leading-tight">
          {issue.title}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--fg-muted)] sm:text-base">
          {issue.summary}
        </p>

        {/* Verification Proof Strip */}
        <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            零幻觉门禁通过
            {typeof ver.url_checks_total === 'number' &&
              ` · URL ${ver.url_checks_passed}/${ver.url_checks_total}`}
            {typeof ver.github_verified_count === 'number' &&
              ` · GitHub ${ver.github_verified_count}`}
            {typeof ver.papers_verified_count === 'number' &&
              ` · arXiv ${ver.papers_verified_count}`}
            {ver.code_verified ? ' · 代码实测通过' : ''}
          </span>
        </div>

        {/* Section Jump Pills */}
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            onClick={() => jumpTo('sec-vendors')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold hover:border-indigo-400 transition-colors cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5 text-indigo-500" />
            厂商动态 ({issue.vendor_news.length})
          </button>
          <button
            onClick={() => jumpTo('sec-papers')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold hover:border-indigo-400 transition-colors cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5 text-blue-500" />
            论文精选 ({issue.papers.length})
          </button>
          <button
            onClick={() => jumpTo('sec-repos')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold hover:border-indigo-400 transition-colors cursor-pointer"
          >
            <GitBranch className="h-3.5 w-3.5 text-teal-500" />
            开源推荐 ({issue.github_projects.length})
          </button>
          <button
            onClick={() => jumpTo('sec-lab')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold hover:border-indigo-400 transition-colors cursor-pointer"
          >
            <FlaskConical className="h-3.5 w-3.5 text-violet-500" />
            今日实验 (1)
          </button>
        </div>
      </section>

      {/* Section 1: Vendor News */}
      <section id="sec-vendors" className="scroll-mt-24 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <Compass className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-lg font-bold tracking-tight sm:text-xl">大模型厂商与基础设施动态</h2>
              <p className="text-xs text-[var(--fg-subtle)]">仅收录官方博客 / 官方 GitHub Release 一手证实消息</p>
            </div>
          </div>
        </div>
        {issue.vendor_news.length === 0 ? (
          <div className="card p-6 text-sm text-[var(--fg-muted)]">
            今日无重大官方模型或接口变更 — 坚持宁缺毋滥，不凑数。
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {issue.vendor_news.map((item) => (
              <VendorNewsCard
                key={item.id}
                item={{ ...item, issue_date: issue.date, issue_number: issue.issue_number }}
                read={isRead(item.id)}
                bookmarked={isBookmarked(item.id)}
                onToggleRead={onToggleRead}
                onToggleBookmark={onToggleBookmark}
              />
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Papers */}
      <section id="sec-papers" className="scroll-mt-24 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
            <FileText className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight sm:text-xl">精选前沿论文</h2>
            <p className="text-xs text-[var(--fg-subtle)]">常规一/三/五推送（遇重磅加推）· 全部经 arXiv API 实时核验</p>
          </div>
        </div>
        {issue.papers.length === 0 ? (
          <div className="card p-6 text-sm text-[var(--fg-muted)]">
            今日为非论文日且未出现需加推的破圈论文 — 你可以把 15 分钟留给下面的开源项目与手写实验，或前往「论文与开源」检索往期。
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {issue.papers.map((p) => (
              <PaperCard
                key={p.id}
                paper={{ ...p, issue_date: issue.date, issue_number: issue.issue_number }}
                read={isRead(p.id)}
                bookmarked={isBookmarked(p.id)}
                onToggleRead={onToggleRead}
                onToggleBookmark={onToggleBookmark}
              />
            ))}
          </div>
        )}
      </section>

      {/* Section 3: GitHub Projects */}
      <section id="sec-repos" className="scroll-mt-24 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400">
            <GitBranch className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight sm:text-xl">值得读源码的 GitHub 项目</h2>
            <p className="text-xs text-[var(--fg-subtle)]">Star / 活跃时间 / 开源协议均由 GitHub API 实时校验</p>
          </div>
        </div>
        {issue.github_projects.length === 0 ? (
          <div className="card p-6 text-sm text-[var(--fg-muted)]">
            今日暂无新增通过严选门禁的开源项目。
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {issue.github_projects.map((r) => (
              <GithubRepoCard
                key={r.id}
                repo={{ ...r, issue_date: issue.date, issue_number: issue.issue_number }}
                read={isRead(r.id)}
                bookmarked={isBookmarked(r.id)}
                onToggleRead={onToggleRead}
                onToggleBookmark={onToggleBookmark}
              />
            ))}
          </div>
        )}
      </section>

      {/* Section 4: Learning Lab */}
      <section id="sec-lab" className="scroll-mt-24 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
            <Code2 className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight sm:text-xl">今日知识干货 & 可运行微实验</h2>
            <p className="text-xs text-[var(--fg-subtle)]">紧扣 8 大 AI 专业基础模块，零外部依赖、真实运行通过</p>
          </div>
        </div>
        <LearningLabCard
          lab={issue.learning_lab}
          issueDate={issue.date}
          done={isLabDone(issue.learning_lab.curriculum_id)}
          bookmarked={isBookmarked(issue.learning_lab.id)}
          onToggleDone={onToggleLabDone}
          onToggleBookmark={onToggleBookmark}
        />
      </section>

      {/* Fact-check Audit Note */}
      <section className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)]/60 p-4 text-xs leading-relaxed text-[var(--fg-subtle)]">
        <div className="flex items-center gap-1.5 font-semibold text-[var(--fg-muted)] mb-1">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          本期审校与验证日志
          {ver.verified_at && <span className="font-mono font-normal">({ver.verified_at})</span>}
        </div>
        <p>{ver.fact_check_notes}</p>
      </section>
    </div>
  );
}
