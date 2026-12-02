import { useMemo } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MonthGrid } from '../components/calendar/MonthGrid';
import { SessionList } from '../components/reading/SessionList';
import { PageHeader, SectionTitle } from '../components/ui/primitives';
import {
  formatDateWithWeekday,
  isValidISODate,
  parseISODate,
  todayISO,
} from '../domain/date';
import { computeDayActivity } from '../domain/stats';
import { useApp } from '../state/useAppData';

export function CalendarPage() {
  const { data } = useApp();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const readonly = searchParams.get('readonly') === '1';
  const backFrom =
    (location.state as { from?: string } | null)?.from ?? (readonly ? '/parent' : '/');
  const today = todayISO();
  const now = parseISODate(today);
  const dateParam = searchParams.get('date');
  const selectedDate = dateParam && isValidISODate(dateParam) ? dateParam : today;
  const selected = parseISODate(selectedDate);
  const year = selected.getFullYear();
  const month = selected.getMonth();

  const activity = computeDayActivity(data, selectedDate);
  const booksMap = useMemo(() => new Map(data.books.map((book) => [book.id, book])), [data.books]);

  const setDate = (date: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('date', date);
    setSearchParams(next);
  };

  const selectMonth = (nextYear: number, nextMonth: number) => {
    const isCurrent = nextYear === now.getFullYear() && nextMonth === now.getMonth();
    setDate(isCurrent ? today : `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-01`);
  };

  const goPrev = () => {
    const target = new Date(year, month - 1, 1);
    selectMonth(target.getFullYear(), target.getMonth());
  };

  const goNext = () => {
    const target = new Date(year, month + 1, 1);
    if (
      target.getFullYear() > now.getFullYear() ||
      (target.getFullYear() === now.getFullYear() && target.getMonth() > now.getMonth())
    ) {
      return;
    }
    selectMonth(target.getFullYear(), target.getMonth());
  };

  return (
    <div className="page">
      <PageHeader
        title="阅读日历"
        subtitle={`只展示有效正常阅读记录；打开应用不会自动打卡${readonly ? ' · 家长只读' : ''}`}
        backTo={backFrom}
      />

      <MonthGrid
        data={data}
        year={year}
        month={month}
        selectedDate={selectedDate}
        readonly={readonly}
        returnTo={`${location.pathname}${location.search}`}
        onSelect={setDate}
        onPrev={goPrev}
        onNext={goNext}
      />

      <section>
        <SectionTitle
          title={`${formatDateWithWeekday(selectedDate)} 明细`}
          hint={`${activity.pages} 页 · ${activity.minutes} 分钟`}
          action={
            <Link
              to={`/reading?date=${selectedDate}${readonly ? '&readonly=1' : ''}`}
              state={{ from: `${location.pathname}${location.search}` }}
              className="small muted"
            >
              查看当天全部记录
            </Link>
          }
        />
        {activity.sessions.length === 0 ? (
          <div className="inline-note">这一天没有有效阅读记录。</div>
        ) : (
          <SessionList sessions={activity.sessions} books={booksMap} showBook readonly={readonly} />
        )}
      </section>

      <div className="inline-note">
        只有正常阅读记录会在日历上产生活动。页码更正、打开应用、浏览书架、编辑书籍都不计入阅读日历。
      </div>
    </div>
  );
}
