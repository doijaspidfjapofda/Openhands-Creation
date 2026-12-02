import { useLocation, useNavigate } from 'react-router-dom';
import {
  PURCHASE_LABELS,
  PURCHASE_TONE,
  READING_STATUS_LABELS,
  REQUIREMENT_LABELS,
  SOURCE_LABELS,
  STATUS_TONE,
} from '../../domain/constants';
import { formatDateCN } from '../../domain/date';
import { completionRate, lastNormalDate } from '../../domain/progress';
import { useApp } from '../../state/useAppData';
import type { Book } from '../../domain/types';
import { Badge, ProgressBar } from '../ui/primitives';
import { BookCover } from './BookCover';

export function BookCard({ book, readonly = false }: { book: Book; readonly?: boolean }) {
  const { data } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const percent = completionRate(book);
  const lastDate = lastNormalDate(data.sessions, book.id);
  const from = `${location.pathname}${location.search}`;

  const openDetail = () => {
    const target = readonly ? `/shelf/${book.id}?readonly=1` : `/shelf/${book.id}`;
    navigate(target, { state: { from, readonly } });
  };

  return (
    <article
      className="book-card book-card--link"
      role="link"
      tabIndex={0}
      aria-label={`查看《${book.title}》详情`}
      onClick={openDetail}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openDetail();
        }
      }}
    >
      <BookCover book={book} />
      <div className="book-card__main">
        <div className="book-card__title">{book.title}</div>
        <div className="book-card__author">{book.author || '作者未填写'}</div>
        <div className="book-card__badges">
          <Badge tone="mint">{SOURCE_LABELS[book.source]}</Badge>
          <Badge tone="neutral">{REQUIREMENT_LABELS[book.requirement]}</Badge>
          <Badge tone={PURCHASE_TONE[book.purchaseStatus]}>
            {PURCHASE_LABELS[book.purchaseStatus]}
          </Badge>
          <Badge tone={STATUS_TONE[book.readingStatus]}>
            {READING_STATUS_LABELS[book.readingStatus]}
          </Badge>
        </div>
        {readonly ? (
          <div className="book-card__progress">
            <ProgressBar value={percent} className="progress--sm" />
            <span className="book-card__pages">
              {book.currentPage}/{book.totalPages}
            </span>
          </div>
        ) : (
          <button
            type="button"
            className="book-card__progress book-card__progress-button"
            aria-label={`更新《${book.title}》阅读进度`}
            onClick={(event) => {
              event.stopPropagation();
              navigate(`/shelf/${book.id}/progress`, { state: { from } });
            }}
          >
            <ProgressBar value={percent} className="progress--sm" />
            <span className="book-card__pages">
              {book.currentPage}/{book.totalPages}
            </span>
          </button>
        )}
        <div className="book-card__footer">
          <span>{lastDate ? `最近阅读 ${formatDateCN(lastDate)}` : '还没有阅读记录'}</span>
          <span>{Math.round(percent)}%</span>
        </div>
      </div>
    </article>
  );
}
