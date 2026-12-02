import { createEmptyData } from '../domain/defaults';
import type { AppData, Book, ReadingSession } from '../domain/types';

export function makeData(overrides: Partial<AppData> = {}): AppData {
  return {
    ...createEmptyData({
      studentName: '小满',
      grade: '初一',
      stagnationDays: 14,
    }),
    ...overrides,
  };
}

export function makeBook(overrides: Partial<Book> = {}): Book {
  const now = '2026-12-02T00:00:00.000Z';
  return {
    id: 'book-1',
    title: '测试书',
    author: '测试作者',
    totalPages: 100,
    currentPage: 0,
    source: 'self',
    requirement: 'optional',
    purchaseStatus: 'bought',
    readingStatus: 'not_started',
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

export function makeSession(overrides: Partial<ReadingSession> = {}): ReadingSession {
  return {
    id: 'session-1',
    bookId: 'book-1',
    date: '2026-12-01',
    startPage: 0,
    endPage: 20,
    pagesRead: 20,
    type: 'normal',
    createdAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}
