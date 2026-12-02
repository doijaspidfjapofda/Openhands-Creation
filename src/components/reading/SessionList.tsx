import { useLocation, useNavigate } from 'react-router-dom';
import { parseISODate } from '../../domain/date';
import { sortSessionsDesc } from '../../domain/progress';
import type { Book, ReadingSession } from '../../domain/types';
import { Badge, Button } from '../ui/primitives';
import { TrashIcon } from '../ui/icons';

export function SessionList({
  sessions,
  books,
  showBook = false,
  readonly = false,
  onDelete,
}: {
  sessions: ReadingSession[];
  books?: Map<string, Book>;
  showBook?: boolean;
  readonly?: boolean;
  onDelete?: (session: ReadingSession) => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const from = `${location.pathname}${location.search}`;

  if (sessions.length === 0) {
    return <div className="inline-note">还没有阅读记录。</div>;
  }

  return (
    <div className="session-list">
      {sortSessionsDesc(sessions).map((session) => {
        const date = parseISODate(session.date);
        const book = books?.get(session.bookId);
        const title =
          showBook && book
            ? book.title
            : session.chapter || (session.type === 'normal' ? '阅读记录' : '页码更正');
        const metaParts = [
          `${session.startPage} → ${session.endPage} 页`,
          `新增 ${session.pagesRead} 页`,
        ];
        if (session.durationMinutes) metaParts.push(`${session.durationMinutes} 分钟`);
        if (showBook && session.chapter) metaParts.push(session.chapter);

        const openDetail = () => {
          navigate(`/reading/${session.id}${readonly ? '?readonly=1' : ''}`, {
            state: { from, readonly },
          });
        };

        return (
          <article
            key={session.id}
            className={[
              'session-item',
              'session-item--link',
              session.type === 'correction' ? 'session-item--correction' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            role="link"
            tabIndex={0}
            aria-label={`查看 ${session.date} 的阅读记录详情`}
            onClick={openDetail}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openDetail();
              }
            }}
          >
            <div className="session-item__date" aria-hidden="true">
              <div className="session-item__day">{date.getDate()}</div>
              <div className="session-item__month">{date.getMonth() + 1}月</div>
            </div>
            <div className="session-item__main">
              <div className="row row--between" style={{ gap: 8 }}>
                <div className="session-item__title">{title}</div>
                {session.type === 'correction' ? <Badge tone="warning">页码更正</Badge> : null}
              </div>
              <div className="session-item__meta">{metaParts.join(' · ')}</div>
              {session.type === 'correction' ? (
                <div className="session-item__summary">
                  原因：{session.correctionReason}
                  <div className="caption muted">不计入阅读页数、阅读天数与阅读日历。</div>
                </div>
              ) : session.summary ? (
                <div className="session-item__summary">{session.summary}</div>
              ) : null}
            </div>
            {onDelete && !readonly ? (
              <div className="session-item__actions">
                <Button
                  variant="ghost"
                  className="btn--icon"
                  aria-label={`删除 ${session.date} 的阅读记录`}
                  onClick={(event) => {
                    event.stopPropagation();
                    onDelete(session);
                  }}
                >
                  <TrashIcon size={18} />
                </Button>
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
