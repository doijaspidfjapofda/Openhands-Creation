import {
  APP_ID,
  BOOK_SOURCES,
  COVER_COLORS,
  NOTE_TYPES,
  PURCHASE_STATUSES,
  READING_REQUIREMENTS,
  READING_STATUSES,
  SCHEMA_VERSION,
} from './constants';
import { DEFAULT_SETTINGS } from './defaults';
import { isValidISODate, nowISO } from './date';
import { recomputeAll } from './progress';
import type {
  AppData,
  AppSettings,
  Book,
  BackupEnvelope,
  ImportPreview,
  ReadingGoal,
  ReadingNote,
  ReadingSession,
} from './types';

export class BackupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupError';
  }
}

export interface ParsedBackup {
  data: AppData;
  preview: ImportPreview;
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new BackupError(message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, field: string): string {
  assert(typeof value === 'string' && value.trim().length > 0, `${field}缺失或格式不正确`);
  return value;
}

function asOptionalString(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null) return undefined;
  assert(typeof value === 'string', `${field}格式不正确`);
  return value;
}

function asNumber(value: unknown, field: string): number {
  assert(typeof value === 'number' && Number.isFinite(value), `${field}格式不正确`);
  return value;
}

function asOptionalNumber(value: unknown, field: string): number | undefined {
  if (value === undefined || value === null) return undefined;
  return asNumber(value, field);
}

function asArray(value: unknown, field: string): unknown[] {
  assert(Array.isArray(value), `${field}必须为数组`);
  return value;
}

function asOptionalDate(value: unknown, field: string): string | undefined {
  const result = asOptionalString(value, field);
  if (result === undefined) return undefined;
  assert(isValidISODate(result), `${field}格式不正确`);
  return result;
}

function normalizeCover(value: unknown): Book['cover'] {
  if (!isRecord(value)) return undefined;
  const emoji = asOptionalString(value.emoji, '封面图标');
  const color = asOptionalString(value.color, '封面颜色');
  if (!emoji && !color) return undefined;
  return {
    emoji,
    color: color && (COVER_COLORS as readonly string[]).includes(color) ? color : undefined,
  };
}

function normalizeBook(raw: unknown, index: number): Book {
  assert(isRecord(raw), `第 ${index + 1} 本书格式不正确`);
  const id = asString(raw.id, '书籍 id');
  const title = asString(raw.title, '书名');
  const totalPages = asNumber(raw.totalPages, '总页数');
  assert(
    Number.isInteger(totalPages) && totalPages > 0,
    `《${title}》的总页数必须为正整数`,
  );
  const currentPage = asOptionalNumber(raw.currentPage, '当前页') ?? 0;
  assert(
    Number.isInteger(currentPage) && currentPage >= 0 && currentPage <= totalPages,
    `《${title}》的当前页超出范围`,
  );

  const source = asString(raw.source ?? 'other', '推荐来源');
  assert(
    BOOK_SOURCES.some((item) => item.value === source),
    `《${title}》的推荐来源不正确`,
  );
  const requirement = asString(raw.requirement ?? 'optional', '阅读要求');
  assert(
    READING_REQUIREMENTS.some((item) => item.value === requirement),
    `《${title}》的阅读要求不正确`,
  );
  const purchaseStatus = asString(raw.purchaseStatus ?? 'not_bought', '购书状态');
  assert(
    PURCHASE_STATUSES.some((item) => item.value === purchaseStatus),
    `《${title}》的购书状态不正确`,
  );
  const readingStatus = asString(raw.readingStatus ?? 'not_started', '阅读状态');
  assert(
    READING_STATUSES.some((item) => item.value === readingStatus),
    `《${title}》的阅读状态不正确`,
  );

  const completedAt =
    asOptionalString(raw.completedAt, '完成时间') ??
    (readingStatus === 'finished' && currentPage >= totalPages ? nowISO() : undefined);

  return {
    id,
    title,
    author: asOptionalString(raw.author, '作者') ?? '',
    cover: normalizeCover(raw.cover),
    publisher: asOptionalString(raw.publisher, '出版社'),
    isbn: asOptionalString(raw.isbn, 'ISBN'),
    totalPages,
    currentPage,
    grade: asOptionalString(raw.grade, '年级'),
    term: asOptionalString(raw.term, '学期'),
    source: source as Book['source'],
    requirement: requirement as Book['requirement'],
    recommendedAt: asOptionalDate(raw.recommendedAt, '推荐日期'),
    plannedFinishAt: asOptionalDate(raw.plannedFinishAt, '计划完成日期'),
    purchaseStatus: purchaseStatus as Book['purchaseStatus'],
    readingStatus: readingStatus as Book['readingStatus'],
    notes: asOptionalString(raw.notes, '备注'),
    completedAt,
    isDemo: raw.isDemo === true,
    createdAt: asOptionalString(raw.createdAt, '创建时间') ?? nowISO(),
    updatedAt: asOptionalString(raw.updatedAt, '更新时间') ?? nowISO(),
  };
}

