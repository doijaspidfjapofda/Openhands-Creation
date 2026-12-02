import { describe, expect, it } from 'vitest';
import { makeBook, makeData, makeSession } from '../test/fixtures';
import { computeAttention } from './attention';

const data = makeData({
  books: [
    makeBook({
      id: 'stagnant',
      title: '停滞的书',
      readingStatus: 'reading',
      currentPage: 40,
      totalPages: 100,
    }),
    makeBook({
      id: 'purchased',
      title: '买了没读的书',
      purchaseStatus: 'bought',
      readingStatus: 'not_started',
      recommendedAt: '2026-11-01',
    }),
    makeBook({
      id: 'teacher',
      title: '老师必读未购',
      source: 'teacher_required',
      purchaseStatus: 'not_bought',
      readingStatus: 'not_started',
    }),
    makeBook({
      id: 'shelved',
      title: '搁置的书',
      readingStatus: 'shelved',
      currentPage: 20,
      totalPages: 100,
    }),
    makeBook({
      id: 'plan',
      title: '临近计划的书',
      readingStatus: 'reading',
      currentPage: 50,
      totalPages: 100,
      plannedFinishAt: '2026-12-05',
    }),
  ],
  sessions: [
    makeSession({
      id: 's1',
      bookId: 'stagnant',
      date: '2026-11-17',
      startPage: 0,
      endPage: 40,
      pagesRead: 40,
      createdAt: '2026-11-17T10:00:00.000Z',
    }),
    makeSession({
      id: 's2',
      bookId: 'shelved',
      date: '2026-10-01',
      startPage: 0,
      endPage: 20,
      pagesRead: 20,
      createdAt: '2026-10-01T10:00:00.000Z',
    }),
    makeSession({
      id: 's3',
      bookId: 'plan',
      date: '2026-12-01',
      startPage: 0,
      endPage: 50,
      pagesRead: 50,
      createdAt: '2026-12-01T10:00:00.000Z',
    }),
  ],
});

describe('attention rules', () => {
  it('returns the expected attention types in priority order', () => {
    const items = computeAttention(data, '2026-12-02', 14);
    expect(items.map((item) => item.type)).toEqual([
      'teacher_unpurchased',
      'stagnant',
      'purchased_not_started',
      'plan_behind',
    ]);
    expect(items.map((item) => item.bookId)).toEqual(['teacher', 'stagnant', 'purchased', 'plan']);
  });

  it('does not flag shelved books as stagnant', () => {
    const items = computeAttention(data, '2026-12-02', 14);
    expect(items.some((item) => item.bookId === 'shelved')).toBe(false);
  });

  it('flags teacher-required unpurchased books even when not started', () => {
    const item = computeAttention(data, '2026-12-02', 14).find(
      (entry) => entry.type === 'teacher_unpurchased',
    );
    expect(item?.bookId).toBe('teacher');
    expect(item?.message).toContain('还未购买');
  });

  it('respects a custom stagnation threshold', () => {
    const items = computeAttention(data, '2026-12-02', 60);
    expect(items.some((item) => item.type === 'stagnant')).toBe(false);
  });
});
