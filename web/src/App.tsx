import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type {
  IssueData,
  LearningIndex,
  PapersIndex,
  ReposIndex,
  SiteIndex,
  VendorsIndex,
} from './types';
import { useTheme, useUserState } from './hooks/useLocalState';
import { Navbar, type RouteKey } from './components/Navbar';
import { IssueContextBar } from './components/IssueContextBar';
import { VendorsColumnPage } from './pages/VendorsColumnPage';
import { PapersColumnPage } from './pages/PapersColumnPage';
import { ReposColumnPage } from './pages/ReposColumnPage';
import { LearningLabPage } from './pages/LearningLabPage';
import { ArchiveSavedPage, type ArchiveHubTab } from './pages/ArchiveSavedPage';

function parseHashRoute(): { route: RouteKey; hubTab: ArchiveHubTab } {
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  if (hash === 'papers') return { route: 'papers', hubTab: 'archive' };
  if (hash === 'repos') return { route: 'repos', hubTab: 'archive' };
  if (hash === 'lab') return { route: 'lab', hubTab: 'archive' };
  if (hash === 'saved') return { route: 'archive', hubTab: 'saved' };
  if (hash === 'archive') return { route: 'archive', hubTab: 'archive' };
  return { route: 'vendors', hubTab: 'archive' };
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return (await res.json()) as T;
}

export function App() {
  const { dark, toggleTheme } = useTheme();
  const user = useUserState();

  const initial = parseHashRoute();
  const [route, setRoute] = useState<RouteKey>(initial.route);
  const [archiveHubTab, setArchiveHubTab] = useState<ArchiveHubTab>(initial.hubTab);
  const [siteIndex, setSiteIndex] = useState<SiteIndex | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [issue, setIssue] = useState<IssueData | null>(null);
  const [vendors, setVendors] = useState<VendorsIndex | null>(null);
  const [papers, setPapers] = useState<PapersIndex | null>(null);
  const [repos, setRepos] = useState<ReposIndex | null>(null);
  const [learning, setLearning] = useState<LearningIndex | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const navigate = useCallback((next: RouteKey) => {
    setRoute(next);
    window.location.hash = next === 'vendors' ? '#/' : `#/${next}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHash = () => {
      const parsed = parseHashRoute();
      setRoute(parsed.route);
      setArchiveHubTab(parsed.hubTab);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [idx, v, p, r, l] = await Promise.all([
          fetchJson<SiteIndex>('./data/index.json'),
          fetchJson<VendorsIndex>('./data/vendors.json'),
          fetchJson<PapersIndex>('./data/papers.json'),
          fetchJson<ReposIndex>('./data/repos.json'),
          fetchJson<LearningIndex>('./data/learning.json'),
        ]);
        if (!active) return;
        setSiteIndex(idx);
        setVendors(v);
        setPapers(p);
        setRepos(r);
        setLearning(l);
        if (idx.latest_date) {
          setSelectedDate(idx.latest_date);
        } else {
          setLoading(false);
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : '数据加载失败');
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedDate) return;
    let active = true;
    setLoading(true);
    fetchJson<IssueData>(`./data/issues/${selectedDate}.json`)
      .then((data) => {
        if (!active) return;
        setIssue(data);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : '期刊数据加载失败');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDate]);

  const handleOpenIssueDate = useCallback(
    (date: string, targetRoute: RouteKey = 'vendors') => {
      setSelectedDate(date);
      navigate(targetRoute);
    },
    [navigate],
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        route={route}
        onNavigate={(r) => {
          if (r === 'archive') setArchiveHubTab('archive');
          navigate(r);
        }}
        dark={dark}
        onToggleTheme={toggleTheme}
        bookmarkCount={user.state.bookmarks.length}
        repoUrl={siteIndex?.repo_url || 'https://github.com/Feijianchen/ai-frontier-pulse'}
        onQuickSearch={() => {
          setArchiveHubTab('archive');
          navigate('archive');
        }}
      />

      {route !== 'archive' && siteIndex && (
        <IssueContextBar
          issues={siteIndex.issues}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          onOpenArchive={() => {
            setArchiveHubTab('archive');
            navigate('archive');
          }}
        />
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {error ? (
          <div className="card border-rose-300 bg-rose-50/70 p-6 text-sm text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">
            加载数据失败：{error}
          </div>
        ) : route === 'vendors' ? (
          <VendorsColumnPage
            issue={issue}
            vendors={vendors}
            loading={loading}
            isRead={user.isRead}
            isBookmarked={user.isBookmarked}
            onToggleRead={user.toggleRead}
            onToggleBookmark={user.toggleBookmark}
          />
        ) : route === 'papers' ? (
          <PapersColumnPage
            issue={issue}
            selectedDate={selectedDate}
            papers={papers}
            loading={loading}
            isRead={user.isRead}
            isBookmarked={user.isBookmarked}
            onToggleRead={user.toggleRead}
            onToggleBookmark={user.toggleBookmark}
          />
        ) : route === 'repos' ? (
          <ReposColumnPage
            issue={issue}
            repos={repos}
            loading={loading}
            isRead={user.isRead}
            isBookmarked={user.isBookmarked}
            onToggleRead={user.toggleRead}
            onToggleBookmark={user.toggleBookmark}
          />
        ) : route === 'lab' ? (
          <LearningLabPage
            issue={issue}
            loading={loading}
            data={learning}
            completedLabs={user.state.completedLabs}
            isBookmarked={user.isBookmarked}
            onToggleBookmark={user.toggleBookmark}
            onToggleLabDone={user.toggleLabComplete}
            onOpenIssueDate={(d) => handleOpenIssueDate(d, 'lab')}
          />
        ) : (
          <ArchiveSavedPage
            key={archiveHubTab}
            initialHubTab={archiveHubTab}
            issues={siteIndex?.issues || []}
            vendors={vendors}
            papers={papers}
            repos={repos}
            learning={learning}
            userState={user.state}
            isRead={user.isRead}
            isBookmarked={user.isBookmarked}
            onToggleRead={user.toggleRead}
            onToggleBookmark={user.toggleBookmark}
            onSetNote={user.setNote}
            onExport={user.exportState}
            onImport={user.importState}
            onOpenIssueDate={handleOpenIssueDate}
          />
        )}
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)]/70 py-6 text-xs text-[var(--fg-subtle)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>
              AI Frontier Pulse · 分栏式零幻觉情报台 · 每 2 天 1 篇精读论文
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span>{siteIndex?.schedule_display || '每日 07:30 (北京时间)'}</span>
            {siteIndex?.updated_at && (
              <span className="font-mono">更新于 {siteIndex.updated_at.slice(0, 10)}</span>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
