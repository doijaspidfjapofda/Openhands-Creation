import {
  COVER_COLORS,
  COVER_EMOJIS,
  DEFAULT_STAGNATION_DAYS,
  SCHEMA_VERSION,
} from '../domain/constants';
import { createBackup, parseBackup } from '../domain/backup';
import { createEmptyData, DEFAULT_SETTINGS } from '../domain/defaults';
import { nowISO } from '../domain/date';
import { recomputeAll } from '../domain/progress';
import { DomainError } from '../domain/validation';
import {
  validateBookCreate,
  validateBookUpdate,
  validateCorrection,
  validateGoal,
  validateNote,
  validateNormalSession,
  validateSettings,
} from '../domain/validation';
import type {
  AppData,
  AppSettings,
  BackupEnvelope,
  Book,
  CreateBookInput,
  CreateCorrectionInput,
  CreateGoalInput,
  CreateNormalSessionInput,
  CreateNoteInput,
  ImportResult,
  NoteType,
  ReadingGoal,
  ReadingNote,
  ReadingSession,
  UpdateBookInput,
  UpdateGoalInput,
  UpdateNoteInput,
} from '../domain/types';
import { buildDemoData } from './demo-data';
import { deepClone } from './clone';
import { newId } from './id';
import { RepositoryError, type ReadingRepository } from './repository';

export abstract class BaseRepository implements ReadingRepository {
  protected data: AppData = createEmptyData();
  private queue: Promise<unknown> = Promise.resolve();

  protected abstract load(): Promise<AppData | null>;
  protected abstract save(data: AppData): Promise<void>;

  async init(): Promise<void> {
    try {
      const loaded = await this.load();
      if (loaded) {
        const merged: AppData = {
          ...createEmptyData(),
          ...loaded,
          settings: { ...DEFAULT_SETTINGS, ...loaded.settings, schemaVersion: SCHEMA_VERSION },
        };
        this.data = recomputeAll(merged);
      } else {
        this.data = createEmptyData();
        await this.save(this.data);
      }
    } catch (error) {
      if (error instanceof RepositoryError) throw error;
      throw new RepositoryError('本地数据读取失败，请检查浏览器存储权限后重试。', 'LOAD_FAILED');
    }
  }

  getSnapshot(): AppData {
    return deepClone(this.data);
  }

  private async run<T>(mutator: (draft: AppData) => T): Promise<T> {
    const execute = async (): Promise<T> => {
      const draft = deepClone(this.data);
      const result = mutator(draft);
      const next = recomputeAll(draft);
      try {
        await this.save(next);
      } catch {
        throw new RepositoryError(
          '本地数据保存失败，请检查浏览器存储空间，或先导出备份。',
          'SAVE_FAILED',
        );
      }
      this.data = next;
      return result;
    };
    const pending = this.queue.then(execute, execute);
    this.queue = pending.catch(() => undefined);
    return pending;
  }

  private findBookOrThrow(data: AppData, id: string): Book {
    const book = data.books.find((item) => item.id === id);
    if (!book) throw new RepositoryError('书籍不存在或已被删除。', 'BOOK_NOT_FOUND');
    return book;
  }

  async listBooks(): Promise<Book[]> {
    return deepClone(this.data.books);
  }

  async getBook(id: string): Promise<Book | null> {
    const book = this.data.books.find((item) => item.id === id);
    return book ? deepClone(book) : null;
  }

  async createBook(input: CreateBookInput): Promise<Book> {
    validateBookCreate(input);
    const now = nowISO();
    const id = newId('book');
    const cover =
      input.cover ??
      {
        emoji: COVER_EMOJIS[this.data.books.length % COVER_EMOJIS.length],
        color: COVER_COLORS[this.data.books.length % COVER_COLORS.length],
      };
    await this.run((draft) => {
      const book: Book = {
        id,
        title: input.title.trim(),
        author: input.author?.trim() ?? '',
        cover,
        publisher: input.publisher?.trim() || undefined,
        isbn: input.isbn?.trim() || undefined,
        totalPages: input.totalPages,
        currentPage: 0,
        grade: input.grade?.trim() || undefined,
        term: input.term?.trim() || undefined,
        source: input.source ?? 'other',
        requirement: input.requirement ?? 'optional',
        recommendedAt: input.recommendedAt || undefined,
        plannedFinishAt: input.plannedFinishAt || undefined,
        purchaseStatus: input.purchaseStatus ?? 'not_bought',
        readingStatus: input.readingStatus ?? 'not_started',
        notes: input.notes?.trim() || undefined,
        isDemo: input.isDemo ?? false,
        createdAt: now,
        updatedAt: now,
      };
      draft.books.push(book);
    });
    return deepClone(this.findBookOrThrow(this.data, id));
  }