function normalizeSession(raw: unknown, index: number, books: Map<string, Book>): ReadingSession {
  assert(isRecord(raw), `第 ${index + 1} 条阅读记录格式不正确`);
  const id = asString(raw.id, '阅读记录 id');
  const bookId = asString(raw.bookId, '关联书籍');
  const book = books.get(bookId);
  assert(book, `第 ${index + 1} 条阅读记录的关联书籍不存在`);
  const date = asString(raw.date, '阅读日期');
  assert(isValidISODate(date), `第 ${index + 1} 条阅读记录的日期格式不正确`);
  const type = asString(raw.type ?? 'normal', '记录类型');
  assert(type === 'normal' || type === 'correction', `第 ${index + 1} 条记录类型不正确`);

  const startPage = asNumber(raw.startPage, '起始页');
  const endPage = asNumber(raw.endPage, '结束页');
  assert(
    Number.isInteger(startPage) && startPage >= 0 && startPage <= book.totalPages,
    `第 ${index + 1} 条阅读记录的起始页超出范围`,
  );
  assert(
    Number.isInteger(endPage) && endPage >= 0 && endPage <= book.totalPages,
    `第 ${index + 1} 条阅读记录的结束页超出范围`,
  );

  let pagesRead = 0;
  let correctionReason: string | undefined;
  if (type === 'normal') {
    assert(endPage > startPage, `第 ${index + 1} 条正常阅读的结束页必须大于起始页`);
    pagesRead = endPage - startPage;
  } else {
    assert(endPage < startPage, `第 ${index + 1} 条更正记录的结束页必须小于起始页`);
    correctionReason = asString(raw.correctionReason, '更正原因');
    pagesRead = 0;
  }

  const duration = asOptionalNumber(raw.durationMinutes, '阅读时长');
  if (duration !== undefined) {
    assert(
      Number.isInteger(duration) && duration >= 0 && duration <= 1440,
      `第 ${index + 1} 条阅读记录的时长不正确`,
    );
  }

  return {
    id,
    bookId,
    date,
    startPage,
    endPage,
    pagesRead,
    durationMinutes: duration,
    chapter: asOptionalString(raw.chapter, '章节'),
    summary: asOptionalString(raw.summary, '摘要'),
    type,
    correctionReason,
    isDemo: raw.isDemo === true,
    createdAt: asOptionalString(raw.createdAt, '创建时间') ?? nowISO(),
  };
}

