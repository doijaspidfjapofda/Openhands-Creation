import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { NOTE_TYPE_LABELS } from '../domain/constants';
import { formatDateTimeCN } from '../domain/date';
import { useApp } from '../state/useAppData';
import { ConfirmDialog } from '../components/ui/overlay';
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
} from '../components/ui/primitives';

export function NoteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { data, repo, run } = useApp();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const note = id ? data.notes.find((item) => item.id === id) : undefined;
  const book = note ? data.books.find((item) => item.id === note.bookId) : undefined;
  const readonly =
    Boolean((location.state as { readonly?: boolean } | null)?.readonly) ||
    searchParams.get('readonly') === '1';
  const from =
    (location.state as { from?: string } | null)?.from ??
    (readonly ? '/notes?readonly=1' : '/notes');
  const current = `${location.pathname}${location.search}`;

  if (!note) {
    return (
      <div className="page">
        <PageHeader title="笔记详情" backTo={from} backState={{ restoreScroll: true }} />
        <EmptyState
          icon="📝"
          title="笔记不存在"
          description="这条笔记可能已经被删除。"
          actions={
            <Link to="/notes" className="btn btn--primary">
              返回笔记
            </Link>
          }
        />
      </div>
    );
  }

  const confirmDelete = async () => {
    setBusy(true);
    try {
      const result = await run(() => repo.deleteNote(note.id), '笔记已删除');
      if (result !== null) {
        setDeleteOpen(false);
        navigate(from, { state: { restoreScroll: true } });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="笔记详情"
        subtitle={`${formatDateTimeCN(note.updatedAt)}${readonly ? ' · 家长只读' : ''}`}
        backTo={from}
        backState={{ restoreScroll: true }}
        actions={
          readonly ? undefined : (
            <Link
              to={`/notes/${note.id}/edit`}
              state={{ from: current }}
              className="btn btn--secondary btn--sm"
            >
              编辑
            </Link>
          )
        }
      />

      <article className="card stack">
        <div className="row row--wrap">
          <Badge tone="mint">{NOTE_TYPE_LABELS[note.type]}</Badge>
          {book ? (
            <Link
              to={readonly ? `/shelf/${book.id}?readonly=1` : `/shelf/${book.id}`}
              state={{ from: current, readonly }}
              className="small muted"
            >
              《{book.title}》
            </Link>
          ) : (
            <span className="small muted">关联书籍已删除</span>
          )}
          {note.chapter || note.page ? (
            <span className="small muted">
              {[note.chapter, note.page ? `第 ${note.page} 页` : ''].filter(Boolean).join(' · ')}
            </span>
          ) : null}
        </div>

        <h2 className="book-hero__title">{note.title || NOTE_TYPE_LABELS[note.type]}</h2>

        {note.quote ? <blockquote className="note-card__quote">“{note.quote}”</blockquote> : null}

        <div className="note-detail__content">{note.content}</div>

        {note.tags && note.tags.length > 0 ? (
          <div className="note-card__tags">
            {note.tags.map((tag) => (
              <Badge key={tag} tone="neutral">
                {tag}
              </Badge>
            ))}
          </div>
        ) : null}

        <div className="row row--between row--wrap">
          <span className="caption muted">创建于 {formatDateTimeCN(note.createdAt)}</span>
          {readonly ? null : (
            <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
              删除笔记
            </Button>
          )}
        </div>
      </article>

      <ConfirmDialog
        open={deleteOpen}
        title="删除这条笔记？"
        message="删除后不可恢复。"
        confirmLabel="删除笔记"
        danger
        loading={busy}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
