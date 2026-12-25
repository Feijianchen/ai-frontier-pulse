import {
  Bookmark,
  Check,
  CheckCircle2,
  ExternalLink,
  GitFork,
  ShieldCheck,
  Star,
  ThumbsUp,
} from 'lucide-react';
import type { GithubProjectItem, PaperItem, SavedBookmark, VendorNewsItem } from '../types';
import {
  changeTypeLabel,
  changeTypeStyle,
  difficultyStyle,
  formatStars,
  formatUtcDate,
} from '../lib/format';

interface CardActionProps {
  id: string;
  read: boolean;
  bookmarked: boolean;
  onToggleRead: (id: string) => void;
  onToggleBookmark: (b: Omit<SavedBookmark, 'saved_at'>) => void;
  bookmarkPayload: Omit<SavedBookmark, 'saved_at'>;
}

function CardActions({
  id,
  read,
  bookmarked,
  onToggleRead,
  onToggleBookmark,
  bookmarkPayload,
}: CardActionProps) {
  return (
    <div className="flex items-center gap-1">
      <button
        onClick={() => onToggleRead(id)}
        title={read ? '取消已读' : '标记已读'}
        className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors cursor-pointer ${
          read
            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
            : 'text-[var(--fg-subtle)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)]'
        }`}
      >
        <Check className="h-3.5 w-3.5" />
      </button>
      <button
        onClick={() => onToggleBookmark(bookmarkPayload)}
        title={bookmarked ? '取消收藏' : '加入收藏'}
        className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors cursor-pointer ${
          bookmarked
            ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'
            : 'text-[var(--fg-subtle)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)]'
        }`}
      >
        <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
      </button>
    </div>
  );
}

export function VendorNewsCard({
  item,
  read,
  bookmarked,
  onToggleRead,
  onToggleBookmark,
}: {
  item: VendorNewsItem;
  read: boolean;
  bookmarked: boolean;
  onToggleRead: (id: string) => void;
  onToggleBookmark: (b: Omit<SavedBookmark, 'saved_at'>) => void;
}) {
  return (
    <article className={`card-featured p-5 flex flex-col gap-3 ${read ? 'opacity-80' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-md bg-slate-900 px-2 py-0.5 text-xs font-semibold text-white dark:bg-slate-100 dark:text-slate-900">
            {item.vendor}
          </span>
          <span
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${changeTypeStyle(
              item.change_type,
            )}`}
          >
            {changeTypeLabel(item.change_type)}
          </span>
          <span className="text-xs text-[var(--fg-subtle)] font-mono">{item.date}</span>
          {item.verified_primary && (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <ShieldCheck className="h-3 w-3" />
              一手信源
            </span>
          )}
        </div>
        <CardActions
          id={item.id}
          read={read}
          bookmarked={bookmarked}
          onToggleRead={onToggleRead}
          onToggleBookmark={onToggleBookmark}
          bookmarkPayload={{
            id: item.id,
            kind: 'vendor',
            title: item.title,
            subtitle: `${item.vendor} · ${item.date}`,
            url: item.source_url,
            issue_date: item.issue_date || item.date,
          }}
        />
      </div>

      <h3 className="text-base font-bold leading-snug tracking-tight sm:text-lg">{item.title}</h3>
      <p className="text-sm leading-relaxed text-[var(--fg-muted)]">{item.summary}</p>

      <div className="rounded-xl bg-[var(--surface-subtle)] p-3.5 text-sm leading-relaxed">
        <span className="font-semibold text-indigo-600 dark:text-indigo-400">为什么值得关注：</span>
        <span className="text-[var(--fg-muted)]">{item.why_it_matters}</span>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap gap-1.5">
          {item.tags?.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[11px] text-[var(--fg-subtle)]"
            >
              #{tag}
            </span>
          ))}
        </div>
        <a
          href={item.source_url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
        >
          <span>{item.source_label || '官方原文'}</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </article>
  );
}

