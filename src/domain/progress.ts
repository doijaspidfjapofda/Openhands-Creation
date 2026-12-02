import type { AppData, Book, ReadingSession } from './types';

export function sortSessionsAsc(sessions: ReadingSession[]): ReadingSession[] {
  return [...sessions].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function sortSessionsDesc(sessions: ReadingSession[]): ReadingSession[] {
  return [...sessions].sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    if (byDate !== 0) return byDate;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function sessionsForBook(sessions: ReadingSession[], bookId: string): ReadingSession[] {
  return sessions.filter((session) => session.bookId === bookId);
}

export function normalSessionsForBook(
  sessions: ReadingSession[],
  bookId: string,
): ReadingSession[] {
  return sessions.filter((session) => session.bookId === bookId && session.type === 'normal');
}

export function hasNormalSessions(sessions: ReadingSession[], bookId: string): boolean {
  return normalSessionsForBook(sessions, bookId).length > 0;
}

export function lastNormalDate(
  sessions: ReadingSession[],
  bookId?: string,
): string | undefined {
  const dates = sessions
    .filter((session) => session.type === 'normal' && (!bookId || session.bookId === bookId))
    .map((session) => session.date)
    .sort();
  return dates.at(-1);
}

export function recomputeBook(book: Book, allSessions: ReadingSession[]): Book {
  const sessions = sortSessionsAsc(sessionsForBook(allSessions, book.id));
  let current = 0;
  for (const session of sessions) {
    current = session.endPage;
  }
  const currentPage = Math.max(0, Math.min(book.totalPages, current));
  const hasNormal = sessions.some((session) => session.type === 'normal');

  let completedAt = book.completedAt;
  if (currentPage < book.totalPages) completedAt = undefined;

  let readingStatus = book.readingStatus;
  if (readingStatus !== 'shelved') {
    if (currentPage >= book.totalPages && completedAt) {
      readingStatus = 'finished';
    } else if (currentPage > 0 || hasNormal) {
      readingStatus = 'reading';
    } else {
      readingStatus = 'not_started';
    }
  }

  return {
    ...book,
    currentPage,
    readingStatus,
    completedAt,
  };
}

export function recomputeAll(data: AppData): AppData {
  return {
    ...data,
    books: data.books.map((book) => recomputeBook(book, data.sessions)),
  };
}

export function completionRate(book: Book): number {
  if (book.totalPages <= 0) return 0;
  return Math.min(100, (book.currentPage / book.totalPages) * 100);
}

export function bookNormalPages(data: AppData, bookId: string): number {
  return normalSessionsForBook(data.sessions, bookId).reduce(
    (total, session) => total + session.pagesRead,
    0,
  );
}

export function bookReadingDays(data: AppData, bookId: string): number {
  return new Set(normalSessionsForBook(data.sessions, bookId).map((session) => session.date)).size;
}

export function isFinished(book: Book): boolean {
  return book.readingStatus === 'finished' && book.currentPage >= book.totalPages;
}
