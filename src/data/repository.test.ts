import { beforeEach, describe, expect, it } from 'vitest';
import { addDays, todayISO } from '../domain/date';
import { computeTotalPagesRead } from '../domain/stats';
import type { AppData } from '../domain/types';
import { InMemoryRepository } from './in-memory-repository';

const today = todayISO();
const day1 = addDays(today, -3);
const day2 = addDays(today, -2);
const day3 = addDays(today, -1);

async function makeRepo(initial?: AppData): Promise<InMemoryRepository> {
  const repo = new InMemoryRepository(initial);
  await repo.init();
  return repo;
}

async function createBook(repo: InMemoryRepository) {
  return repo.createBook({
    title: '测试书',
    author: '测试作者',
    totalPages: 100,
    purchaseStatus: 'bought',
    readingStatus: 'not_started',
  });
}

describe('repository reading flow', () => {
  let repo: InMemoryRepository;

  beforeEach(async () => {
    repo = await makeRepo();
  });

  it('creates a book at page 0 and records each session independently', async () => {
    const book = await createBook(repo);
    expect(book.currentPage).toBe(0);
    expect(book.readingStatus).toBe('not_started');

    const first = await repo.addNormalSession({ bookId: book.id, endPage: 20, date: day1 });
    expect(first.startPage).toBe(0);
    expect(first.endPage).toBe(20);
    expect(first.pagesRead).toBe(20);

    const second = await repo.addNormalSession({ bookId: book.id, endPage: 50, date: day2 });
    expect(second.startPage).toBe(20);
    expect(second.pagesRead).toBe(30);

    const third = await repo.addNormalSession({ bookId: book.id, endPage: 75, date: day3 });
    expect(third.startPage).toBe(50);
    expect(third.pagesRead).toBe(25);

    const sessions = await repo.listSessions({ bookId: book.id });
    expect(sessions).toHaveLength(3);
    const updated = await repo.getBook(book.id);
    expect(updated?.currentPage).toBe(75);
    expect(updated?.readingStatus).toBe('reading');
    expect(computeTotalPagesRead(repo.getSnapshot())).toBe(75);
  });

  it('rejects a page regression for normal reading', async () => {
    const book = await createBook(repo);
    await repo.addNormalSession({ bookId: book.id, endPage: 50, date: day1 });
    await expect(
      repo.addNormalSession({ bookId: book.id, endPage: 40, date: day2 }),
    ).rejects.toThrow(/页码倒退/);
  });

  it('rejects an end page beyond the book total', async () => {
    const book = await createBook(repo);
    await expect(
      repo.addNormalSession({ bookId: book.id, endPage: 101, date: day1 }),
    ).rejects.toThrow(/不能超过总页数/);
  });

  it('rejects an unchanged page', async () => {
    const book = await createBook(repo);
    await repo.addNormalSession({ bookId: book.id, endPage: 50, date: day1 });
    await expect(
      repo.addNormalSession({ bookId: book.id, endPage: 50, date: day2 }),
    ).rejects.toThrow(/页码未变化/);
  });

  it('rejects a future reading date', async () => {
    const book = await createBook(repo);
    await expect(
      repo.addNormalSession({ bookId: book.id, endPage: 10, date: addDays(today, 1) }),
    ).rejects.toThrow(/不能晚于今天/);
  });

  it('saves a correction without adding pages or a reading day', async () => {
    const book = await createBook(repo);
    await repo.addNormalSession({ bookId: book.id, endPage: 50, date: day1 });
    await repo.addNormalSession({ bookId: book.id, endPage: 75, date: day2 });
    const before = computeTotalPagesRead(repo.getSnapshot());

    const correction = await repo.addCorrection({
      bookId: book.id,
      endPage: 50,
      date: today,
      reason: '之前把页码记错了',
    });
    expect(correction.type).toBe('correction');
    expect(correction.pagesRead).toBe(0);
    expect(correction.correctionReason).toContain('记错');

    const updated = await repo.getBook(book.id);
    expect(updated?.currentPage).toBe(50);
    expect(computeTotalPagesRead(repo.getSnapshot())).toBe(before);
    expect(await repo.listSessions({ bookId: book.id })).toHaveLength(3);
  });

  it('recomputes progress after deleting a session', async () => {
    const book = await createBook(repo);
    await repo.addNormalSession({ bookId: book.id, endPage: 20, date: day1 });
    await repo.addNormalSession({ bookId: book.id, endPage: 50, date: day2 });
    const last = await repo.addNormalSession({ bookId: book.id, endPage: 75, date: day3 });
    expect((await repo.getBook(book.id))?.currentPage).toBe(75);

    await repo.deleteSession(last.id);
    expect((await repo.getBook(book.id))?.currentPage).toBe(50);
  });

  it('confirms finished only when the last page is reached', async () => {
    const book = await createBook(repo);
    await expect(repo.confirmFinished(book.id)).rejects.toThrow(/尚未达到总页数/);
    await repo.addNormalSession({ bookId: book.id, endPage: 100, date: day1 });
    expect((await repo.getBook(book.id))?.readingStatus).toBe('reading');
    const finished = await repo.confirmFinished(book.id);
    expect(finished.readingStatus).toBe('finished');
    expect(finished.completedAt).toBeTruthy();
  });

  it('rejects a total page count below the current page', async () => {
    const book = await createBook(repo);
    await repo.addNormalSession({ bookId: book.id, endPage: 75, date: day1 });
    await expect(repo.updateBook(book.id, { totalPages: 50 })).rejects.toThrow(/不能小于当前页/);
  });

  it('rejects marking a book as finished before the last page', async () => {
    const book = await createBook(repo);
    await repo.addNormalSession({ bookId: book.id, endPage: 75, date: day1 });
    await expect(repo.updateBook(book.id, { readingStatus: 'finished' })).rejects.toThrow(
      /尚未达到总页数/,
    );
  });
});