function normalizeNote(raw: unknown, index: number, books: Map<string, Book>): ReadingNote {
  assert(isRecord(raw), `第 ${index + 1} 条笔记格式不正确`);
  const id = asString(raw.id, '笔记 id');
  const bookId = asString(raw.bookId, '关联书籍');
  const book = books.get(bookId);
  assert(book, `第 ${index + 1} 条笔记的关联书籍不存在`);
  const type = asString(raw.type, '笔记类型');
  assert(
    NOTE_TYPES.some((item) => item.value === type),
    `第 ${index + 1} 条笔记的类型不正确`,
  );
  const content = asString(raw.content, '个人理解/感悟');
  const page = asOptionalNumber(raw.page, '页码');
  if (page !== undefined) {
    assert(
      Number.isInteger(page) && page >= 1 && page <= book.totalPages,
      `第 ${index + 1} 条笔记的页码超出书籍范围`,
    );
  }
  const tagsRaw = raw.tags;
  let tags: string[] | undefined;
  if (tagsRaw !== undefined) {
    assert(Array.isArray(tagsRaw), `第 ${index + 1} 条笔记的标签格式不正确`);
    assert(
      tagsRaw.every((tag) => typeof tag === 'string'),
      `第 ${index + 1} 条笔记的标签格式不正确`,
    );
    tags = tagsRaw as string[];
  }

  return {
    id,
    bookId,
    type: type as ReadingNote['type'],
    title: asOptionalString(raw.title, '标题'),
    chapter: asOptionalString(raw.chapter, '章节'),
    page,
    quote: asOptionalString(raw.quote, '原文摘录'),
    content,
    tags,
    isDemo: raw.isDemo === true,
    createdAt: asOptionalString(raw.createdAt, '创建时间') ?? nowISO(),
    updatedAt: asOptionalString(raw.updatedAt, '更新时间') ?? nowISO(),
  };
}

function normalizeGoal(raw: unknown, index: number, books: Map<string, Book>): ReadingGoal {
  assert(isRecord(raw), `第 ${index + 1} 个计划格式不正确`);
  const id = asString(raw.id, '计划 id');
  const periodType = asString(raw.periodType, '计划周期');
  assert(periodType === 'week' || periodType === 'month', `第 ${index + 1} 个计划周期不正确`);
  const targetPages = asNumber(raw.targetPages, '目标页数');
  assert(
    Number.isInteger(targetPages) && targetPages > 0,
    `第 ${index + 1} 个计划的目标页数必须为正整数`,
  );
  const startDate = asString(raw.startDate, '开始日期');
  const endDate = asString(raw.endDate, '结束日期');
  assert(isValidISODate(startDate), `第 ${index + 1} 个计划的开始日期格式不正确`);
  assert(isValidISODate(endDate), `第 ${index + 1} 个计划的结束日期格式不正确`);
  assert(startDate <= endDate, `第 ${index + 1} 个计划的开始日期不能晚于结束日期`);
  const bookId = asOptionalString(raw.bookId, '关联书籍');
  if (bookId) assert(books.has(bookId), `第 ${index + 1} 个计划的关联书籍不存在`);

  return {
    id,
    periodType,
    targetPages,
    startDate,
    endDate,
    bookId,
    isDemo: raw.isDemo === true,
    createdAt: asOptionalString(raw.createdAt, '创建时间') ?? nowISO(),
    updatedAt: asOptionalString(raw.updatedAt, '更新时间') ?? nowISO(),
  };
}

function normalizeSettings(raw: unknown): AppSettings {
  if (raw === undefined || raw === null) {
    return { ...DEFAULT_SETTINGS, schemaVersion: SCHEMA_VERSION };
  }
  assert(isRecord(raw), 'settings 格式不正确');
  const studentName = asOptionalString(raw.studentName, '学生姓名') ?? DEFAULT_SETTINGS.studentName;
  const grade = asOptionalString(raw.grade, '年级') ?? DEFAULT_SETTINGS.grade;
  const term = asOptionalString(raw.term, '学期');
  const stagnationDays = asOptionalNumber(raw.stagnationDays, '停滞天数') ?? DEFAULT_SETTINGS.stagnationDays;
  assert(
    Number.isInteger(stagnationDays) && stagnationDays >= 1 && stagnationDays <= 365,
    '停滞判定天数需为 1–365 的整数',
  );
  return {
    schemaVersion: SCHEMA_VERSION,
    studentName: studentName.trim() || DEFAULT_SETTINGS.studentName,
    grade: grade.trim() || DEFAULT_SETTINGS.grade,
    term,
    stagnationDays,
    demoDataLoaded: raw.demoDataLoaded === true,
    lastBackupAt: asOptionalString(raw.lastBackupAt, '最近备份时间'),
  };
}

