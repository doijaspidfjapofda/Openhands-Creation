import { describe, expect, it } from 'vitest';
import { makeBook, makeData, makeSession } from '../test/fixtures';
import { BackupError, createBackup, isDemoData, parseBackup } from './backup';
import type { ReadingGoal, ReadingNote } from './types';

const book = makeBook({
  id: 'book-1',
  title: '测试书',
  currentPage: 0,
  totalPages: 100,
  readingStatus: 'reading',
});

const note: ReadingNote = {
  id: 'note-1',
  bookId: 'book-1',
  type: 'quote',
  content: '一条笔记',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const goal: ReadingGoal = {
  id: 'goal-1',
  periodType: 'week',
  targetPages: 100,
  startDate: '2026-12-01',
  endDate: '2026-12-07',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

const data = makeData({
  books: [book],
  sessions: [
    makeSession({
      id: 's1',
      bookId: 'book-1',
      startPage: 0,
      endPage: 20,
      pagesRead: 20,
      createdAt: '2026-12-01T10:00:00.000Z',
    }),
    makeSession({
      id: 'c1',
      bookId: 'book-1',
      startPage: 20,
      endPage: 10,
      pagesRead: 0,
      type: 'correction',
      correctionReason: '页码记错',
      createdAt: '2026-12-01T11:00:00.000Z',
    }),
  ],
  notes: [note],
  goals: [goal],
});

describe('backup envelope', () => {
  it('creates and parses a complete backup', () => {
    const backup = createBackup(data);
    expect(backup.app).toBe('reading-workbench');
    expect(backup.schemaVersion).toBe(1);
    const parsed = parseBackup(backup);
    expect(parsed.data.books).toHaveLength(1);
    expect(parsed.data.sessions).toHaveLength(2);
    expect(parsed.data.notes).toHaveLength(1);
    expect(parsed.data.goals).toHaveLength(1);
    expect(parsed.preview).toEqual({
      books: 1,
      sessions: 2,
      notes: 1,
      goals: 1,
      demo: false,
    });
  });

  it('recomputes book progress from sessions on import', () => {
    const backup = createBackup(data);
    backup.data.books[0].currentPage = 0;
    const parsed = parseBackup(backup);
    expect(parsed.data.books[0].currentPage).toBe(10);
    expect(parsed.data.sessions[0].pagesRead).toBe(20);
    expect(parsed.data.sessions[1].pagesRead).toBe(0);
  });

  it('recalculates pagesRead instead of trusting the file', () => {
    const backup = createBackup(data);
    backup.data.sessions[0].pagesRead = 999;
    const parsed = parseBackup(backup);
    expect(parsed.data.sessions[0].pagesRead).toBe(20);
  });

  it('rejects a foreign app payload', () => {
    const backup = createBackup(data) as unknown as { app: string };
    backup.app = 'other-app';
    expect(() => parseBackup(backup)).toThrow(BackupError);
  });

  it('rejects a future schema version', () => {
    const backup = createBackup(data);
    backup.schemaVersion = 99;
    expect(() => parseBackup(backup)).toThrow(/高于当前应用支持的版本/);
  });

  it('rejects duplicate ids', () => {
    const backup = createBackup(data);
    backup.data.books.push({ ...backup.data.books[0] });
    expect(() => parseBackup(backup)).toThrow(/重复 id/);
  });

  it('rejects a session that references a missing book', () => {
    const backup = createBackup(data);
    backup.data.sessions[0].bookId = 'missing-book';
    expect(() => parseBackup(backup)).toThrow(/关联书籍不存在/);
  });

  it('rejects a correction without a reason', () => {
    const backup = createBackup(data);
    const correction = backup.data.sessions[1] as unknown as Record<string, unknown>;
    delete correction.correctionReason;
    expect(() => parseBackup(backup)).toThrow(/更正原因/);
  });

  it('detects demo content', () => {
    const demoData = makeData({ books: [{ ...book, isDemo: true }] });
    expect(isDemoData(demoData)).toBe(true);
  });
});