  async updateBook(id: string, patch: UpdateBookInput): Promise<Book> {
    const existing = this.findBookOrThrow(this.data, id);
    validateBookUpdate(existing, patch, this.data.sessions);
    const now = nowISO();
    await this.run((draft) => {
      const book = this.findBookOrThrow(draft, id);
      validateBookUpdate(book, patch, draft.sessions);

      if (patch.title !== undefined) book.title = patch.title.trim();
      if (patch.author !== undefined) book.author = patch.author.trim();
      if (patch.cover !== undefined) {
        book.cover = patch.cover === null ? undefined : patch.cover;
      }
      if (patch.publisher !== undefined) book.publisher = patch.publisher.trim() || undefined;
      if (patch.isbn !== undefined) book.isbn = patch.isbn.trim() || undefined;
      if (patch.totalPages !== undefined) book.totalPages = patch.totalPages;
      if (patch.grade !== undefined) book.grade = patch.grade.trim() || undefined;
      if (patch.term !== undefined) book.term = patch.term.trim() || undefined;
      if (patch.source !== undefined) book.source = patch.source;
      if (patch.requirement !== undefined) book.requirement = patch.requirement;
      if (patch.recommendedAt !== undefined) {
        book.recommendedAt = patch.recommendedAt ?? undefined;
      }
      if (patch.plannedFinishAt !== undefined) {
        book.plannedFinishAt = patch.plannedFinishAt ?? undefined;
      }
      if (patch.purchaseStatus !== undefined) book.purchaseStatus = patch.purchaseStatus;
      if (patch.notes !== undefined) book.notes = patch.notes.trim() || undefined;
      if (patch.readingStatus !== undefined) {
        book.readingStatus = patch.readingStatus;
        if (patch.readingStatus === 'finished') {
          book.completedAt = book.completedAt ?? now;
        } else if (patch.readingStatus === 'reading' || patch.readingStatus === 'not_started') {
          book.completedAt = undefined;
        }
      }
      book.updatedAt = now;
    });
    return deepClone(this.findBookOrThrow(this.data, id));
  }

  async deleteBook(id: string): Promise<void> {
    this.findBookOrThrow(this.data, id);
    await this.run((draft) => {
      draft.books = draft.books.filter((book) => book.id !== id);
      draft.sessions = draft.sessions.filter((session) => session.bookId !== id);
      draft.notes = draft.notes.filter((note) => note.bookId !== id);
      draft.goals = draft.goals.filter((goal) => goal.bookId !== id);
    });
  }

  async listSessions(filter?: { bookId?: string; date?: string }): Promise<ReadingSession[]> {
    return deepClone(
      this.data.sessions.filter((session) => {
        if (filter?.bookId && session.bookId !== filter.bookId) return false;
        if (filter?.date && session.date !== filter.date) return false;
        return true;
      }),
    );
  }

  async addNormalSession(input: CreateNormalSessionInput): Promise<ReadingSession> {
    const book = this.findBookOrThrow(this.data, input.bookId);
    validateNormalSession(book, input);
    const now = nowISO();
    const id = newId('session');
    await this.run((draft) => {
      const target = this.findBookOrThrow(draft, input.bookId);
      validateNormalSession(target, input);
      const startPage = target.currentPage;
      const session: ReadingSession = {
        id,
        bookId: input.bookId,
        date: input.date,
        startPage,
        endPage: input.endPage,
        pagesRead: input.endPage - startPage,
        durationMinutes: input.durationMinutes,
        chapter: input.chapter?.trim() || undefined,
        summary: input.summary?.trim() || undefined,
        type: 'normal',
        isDemo: input.isDemo ?? false,
        createdAt: now,
      };
      draft.sessions.push(session);
      target.currentPage = input.endPage;
      target.readingStatus = 'reading';
      target.completedAt = undefined;
      target.updatedAt = now;
    });
    return deepClone(this.data.sessions.find((session) => session.id === id)!);
  }

  async addCorrection(input: CreateCorrectionInput): Promise<ReadingSession> {
    const book = this.findBookOrThrow(this.data, input.bookId);
    validateCorrection(book, input);
    const now = nowISO();
    const id = newId('session');
    await this.run((draft) => {
      const target = this.findBookOrThrow(draft, input.bookId);
      validateCorrection(target, input);
      const session: ReadingSession = {
        id,
        bookId: input.bookId,
        date: input.date,
        startPage: target.currentPage,
        endPage: input.endPage,
        pagesRead: 0,
        type: 'correction',
        correctionReason: input.reason.trim(),
        createdAt: now,
      };
      draft.sessions.push(session);
      target.currentPage = input.endPage;
      target.completedAt = undefined;
      if (target.readingStatus === 'finished') target.readingStatus = 'reading';
      target.updatedAt = now;
    });
    return deepClone(this.data.sessions.find((session) => session.id === id)!);
  }

