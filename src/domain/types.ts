export type BookSource =
  | 'teacher_required'
  | 'teacher_recommended'
  | 'textbook'
  | 'self'
  | 'other';

export type ReadingRequirement = 'required' | 'recommended' | 'optional';

export type PurchaseStatus = 'not_bought' | 'bought' | 'borrowed' | 'ebook';

export type ReadingStatus = 'not_started' | 'reading' | 'finished' | 'shelved';

export type NoteType =
  | 'quote'
  | 'character'
  | 'plot'
  | 'theme'
  | 'reflection'
  | 'question'
  | 'exam'
  | 'other';

export type SessionType = 'normal' | 'correction';

export type GoalPeriod = 'week' | 'month';

export interface CoverStyle {
  emoji?: string;
  color?: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  cover?: CoverStyle;
  publisher?: string;
  isbn?: string;
  totalPages: number;
  currentPage: number;
  grade?: string;
  term?: string;
  source: BookSource;
  requirement: ReadingRequirement;
  recommendedAt?: string;
  plannedFinishAt?: string;
  purchaseStatus: PurchaseStatus;
  readingStatus: ReadingStatus;
  notes?: string;
  completedAt?: string;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReadingSession {
  id: string;
  bookId: string;
  date: string;
  startPage: number;
  endPage: number;
  pagesRead: number;
  durationMinutes?: number;
  chapter?: string;
  summary?: string;
  type: SessionType;
  correctionReason?: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface ReadingNote {
  id: string;
  bookId: string;
  type: NoteType;
  title?: string;
  chapter?: string;
  page?: number;
  quote?: string;
  content: string;
  tags?: string[];
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReadingGoal {
  id: string;
  periodType: GoalPeriod;
  targetPages: number;
  startDate: string;
  endDate: string;
  bookId?: string;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  schemaVersion: number;
  studentName: string;
  grade: string;
  term?: string;
  stagnationDays: number;
  demoDataLoaded: boolean;
  lastBackupAt?: string;
}

export interface AppData {
  schemaVersion: number;
  books: Book[];
  sessions: ReadingSession[];
  notes: ReadingNote[];
  goals: ReadingGoal[];
  settings: AppSettings;
}

export interface BackupEnvelope {
  app: string;
  schemaVersion: number;
  exportedAt: string;
  data: AppData;
}

export interface ImportPreview {
  books: number;
  sessions: number;
  notes: number;
  goals: number;
  demo: boolean;
}

export interface ImportResult extends ImportPreview {
  ok: true;
}

export interface CreateBookInput {
  title: string;
  author?: string;
  cover?: CoverStyle;
  publisher?: string;
  isbn?: string;
  totalPages: number;
  grade?: string;
  term?: string;
  source?: BookSource;
  requirement?: ReadingRequirement;
  recommendedAt?: string;
  plannedFinishAt?: string;
  purchaseStatus?: PurchaseStatus;
  readingStatus?: ReadingStatus;
  notes?: string;
  isDemo?: boolean;
}

export interface UpdateBookInput {
  title?: string;
  author?: string;
  cover?: CoverStyle | null;
  publisher?: string;
  isbn?: string;
  totalPages?: number;
  grade?: string;
  term?: string;
  source?: BookSource;
  requirement?: ReadingRequirement;
  recommendedAt?: string | null;
  plannedFinishAt?: string | null;
  purchaseStatus?: PurchaseStatus;
  readingStatus?: ReadingStatus;
  notes?: string;
}

export interface CreateNormalSessionInput {
  bookId: string;
  endPage: number;
  date: string;
  durationMinutes?: number;
  chapter?: string;
  summary?: string;
  isDemo?: boolean;
}

export interface CreateCorrectionInput {
  bookId: string;
  endPage: number;
  date: string;
  reason: string;
}

export interface CreateNoteInput {
  bookId: string;
  type: NoteType;
  title?: string;
  chapter?: string;
  page?: number;
  quote?: string;
  content: string;
  tags?: string[];
  isDemo?: boolean;
}

export interface UpdateNoteInput {
  bookId?: string;
  type?: NoteType;
  title?: string;
  chapter?: string;
  page?: number | null;
  quote?: string;
  content?: string;
  tags?: string[];
}

export interface CreateGoalInput {
  periodType: GoalPeriod;
  targetPages: number;
  startDate: string;
  endDate: string;
  bookId?: string;
  isDemo?: boolean;
}

export interface UpdateGoalInput {
  periodType?: GoalPeriod;
  targetPages?: number;
  startDate?: string;
  endDate?: string;
  bookId?: string | null;
}
