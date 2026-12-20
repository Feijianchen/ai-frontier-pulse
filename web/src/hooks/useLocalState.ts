import { useCallback, useEffect, useState } from 'react';
import type { SavedBookmark, UserState } from '../types';

const STORAGE_KEY = 'ai_frontier_pulse_user_state_v1';
const THEME_KEY = 'ai_frontier_pulse_theme_v1';

const EMPTY_STATE: UserState = {
  readIds: [],
  completedLabs: [],
  bookmarks: [],
  notes: {},
};

function loadState(): UserState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw);
    return {
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds : [],
      completedLabs: Array.isArray(parsed.completedLabs) ? parsed.completedLabs : [],
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
    };
  } catch {
    return EMPTY_STATE;
  }
}

export function useUserState() {
  const [state, setState] = useState<UserState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const toggleRead = useCallback((id: string) => {
    setState((prev) => {
      const exists = prev.readIds.includes(id);
      return {
        ...prev,
        readIds: exists ? prev.readIds.filter((x) => x !== id) : [...prev.readIds, id],
      };
    });
  }, []);

  const toggleLabComplete = useCallback((curriculumId: string) => {
    setState((prev) => {
      const exists = prev.completedLabs.includes(curriculumId);
      return {
        ...prev,
        completedLabs: exists
          ? prev.completedLabs.filter((x) => x !== curriculumId)
          : [...prev.completedLabs, curriculumId],
      };
    });
  }, []);

  const toggleBookmark = useCallback((item: Omit<SavedBookmark, 'saved_at'>) => {
    setState((prev) => {
      const exists = prev.bookmarks.some((b) => b.id === item.id);
      return {
        ...prev,
        bookmarks: exists
          ? prev.bookmarks.filter((b) => b.id !== item.id)
          : [{ ...item, saved_at: new Date().toISOString() }, ...prev.bookmarks],
      };
    });
  }, []);

  const setNote = useCallback((id: string, text: string) => {
    setState((prev) => {
      const nextNotes = { ...prev.notes };
      if (!text.trim()) {
        delete nextNotes[id];
      } else {
        nextNotes[id] = text;
      }
      return { ...prev, notes: nextNotes };
    });
  }, []);

  const exportState = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-frontier-pulse-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [state]);

  const importState = useCallback((jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object') return false;
      setState({
        readIds: Array.isArray(parsed.readIds) ? parsed.readIds : [],
        completedLabs: Array.isArray(parsed.completedLabs) ? parsed.completedLabs : [],
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
        notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const isBookmarked = useCallback((id: string) => state.bookmarks.some((b) => b.id === id), [state.bookmarks]);
  const isRead = useCallback((id: string) => state.readIds.includes(id), [state.readIds]);
  const isLabDone = useCallback((cid: string) => state.completedLabs.includes(cid), [state.completedLabs]);

  return {
    state,
    toggleRead,
    toggleLabComplete,
    toggleBookmark,
    setNote,
    exportState,
    importState,
    isBookmarked,
    isRead,
    isLabDone,
  };
}

export function useTheme() {
  const [dark, setDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (dark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [dark]);

  return { dark, toggleTheme: () => setDark((d) => !d) };
}