  async deleteSession(id: string): Promise<void> {
    if (!this.data.sessions.some((session) => session.id === id)) {
      throw new RepositoryError('阅读记录不存在或已被删除。', 'SESSION_NOT_FOUND');
    }
    await this.run((draft) => {
      draft.sessions = draft.sessions.filter((session) => session.id !== id);
    });
  }

  async confirmFinished(id: string): Promise<Book> {
    const book = this.findBookOrThrow(this.data, id);
    if (book.currentPage < book.totalPages) {
      throw new DomainError('当前页尚未达到总页数，不能确认已读完。');
    }
    const now = nowISO();
    await this.run((draft) => {
      const target = this.findBookOrThrow(draft, id);
      if (target.currentPage < target.totalPages) {
        throw new DomainError('当前页尚未达到总页数，不能确认已读完。');
      }
      target.readingStatus = 'finished';
      target.completedAt = target.completedAt ?? now;
      target.updatedAt = now;
    });
    return deepClone(this.findBookOrThrow(this.data, id));
  }

  async listNotes(filter?: {
    bookId?: string;
    type?: NoteType;
    query?: string;
  }): Promise<ReadingNote[]> {
    const query = filter?.query?.trim().toLowerCase();
    return deepClone(
      this.data.notes
        .filter((note) => {
          if (filter?.bookId && note.bookId !== filter.bookId) return false;
          if (filter?.type && note.type !== filter.type) return false;
          if (query) {
            const haystack = [note.title, note.quote, note.content, ...(note.tags ?? [])]
              .filter(Boolean)
              .join(' ')
              .toLowerCase();
            if (!haystack.includes(query)) return false;
          }
          return true;
        })
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    );
  }

  async createNote(input: CreateNoteInput): Promise<ReadingNote> {
    const book = this.findBookOrThrow(this.data, input.bookId);
    validateNote(input, book);
    const now = nowISO();
    const id = newId('note');
    await this.run((draft) => {
      const target = this.findBookOrThrow(draft, input.bookId);
      validateNote(input, target);
      const note: ReadingNote = {
        id,
        bookId: input.bookId,
        type: input.type,
        title: input.title?.trim() || undefined,
        chapter: input.chapter?.trim() || undefined,
        page: input.page,
        quote: input.quote?.trim() || undefined,
        content: input.content.trim(),
        tags: input.tags?.map((tag) => tag.trim()).filter(Boolean),
        isDemo: input.isDemo ?? false,
        createdAt: now,
        updatedAt: now,
      };
      draft.notes.push(note);
    });
    return deepClone(this.data.notes.find((note) => note.id === id)!);
  }

  async updateNote(id: string, patch: UpdateNoteInput): Promise<ReadingNote> {
    const existing = this.data.notes.find((note) => note.id === id);
    if (!existing) throw new RepositoryError('笔记不存在或已被删除。', 'NOTE_NOT_FOUND');
    const targetBook = this.findBookOrThrow(this.data, patch.bookId ?? existing.bookId);
    validateNote(patch, targetBook);
    const now = nowISO();
    await this.run((draft) => {
      const note = draft.notes.find((item) => item.id === id);
      if (!note) throw new RepositoryError('笔记不存在或已被删除。', 'NOTE_NOT_FOUND');
      const book = this.findBookOrThrow(draft, patch.bookId ?? note.bookId);
      validateNote(patch, book);

      if (patch.bookId !== undefined) note.bookId = patch.bookId;
      if (patch.type !== undefined) note.type = patch.type;
      if (patch.title !== undefined) note.title = patch.title.trim() || undefined;
      if (patch.chapter !== undefined) note.chapter = patch.chapter.trim() || undefined;
      if (patch.page !== undefined) note.page = patch.page ?? undefined;
      if (patch.quote !== undefined) note.quote = patch.quote.trim() || undefined;
      if (patch.content !== undefined) note.content = patch.content.trim();
      if (patch.tags !== undefined) {
        note.tags = patch.tags.map((tag) => tag.trim()).filter(Boolean);
      }
      note.updatedAt = now;
    });
    return deepClone(this.data.notes.find((note) => note.id === id)!);
  }

  async deleteNote(id: string): Promise<void> {
    if (!this.data.notes.some((note) => note.id === id)) {
      throw new RepositoryError('笔记不存在或已被删除。', 'NOTE_NOT_FOUND');
    }
    await this.run((draft) => {
      draft.notes = draft.notes.filter((note) => note.id !== id);
    });
  }

