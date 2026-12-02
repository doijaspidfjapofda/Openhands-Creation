import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createEmptyData } from '../domain/defaults';
import type { AppData } from '../domain/types';
import type { ReadingRepository } from '../data/repository';
import { useRepository } from './RepositoryProvider';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastState {
  id: number;
  message: string;
  type: ToastType;
}

interface AppContextValue {
  data: AppData;
  loading: boolean;
  error: string | null;
  repo: ReadingRepository;
  reload: () => Promise<void>;
  notify: (message: string, type?: ToastType) => void;
  run: <T>(action: () => Promise<T>, successMessage?: string) => Promise<T | null>;
  toast: ToastState | null;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const repo = useRepository();
  const [data, setData] = useState<AppData>(() => createEmptyData());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const initialized = useRef(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissToast = useCallback(() => {
    setToast(null);
    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
      toastTimer.current = null;
    }
  }, []);

  const notify = useCallback(
    (message: string, type: ToastType = 'success') => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      const next = { id: Date.now(), message, type };
      setToast(next);
      toastTimer.current = setTimeout(() => setToast(null), 3800);
    },
    [],
  );

  const reload = useCallback(async () => {
    setData(repo.getSnapshot());
  }, [repo]);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    (async () => {
      try {
        await repo.init();
        setData(repo.getSnapshot());
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : '本地数据初始化失败');
      } finally {
        setLoading(false);
      }
    })();
  }, [repo]);

  const run = useCallback(
    async <T,>(action: () => Promise<T>, successMessage?: string): Promise<T | null> => {
      try {
        const result = await action();
        await reload();
        if (successMessage) notify(successMessage, 'success');
        return result;
      } catch (err) {
        notify(err instanceof Error ? err.message : '操作失败，请重试', 'error');
        return null;
      }
    },
    [notify, reload],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      data,
      loading,
      error,
      repo,
      reload,
      notify,
      run,
      toast,
      dismissToast,
    }),
    [data, loading, error, repo, reload, notify, run, toast, dismissToast],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp 必须在 AppProvider 内使用');
  return value;
}
