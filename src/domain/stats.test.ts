import { describe, expect, it } from 'vitest';
import { makeBook, makeData, makeSession } from '../test/fixtures';
import {
  computeDayActivity,
  computeGoalProgress,
  computeLast7Days,
  computeOverview,
  computeParentStats,
  computeReadingDays,
  computeTotalPagesRead,
  computeWeekPages,
} from './stats';
import type { ReadingGoal, ReadingNote } from './types';

const books = [
  makeBook({ id: 'b1', title: '在读的书', totalPages: 100, currentPage: 60, readingStatus: 'reading' }),
  makeBook({
    id: 'b2',
    title: '读完的书',
    totalPages: 100,
    currentPage: 100,
    readingStatus: 'finished',
    purchaseStatus: 'not_bought',
  }),
];

const sessions = [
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
    id: 's3',
    bookId: 'b2',
    date: '2026-11-20',
    startPage: 0,
    endPage: 100,
    pagesRead: 100,
    createdAt: '2026-11-20T10:00:00.000Z',
  }),
  makeSession({
    id: 'c1',
    bookId: 'b1',
    date: '2026-12-01',
    startPage: 60,
    endPage: 50,
    pagesRead: 0,
    type: 'correction',
    correctionReason: '页码记错',
    createdAt: '2026-12-01T12:00:00.000Z',
  }),
];

const note: ReadingNote = {
  id: 'note-1',
  bookId: 'b1',
  type: 'quote',
  content: '一条笔记',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const data = makeData({ books, sessions, notes: [note] });

describe('statistics', () => {
  it('only counts normal sessions toward total pages', () => {
    expect(computeTotalPagesRead(data)).toBe(160);
  });

  it('counts distinct reading days', () => {
    expect(computeReadingDays(data)).toBe(2);
  });

  it('builds overview counts from real data', () => {
    const overview = computeOverview(data);
    expect(overview.totalBooks).toBe(2);
    expect(overview.purchased).toBe(1);
    expect(overview.notPurchased).toBe(1);
    expect(overview.reading).toBe(1);
    expect(overview.finished).toBe(1);
    expect(overview.totalPagesRead).toBe(160);
    expect(overview.notesCount).toBe(1);
    expect(overview.lastReadingDate).toBe('2026-12-01');
  });

  it('computes week and month pages for the given day', () => {
    expect(computeWeekPages(data, '2026-12-02')).toBe(60);
    const parent = computeParentStats(data, '2026-12-02');
    expect(parent.monthPages).toBe(60);
    expect(parent.purchaseBreakdown.bought).toBe(1);
    expect(parent.purchaseBreakdown.not_bought).toBe(1);
  });

  it('keeps same-day sessions as one reading day but sums pages', () => {
    const activity = computeDayActivity(data, '2026-12-01');
    expect(activity.pages).toBe(60);
    expect(activity.minutes).toBe(50);
    expect(activity.sessions).toHaveLength(2);
    expect(activity.sessions.every((session) => session.type === 'normal')).toBe(true);
  });

  it('returns the last seven days ending today', () => {
    const days = computeLast7Days(data, '2026-12-02');
    expect(days).toHaveLength(7);
    expect(days[days.length - 1].date).toBe('2026-12-02');
  });

  it('computes goal progress in the goal range and optional book filter', () => {
    const goal: ReadingGoal = {
      id: 'goal-1',
      periodType: 'week',
      targetPages: 100,
      startDate: '2026-12-01',
      endDate: '2026-12-07',
      bookId: 'b1',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    };
    const progress = computeGoalProgress(goal, data);
    expect(progress.actualPages).toBe(60);
    expect(progress.percent).toBe(60);
    expect(progress.remaining).toBe(40);
  });
});
