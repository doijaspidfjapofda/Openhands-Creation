import { diffDays, toISODate, todayISO } from './date';
import { lastNormalDate } from './progress';
import type { AppData } from './types';

export type AttentionType =
  | 'teacher_unpurchased'
  | 'purchased_not_started'
  | 'stagnant'
  | 'plan_behind';

export interface AttentionItem {
  id: string;
  type: AttentionType;
  bookId: string;
  title: string;
  message: string;
}

const PRIORITY: Record<AttentionType, number> = {
  teacher_unpurchased: 0,
  stagnant: 1,
  purchased_not_started: 2,
  plan_behind: 3,
};

export function computeAttention(
  data: AppData,
  today = todayISO(),
  stagnationDays = data.settings.stagnationDays,
): AttentionItem[] {
  const items: AttentionItem[] = [];

  for (const book of data.books) {
    if (book.source === 'teacher_required' && book.purchaseStatus === 'not_bought') {
      items.push({
        id: `teacher_unpurchased:${book.id}`,
        type: 'teacher_unpurchased',
        bookId: book.id,
        title: book.title,
        message: '老师指定必读，目前还未购买，可以安排一下。',
      });
    }

    if (book.purchaseStatus !== 'not_bought' && book.readingStatus === 'not_started') {
      const referenceDate = book.recommendedAt ?? toISODate(new Date(book.createdAt));
      const days = diffDays(referenceDate, today);
      if (days >= stagnationDays) {
        items.push({
          id: `purchased_not_started:${book.id}`,
          type: 'purchased_not_started',
          bookId: book.id,
          title: book.title,
          message: `已备书 ${days} 天，还没有开始阅读，可以找个时间翻一翻。`,
        });
      }
    }

    if (book.readingStatus === 'reading') {
      const lastDate = lastNormalDate(data.sessions, book.id);
      if (lastDate) {
        const days = diffDays(lastDate, today);
        if (days >= stagnationDays) {
          items.push({
            id: `stagnant:${book.id}`,
            type: 'stagnant',
            bookId: book.id,
            title: book.title,
            message: `最近 ${days} 天没有新的阅读记录，可以关注一下。`,
          });
        }
      }
    }

    if (book.plannedFinishAt && book.currentPage < book.totalPages) {
      const remainingDays = diffDays(today, book.plannedFinishAt);
      if (remainingDays >= 0 && remainingDays <= 7) {
        const remainingPages = book.totalPages - book.currentPage;
        const suggested = Math.ceil(remainingPages / Math.max(1, remainingDays));
        items.push({
          id: `plan_behind:${book.id}`,
          type: 'plan_behind',
          bookId: book.id,
          title: book.title,
          message: `计划 ${remainingDays} 天后完成，还剩 ${remainingPages} 页，建议每天约 ${suggested} 页。`,
        });
      }
    }
  }

  return items
    .sort((a, b) => PRIORITY[a.type] - PRIORITY[b.type] || a.title.localeCompare(b.title))
    .filter((item, index, list) => list.findIndex((other) => other.id === item.id) === index);
}
