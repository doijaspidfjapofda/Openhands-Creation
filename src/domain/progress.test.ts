import { describe, expect, it } from 'vitest';
import { makeBook, makeSession } from '../test/fixtures';
import { completionRate, lastNormalDate, recomputeBook } from './progress';

describe('progress derivation', () => {
  it('uses the last session end page as current page', () => {
    const book = makeBook();
    const sessions = [
      makeSession({ id: 's1', startPage: 0, endPage: 20, pagesRead: 20, createdAt: '2026-12-01T10:00:00.000Z' }),
      makeSession({ id: 's2', startPage: 20, endPage: 50, pagesRead: 30, createdAt: '2026-12-01T11:00:00.000Z' }),
    ];
    const result = recomputeBook(book, sessions);
    expect(result.currentPage).toBe(50);
    expect(result.readingStatus).toBe('reading');
  });

  it('keeps shelved status when the user shelved the book', () => {
    const book = makeBook({ readingStatus: 'shelved' });
    const result = recomputeBook(book, [makeSession({ endPage: 30, pagesRead: 30 })]);
    expect(result.readingStatus).toBe('shelved');
    expect(result.currentPage).toBe(30);
  });

  it('marks finished only when total pages are reached and completedAt exists', () => {
    const book = makeBook({ totalPages: 50, readingStatus: 'reading' });
    const sessions = [makeSession({ endPage: 50, pagesRead: 50 })];
    expect(recomputeBook(book, sessions).readingStatus).toBe('reading');
    const finished = recomputeBook(
      { ...book, completedAt: '2026-12-02T00:00:00.000Z' },
      sessions,
    );
    expect(finished.readingStatus).toBe('finished');
  });

  it('applies a correction to lower the current page', () => {
    const book = makeBook({ totalPages: 100 });
    const sessions = [
      makeSession({ id: 'n1', startPage: 0, endPage: 50, pagesRead: 50, createdAt: '2026-12-01T10:00:00.000Z' }),
      makeSession({
        id: 'c1',
        startPage: 50,
        endPage: 30,
        pagesRead: 0,
        type: 'correction',
        correctionReason: '页码记错',
        createdAt: '2026-12-01T11:00:00.000Z',
      }),
    ];
    const result = recomputeBook(book, sessions);
    expect(result.currentPage).toBe(30);
    expect(result.readingStatus).toBe('reading');
  });

  it('caps completion rate at 100', () => {
    expect(completionRate(makeBook({ currentPage: 120, totalPages: 100 }))).toBe(100);
    expect(completionRate(makeBook({ currentPage: 50, totalPages: 100 }))).toBe(50);
  });

  it('ignores correction sessions when finding the last normal reading date', () => {
    const sessions = [
      makeSession({ id: 'n1', date: '2026-11-20', createdAt: '2026-11-20T10:00:00.000Z' }),
      makeSession({
        id: 'c1',
        date: '2026-12-01',
        type: 'correction',
        pagesRead: 0,
        startPage: 20,
        endPage: 10,
        correctionReason: '记错',
        createdAt: '2026-12-01T10:00:00.000Z',
      }),
    ];
    expect(lastNormalDate(sessions)).toBe('2026-11-20');
  });
});