function assertUniqueIds(items: { id: string }[], label: string): void {
  const seen = new Set<string>();
  for (const item of items) {
    assert(!seen.has(item.id), `${label}存在重复 id：${item.id}`);
    seen.add(item.id);
  }
}

export function buildPreview(data: AppData): ImportPreview {
  const demo =
    data.books.some((book) => book.isDemo) ||
    data.sessions.some((session) => session.isDemo) ||
    data.notes.some((note) => note.isDemo) ||
    data.goals.some((goal) => goal.isDemo) ||
    data.settings.demoDataLoaded;
  return {
    books: data.books.length,
    sessions: data.sessions.length,
    notes: data.notes.length,
    goals: data.goals.length,
    demo,
  };
}

export function isDemoData(data: AppData): boolean {
  return buildPreview(data).demo;
}

export function createBackup(data: AppData): BackupEnvelope {
  const clone: AppData =
    typeof structuredClone === 'function'
      ? structuredClone(data)
      : (JSON.parse(JSON.stringify(data)) as AppData);
  return {
    app: APP_ID,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: nowISO(),
    data: clone,
  };
}

export function parseBackup(payload: unknown): ParsedBackup {
  assert(isRecord(payload), '备份文件格式不正确');
  if (payload.app !== undefined) {
    assert(payload.app === APP_ID, '这不是本应用的备份文件');
  }
  const dataRaw = payload.data;
  assert(isRecord(dataRaw), '备份文件缺少 data 字段');
  const versionRaw = payload.schemaVersion ?? dataRaw.schemaVersion;
  const version = asNumber(versionRaw, 'schemaVersion');
  assert(Number.isInteger(version) && version >= 1, 'schemaVersion 不正确');
  assert(
    version <= SCHEMA_VERSION,
    `备份版本（${version}）高于当前应用支持的版本（${SCHEMA_VERSION}），请升级应用后再导入`,
  );

  const booksRaw = asArray(dataRaw.books, '书籍列表');
  const sessionsRaw = asArray(dataRaw.sessions ?? dataRaw.readingHistory, '阅读记录列表');
  const notesRaw = asArray(dataRaw.notes, '笔记列表');
  const goalsRaw = dataRaw.goals ?? dataRaw.plans;
  const goalsArray = goalsRaw === undefined ? [] : asArray(goalsRaw, '计划列表');

  const books = booksRaw.map((raw, index) => normalizeBook(raw, index));
  assertUniqueIds(books, '书籍');
  const booksById = new Map(books.map((book) => [book.id, book]));

  const sessions = sessionsRaw.map((raw, index) => normalizeSession(raw, index, booksById));
  assertUniqueIds(sessions, '阅读记录');
  const notes = notesRaw.map((raw, index) => normalizeNote(raw, index, booksById));
  assertUniqueIds(notes, '笔记');
  const goals = goalsArray.map((raw, index) => normalizeGoal(raw, index, booksById));
  assertUniqueIds(goals, '阅读计划');

  const data: AppData = {
    schemaVersion: SCHEMA_VERSION,
    books,
    sessions,
    notes,
    goals,
    settings: normalizeSettings(dataRaw.settings),
  };
  const recomputed = recomputeAll(data);
  return { data: recomputed, preview: buildPreview(recomputed) };
}
