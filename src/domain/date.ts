const pad = (value: number): string => String(value).padStart(2, '0');

export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function parseISODate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = parseISODate(value);
  return !Number.isNaN(date.getTime()) && toISODate(date) === value;
}

export function addDays(value: string, days: number): string {
  const date = parseISODate(value);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function diffDays(from: string, to: string): number {
  return Math.round((parseISODate(to).getTime() - parseISODate(from).getTime()) / 86_400_000);
}

export function startOfWeek(value: string): string {
  const date = parseISODate(value);
  const offset = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - offset);
  return toISODate(date);
}

export function endOfWeek(value: string): string {
  return addDays(startOfWeek(value), 6);
}

export function startOfMonth(value: string): string {
  const date = parseISODate(value);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-01`;
}

export function endOfMonth(value: string): string {
  const date = parseISODate(value);
  return toISODate(new Date(date.getFullYear(), date.getMonth() + 1, 0, 12, 0, 0, 0));
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export interface MonthCell {
  date: string;
  inMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export function monthMatrix(year: number, month: number, today = todayISO()): MonthCell[] {
  const first = new Date(year, month, 1, 12, 0, 0, 0);
  const offset = (first.getDay() + 6) % 7;
  const cells: MonthCell[] = [];
  for (let index = 0; index < 42; index += 1) {
    const date = new Date(year, month, 1 - offset + index, 12, 0, 0, 0);
    const iso = toISODate(date);
    cells.push({
      date: iso,
      inMonth: date.getMonth() === month && date.getFullYear() === year,
      isToday: iso === today,
      isFuture: iso > today,
    });
  }
  return cells;
}

export function formatDateCN(value: string): string {
  const date = parseISODate(value);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

export function formatMonthCN(year: number, month: number): string {
  return `${year}年${month + 1}月`;
}

export function formatWeekdayCN(value: string): string {
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][parseISODate(value).getDay()];
}

export function formatDateWithWeekday(value: string): string {
  return `${formatDateCN(value)} ${formatWeekdayCN(value)}`;
}

export function formatDateTimeCN(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export function isFutureDate(value: string, today = todayISO()): boolean {
  return value > today;
}

export function isSameMonth(value: string, year: number, month: number): boolean {
  const date = parseISODate(value);
  return date.getFullYear() === year && date.getMonth() === month;
}

export function getMonthDates(year: number, month: number): string[] {
  const count = daysInMonth(year, month);
  return Array.from({ length: count }, (_, index) => {
    return `${year}-${pad(month + 1)}-${pad(index + 1)}`;
  });
}

export function getRecentDates(endDate: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => addDays(endDate, index - count + 1));
}

export function formatMinutes(minutes: number): string {
  if (!minutes) return '0 分钟';
  if (minutes < 60) return `${minutes} 分钟`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} 小时 ${rest} 分钟` : `${hours} 小时`;
}
