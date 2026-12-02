import { describe, expect, it } from 'vitest';
import { makeBook, makeData, makeSession } from '../test/fixtures';
import {
  activityLevel,
  buildCalendarMonth,
  monthActivitySummary,
  sessionsOnDate,
} from './calendar';

const data = makeData({
  books: [makeBook({ id: 'b1', currentPage: 60, totalPages: 100, readingStatus: 'reading' })],
  sessions: [
    makeSession({
      id: 's1',
      bookId: 'b1',
      date: '2026-12-01',
      startPage: 0,
      endPage: 30,
      pagesRead: 30,
      durationMinutes: 30,
      createdAt: '2026-12-01T10:00:00.000Z',
    }),
    makeSession({
      id: 's2',
      bookId: 'b1',
      date: '2026-12-01',
      startPage: 30,
      endPage: 60,
      pagesRead: 30,
      durationMinutes: 20,
      createdAt: '2026-12-01T11:00:00.000Z',
    }),
    makeSession({
      id: 'c1',
      bookId: 'b1',
      date: '2026-12-01',
      startPage: 60,
      endPage: 50,
      pagesRead: 0,
      type: 'correction',
      correctionReason: '记错',
      createdAt: '2026-12-01T12:00:00.000Z',
    }),
  ],
});

describe('reading calendar', () => {
  it('maps page volume to four levels', () => {
    expect(activityLevel(0)).toBe(0);
    expect(activityLevel(20)).toBe(1);
    expect(activityLevel(21)).toBe(2);
    expect(activityLevel(50)).toBe(2);
    expect(activityLevel(51)).toBe(3);
    expect(activityLevel(100)).toBe(3);
    expect(activityLevel(101)).toBe(4);
  });

  it('builds a month with real normal reading only', () => {
    const cells = buildCalendarMonth(data, 2026, 11, '2026-12-02');
    const first = cells.find((cell) => cell.date === '2026-12-01');
    expect(first).toBeDefined();
    expect(first?.pages).toBe(60);
    expect(first?.minutes).toBe(50);
    expect(first?.sessionCount).toBe(2);
    expect(first?.level).toBe(3);

    const empty = cells.find((cell) => cell.date === '2026-12-02');
    expect(empty?.pages).toBe(0);
    expect(empty?.level).toBe(0);
  });

  it('summarizes a month', () => {
    expect(monthActivitySummary(data, 2026, 11)).toEqual({
      readingDays: 1,
      pages: 60,
      minutes: 50,
    });
  });

  it('excludes correction records from a day detail', () => {
    const sessions = sessionsOnDate(data, '2026-12-01');
    expect(sessions).toHaveLength(2);
    expect(sessions.every((session) => session.type === 'normal')).toBe(true);
  });

  it('marks future dates and outside-month cells', () => {
    const cells = buildCalendarMonth(data, 2026, 11, '2026-12-02');
    expect(cells.find((cell) => cell.date === '2026-12-03')?.isFuture).toBe(true);
    expect(cells.some((cell) => !cell.inMonth)).toBe(true);
  });
});
