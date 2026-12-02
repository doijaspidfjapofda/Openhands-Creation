import { Link, useLocation, useNavigate } from 'react-router-dom';
import { NOTE_TYPE_LABELS } from '../../domain/constants';
import { formatDateCN, toISODate } from '../../domain/date';
import type { Book, ReadingNote } from '../../domain/types';
import { Badge, Button } from '../ui/primitives';
import { EditIcon, TrashIcon } from '../ui/icons';

export function NoteCard({
  note,
  book,
  readonly = false,
  onOpen,
  onEdit,
  onDelete,
}: {
  note: ReadingNote;
  book?: Book;
  readonly?: boolean;
  onOpen?: (note: ReadingNote) => void;
  onEdit?: (note: ReadingNote) => void;
  onDelete?: (note: ReadingNote) => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const from = `${location.pathname}${location.search}`;

  const open = () => {
    if (onOpen) onOpen(note);
    else
      navigate(`/notes/${note.id}${readonly ? '?readonly=1' : ''}`, {
        state: { from, readonly },
      });
  };

  return (
    <article
      className="note-card note-card--link"
      role="link"
      tabIndex={0}
      aria-label={`查看笔记：${note.title || NOTE_TYPE_LABELS[note.type]}`}
      onClick={open}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          open();
        }
      }}
    >
      <div className="note-card__head">
        <div>
          <div className="row row--wrap" style={{ gap: 6 }}>
            <Badge tone="mint">{NOTE_TYPE_LABELS[note.type]}</Badge>
            <span className="note-card__book">
              {book ? (
                <Link
                  to={readonly ? `/shelf/${book.id}?readonly=1` : `/shelf/${book.id}`}
                  state={{ from, readonly }}
                  onClick={(event) => event.stopPropagation()}
                >
                  {book.title}
                </Link>
              ) : (
                '关联书籍已删除'
              )}
            </span>
          </div>
          <div className="note-card__title">{note.title || NOTE_TYPE_LABELS[note.type]}</div>
          {note.chapter || note.page ? (
            <div className="note-card__book">
              {[note.chapter, note.page ? `第 ${note.page} 页` : ''].filter(Boolean).join(' · ')}
            </div>
          ) : null}
        </div>
      </div>

      {note.quote ? <blockquote className="note-card__quote">“{note.quote}”</blockquote> : null}
      <div className="note-card__content">{note.content}</div>

      {note.tags && note.tags.length > 0 ? (
        <div className="note-card__tags">
          {note.tags.map((tag) => (
            <Badge key={tag} tone="neutral">
              {tag}
            </Badge>
          ))}
        </div>
      ) : null}

      <div className="note-card__footer">
        <span>更新于 {formatDateCN(toISODate(new Date(note.updatedAt)))}</span>
        <div className="row" style={{ gap: 4 }}>
          {!readonly && onEdit ? (
            <Button
              variant="ghost"
              className="btn--icon"
              aria-label="编辑笔记"
              onClick={(event) => {
                event.stopPropagation();
                onEdit(note);
              }}
            >
              <EditIcon size={18} />
            </Button>
          ) : null}
          {!readonly && onDelete ? (
            <Button
              variant="ghost"
              className="btn--icon"
              aria-label="删除笔记"
              onClick={(event) => {
                event.stopPropagation();
                onDelete(note);
              }}
            >
              <TrashIcon size={18} />
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
