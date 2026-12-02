import type {
  BookSource,
  GoalPeriod,
  NoteType,
  PurchaseStatus,
  ReadingRequirement,
  ReadingStatus,
  SessionType,
} from './types';

export const APP_ID = 'reading-workbench';
export const SCHEMA_VERSION = 1;
export const DEFAULT_STAGNATION_DAYS = 14;

export const BOOK_SOURCES: ReadonlyArray<{ value: BookSource; label: string }> = [
  { value: 'teacher_required', label: '老师指定' },
  { value: 'teacher_recommended', label: '老师推荐' },
  { value: 'textbook', label: '教材配套' },
  { value: 'self', label: '自主拓展' },
  { value: 'other', label: '其他' },
];

export const READING_REQUIREMENTS: ReadonlyArray<{
  value: ReadingRequirement;
  label: string;
}> = [
  { value: 'required', label: '必读' },
  { value: 'recommended', label: '推荐' },
  { value: 'optional', label: '选读' },
];

export const PURCHASE_STATUSES: ReadonlyArray<{ value: PurchaseStatus; label: string }> = [
  { value: 'not_bought', label: '未购买' },
  { value: 'bought', label: '已购买' },
  { value: 'borrowed', label: '借阅' },
  { value: 'ebook', label: '电子版' },
];

export const READING_STATUSES: ReadonlyArray<{ value: ReadingStatus; label: string }> = [
  { value: 'not_started', label: '未开始' },
  { value: 'reading', label: '正在阅读' },
  { value: 'finished', label: '已读完' },
  { value: 'shelved', label: '暂时搁置' },
];

export const NOTE_TYPES: ReadonlyArray<{ value: NoteType; label: string }> = [
  { value: 'quote', label: '精彩摘抄' },
  { value: 'character', label: '人物分析' },
  { value: 'plot', label: '情节记录' },
  { value: 'theme', label: '主题思想' },
  { value: 'reflection', label: '阅读感悟' },
  { value: 'question', label: '疑难问题' },
  { value: 'exam', label: '考试重点' },
  { value: 'other', label: '其他' },
];

export const GOAL_PERIODS: ReadonlyArray<{ value: GoalPeriod; label: string }> = [
  { value: 'week', label: '本周' },
  { value: 'month', label: '本月' },
];

export const SOURCE_LABELS: Record<BookSource, string> = Object.fromEntries(
  BOOK_SOURCES.map((item) => [item.value, item.label]),
) as Record<BookSource, string>;

export const REQUIREMENT_LABELS: Record<ReadingRequirement, string> = Object.fromEntries(
  READING_REQUIREMENTS.map((item) => [item.value, item.label]),
) as Record<ReadingRequirement, string>;

export const PURCHASE_LABELS: Record<PurchaseStatus, string> = Object.fromEntries(
  PURCHASE_STATUSES.map((item) => [item.value, item.label]),
) as Record<PurchaseStatus, string>;

export const READING_STATUS_LABELS: Record<ReadingStatus, string> = Object.fromEntries(
  READING_STATUSES.map((item) => [item.value, item.label]),
) as Record<ReadingStatus, string>;

export const NOTE_TYPE_LABELS: Record<NoteType, string> = Object.fromEntries(
  NOTE_TYPES.map((item) => [item.value, item.label]),
) as Record<NoteType, string>;

export const SESSION_TYPE_LABELS: Record<SessionType, string> = {
  normal: '正常阅读',
  correction: '页码更正',
};

export const COVER_COLORS = ['#A8CDB8', '#DDEDE3', '#4F8069', '#C5AA78'] as const;

export const COVER_EMOJIS = ['📖', '📚', '🌿', '🪶', '🔖', '🌱', '📗', '🧭'] as const;

export const STATUS_TONE: Record<ReadingStatus, 'mint' | 'success' | 'warning' | 'neutral'> = {
  not_started: 'neutral',
  reading: 'mint',
  finished: 'success',
  shelved: 'warning',
};

export const PURCHASE_TONE: Record<
  PurchaseStatus,
  'mint' | 'success' | 'info' | 'warning' | 'neutral'
> = {
  not_bought: 'warning',
  bought: 'success',
  borrowed: 'info',
  ebook: 'mint',
};

export const DEMO_BANNER_TEXT = '当前数据包含演示内容，仅用于体验，不是真实阅读记录。';
