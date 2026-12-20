import { useRef, useState } from 'react';
import { Bookmark, Download, ExternalLink, Trash2, Upload } from 'lucide-react';
import type { SavedBookmark, UserState } from '../types';

interface SavedNotesPageProps {
  userState: UserState;
  onRemoveBookmark: (b: Omit<SavedBookmark, 'saved_at'>) => void;
  onSetNote: (id: string, text: string) => void;
  onExport: () => void;
  onImport: (jsonText: string) => boolean;
}

const KIND_LABEL: Record<SavedBookmark['kind'], string> = {
  vendor: '厂商动态',
  paper: '论文',
  repo: 'GitHub',
  lab: '学习实验',
};

export function SavedNotesPage({
  userState,
  onRemoveBookmark,
  onSetNote,
  onExport,
  onImport,
}: SavedNotesPageProps) {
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
            <Bookmark className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">我的收藏与学习笔记</h1>
            <p className="text-sm text-[var(--fg-subtle)]">
              数据安全存储在浏览器本地（localStorage），支持一键 JSON 导入导出跨设备迁移
            </p>
          </div>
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

      {/* Personal Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: '已读条目', value: userState.readIds.length },
          { label: '已收藏', value: userState.bookmarks.length },
          { label: '已完成实验', value: userState.completedLabs.length },
          { label: '笔记条数', value: Object.keys(userState.notes).length },
        ].map((stat) => (
          <div key={stat.label} className="card p-4 text-center">
            <div className="font-mono text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
              {stat.value}
            </div>
            <div className="mt-0.5 text-xs text-[var(--fg-subtle)]">{stat.label}</div>
          </div>
        ))}
      </div>

      {userState.bookmarks.length === 0 ? (
        <div className="card p-10 text-center space-y-2 text-[var(--fg-muted)]">
          <p className="text-sm font-medium">还没有收藏任何条目</p>
          <p className="text-xs text-[var(--fg-subtle)]">
            在任意厂商动态、论文、GitHub 项目或微实验卡片右上角点击书签图标，即可在此沉淀笔记。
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
                    onClick={() => onRemoveBookmark(bm)}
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
  );
}
