import { useMemo } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { SessionList } from '../components/reading/SessionList';
import { Button, Chip, EmptyState, PageHeader, SectionTitle } from '../components/ui/primitives';
import { formatDateCN, isValidISODate } from '../domain/date';
import { computeReadingRange, type ReadingRange } from '../domain/stats';
import { useApp } from '../state/useAppData';

const RANGE_LABELS: Record<Exclude<ReadingRange, 'date'>, string> = {
  all: '全部',
  week: '本周',
  month: '本月',
};

export function ReadingHistoryPage() {
  const { data } = useApp();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const dateParam = searchParams.get('date');
  const date = dateParam && isValidISODate(dateParam) ? dateParam : undefined;
  const rangeParam = searchParams.get('range');
  const bookIdParam = searchParams.get('book');
  const book = bookIdParam ? data.books.find((item) => item.id === bookIdParam) : undefined;
  const bookId = book?.id;
  const readonly = searchParams.get('readonly') === '1';
  const range: ReadingRange = date
    ? 'date'
    : rangeParam === 'week' || rangeParam === 'month'
      ? rangeParam
      : 'all';
  const result = computeReadingRange(data, range, date, bookId);
  const booksMap = useMemo(() => new Map(data.books.map((book) => [book.id, book])), [data.books]);
  const backFrom =
    (location.state as { from?: string } | null)?.from ?? (date ? '/calendar' : '/parent');

  const rangeTitle = date
    ? `${formatDateCN(date)}阅读记录`
    : range === 'week'
      ? '本周阅读记录'
      : range === 'month'
        ? '本月阅读记录'
        : '全部阅读记录';
  const title = book ? `《${book.title}》${rangeTitle}` : rangeTitle;

  const selectRange = (next: Exclude<ReadingRange, 'date'>) => {
    const params = new URLSearchParams();
    if (next !== 'all') params.set('range', next);
    if (bookId) params.set('book', bookId);
    if (readonly) params.set('readonly', '1');
    setSearchParams(params);
  };

  const clearBook = () => {
    const params = new URLSearchParams(searchParams);
    params.delete('book');
    setSearchParams(params);
  };

  return (
    <div className="page">
      <PageHeader
        title={title}
        subtitle={`${result.sessions.length} 条有效记录 · ${result.pages} 页 · ${result.days} 天${
          readonly ? ' · 家长只读' : ''
        }`}
        backTo={backFrom}
        backState={{ restoreScroll: true }}
        actions={
          <Link
            to={readonly ? '/calendar?readonly=1' : '/calendar'}
            state={{ from: `${location.pathname}${location.search}` }}
            className="btn btn--secondary btn--sm"
          >
            阅读日历
          </Link>
        }
      />

      <div className="chip-row" aria-label="阅读记录范围">
        {(Object.keys(RANGE_LABELS) as Array<Exclude<ReadingRange, 'date'>>).map((key) => (
          <Chip key={key} active={!date && range === key} onClick={() => selectRange(key)}>
            {RANGE_LABELS[key]}
          </Chip>
        ))}
        {date ? <Chip active onClick={() => selectRange('all')}>日期：{formatDateCN(date)}</Chip> : null}
        {book ? <Chip active onClick={clearBook}>只看《{book.title}》</Chip> : null}
      </div>

      <SectionTitle title="记录明细" hint="按日期从近到远排列" />

      {result.sessions.length === 0 ? (
        <EmptyState
          icon="🗓"
          title="这个范围还没有阅读记录"
          description="只有正常阅读记录会出现在这里；打开应用、浏览书架不会产生记录。"
          actions={
            <Button variant="secondary" onClick={() => selectRange('all')}>
              查看全部记录
            </Button>
          }
        />
      ) : (
        <SessionList sessions={result.sessions} books={booksMap} showBook readonly={readonly} />
      )}
    </div>
  );
}