  async listGoals(): Promise<ReadingGoal[]> {
    return deepClone(this.data.goals);
  }

  async createGoal(input: CreateGoalInput): Promise<ReadingGoal> {
    validateGoal(input, this.data.books);
    const now = nowISO();
    const id = newId('goal');
    await this.run((draft) => {
      validateGoal(input, draft.books);
      const goal: ReadingGoal = {
        id,
        periodType: input.periodType,
        targetPages: input.targetPages,
        startDate: input.startDate,
        endDate: input.endDate,
        bookId: input.bookId,
        isDemo: input.isDemo ?? false,
        createdAt: now,
        updatedAt: now,
      };
      draft.goals.push(goal);
    });
    return deepClone(this.data.goals.find((goal) => goal.id === id)!);
  }

  async updateGoal(id: string, patch: UpdateGoalInput): Promise<ReadingGoal> {
    const existing = this.data.goals.find((goal) => goal.id === id);
    if (!existing) throw new RepositoryError('阅读计划不存在。', 'GOAL_NOT_FOUND');
    validateGoal(patch, this.data.books);
    const now = nowISO();
    await this.run((draft) => {
      const goal = draft.goals.find((item) => item.id === id);
      if (!goal) throw new RepositoryError('阅读计划不存在。', 'GOAL_NOT_FOUND');
      validateGoal(patch, draft.books);
      if (patch.periodType !== undefined) goal.periodType = patch.periodType;
      if (patch.targetPages !== undefined) goal.targetPages = patch.targetPages;
      if (patch.startDate !== undefined) goal.startDate = patch.startDate;
      if (patch.endDate !== undefined) goal.endDate = patch.endDate;
      if (patch.bookId !== undefined) goal.bookId = patch.bookId ?? undefined;
      goal.updatedAt = now;
    });
    return deepClone(this.data.goals.find((goal) => goal.id === id)!);
  }

  async deleteGoal(id: string): Promise<void> {
    if (!this.data.goals.some((goal) => goal.id === id)) {
      throw new RepositoryError('阅读计划不存在。', 'GOAL_NOT_FOUND');
    }
    await this.run((draft) => {
      draft.goals = draft.goals.filter((goal) => goal.id !== id);
    });
  }

  async getSettings(): Promise<AppSettings> {
    return deepClone(this.data.settings);
  }

  async updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    validateSettings(patch);
    await this.run((draft) => {
      draft.settings = {
        ...draft.settings,
        ...patch,
        schemaVersion: SCHEMA_VERSION,
        stagnationDays: patch.stagnationDays ?? draft.settings.stagnationDays,
      };
    });
    return deepClone(this.data.settings);
  }

  async exportBackup(): Promise<BackupEnvelope> {
    return createBackup(this.data);
  }

  async importBackup(payload: unknown): Promise<ImportResult> {
    const parsed = parseBackup(payload);
    await this.run((draft) => {
      draft.books = parsed.data.books;
      draft.sessions = parsed.data.sessions;
      draft.notes = parsed.data.notes;
      draft.goals = parsed.data.goals;
      draft.settings = parsed.data.settings;
    });
    return { ok: true, ...parsed.preview };
  }

  async loadDemoData(): Promise<void> {
    const demo = buildDemoData();
    await this.run((draft) => {
      draft.books = demo.books;
      draft.sessions = demo.sessions;
      draft.notes = demo.notes;
      draft.goals = demo.goals;
      draft.settings = {
        ...demo.settings,
        schemaVersion: SCHEMA_VERSION,
        stagnationDays: draft.settings.stagnationDays || DEFAULT_STAGNATION_DAYS,
      };
    });
  }

  async clearDemoData(): Promise<void> {
    await this.run((draft) => {
      const demoBookIds = new Set(
        draft.books.filter((book) => book.isDemo).map((book) => book.id),
      );
      draft.books = draft.books.filter((book) => !book.isDemo);
      draft.sessions = draft.sessions.filter(
        (session) => !session.isDemo && !demoBookIds.has(session.bookId),
      );
      draft.notes = draft.notes.filter(
        (note) => !note.isDemo && !demoBookIds.has(note.bookId),
      );
      draft.goals = draft.goals.filter(
        (goal) => !goal.isDemo && (!goal.bookId || !demoBookIds.has(goal.bookId)),
      );
      draft.settings.demoDataLoaded = false;
    });
  }

  async clearAll(): Promise<void> {
    await this.run((draft) => {
      draft.books = [];
      draft.sessions = [];
      draft.notes = [];
      draft.goals = [];
      draft.settings.demoDataLoaded = false;
    });
  }

  async resetToEmpty(): Promise<void> {
    await this.clearAll();
  }
}
