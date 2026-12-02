import { getMonthDates, monthMatrix, type MonthCell, todayISO } from './date';
import { computeDayActivity } from './stats';
import type { AppData, ReadingSession } from './types';

export interface CalendarDay extends MonthCell {
  pages: number;
  minutes: number;
  sessionCount: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface MonthActivitySummary {
  readingDays: number;
  pages: number;
  minutes: number;
}

export function activityLevel(pages: number): 0 | 1 | 2 | 3 | 4 {
  if (pages <= 0) return 0;
  if (pages <= 20) return 1;
  if (pages <= 50) return 2;
  if (pages <= 100) return 3;
  return 4;
}

export function buildCalendarMonth(
  data: AppData,
  year: number,
  month: number,
  today = todayISO(),
): CalendarDay[] {
  return monthMatrix(year, month, today).map((cell) => {
    const activity = computeDayActivity(data, cell.date);
    return {
      ...cell,
      pages: activity.pages,
      minutes: activity.minutes,
      sessionCount: activity.sessions.length,
      level: activityLevel(activity.pages),
    };
  });
}

export function sessionsOnDate(data: AppData, date: string): ReadingSession[] {
  return data.sessions
    .filter((session) => session.type === 'normal' && session.date === date)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function monthActivitySummary(
  data: AppData,
  year: number,
  month: number,
): MonthActivitySummary {
  const dates = getMonthDates(year, month);
  let readingDays = 0;
  let pages = 0;
  let minutes = 0;
  for (const date of dates) {
    const activity = computeDayActivity(data, date);
    if (activity.sessions.length > 0) readingDays += 1;
    pages += activity.pages;
    minutes += activity.minutes;
  }
  return { readingDays, pages, minutes };
}
