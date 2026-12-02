import {
  endOfMonth,
  endOfWeek,
  getRecentDates,
  startOfMonth,
  startOfWeek,
  todayISO,
} from './date';
import {
  bookNormalPages,
  bookReadingDays,
  completionRate,
  lastNormalDate,
  sortSessionsDesc,
} from './progress';
import { SOURCE_LABELS } from './constants';
import type {
  AppData,
  Book,
  BookSource,
  PurchaseStatus,
  ReadingGoal,
  ReadingSession,
  ReadingStatus,
} from './types';

export interface OverviewStats {
  totalBooks: number;
  purchased: number;
  notPurchased: number;
  finished: number;
  reading: number;
  notStarted: number;
  shelved: number;
  totalPagesRead: number;
  notesCount: number;
  lastReadingDate?: string;
}

export interface ParentStats extends OverviewStats {
  purchaseBreakdown: Record<PurchaseStatus, number>;
  weekPages: number;
  monthPages: number;
}

export interface BookProgress {
  book: Book;
  percent: number;
  lastReadingDate?: string;
  totalPagesRead: number;
  readingDays: number;
}

export interface RecentSession {
  session: ReadingSession;
  book?: Book;
}

export interface DayActivity {
  date: string;
  pages: number;
  minutes: number;
  sessions: ReadingSession[];
}

export interface GoalProgress {
  goal: ReadingGoal;
  actualPages: number;
  percent: number;
  remaining: number;
}

export interface SourceBreakdown {
  source: BookSource;
  label: string;
  pages: number;
  books: number;
}

export type ReadingRange = 'all' | 'week' | 'month' | 'date';

export interface ReadingRangeResult {
  range: ReadingRange;
  date?: string;
  bookId?: string;
  start?: string;
  end?: string;
  sessions: ReadingSession[];
  pages: number;
  days: number;
}

function normalSessions(data: AppData): ReadingSession[] {
  return data.sessions.filter((session) => session.type === 'normal');
}

export function computeTotalPagesRead(data: AppData): number {
  return normalSessions(data).reduce((total, session) => total + session.pagesRead, 0);
}

export function computeReadingDays(data: AppData): number {
  return new Set(normalSessions(data).map((session) => session.date)).size;
}

export function computeLastReadingDate(data: AppData): string | undefined {
  return lastNormalDate(data.sessions);
}

export function computePurchaseBreakdown(data: AppData): Record<PurchaseStatus, number> {
  const result: Record<PurchaseStatus, number> = {
    not_bought: 0,
    bought: 0,
    borrowed: 0,
    ebook: 0,
  };
  for (const book of data.books) result[book.purchaseStatus] += 1;
  return result;
}

export function computeReadingStatusBreakdown(data: AppData): Record<ReadingStatus, number> {
  const result: Record<ReadingStatus, number> = {
    not_started: 0,
    reading: 0,
    finished: 0,
    shelved: 0,
  };
  for (const book of data.books) result[book.readingStatus] += 1;
  return result;
}

export function computeOverview(data: AppData): OverviewStats {
  const purchase = computePurchaseBreakdown(data);
  const reading = computeReadingStatusBreakdown(data);
  return {
    totalBooks: data.books.length,
    purchased: purchase.bought + purchase.borrowed + purchase.ebook,
    notPurchased: purchase.not_bought,
    finished: reading.finished,
    reading: reading.reading,
    notStarted: reading.not_started,
    shelved: reading.shelved,
    totalPagesRead: computeTotalPagesRead(data),
    notesCount: data.notes.length,
    lastReadingDate: computeLastReadingDate(data),
  };
}

export function computeWeekPages(data: AppData, today = todayISO()): number {
  const start = startOfWeek(today);
  const end = endOfWeek(today);
  return normalSessions(data)
    .filter((session) => session.date >= start && session.date <= end)
    .reduce((total, session) => total + session.pagesRead, 0);
}

export function computeMonthPages(data: AppData, today = todayISO()): number {
  const start = startOfMonth(today);
  const end = endOfMonth(today);
  return normalSessions(data)
    .filter((session) => session.date >= start && session.date <= end)
    .reduce((total, session) => total + session.pagesRead, 0);
}

