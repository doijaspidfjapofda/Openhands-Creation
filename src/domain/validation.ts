import {
  BOOK_SOURCES,
  COVER_COLORS,
  NOTE_TYPES,
  PURCHASE_STATUSES,
  READING_REQUIREMENTS,
  READING_STATUSES,
} from './constants';
import { isValidISODate, isFutureDate, todayISO } from './date';
import { hasNormalSessions } from './progress';
import type {
  AppSettings,
  Book,
  BookSource,
  CreateBookInput,
  CreateCorrectionInput,
  CreateGoalInput,
  CreateNormalSessionInput,
  CreateNoteInput,
  GoalPeriod,
  NoteType,
  PurchaseStatus,
  ReadingRequirement,
  ReadingSession,
  ReadingStatus,
  UpdateBookInput,
  UpdateGoalInput,
  UpdateNoteInput,
} from './types';

export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainError';
  }
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new DomainError(message);
}

function isPositiveInt(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}

function isNonNegativeInt(value: number): boolean {
  return Number.isInteger(value) && value >= 0;
}

function isBookSource(value: string): value is BookSource {
  return BOOK_SOURCES.some((item) => item.value === value);
}

function isRequirement(value: string): value is ReadingRequirement {
  return READING_REQUIREMENTS.some((item) => item.value === value);
}

function isPurchaseStatus(value: string): value is PurchaseStatus {
  return PURCHASE_STATUSES.some((item) => item.value === value);
}

function isReadingStatus(value: string): value is ReadingStatus {
  return READING_STATUSES.some((item) => item.value === value);
}

function isNoteType(value: string): value is NoteType {
  return NOTE_TYPES.some((item) => item.value === value);
}

function isGoalPeriod(value: string): value is GoalPeriod {
  return value === 'week' || value === 'month';
}

function validateOptionalDate(value: string | null | undefined, label: string): void {
  if (value === undefined || value === null) return;
  assert(isValidISODate(value), `${label}格式不正确`);
}

function validateCover(cover: { color?: string } | undefined): void {
  if (!cover?.color) return;
  assert(
    (COVER_COLORS as readonly string[]).includes(cover.color),
    '封面颜色必须使用系统提供的薄荷绿色板',
  );
}

export function validateBookCreate(input: CreateBookInput): void {
  assert(input.title.trim().length > 0, '书名不能为空');
  assert(isPositiveInt(input.totalPages), '总页数必须为正整数');
  assert(input.totalPages <= 100_000, '总页数超出合理范围');
  validateOptionalDate(input.recommendedAt, '推荐日期');
  validateOptionalDate(input.plannedFinishAt, '计划完成日期');
  validateCover(input.cover);

  const source = input.source ?? 'other';
  const requirement = input.requirement ?? 'optional';
  const purchaseStatus = input.purchaseStatus ?? 'not_bought';
  const readingStatus = input.readingStatus ?? 'not_started';

  assert(isBookSource(source), '推荐来源不正确');
  assert(isRequirement(requirement), '阅读要求不正确');
  assert(isPurchaseStatus(purchaseStatus), '购书状态不正确');
  assert(isReadingStatus(readingStatus), '阅读状态不正确');
  assert(
    readingStatus === 'not_started' || readingStatus === 'shelved',
    '新书只能从“未开始”或“暂时搁置”开始',
  );
}

export function validateBookUpdate(
  book: Book,
  patch: UpdateBookInput,
  sessions: ReadingSession[],
): void {
  if (patch.title !== undefined) {
    assert(patch.title.trim().length > 0, '书名不能为空');
  }
  if (patch.totalPages !== undefined) {
    assert(isPositiveInt(patch.totalPages), '总页数必须为正整数');
    assert(patch.totalPages <= 100_000, '总页数超出合理范围');
    assert(
      patch.totalPages >= book.currentPage,
      `总页数不能小于当前页（当前第 ${book.currentPage} 页），请先更正或删除超额记录`,
    );
  }
  validateOptionalDate(patch.recommendedAt, '推荐日期');
  validateOptionalDate(patch.plannedFinishAt, '计划完成日期');
  if (patch.cover !== undefined && patch.cover !== null) validateCover(patch.cover);

  if (patch.source !== undefined) assert(isBookSource(patch.source), '推荐来源不正确');
  if (patch.requirement !== undefined) {
    assert(isRequirement(patch.requirement), '阅读要求不正确');
  }
  if (patch.purchaseStatus !== undefined) {
    assert(isPurchaseStatus(patch.purchaseStatus), '购书状态不正确');
  }

  if (patch.readingStatus !== undefined) {
    const totalPages = patch.totalPages ?? book.totalPages;
    assert(isReadingStatus(patch.readingStatus), '阅读状态不正确');
    if (patch.readingStatus === 'finished') {
      assert(
        book.currentPage >= totalPages,
        '当前页尚未达到总页数，不能设为已读完',
      );
    }
    if (patch.readingStatus === 'not_started') {
      assert(book.currentPage === 0, '当前页不为 0，不能设为未开始');
      assert(
        !hasNormalSessions(sessions, book.id),
        '已有阅读记录，不能设为未开始',
      );
    }
    if (patch.readingStatus === 'reading') {
      assert(
        book.currentPage > 0 || hasNormalSessions(sessions, book.id),
        '当前还没有阅读记录，不能设为正在阅读',
      );
    }
  }
}

