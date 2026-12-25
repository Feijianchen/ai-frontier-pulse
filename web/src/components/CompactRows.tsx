import { useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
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

function RowActions({
  id,
  read,
  bookmarked,
  onToggleRead,
  onToggleBookmark,
  bookmarkPayload,
  externalUrl,
}: {
  id: string;
  read: boolean;
  bookmarked: boolean;
  onToggleRead: (id: string) => void;
  onToggleBookmark: (b: Omit<SavedBookmark, 'saved_at'>) => void;
  bookmarkPayload: Omit<SavedBookmark, 'saved_at'>;
  externalUrl?: string;
}) {
  return (
    <div
      className="flex shrink-0 items-center gap-0.5"
      onClick={(e) => e.stopPropagation()}
    >
      {externalUrl && (
        <a
          href={externalUrl}
          target="_blank"
          rel="noreferrer"
          title="打开原始链接"
          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--fg-subtle)] hover:bg-[var(--surface-subtle)] hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
      <button
        onClick={() => onToggleRead(id)}
        title={read ? '取消已读' : '标记已读'}
        className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors cursor-pointer ${
          read
            ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-400'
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
            ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-500/15 dark:text-indigo-400'
            : 'text-[var(--fg-subtle)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)]'
        }`}
      >
        <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
      </button>
    </div>
  );
}

export function CompactVendorRow({
  item,
  read,
  bookmarked,
  onToggleRead,
  onToggleBookmark,
  defaultExpanded = false,
}: {
  item: VendorNewsItem;
  read: boolean;
  bookmarked: boolean;
  onToggleRead: (id: string) => void;
  onToggleBookmark: (b: Omit<SavedBookmark, 'saved_at'>) => void;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div className={read && !expanded ? 'opacity-70' : ''}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setExpanded((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setExpanded((v) => !v);
          }
        }}
        className="flex items-center gap-3 px-4 py-3 hover:bg-[var(--surface-subtle)]/65 transition-colors cursor-pointer select-none"
      >
        <span className="hidden sm:inline-block w-[74px] shrink-0 font-mono text-[11px] text-[var(--fg-subtle)]">
          {item.date.slice(5)}
          {item.issue_number ? ` · #${item.issue_number}` : ''}
        </span>
        <span className="shrink-0 rounded-md bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-white dark:bg-slate-100 dark:text-slate-900">
          {item.vendor}
        </span>
        <span
          className={`hidden md:inline-flex shrink-0 items-center rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${changeTypeStyle(
            item.change_type,
          )}`}
        >
          {changeTypeLabel(item.change_type)}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--fg)]">
          {item.title}
        </span>
        <RowActions
          id={item.id}
          read={read}
          bookmarked={bookmarked}
          onToggleRead={onToggleRead}
          onToggleBookmark={onToggleBookmark}
          externalUrl={item.source_url}
          bookmarkPayload={{
            id: item.id,
            kind: 'vendor',
            title: item.title,
            subtitle: `${item.vendor} · ${item.date}`,
            url: item.source_url,
            issue_date: item.issue_date || item.date,
          }}
        />
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--fg-subtle)] transition-transform duration-150 ${
            expanded ? 'rotate-180 text-indigo-500' : ''
          }`}
        />
      </div>

      {expanded && (
        <div className="bg-[var(--surface-subtle)]/35 px-4 pb-4 pt-2 sm:pl-[104px] space-y-2.5 text-xs leading-relaxed">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--fg-subtle)] sm:hidden">
            <span className="font-mono">{item.date}</span>
            <span
              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${changeTypeStyle(
                item.change_type,
              )}`}
            >
              {changeTypeLabel(item.change_type)}
            </span>
          </div>
          <p className="text-[var(--fg-muted)]">{item.summary}</p>
          <p className="text-[var(--fg-muted)]">
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">关键价值：</span>
            {item.why_it_matters}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {item.verified_primary && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="h-3 w-3" />
                  一手信源
                </span>
              )}
              {item.tags?.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[10px] text-[var(--fg-subtle)]"
                >
                  #{t}
                </span>
              ))}
            </div>
            <a
              href={item.source_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {item.source_label || '查看官方原文'}
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

export function CompactPaperRow({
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
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={read && !expanded ? 'opacity-70' : ''}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setExpanded((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setExpanded((v) => !v);
          }
        }}
        className="flex items-center gap-3 px-4 py-3 hover:bg-[var(--surface-subtle)]/65 transition-colors cursor-pointer select-none"
      >
        <span className="hidden sm:inline-block w-[82px] shrink-0 font-mono text-[11px] text-[var(--fg-subtle)]">
          {paper.issue_date || paper.published_at || '—'}
        </span>
        <span className="hidden md:inline-block shrink-0 rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 border border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30">
          {paper.domain}
        </span>
        <span
          className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${difficultyStyle(
            paper.difficulty,
          )}`}
        >
          {paper.difficulty}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--fg)]">
          {paper.title}
        </span>
        {typeof paper.hf_upvotes === 'number' && paper.hf_upvotes > 0 && (
          <span className="hidden lg:inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
            <ThumbsUp className="h-2.5 w-2.5" />
            {paper.hf_upvotes}
          </span>
        )}
        <RowActions
          id={paper.id}
          read={read}
          bookmarked={bookmarked}
          onToggleRead={onToggleRead}
          onToggleBookmark={onToggleBookmark}
          externalUrl={paper.paper_url}
          bookmarkPayload={{
            id: paper.id,
            kind: 'paper',
            title: paper.title,
            subtitle: `${paper.domain} · arXiv:${paper.arxiv_id || ''}`,
            url: paper.paper_url,
            issue_date: paper.issue_date || paper.published_at,
          }}
        />
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--fg-subtle)] transition-transform duration-150 ${
            expanded ? 'rotate-180 text-indigo-500' : ''
          }`}
        />
      </div>

      {expanded && (
        <div className="bg-[var(--surface-subtle)]/35 px-4 pb-4 pt-2 sm:pl-[112px] space-y-2.5 text-xs leading-relaxed">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--fg-subtle)]">
            {paper.arxiv_id && <span className="font-mono">arXiv:{paper.arxiv_id}</span>}
            <span>·</span>
            <span>{paper.authors.slice(0, 5).join(', ')}{paper.authors.length > 5 ? ' et al.' : ''}</span>
          </div>
          <p className="text-[var(--fg-muted)]">
            <span className="font-semibold text-[var(--fg)]">核心直觉：</span>
            {paper.core_intuition}
          </p>
          <p className="text-[var(--fg-muted)]">
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">学习价值：</span>
            {paper.why_it_matters}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap gap-1.5">
              {paper.prerequisites.map((pre) => (
                <span
                  key={pre}
                  className="rounded-md bg-[var(--surface)] border border-[var(--border)] px-1.5 py-0.5 text-[10px] text-[var(--fg-subtle)]"
                >
                  {pre}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-3 font-semibold">
              <a
                href={paper.paper_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-indigo-600 hover:underline dark:text-indigo-400"
              >
                arXiv <ExternalLink className="h-3 w-3" />
              </a>
              {paper.hf_url && (
                <a
                  href={paper.hf_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--fg-muted)] hover:underline"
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
        </div>
      )}
    </div>
  );
}

export function CompactRepoRow({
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
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={read && !expanded ? 'opacity-70' : ''}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setExpanded((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setExpanded((v) => !v);
          }
        }}
        className="flex items-center gap-3 px-4 py-3 hover:bg-[var(--surface-subtle)]/65 transition-colors cursor-pointer select-none"
      >
        <span className="hidden sm:inline-block w-[74px] shrink-0 font-mono text-[11px] text-[var(--fg-subtle)]">
          {(repo.issue_date || formatUtcDate(repo.pushed_at)).slice(5)}
          {repo.issue_number ? ` · #${repo.issue_number}` : ''}
        </span>
        <span className="shrink-0 font-mono text-xs sm:text-sm font-bold text-indigo-600 dark:text-indigo-400">
          {repo.full_name}
        </span>
        <span className="hidden lg:inline-block min-w-0 flex-1 truncate text-xs text-[var(--fg-muted)]">
          {repo.summary}
        </span>
        <span className="ml-auto lg:ml-0 flex shrink-0 items-center gap-2 text-[11px] font-mono text-[var(--fg-muted)]">
          <span className="inline-flex items-center gap-0.5">
            <Star className="h-3 w-3 text-amber-500 fill-amber-400" />
            {formatStars(repo.stars)}
          </span>
          {repo.language && (
            <span className="hidden sm:inline-block rounded-md bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px]">
              {repo.language}
            </span>
          )}
        </span>
        <RowActions
          id={repo.id}
          read={read}
          bookmarked={bookmarked}
          onToggleRead={onToggleRead}
          onToggleBookmark={onToggleBookmark}
          externalUrl={repo.repo_url}
          bookmarkPayload={{
            id: repo.id,
            kind: 'repo',
            title: repo.full_name,
            subtitle: `${repo.language || ''} · ${formatStars(repo.stars)} stars`,
            url: repo.repo_url,
            issue_date: repo.issue_date,
          }}
        />
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--fg-subtle)] transition-transform duration-150 ${
            expanded ? 'rotate-180 text-indigo-500' : ''
          }`}
        />
      </div>

      {expanded && (
        <div className="bg-[var(--surface-subtle)]/35 px-4 pb-4 pt-2 sm:pl-[104px] space-y-2.5 text-xs leading-relaxed">
          <p className="text-[var(--fg-muted)]">{repo.summary}</p>
          <p className="text-[var(--fg-muted)]">
            <span className="font-semibold text-[var(--fg)]">推荐理由：</span>
            {repo.why_interesting}
          </p>
          <div className="rounded-lg bg-[var(--surface)] border border-[var(--border)] p-3">
            <div className="mb-1 text-[11px] font-semibold text-[var(--fg)]">源码阅读切入点</div>
            <ul className="space-y-1 text-[11px] text-[var(--fg-muted)]">
              {repo.study_points.map((pt, idx) => (
                <li key={idx} className="flex gap-1.5">
                  <span className="font-mono text-indigo-500">{idx + 1}.</span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--fg-subtle)]">
            <span className="inline-flex items-center gap-2 font-mono">
              {repo.license && repo.license !== 'None' && <span>{repo.license}</span>}
              {typeof repo.forks === 'number' && (
                <span className="inline-flex items-center gap-1">
                  <GitFork className="h-3 w-3" />
                  {formatStars(repo.forks)}
                </span>
              )}
              <span>最近提交 {formatUtcDate(repo.pushed_at)}</span>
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
        </div>
      )}
    </div>
  );
}
