import { Link } from 'react-router-dom';
import { formatMonthCN, parseISODate, todayISO } from '../../domain/date';
import { buildCalendarMonth, monthActivitySummary } from '../../domain/calendar';
import type { AppData } from '../../domain/types';
import { Button } from '../ui/primitives';
import { ChevronLeftIcon, ChevronRightIcon } from '../ui/icons';

export function MonthGrid({
  data,
  year,
  month,
  selectedDate,
  readonly = false,
  returnTo,
  onSelect,
  onPrev,
  onNext,
}: {
  data: AppData;
  year: number;
  month: number;
  selectedDate: string;
  readonly?: boolean;
  returnTo?: string;
  onSelect: (date: string) => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const today = todayISO();
  const cells = buildCalendarMonth(data, year, month, today);
  const summary = monthActivitySummary(data, year, month);
  const now = parseISODate(today);
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();

  return (
    <section className="calendar" aria-label="阅读日历">
      <div className="calendar__header">
        <Button variant="ghost" className="btn--icon" aria-label="上个月" onClick={onPrev}>
          <ChevronLeftIcon />
        </Button>
        <div className="calendar__month">{formatMonthCN(year, month)}</div>
        <Button
          variant="ghost"
          className="btn--icon"
          aria-label="下个月"
          onClick={onNext}
          disabled={isCurrentMonth}
        >
          <ChevronRightIcon />
        </Button>
      </div>

      <div className="row row--between small muted" style={{ marginBottom: 8 }}>
        <Link
          to={`/reading?range=month${readonly ? '&readonly=1' : ''}`}
          state={{ from: returnTo }}
          className="calendar__summary-link"
        >
          本月阅读 {summary.readingDays} 天
        </Link>
        <Link
          to={`/reading?range=month${readonly ? '&readonly=1' : ''}`}
          state={{ from: returnTo }}
          className="calendar__summary-link"
        >
          新增 {summary.pages} 页 · {summary.minutes} 分钟
        </Link>
      </div>

      <div className="calendar__weekdays" aria-hidden="true">
        {['一', '二', '三', '四', '五', '六', '日'].map((label) => (
          <div key={label} className="calendar__weekday">
            {label}
          </div>
        ))}
      </div>

      <div className="calendar__grid" role="grid" aria-label={`${formatMonthCN(year, month)}阅读日历`}>
        {cells.map((cell) => {
          const disabled = !cell.inMonth || cell.isFuture;
          const className = [
            'calendar__cell',
            !cell.inMonth ? 'calendar__cell--outside' : '',
            cell.isFuture ? 'calendar__cell--future' : '',
            cell.isToday ? 'calendar__cell--today' : '',
            cell.date === selectedDate ? 'calendar__cell--selected' : '',
            cell.level > 0 ? `calendar__cell--level-${cell.level}` : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <button
              key={cell.date}
              type="button"
              role="gridcell"
              className={className}
              disabled={disabled}
              aria-label={`${cell.date}${cell.pages > 0 ? `，阅读 ${cell.pages} 页` : '，无阅读记录'}`}
              aria-selected={cell.date === selectedDate}
              onClick={() => onSelect(cell.date)}
            >
              <span>{parseISODate(cell.date).getDate()}</span>
              {cell.pages > 0 ? <span className="calendar__pages">{cell.pages}页</span> : null}
            </button>
          );
        })}
      </div>

      <div className="calendar__legend" aria-hidden="true">
        <span>少</span>
        {[1, 2, 3, 4].map((level) => (
          <span
            key={level}
            className="calendar__legend-swatch"
            style={{
              background:
                level === 1
                  ? 'var(--mint-light)'
                  : level === 2
                    ? 'var(--mint-primary)'
                    : level === 3
                      ? 'var(--mint-deep)'
                      : 'var(--ink)',
            }}
          />
        ))}
        <span>多</span>
      </div>
    </section>
  );
}
