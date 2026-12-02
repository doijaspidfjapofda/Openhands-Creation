import { Link, useLocation } from 'react-router-dom';
import { READING_STATUS_LABELS, STATUS_TONE } from '../../domain/constants';
import { formatDateCN } from '../../domain/date';
import { computeBookListProgress } from '../../domain/stats';
import type { AppData } from '../../domain/types';
import { Badge, ProgressBar } from '../ui/primitives';

export function BookProgressList({ data, readonly = false }: { data: AppData; readonly?: boolean }) {
  const location = useLocation();
  const from = `${location.pathname}${location.search}`;
  const items = computeBookListProgress(data);
  if (items.length === 0) {
    return <div className="inline-note">书架还没有书。</div>;
  }

  return (
    <div className="list">
      {items.map(({ book, percent, lastReadingDate }) => (
        <Link
          key={book.id}
          to={readonly ? `/shelf/${book.id}?readonly=1` : `/shelf/${book.id}`}
          state={{ from, readonly }}
          className="list-item"
        >
          <div className="list-item__main">
            <div className="row row--between" style={{ gap: 8 }}>
              <span className="list-item__title">{book.title}</span>
              <Badge tone={STATUS_TONE[book.readingStatus]}>
                {READING_STATUS_LABELS[book.readingStatus]}
              </Badge>
            </div>
            <div className="list-item__meta">
              {book.author || '作者未填写'} · {book.currentPage}/{book.totalPages} 页 ·{' '}
              {lastReadingDate ? `最近 ${formatDateCN(lastReadingDate)}` : '尚无阅读记录'}
            </div>
            <div style={{ marginTop: 6 }}>
              <ProgressBar value={percent} className="progress--sm" />
            </div>
          </div>
          <span className="small muted">{Math.round(percent)}%</span>
        </Link>
      ))}
    </div>
  );
}
