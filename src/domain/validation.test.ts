import { describe, expect, it } from 'vitest';
import { makeBook, makeSession } from '../test/fixtures';
import {
  validateBookCreate,
  validateBookUpdate,
  validateCorrection,
  validateNormalSession,
  validateNote,
} from './validation';

const book = makeBook({ currentPage: 50, totalPages: 100, readingStatus: 'reading' });
const today = '2026-12-02';

describe('reading session validation', () => {
  it('accepts a normal forward reading session', () => {
    expect(() =>
      validateNormalSession(book, { bookId: book.id, endPage: 60, date: today }, today),
    ).not.toThrow();
  });

  it('rejects an unchanged page', () => {
    expect(() =>
      validateNormalSession(book, { bookId: book.id, endPage: 50, date: today }, today),
    ).toThrow(/页码未变化/);
  });

  it('rejects a page regression for normal reading', () => {
    expect(() =>
      validateNormalSession(book, { bookId: book.id, endPage: 40, date: today }, today),
    ).toThrow(/页码倒退/);
  });

  it('rejects a page beyond total pages', () => {
    expect(() =>
      validateNormalSession(book, { bookId: book.id, endPage: 101, date: today }, today),
    ).toThrow(/不能超过总页数/);
  });

  it('rejects a future reading date', () => {
    expect(() =>
      validateNormalSession(book, { bookId: book.id, endPage: 60, date: '2026-12-03' }, today),
    ).toThrow(/不能晚于今天/);
  });

  it('rejects an invalid duration', () => {
    expect(() =>
      validateNormalSession(
        book,
        { bookId: book.id, endPage: 60, date: today, durationMinutes: 2000 },
        today,
      ),
    ).toThrow(/阅读时长/);
  });
});

describe('correction validation', () => {
  it('requires a reason', () => {
    expect(() =>
      validateCorrection(book, { bookId: book.id, endPage: 40, date: today, reason: ' ' }, today),
    ).toThrow(/更正原因/);
  });

  it('requires a lower page', () => {
    expect(() =>
      validateCorrection(book, { bookId: book.id, endPage: 60, date: today, reason: '记错' }, today),
    ).toThrow(/必须小于当前页/);
  });

  it('accepts a valid correction', () => {
    expect(() =>
      validateCorrection(book, { bookId: book.id, endPage: 40, date: today, reason: '记错' }, today),
    ).not.toThrow();
  });
});

describe('book validation', () => {
  it('rejects an empty title', () => {
    expect(() => validateBookCreate({ title: ' ', totalPages: 100 })).toThrow(/书名/);
  });

  it('rejects a non-positive page count', () => {
    expect(() => validateBookCreate({ title: '书', totalPages: 0 })).toThrow(/总页数/);
  });

  it('rejects a new book that starts as finished', () => {
    expect(() =>
      validateBookCreate({ title: '书', totalPages: 100, readingStatus: 'finished' }),
    ).toThrow(/新书/);
  });

  it('rejects reducing total pages below current page', () => {
    expect(() => validateBookUpdate(book, { totalPages: 20 }, [])).toThrow(/不能小于当前页/);
  });

  it('rejects marking finished before reaching total pages', () => {
    expect(() =>
      validateBookUpdate(book, { readingStatus: 'finished' }, []),
    ).toThrow(/尚未达到总页数/);
  });

  it('rejects marking not started when records exist', () => {
    expect(() =>
      validateBookUpdate(
        { ...book, currentPage: 0 },
        { readingStatus: 'not_started' },
        [makeSession({ endPage: 20, pagesRead: 20 })],
      ),
    ).toThrow(/已有阅读记录/);
  });
});

describe('note validation', () => {
  it('rejects empty content', () => {
    expect(() => validateNote({ bookId: book.id, type: 'quote', content: ' ' }, book)).toThrow(
      /个人理解/,
    );
  });

  it('rejects an out of range page', () => {
    expect(() =>
      validateNote({ bookId: book.id, type: 'quote', content: '感想', page: 101 }, book),
    ).toThrow(/页码超出/);
  });
});