export function validateNormalSession(
  book: Book,
  input: CreateNormalSessionInput,
  today = todayISO(),
): void {
  assert(isValidISODate(input.date), '阅读日期格式不正确');
  assert(!isFutureDate(input.date, today), '阅读日期不能晚于今天');
  assert(Number.isInteger(input.endPage), '结束页必须为整数');
  assert(input.endPage > 0, '结束页必须大于 0');
  assert(
    input.endPage <= book.totalPages,
    `结束页不能超过总页数（共 ${book.totalPages} 页）`,
  );
  assert(
    input.endPage !== book.currentPage,
    '页码未变化，不生成阅读记录',
  );
  assert(
    input.endPage > book.currentPage,
    `页码倒退不能作为普通阅读保存，请使用“更正页码”流程`,
  );
  assert(
    !(book.readingStatus === 'finished' && book.currentPage >= book.totalPages),
    '这本书已读完，不能继续新增阅读记录',
  );
  if (input.durationMinutes !== undefined) {
    assert(
      Number.isInteger(input.durationMinutes) &&
        input.durationMinutes >= 0 &&
        input.durationMinutes <= 1440,
      '阅读时长需为 0–1440 分钟的整数',
    );
  }
}

export function validateCorrection(
  book: Book,
  input: CreateCorrectionInput,
  today = todayISO(),
): void {
  assert(isValidISODate(input.date), '更正日期格式不正确');
  assert(!isFutureDate(input.date, today), '更正日期不能晚于今天');
  assert(input.reason.trim().length > 0, '请填写更正原因');
  assert(Number.isInteger(input.endPage), '更正页码必须为整数');
  assert(input.endPage >= 0, '更正页码不能小于 0');
  assert(
    input.endPage < book.currentPage,
    `更正页码必须小于当前页（当前第 ${book.currentPage} 页）`,
  );
}

export function validateNote(
  input: CreateNoteInput | UpdateNoteInput,
  book: Book | null,
): void {
  assert(book, '关联书籍不存在');
  if (input.type !== undefined) assert(isNoteType(input.type), '笔记类型不正确');
  if (input.content !== undefined) {
    assert(input.content.trim().length > 0, '个人理解/感悟不能为空');
  }
  if (input.page !== undefined && input.page !== null) {
    assert(Number.isInteger(input.page), '页码必须为整数');
    assert(input.page >= 1 && input.page <= book.totalPages, '页码超出书籍范围');
  }
  if (input.tags !== undefined) {
    assert(Array.isArray(input.tags), '标签格式不正确');
    assert(input.tags.every((tag) => typeof tag === 'string'), '标签格式不正确');
  }
}

export function validateGoal(
  input: CreateGoalInput | UpdateGoalInput,
  books: Book[],
): void {
  if (input.periodType !== undefined) {
    assert(isGoalPeriod(input.periodType), '目标周期不正确');
  }
  if (input.targetPages !== undefined) {
    assert(isPositiveInt(input.targetPages), '目标页数必须为正整数');
    assert(input.targetPages <= 100_000, '目标页数超出合理范围');
  }
  if (input.startDate !== undefined) {
    assert(isValidISODate(input.startDate), '开始日期格式不正确');
  }
  if (input.endDate !== undefined) {
    assert(isValidISODate(input.endDate), '结束日期格式不正确');
  }
  if (input.startDate && input.endDate) {
    assert(input.startDate <= input.endDate, '开始日期不能晚于结束日期');
  }
  if (input.bookId !== undefined && input.bookId !== null) {
    assert(books.some((book) => book.id === input.bookId), '关联书籍不存在');
  }
}

export function validateSettings(patch: Partial<AppSettings>): void {
  if (patch.studentName !== undefined) {
    assert(patch.studentName.trim().length > 0, '学生姓名不能为空');
  }
  if (patch.grade !== undefined) {
    assert(patch.grade.trim().length > 0, '年级不能为空');
  }
  if (patch.stagnationDays !== undefined) {
    assert(
      Number.isInteger(patch.stagnationDays) &&
        patch.stagnationDays >= 1 &&
        patch.stagnationDays <= 365,
      '停滞判定天数需为 1–365 的整数',
    );
  }
}