describe('repository notes and goals', () => {
  let repo: InMemoryRepository;
  let bookId: string;

  beforeEach(async () => {
    repo = await makeRepo();
    const book = await createBook(repo);
    bookId = book.id;
  });

  it('creates, updates and deletes a note', async () => {
    const note = await repo.createNote({
      bookId,
      type: 'quote',
      title: '摘录',
      page: 10,
      quote: '原文',
      content: '我的理解',
      tags: ['人物', '成长'],
    });
    expect(await repo.listNotes({ bookId })).toHaveLength(1);
    expect(await repo.listNotes({ query: '成长' })).toHaveLength(1);

    const updated = await repo.updateNote(note.id, { content: '更新后的理解' });
    expect(updated.content).toBe('更新后的理解');

    await repo.deleteNote(note.id);
    expect(await repo.listNotes()).toHaveLength(0);
  });

  it('rejects a note whose page is outside the book', async () => {
    await expect(
      repo.createNote({ bookId, type: 'quote', content: '感想', page: 101 }),
    ).rejects.toThrow(/页码超出/);
  });

  it('creates, updates and deletes a goal', async () => {
    const goal = await repo.createGoal({
      periodType: 'week',
      targetPages: 120,
      startDate: addDays(today, -1),
      endDate: addDays(today, 5),
      bookId,
    });
    expect(await repo.listGoals()).toHaveLength(1);

    const updated = await repo.updateGoal(goal.id, { targetPages: 150 });
    expect(updated.targetPages).toBe(150);

    await repo.deleteGoal(goal.id);
    expect(await repo.listGoals()).toHaveLength(0);
  });
});

describe('repository cascade, demo and backup', () => {
  it('deletes sessions, notes and goals with a book', async () => {
    const repo = await makeRepo();
    const book = await createBook(repo);
    await repo.addNormalSession({ bookId: book.id, endPage: 20, date: day1 });
    await repo.createNote({ bookId: book.id, type: 'quote', content: '感想' });
    await repo.createGoal({
      periodType: 'week',
      targetPages: 100,
      startDate: day1,
      endDate: day3,
      bookId: book.id,
    });

    await repo.deleteBook(book.id);
    const snapshot = repo.getSnapshot();
    expect(snapshot.books).toHaveLength(0);
    expect(snapshot.sessions).toHaveLength(0);
    expect(snapshot.notes).toHaveLength(0);
    expect(snapshot.goals).toHaveLength(0);
  });

  it('loads and clears demo data', async () => {
    const repo = await makeRepo();
    await repo.loadDemoData();
    expect(repo.getSnapshot().books).toHaveLength(8);
    expect(repo.getSnapshot().settings.demoDataLoaded).toBe(true);
    await repo.clearDemoData();
    expect(repo.getSnapshot().books).toHaveLength(0);
    expect(repo.getSnapshot().settings.demoDataLoaded).toBe(false);
  });

  it('exports and re-imports a backup', async () => {
    const repo = await makeRepo();
    const book = await createBook(repo);
    await repo.addNormalSession({ bookId: book.id, endPage: 40, date: day1 });
    await repo.createNote({ bookId: book.id, type: 'quote', content: '感想' });

    const backup = await repo.exportBackup();
    await repo.clearAll();
    expect(repo.getSnapshot().books).toHaveLength(0);

    const result = await repo.importBackup(backup);
    expect(result.ok).toBe(true);
    expect(result.books).toBe(1);
    expect(result.sessions).toBe(1);
    expect(result.notes).toBe(1);
    expect(repo.getSnapshot().books[0].currentPage).toBe(40);
  });

  it('updates settings and rejects invalid values', async () => {
    const repo = await makeRepo();
    const settings = await repo.updateSettings({ studentName: '小明', stagnationDays: 20 });
    expect(settings.studentName).toBe('小明');
    expect(settings.stagnationDays).toBe(20);
    await expect(repo.updateSettings({ studentName: ' ' })).rejects.toThrow(/姓名/);
    await expect(repo.updateSettings({ stagnationDays: 0 })).rejects.toThrow(/停滞/);
  });
});
