import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { IndexedDbRepository } from '../data/indexeddb-repository';
import type { ReadingRepository } from '../data/repository';

const RepositoryContext = createContext<ReadingRepository | null>(null);

export function RepositoryProvider({
  children,
  repository,
}: {
  children: ReactNode;
  repository?: ReadingRepository;
}) {
  const repo = useMemo(() => repository ?? new IndexedDbRepository(), [repository]);
  return <RepositoryContext.Provider value={repo}>{children}</RepositoryContext.Provider>;
}

export function useRepository(): ReadingRepository {
  const repo = useContext(RepositoryContext);
  if (!repo) throw new Error('useRepository 必须在 RepositoryProvider 内使用');
  return repo;
}