export function computeParentStats(data: AppData, today = todayISO()): ParentStats {
  return {
    ...computeOverview(data),
    purchaseBreakdown: computePurchaseBreakdown(data),
    weekPages: computeWeekPages(data, today),
    monthPages: computeMonthPages(data, today),
  };
}

export function computeSourceBreakdown(data: AppData): SourceBreakdown[] {
  const result = new Map<BookSource, SourceBreakdown>();
  for (const book of data.books) {
    const entry = result.get(book.source) ?? {
      source: book.source,
      label: SOURCE_LABELS[book.source],
      pages: 0,
      books: 0,
    };
    entry.pages += bookNormalPages(data, book.id);
    entry.books += 1;
    result.set(book.source, entry);
  }
  return [...result.values()].sort((a, b) => b.pages - a.pages);
}

export function computeRecentNormalSessions(data: AppData, limit = 5): RecentSession[] {
  const books = new Map(data.books.map((book) => [book.id, book]));
  return sortSessionsDesc(normalSessions(data))
    .slice(0, limit)
    .map((session) => ({ session, book: books.get(session.bookId) }));
}

export function computeContinueReading(data: AppData): Book[] {
  return data.books
    .filter((book) => book.readingStatus === 'reading')
    .sort((a, b) => {
      const aDate = lastNormalDate(data.sessions, a.id) ?? '';
      const bDate = lastNormalDate(data.sessions, b.id) ?? '';
      return bDate.localeCompare(aDate);
    });
}

export function computeBookProgress(data: AppData, book: Book): BookProgress {
  return {
    book,
    percent: completionRate(book),
    lastReadingDate: lastNormalDate(data.sessions, book.id),
    totalPagesRead: bookNormalPages(data, book.id),
    readingDays: bookReadingDays(data, book.id),
  };
}

export function computeBookListProgress(data: AppData): BookProgress[] {
  return data.books.map((book) => computeBookProgress(data, book));
}

export function computeDayActivity(data: AppData, date: string): DayActivity {
  const daySessions = data.sessions
    .filter((session) => session.type === 'normal' && session.date === date)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return {
    date,
    pages: daySessions.reduce((total, session) => total + session.pagesRead, 0),
    minutes: daySessions.reduce((total, session) => total + (session.durationMinutes ?? 0), 0),
    sessions: daySessions,
  };
}

export function computeLast7Days(data: AppData, today = todayISO()): DayActivity[] {
  return getRecentDates(today, 7).map((date) => computeDayActivity(data, date));
}

export function computeReadingRange(
  data: AppData,
  range: ReadingRange,
  date?: string,
  bookId?: string,
  today = todayISO(),
): ReadingRangeResult {
  let start: string | undefined;
  let end: string | undefined;

  if (range === 'week') {
    start = startOfWeek(today);
    end = endOfWeek(today);
  } else if (range === 'month') {
    start = startOfMonth(today);
    end = endOfMonth(today);
  } else if (range === 'date') {
    start = date;
    end = date;
  }

  const sessions = sortSessionsDesc(
    normalSessions(data).filter((session) => {
      if (bookId && session.bookId !== bookId) return false;
      if (start && session.date < start) return false;
      if (end && session.date > end) return false;
      return true;
    }),
  );

  return {
    range,
    date: range === 'date' ? date : undefined,
    bookId,
    start,
    end,
    sessions,
    pages: sessions.reduce((total, session) => total + session.pagesRead, 0),
    days: new Set(sessions.map((session) => session.date)).size,
  };
}

export function computeGoalProgress(goal: ReadingGoal, data: AppData): GoalProgress {
  const actualPages = normalSessions(data)
    .filter((session) => {
      if (session.date < goal.startDate || session.date > goal.endDate) return false;
      if (goal.bookId && session.bookId !== goal.bookId) return false;
      return true;
    })
    .reduce((total, session) => total + session.pagesRead, 0);
  const percent = goal.targetPages > 0 ? Math.min(100, (actualPages / goal.targetPages) * 100) : 0;
  return {
    goal,
    actualPages,
    percent,
    remaining: Math.max(0, goal.targetPages - actualPages),
  };
}