export function PaperCard({
  paper,
  read,
  bookmarked,
  onToggleRead,
  onToggleBookmark,
}: {
  paper: PaperItem;
  read: boolean;
  bookmarked: boolean;
  onToggleRead: (id: string) => void;
  onToggleBookmark: (b: Omit<SavedBookmark, 'saved_at'>) => void;
}) {
  return (
    <article className={`card-featured p-5 sm:p-6 flex flex-col gap-3.5 ${read ? 'opacity-80' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 border border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30">
            {paper.domain}
          </span>
          <span
            className={`rounded-md border px-2 py-0.5 text-xs font-medium ${difficultyStyle(
              paper.difficulty,
            )}`}
          >
            {paper.difficulty}
          </span>
          {paper.arxiv_id && (
            <span className="font-mono text-xs text-[var(--fg-subtle)]">
              arXiv:{paper.arxiv_id}
            </span>
          )}
          {typeof paper.hf_upvotes === 'number' && paper.hf_upvotes > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
              <ThumbsUp className="h-3 w-3" />
              {paper.hf_upvotes}
            </span>
          )}
        </div>
        <CardActions
          id={paper.id}
          read={read}
          bookmarked={bookmarked}
          onToggleRead={onToggleRead}
          onToggleBookmark={onToggleBookmark}
          bookmarkPayload={{
            id: paper.id,
            kind: 'paper',
            title: paper.title,
            subtitle: `${paper.domain} · arXiv:${paper.arxiv_id || ''}`,
            url: paper.paper_url,
            issue_date: paper.issue_date || paper.published_at,
          }}
        />
      </div>

      <div>
        <h3 className="text-base font-bold leading-snug tracking-tight sm:text-lg">{paper.title}</h3>
        <p className="mt-1 text-xs text-[var(--fg-subtle)]">
          {paper.authors.join(', ')}
          {paper.published_at ? ` · ${paper.published_at}` : ''}
        </p>
      </div>

      <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
        <span className="font-semibold text-[var(--fg)]">核心直觉：</span>
        {paper.core_intuition}
      </p>

      <div className="rounded-xl bg-[var(--surface-subtle)] p-3.5 text-sm leading-relaxed">
        <span className="font-semibold text-indigo-600 dark:text-indigo-400">对大三同学的价值：</span>
        <span className="text-[var(--fg-muted)]">{paper.why_it_matters}</span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--fg-subtle)]">
        <span className="font-medium text-[var(--fg-muted)]">前置知识：</span>
        {paper.prerequisites.map((pre) => (
          <span
            key={pre}
            className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px]"
          >
            {pre}
          </span>
        ))}
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" />
          arXiv API 已核验 · {paper.reproducibility || '可阅读原文'}
        </span>
        <div className="flex items-center gap-3 text-xs font-semibold">
          <a
            href={paper.paper_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-indigo-600 hover:underline dark:text-indigo-400"
          >
            arXiv 原文 <ExternalLink className="h-3 w-3" />
          </a>
          {paper.hf_url && (
            <a
              href={paper.hf_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[var(--fg-muted)] hover:text-[var(--fg)] hover:underline"
            >
              HF Papers <ExternalLink className="h-3 w-3" />
            </a>
          )}
          {paper.code_url && (
            <a
              href={paper.code_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-emerald-600 hover:underline dark:text-emerald-400"
            >
              官方代码 <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function GithubRepoCard({
  repo,
  read,
  bookmarked,
  onToggleRead,
  onToggleBookmark,
}: {
  repo: GithubProjectItem;
  read: boolean;
  bookmarked: boolean;
  onToggleRead: (id: string) => void;
  onToggleBookmark: (b: Omit<SavedBookmark, 'saved_at'>) => void;
}) {
  return (
    <article className={`card-featured p-5 flex flex-col gap-3 ${read ? 'opacity-80' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-700 border border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30">
            {repo.domain}
          </span>
          {repo.language && (
            <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-xs font-mono text-[var(--fg-muted)]">
              {repo.language}
            </span>
          )}
          {repo.license && repo.license !== 'None' && (
            <span className="text-[11px] font-mono text-[var(--fg-subtle)]">{repo.license}</span>
          )}
        </div>
        <CardActions
          id={repo.id}
          read={read}
          bookmarked={bookmarked}
          onToggleRead={onToggleRead}
          onToggleBookmark={onToggleBookmark}
          bookmarkPayload={{
            id: repo.id,
            kind: 'repo',
            title: repo.full_name,
            subtitle: `${repo.language || ''} · ${formatStars(repo.stars)} stars`,
            url: repo.repo_url,
            issue_date: repo.issue_date,
          }}
        />
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <a
          href={repo.repo_url}
          target="_blank"
          rel="noreferrer"
          className="font-mono text-base font-bold text-indigo-600 hover:underline dark:text-indigo-400 sm:text-lg"
        >
          {repo.full_name}
        </a>
        <div className="flex items-center gap-3 text-xs font-mono text-[var(--fg-muted)]">
          <span className="inline-flex items-center gap-1">
            <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-400" />
            {formatStars(repo.stars)}
          </span>
          {typeof repo.forks === 'number' && (
            <span className="inline-flex items-center gap-1">
              <GitFork className="h-3.5 w-3.5 text-[var(--fg-subtle)]" />
              {formatStars(repo.forks)}
            </span>
          )}
        </div>
      </div>

      <p className="text-sm leading-relaxed text-[var(--fg-muted)]">{repo.summary}</p>
      <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
        <span className="font-semibold text-[var(--fg)]">推荐理由：</span>
        {repo.why_interesting}
      </p>

      <div className="rounded-xl bg-[var(--surface-subtle)] p-3.5">
        <div className="mb-1.5 text-xs font-semibold text-[var(--fg)]">源码阅读切入点</div>
        <ul className="space-y-1 text-xs leading-relaxed text-[var(--fg-muted)]">
          {repo.study_points.map((pt, idx) => (
            <li key={idx} className="flex gap-2">
              <span className="font-mono text-indigo-500">{idx + 1}.</span>
              <span>{pt}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
          <ShieldCheck className="h-3.5 w-3.5" />
          GitHub API 实时核验 · 最近提交 {formatUtcDate(repo.pushed_at)}
        </span>
        <a
          href={repo.repo_url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
        >
          打开仓库 <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </article>
  );
}
