import { useEffect, useRef } from 'react';
import {
  HashRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigationType,
} from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ToastHost } from './components/ui/overlay';
import { useApp } from './state/useAppData';
import { HomePage } from './pages/HomePage';
import { ShelfPage } from './pages/ShelfPage';
import { BookFormPage } from './pages/BookFormPage';
import { BookDetailPage } from './pages/BookDetailPage';
import { ProgressPage } from './pages/ProgressPage';
import { CalendarPage } from './pages/CalendarPage';
import { NotesPage } from './pages/NotesPage';
import { NoteDetailPage } from './pages/NoteDetailPage';
import { NoteFormPage } from './pages/NoteFormPage';
import { ReadingHistoryPage } from './pages/ReadingHistoryPage';
import { SessionDetailPage } from './pages/SessionDetailPage';
import { ParentPage } from './pages/ParentPage';
import { PlanPage } from './pages/PlanPage';
import { SettingsPage } from './pages/SettingsPage';

function ScrollToTop() {
  const { pathname, search, key, state } = useLocation();
  const navigationType = useNavigationType();
  const keyRef = useRef('');
  const previousPathRef = useRef(pathname);
  const storageKey = 'reading-workbench:scroll-positions';

  const readPositions = (): Record<string, number> => {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey) ?? '{}') as Record<string, number>;
    } catch {
      return {};
    }
  };

  const savePosition = (positionKey: string, value: number) => {
    const positions = readPositions();
    positions[positionKey] = value;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(positions));
    } catch {
      // Storage can be unavailable in private browsing; scroll restoration is optional.
    }
  };

  useEffect(() => {
    keyRef.current = `${pathname}${search}`;
  }, [pathname, search]);

  useEffect(() => {
    const positionKey = `${pathname}${search}`;
    keyRef.current = positionKey;
    const pathChanged = previousPathRef.current !== pathname;
    previousPathRef.current = pathname;
    const shouldRestore =
      navigationType === 'POP' ||
      Boolean((state as { restoreScroll?: boolean } | null)?.restoreScroll);

    if (shouldRestore) {
      const saved = readPositions()[positionKey];
      if (saved !== undefined) {
        requestAnimationFrame(() => window.scrollTo(0, saved));
      }
    } else if (pathChanged) {
      window.scrollTo(0, 0);
    }

    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => savePosition(keyRef.current, window.scrollY));
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      savePosition(keyRef.current, window.scrollY);
    };
    // Search-only filter changes must not jump the page to the top.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, search, navigationType, key]);

  return null;
}

function AppRoutes() {
  const { loading, error } = useApp();

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" aria-hidden="true" />
        <div>正在加载本地阅读数据…</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-screen">
        <div className="empty__icon" aria-hidden="true">
          ⚠️
        </div>
        <h1 className="page-title">无法读取本地数据</h1>
        <p className="page-subtitle">{error}</p>
        <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
          重新加载
        </button>
      </div>
    );
  }

  return (
    <>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="shelf" element={<ShelfPage />} />
          <Route path="shelf/new" element={<BookFormPage />} />
          <Route path="shelf/:id" element={<BookDetailPage />} />
          <Route path="shelf/:id/edit" element={<BookFormPage />} />
          <Route path="shelf/:id/progress" element={<ProgressPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="reading" element={<ReadingHistoryPage />} />
          <Route path="reading/:id" element={<SessionDetailPage />} />
          <Route path="notes" element={<NotesPage />} />
          <Route path="notes/new" element={<NoteFormPage />} />
          <Route path="notes/:id" element={<NoteDetailPage />} />
          <Route path="notes/:id/edit" element={<NoteFormPage />} />
          <Route path="parent" element={<ParentPage />} />
          <Route path="plan" element={<PlanPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <ToastHost />
    </>
  );
}

export default function App() {
  return (
    <HashRouter>
      <ScrollToTop />
      <AppRoutes />
    </HashRouter>
  );
}
