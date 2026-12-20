import {
  Activity,
  Bookmark,
  BookOpen,
  Code2,
  Compass,
  Github,
  Moon,
  Newspaper,
  Search,
  Sun,
} from 'lucide-react';

export type RouteKey = 'daily' | 'vendors' | 'archive' | 'lab' | 'saved';

interface NavbarProps {
  route: RouteKey;
  onNavigate: (r: RouteKey) => void;
  dark: boolean;
  onToggleTheme: () => void;
  bookmarkCount: number;
  repoUrl: string;
  onQuickSearch: () => void;
}

const NAV_ITEMS: { key: RouteKey; label: string; icon: typeof Newspaper }[] = [
  { key: 'daily', label: '今日速递', icon: Newspaper },
  { key: 'vendors', label: '厂商雷达', icon: Compass },
  { key: 'archive', label: '归档检索', icon: BookOpen },
  { key: 'lab', label: '学习路线', icon: Code2 },
  { key: 'saved', label: '收藏笔记', icon: Bookmark },
];

export function Navbar({
  route,
  onNavigate,
  dark,
  onToggleTheme,
  bookmarkCount,
  repoUrl,
  onQuickSearch,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <button
          onClick={() => onNavigate('daily')}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/30">
            <Activity className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-tight sm:text-base group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              AI Frontier Pulse
            </div>
            <div className="hidden text-[11px] text-[var(--fg-subtle)] sm:block">
              前沿脉搏 · 零幻觉情报台
            </div>
          </div>
        </button>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = route === key;
            return (
              <button
                key={key}
                onClick={() => onNavigate(key)}
                className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
                {key === 'saved' && bookmarkCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-indigo-600 px-1.5 py-0.2 text-[10px] font-semibold text-white">
                    {bookmarkCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onQuickSearch}
            title="检索全部历期存档、动态、论文、开源与实验"
            className="flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 text-xs text-[var(--fg-subtle)] hover:border-indigo-400 hover:text-[var(--fg)] transition-colors cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">检索</span>
          </button>
          <button
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] transition-colors cursor-pointer"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <a
            href={repoUrl}
            target="_blank"
            rel="noreferrer"
            title="查看 GitHub 仓库"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] transition-colors"
          >
            <Github className="h-4 w-4" />
          </a>
        </div>
      </div>

      {/* Mobile bottom tab strip inside header */}
      <nav
        className="flex items-center justify-between gap-1 overflow-x-auto border-t border-[var(--border)] px-2 py-1.5 md:hidden"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
          const active = route === key;
          return (
            <button
              key={key}
              onClick={() => onNavigate(key)}
              className={`flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                active
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--fg-muted)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
              {key === 'saved' && bookmarkCount > 0 && (
                <span className="rounded-full bg-indigo-600 px-1 text-[10px] text-white">
                  {bookmarkCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
