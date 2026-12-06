import React, { createContext, useContext, useEffect, useState } from 'react';
import type { ReadingEnvironmentSettings, WorkSummary } from '../types/book.ts';

const SETTINGS_KEY = 'pyeondok_reading_settings_v1';
const SAVED_WORKS_KEY = 'pyeondok_saved_works_v1';
const RECENT_WORKS_KEY = 'pyeondok_recent_works_v1';

export const DEFAULT_READING_SETTINGS: ReadingEnvironmentSettings = {
  fontSize: 22,
  letterSpacing: 0.01,
  lineHeight: 1.8,
  fontFamily: 'gothic',
  backgroundTheme: 'ivory',
  highContrast: false,
  globalFontScale: 'normal',
};

interface PyeondokContextValue {
  settings: ReadingEnvironmentSettings;
  updateSettings: (patch: Partial<ReadingEnvironmentSettings>) => void;
  saveSettingsExplicit: (next?: ReadingEnvironmentSettings) => void;
  resetSettings: () => void;
  cycleGlobalFontScale: () => void;
  toggleHighContrast: () => void;
  savedWorks: WorkSummary[];
  isSavedWork: (workId: number) => boolean;
  toggleSaveWork: (work: WorkSummary) => void;
  removeSavedWork: (workId: number) => void;
  recentWorks: WorkSummary[];
  recordRecentWork: (work: WorkSummary) => void;
  clearRecentWorks: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const PyeondokContext = createContext<PyeondokContextValue | null>(null);

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function PyeondokProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<ReadingEnvironmentSettings>(() => {
    const stored = safeReadJson<Partial<ReadingEnvironmentSettings>>(
      SETTINGS_KEY,
      {}
    );
    return { ...DEFAULT_READING_SETTINGS, ...stored };
  });

  const [savedWorks, setSavedWorks] = useState<WorkSummary[]>(() =>
    safeReadJson<WorkSummary[]>(SAVED_WORKS_KEY, [])
  );

  const [recentWorks, setRecentWorks] = useState<WorkSummary[]>(() =>
    safeReadJson<WorkSummary[]>(RECENT_WORKS_KEY, [])
  );

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('high-contrast', settings.highContrast);
    root.classList.remove(
      'font-scale-normal',
      'font-scale-large',
      'font-scale-xlarge'
    );
    root.classList.add(`font-scale-${settings.globalFontScale}`);
  }, [settings.highContrast, settings.globalFontScale]);

  const persistSettings = (next: ReadingEnvironmentSettings) => {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const updateSettings = (patch: Partial<ReadingEnvironmentSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      persistSettings(next);
      return next;
    });
  };

  const saveSettingsExplicit = (next?: ReadingEnvironmentSettings) => {
    const target = next ?? settings;
    setSettings(target);
    persistSettings(target);
    showToast('독서 환경 설정이 저장되었습니다.');
  };

  const resetSettings = () => {
    setSettings(DEFAULT_READING_SETTINGS);
    persistSettings(DEFAULT_READING_SETTINGS);
    showToast('독서 환경 설정을 기본값으로 되돌렸습니다.');
  };

  const cycleGlobalFontScale = () => {
    const order: ReadingEnvironmentSettings['globalFontScale'][] = [
      'normal',
      'large',
      'xlarge',
    ];
    const nextIdx = (order.indexOf(settings.globalFontScale) + 1) % order.length;
    const nextScale = order[nextIdx];
    updateSettings({ globalFontScale: nextScale });
    const label =
      nextScale === 'normal'
        ? '기본 크기(20px)'
        : nextScale === 'large'
        ? '크게(22px)'
        : '아주 크게(24px)';
    showToast(`화면 글자 크기를 '${label}'로 변경했습니다.`);
  };

  const toggleHighContrast = () => {
    const next = !settings.highContrast;
    updateSettings({ highContrast: next });
    showToast(
      next
        ? '고대비 모드를 켰습니다.'
        : '고대비 모드를 끄고 기본 도서관 색상으로 돌아갑니다.'
    );
  };

  const isSavedWork = (workId: number) =>
    savedWorks.some((w) => w.workId === workId);

  const toggleSaveWork = (work: WorkSummary) => {
    setSavedWorks((prev) => {
      const exists = prev.some((w) => w.workId === work.workId);
      const next = exists
        ? prev.filter((w) => w.workId !== work.workId)
        : [work, ...prev];
      try {
        window.localStorage.setItem(SAVED_WORKS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      showToast(
        exists
          ? '관심 도서에서 삭제했습니다.'
          : '내 서재의 관심 도서에 담았습니다.'
      );
      return next;
    });
  };

  const removeSavedWork = (workId: number) => {
    setSavedWorks((prev) => {
      const next = prev.filter((w) => w.workId !== workId);
      try {
        window.localStorage.setItem(SAVED_WORKS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      showToast('관심 도서에서 삭제했습니다.');
      return next;
    });
  };

  const recordRecentWork = (work: WorkSummary) => {
    setRecentWorks((prev) => {
      const deduped = prev.filter((w) => w.workId !== work.workId);
      const next = [work, ...deduped].slice(0, 12);
      try {
        window.localStorage.setItem(RECENT_WORKS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const clearRecentWorks = () => {
    setRecentWorks([]);
    try {
      window.localStorage.removeItem(RECENT_WORKS_KEY);
    } catch {
      // Ignore storage errors
    }
    showToast('최근 확인한 도서 기록을 비웠습니다.');
  };

  return (
    <PyeondokContext.Provider
      value={{
        settings,
        updateSettings,
        saveSettingsExplicit,
        resetSettings,
        cycleGlobalFontScale,
        toggleHighContrast,
        savedWorks,
        isSavedWork,
        toggleSaveWork,
        removeSavedWork,
        recentWorks,
        recordRecentWork,
        clearRecentWorks,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </PyeondokContext.Provider>
  );
}

export function usePyeondok() {
  const ctx = useContext(PyeondokContext);
  if (!ctx) {
    throw new Error('usePyeondok must be used inside PyeondokProvider');
  }
  return ctx;
}
