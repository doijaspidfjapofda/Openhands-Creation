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

export class RepositoryError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'RepositoryError';
  }
}

export interface ReadingRepository {
  init(): Promise<void>;
  getSnapshot(): AppData;

  listBooks(): Promise<Book[]>;
  getBook(id: string): Promise<Book | null>;
  createBook(input: CreateBookInput): Promise<Book>;
  updateBook(id: string, patch: UpdateBookInput): Promise<Book>;
  deleteBook(id: string): Promise<void>;

  listSessions(filter?: { bookId?: string; date?: string }): Promise<ReadingSession[]>;
  addNormalSession(input: CreateNormalSessionInput): Promise<ReadingSession>;
  addCorrection(input: CreateCorrectionInput): Promise<ReadingSession>;
  deleteSession(id: string): Promise<void>;
  confirmFinished(id: string): Promise<Book>;

  listNotes(filter?: { bookId?: string; type?: NoteType; query?: string }): Promise<ReadingNote[]>;
  createNote(input: CreateNoteInput): Promise<ReadingNote>;
  updateNote(id: string, patch: UpdateNoteInput): Promise<ReadingNote>;
  deleteNote(id: string): Promise<void>;

  listGoals(): Promise<ReadingGoal[]>;
  createGoal(input: CreateGoalInput): Promise<ReadingGoal>;
  updateGoal(id: string, patch: UpdateGoalInput): Promise<ReadingGoal>;
  deleteGoal(id: string): Promise<void>;

  getSettings(): Promise<AppSettings>;
  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings>;

  exportBackup(): Promise<BackupEnvelope>;
  importBackup(payload: unknown): Promise<ImportResult>;
  loadDemoData(): Promise<void>;
  clearDemoData(): Promise<void>;
  clearAll(): Promise<void>;
  resetToEmpty(): Promise<void>;
}
