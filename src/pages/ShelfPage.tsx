import { useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  BOOK_SOURCES,
  PURCHASE_STATUSES,
  READING_REQUIREMENTS,
  READING_STATUSES,
} from '../domain/constants';
import { filterBooks, type PurchaseFilter } from '../domain/book-filters';
import { completionRate, lastNormalDate } from '../domain/progress';
import type {
  BookSource,
  ReadingRequirement,
  ReadingStatus,
} from '../domain/types';
import { useApp } from '../state/useAppData';
import { BookCard } from '../components/book/BookCard';
import { Button, Chip, EmptyState, PageHeader } from '../components/ui/primitives';
import { ChevronRightIcon, SearchIcon } from '../components/ui/icons';
import { TextInput } from '../components/ui/form';

type SortKey = 'recent' | 'created' | 'progress' | 'title';

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: 'recent', label: '最近阅读' },
  { value: 'created', label: '添加时间' },
  { value: 'progress', label: '进度' },
  { value: 'title', label: '书名' },
];

function oneOf<T extends string>(value: string | null, allowed: ReadonlyArray<T>): T | 'all' {
  return allowed.includes(value as T) ? (value as T) : 'all';
}

export function ShelfPage() {
  const { data } = useApp();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('q') ?? '';
  const source = oneOf<BookSource>(
    searchParams.get('source'),
    BOOK_SOURCES.map((item) => item.value),
  );
  const requirement = oneOf<ReadingRequirement>(
    searchParams.get('requirement'),
    READING_REQUIREMENTS.map((item) => item.value),
  );
  const purchaseParam = searchParams.get('purchase');
  const purchase: PurchaseFilter =
    purchaseParam === 'owned'
      ? 'owned'
      : oneOf(purchaseParam, PURCHASE_STATUSES.map((item) => item.value));
  const reading = oneOf<ReadingStatus>(
    searchParams.get('reading'),
    READING_STATUSES.map((item) => item.value),
  );
  const sortParam = searchParams.get('sort');
  const sort: SortKey = SORT_OPTIONS.some((item) => item.value === sortParam)
    ? (sortParam as SortKey)
    : 'recent';
  const readonly = searchParams.get('readonly') === '1';
  const backFrom =
    (location.state as { from?: string } | null)?.from ?? (readonly ? '/parent' : undefined);
  const [filtersOpen, setFiltersOpen] = useState(
    Boolean(search.trim() || source !== 'all' || requirement !== 'all' || purchase !== 'all' || reading !== 'all'),
  );

  const hasFilters =
    search.trim().length > 0 ||
    source !== 'all' ||
    requirement !== 'all' ||
    purchase !== 'all' ||
    reading !== 'all';
  const activeFilterCount = [source, requirement, purchase, reading].filter(
    (value) => value !== 'all',
  ).length;

  const setParam = (key: string, value: string, replace = false) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace });
  };

  const resetFilters = () => {
    const next = new URLSearchParams();
    if (readonly) next.set('readonly', '1');
    setSearchParams(next, { replace: true });
    setFiltersOpen(false);
  };

  const filtered = useMemo(() => {
    const list = filterBooks(data.books, {
      query: search,
      source,
      requirement,
      purchase,
      reading,
    });

    return [...list].sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title, 'zh-Hans-CN');
      if (sort === 'created') return b.createdAt.localeCompare(a.createdAt);
      if (sort === 'progress') return completionRate(b) - completionRate(a);
      const aDate = lastNormalDate(data.sessions, a.id) ?? '';
      const bDate = lastNormalDate(data.sessions, b.id) ?? '';
      return bDate.localeCompare(aDate) || a.title.localeCompare(b.title, 'zh-Hans-CN');
    });
  }, [data.books, data.sessions, purchase, reading, requirement, search, sort, source]);

  const readingCount = data.books.filter((book) => book.readingStatus === 'reading').length;

  return (
    <div className="page">
      <PageHeader
        title="书架"
        subtitle={`共 ${data.books.length} 本 · 在读 ${readingCount} 本${readonly ? ' · 家长只读' : ''}`}
        backTo={backFrom}
        backState={backFrom ? { restoreScroll: true } : undefined}
        actions={
          readonly ? undefined : (
            <Link to="/shelf/new" className="btn btn--primary btn--sm">
              添加书籍
            </Link>
          )
        }
      />

      {readonly ? (
        <div className="inline-note">
          家长视图只读模式：可查看书籍与阅读详情，不能添加、编辑或删除数据。
        </div>
      ) : null}

      <div className="search-row">
        <TextInput
          aria-label="搜索书名或作者"
          placeholder="搜索书名或作者"
          value={search}
          onChange={(event) => setParam('q', event.target.value, true)}
        />
        <span className="muted" aria-hidden="true">
          <SearchIcon />
        </span>
      </div>

      <button
        type="button"
        className="filter-toggle"
        aria-expanded={filtersOpen}
        aria-controls="shelf-filters"
        onClick={() => setFiltersOpen((previous) => !previous)}
      >
        <span className="filter-toggle__label">{filtersOpen ? '收起筛选' : '筛选与排序'}</span>
        <span className="filter-toggle__meta">
          {activeFilterCount > 0 ? `已选 ${activeFilterCount} 项 · ` : ''}共 {filtered.length} 本
        </span>
        <ChevronRightIcon size={16} className="filter-toggle__chevron" />
      </button>

      <div
        id="shelf-filters"
        className={`card card--flat stack filter-panel${
          filtersOpen ? '' : ' filter-panel--collapsed'
        }`}
      >
        <div>
          <div className="filter-group__label">推荐来源</div>
          <div className="chip-row">
            <Chip active={source === 'all'} onClick={() => setParam('source', 'all')}>
              全部
            </Chip>
            {BOOK_SOURCES.map((item) => (
              <Chip
                key={item.value}
                active={source === item.value}
                onClick={() => setParam('source', item.value)}
              >
                {item.label}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <div className="filter-group__label">阅读要求</div>
          <div className="chip-row">
            <Chip active={requirement === 'all'} onClick={() => setParam('requirement', 'all')}>
              全部
            </Chip>
            {READING_REQUIREMENTS.map((item) => (
              <Chip
                key={item.value}
                active={requirement === item.value}
                onClick={() => setParam('requirement', item.value)}
              >
                {item.label}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <div className="filter-group__label">购书状态</div>
          <div className="chip-row">
            <Chip active={purchase === 'all'} onClick={() => setParam('purchase', 'all')}>
              全部
            </Chip>
            <Chip active={purchase === 'owned'} onClick={() => setParam('purchase', 'owned')}>
              已购全部
            </Chip>
            {PURCHASE_STATUSES.map((item) => (
              <Chip
                key={item.value}
                active={purchase === item.value}
                onClick={() => setParam('purchase', item.value)}
              >
                {item.label}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <div className="filter-group__label">阅读状态</div>
          <div className="chip-row">
            <Chip active={reading === 'all'} onClick={() => setParam('reading', 'all')}>
              全部
            </Chip>
            {READING_STATUSES.map((item) => (
              <Chip
                key={item.value}
                active={reading === item.value}
                onClick={() => setParam('reading', item.value)}
              >
                {item.label}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <div className="filter-group__label">排序</div>
          <div className="chip-row">
            {SORT_OPTIONS.map((item) => (
              <Chip
                key={item.value}
                active={sort === item.value}
                onClick={() => setParam('sort', item.value)}
              >
                {item.label}
              </Chip>
            ))}
          </div>
        </div>

        <div className="row row--between">
          <span className="small muted">共 {filtered.length} 本</span>
          {hasFilters ? (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              清除筛选
            </Button>
          ) : null}
        </div>
      </div>

      {data.books.length === 0 ? (
        <EmptyState
          icon="📚"
          title="书架还是空的"
          description="添加第一本书，或回首页加载示例数据体验完整流程。"
          actions={
            readonly ? (
              <Link to="/" className="btn btn--secondary">
                回首页
              </Link>
            ) : (
              <>
                <Link to="/shelf/new" className="btn btn--primary">
                  添加书籍
                </Link>
                <Link to="/" className="btn btn--secondary">
                  回首页
                </Link>
              </>
            )
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="没有符合条件的书"
          description="试试调整搜索关键词或筛选条件。"
          actions={
            <Button variant="secondary" onClick={resetFilters}>
              清除筛选
            </Button>
          }
        />
      ) : (
        <div className="book-grid">
          {filtered.map((book) => (
            <BookCard key={book.id} book={book} readonly={readonly} />
          ))}
        </div>
      )}
    </div>
  );
}
