import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  PURCHASE_LABELS,
  PURCHASE_TONE,
  READING_STATUS_LABELS,
  REQUIREMENT_LABELS,
  SOURCE_LABELS,
  STATUS_TONE,
} from '../domain/constants';
import { diffDays, formatDateCN, formatDateTimeCN, todayISO } from '../domain/date';
import {
  bookNormalPages,
  bookReadingDays,
  completionRate,
  lastNormalDate,
} from '../domain/progress';
import type { ReadingNote, ReadingSession } from '../domain/types';
import { useApp } from '../state/useAppData';
import { BookCover } from '../components/book/BookCover';
import { NoteCard } from '../components/note/NoteCard';
import { SessionList } from '../components/reading/SessionList';
import { ConfirmDialog } from '../components/ui/overlay';
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  ProgressBar,
  StatCard,
  Tabs,
} from '../components/ui/primitives';

type DetailTab = 'history' | 'notes' | 'info';

export function BookDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { data, repo, run } = useApp();
  const from =
    (location.state as { from?: string } | null)?.from ??
    (searchParams.get('readonly') === '1' ? '/shelf?readonly=1' : '/shelf');
  const readonly =
    Boolean((location.state as { readonly?: boolean } | null)?.readonly) ||
    searchParams.get('readonly') === '1';
  const detailFrom = `${location.pathname}${location.search}`;
  const [tab, setTab] = useState<DetailTab>('history');
  const [deleteBookOpen, setDeleteBookOpen] = useState(false);
  const [deleteSession, setDeleteSession] = useState<ReadingSession | null>(null);
  const [deleteNote, setDeleteNote] = useState<ReadingNote | null>(null);
  const [finishOpen, setFinishOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const book = id ? data.books.find((item) => item.id === id) : undefined;

  if (!book) {
    return (
      <div className="page">
        <PageHeader title="书籍详情" backTo={from} backState={{ restoreScroll: true }} />
        <EmptyState
          title="书籍不存在"
          description="这本书可能已经被删除。"
          actions={
            <Link to="/shelf" className="btn btn--primary">
              返回书架
            </Link>
          }
        />
      </div>
    );
  }

  const sessions = data.sessions.filter((session) => session.bookId === book.id);
  const notes = data.notes
    .filter((note) => note.bookId === book.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const lastDate = lastNormalDate(data.sessions, book.id);
  const percent = completionRate(book);
  const pagesRead = bookNormalPages(data, book.id);
  const readingDays = bookReadingDays(data, book.id);
  const remainingDays = book.plannedFinishAt
    ? diffDays(todayISO(), book.plannedFinishAt)
    : undefined;
  const remainingPages = Math.max(0, book.totalPages - book.currentPage);
  const suggestedPages =
    remainingDays !== undefined && remainingDays >= 0
      ? Math.ceil(remainingPages / Math.max(1, remainingDays))
      : undefined;

  const toggleShelve = async () => {
    const next =
      book.readingStatus === 'shelved'
        ? book.currentPage >= book.totalPages
          ? 'finished'
          : book.currentPage > 0
            ? 'reading'
            : 'not_started'
        : 'shelved';
    await run(
      () => repo.updateBook(book.id, { readingStatus: next }),
      next === 'shelved' ? '已设为暂时搁置' : '已取消搁置',
    );
  };

  const confirmFinish = async () => {
    setBusy(true);
    try {
      const result = await run(() => repo.confirmFinished(book.id), '已确认读完');
      if (result !== null) setFinishOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const confirmDeleteBook = async () => {
    setBusy(true);
    try {
      const result = await run(() => repo.deleteBook(book.id), '书籍已删除');
      if (result !== null) {
        setDeleteBookOpen(false);
        navigate('/shelf');
      }
    } finally {
      setBusy(false);
    }
  };

  const confirmDeleteSession = async () => {
    if (!deleteSession) return;
    setBusy(true);
    try {
      const result = await run(
        () => repo.deleteSession(deleteSession.id),
        '阅读记录已删除，进度已重算',
      );
      if (result !== null) setDeleteSession(null);
    } finally {
      setBusy(false);
    }
  };

  const confirmDeleteNote = async () => {
    if (!deleteNote) return;
    setBusy(true);
    try {
      const result = await run(() => repo.deleteNote(deleteNote.id), '笔记已删除');
      if (result !== null) setDeleteNote(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="书籍详情"
        subtitle={`${SOURCE_LABELS[book.source]} · ${REQUIREMENT_LABELS[book.requirement]}${
          readonly ? ' · 家长只读' : ''
        }`}
        backTo={from}
        backState={{ restoreScroll: true }}
        actions={
          readonly ? undefined : (
            <Link to={`/shelf/${book.id}/edit`} className="btn btn--secondary btn--sm">
              编辑
            </Link>
          )
        }
      />

      {readonly ? (
        <div className="inline-note">
          家长视图只读模式：可查看书籍、阅读记录和笔记，不能修改进度或删除数据。
        </div>
      ) : null}

      <section className="card">
        <div className="book-hero">
          <BookCover book={book} size="lg" />
          <div className="book-hero__main">
            <h2 className="book-hero__title">{book.title}</h2>
            <div className="book-hero__author">{book.author || '作者未填写'}</div>
            <div className="book-card__badges">
              <Badge
                tone="mint"
                to={`/shelf?source=${book.source}${readonly ? '&readonly=1' : ''}`}
                state={{ from: detailFrom }}
                ariaLabel={`查看推荐来源为${SOURCE_LABELS[book.source]}的书籍`}
              >
                {SOURCE_LABELS[book.source]}
              </Badge>
              <Badge
                tone="neutral"
                to={`/shelf?requirement=${book.requirement}${readonly ? '&readonly=1' : ''}`}
                state={{ from: detailFrom }}
                ariaLabel={`查看阅读要求为${REQUIREMENT_LABELS[book.requirement]}的书籍`}
              >
                {REQUIREMENT_LABELS[book.requirement]}
              </Badge>
              <Badge
                tone={PURCHASE_TONE[book.purchaseStatus]}
                to={`/shelf?purchase=${book.purchaseStatus}${readonly ? '&readonly=1' : ''}`}
                state={{ from: detailFrom }}
                ariaLabel={`查看购书状态为${PURCHASE_LABELS[book.purchaseStatus]}的书籍`}
              >
                {PURCHASE_LABELS[book.purchaseStatus]}
              </Badge>
              <Badge
                tone={STATUS_TONE[book.readingStatus]}
                to={`/shelf?reading=${book.readingStatus}${readonly ? '&readonly=1' : ''}`}
                state={{ from: detailFrom }}
                ariaLabel={`查看阅读状态为${READING_STATUS_LABELS[book.readingStatus]}的书籍`}
              >
                {READING_STATUS_LABELS[book.readingStatus]}
              </Badge>
            </div>
            {book.notes ? <div className="small muted">{book.notes}</div> : null}
          </div>
        </div>
      </section>

      <section className="card">
        <div className="row row--between">
          <div>
            <div className="caption muted">阅读进度</div>
            <div className="strong">
              {book.currentPage} / {book.totalPages} 页
            </div>
          </div>
          <div className="strong">{Math.round(percent)}%</div>
        </div>
        <div style={{ marginTop: 8 }}>
          <ProgressBar value={percent} />
        </div>
        <div className="stat-grid" style={{ marginTop: 12 }}>
          <StatCard
            value={lastDate ? formatDateCN(lastDate) : '—'}
            label="最近阅读"
            to={
              lastDate
                ? `/reading?date=${lastDate}&book=${book.id}${readonly ? '&readonly=1' : ''}`
                : `/reading?book=${book.id}${readonly ? '&readonly=1' : ''}`
            }
            state={{ from: detailFrom, readonly }}
            ariaLabel={lastDate ? `查看 ${formatDateCN(lastDate)} 的本书阅读记录` : '查看本书阅读记录'}
          />
          <StatCard
            value={`${pagesRead} 页`}
            label="本书累计阅读"
            to={`/reading?book=${book.id}${readonly ? '&readonly=1' : ''}`}
            state={{ from: detailFrom, readonly }}
            ariaLabel={`查看本书累计阅读记录，共 ${pagesRead} 页`}
          />
          <StatCard
            value={`${readingDays} 天`}
            label="本书阅读天数"
            to={`/reading?book=${book.id}${readonly ? '&readonly=1' : ''}`}
            state={{ from: detailFrom, readonly }}
            ariaLabel={`查看本书阅读记录，共 ${readingDays} 天`}
          />
          <StatCard
            value={notes.length}
            label="笔记"
            to={
              readonly
                ? `/notes?book=${book.id}&readonly=1`
                : `/notes?book=${book.id}`
            }
            state={{ from: detailFrom, readonly }}
            ariaLabel={`查看本书笔记，共 ${notes.length} 条`}
          />
        </div>
      </section>

      {!readonly && book.currentPage >= book.totalPages && book.readingStatus !== 'finished' ? (
        <div className="inline-note row row--between row--wrap">
          <span>已读到最后一页。如果全书已经完成，请确认。</span>
          <Button variant="primary" size="sm" onClick={() => setFinishOpen(true)}>
            确认已读完
          </Button>
        </div>
      ) : null}

      {book.plannedFinishAt ? (
        <section className="card card--flat plan-card">
          <div className="plan-card__head">
            <span className="plan-card__title">阅读计划</span>
            {readonly ? null : (
              <Link to={`/shelf/${book.id}/edit`} className="small muted">
                修改
              </Link>
            )}
          </div>
          <div className="small muted">
            计划完成：{formatDateCN(book.plannedFinishAt)}
            {remainingDays !== undefined
              ? remainingDays >= 0
                ? `（还有 ${remainingDays} 天）`
                : '（已过期）'
              : ''}
          </div>
          {remainingPages > 0 ? (
            <div className="small">
              剩余 {remainingPages} 页
              {suggestedPages !== undefined ? `，建议每天约 ${suggestedPages} 页` : ''}
            </div>
          ) : (
            <div className="small">
              {book.readingStatus === 'finished' ? '本书已读完。' : '已读到最后一页，等待确认完成。'}
            </div>
          )}
        </section>
      ) : null}

      {readonly ? (
        <div className="inline-note">只读模式不提供进度更新、搁置和删除操作。</div>
      ) : (
        <section className="card card--flat">
          <div className="row row--wrap">
            <Link
              to={`/shelf/${book.id}/progress`}
              state={{ from: detailFrom }}
              className="btn btn--primary btn--sm"
            >
              更新进度
            </Link>
            <Button variant="secondary" size="sm" onClick={() => void toggleShelve()}>
              {book.readingStatus === 'shelved' ? '取消搁置' : '暂时搁置'}
            </Button>
            <Button variant="danger" size="sm" onClick={() => setDeleteBookOpen(true)}>
              删除书籍
            </Button>
          </div>
        </section>
      )}

      <Tabs
        items={[
          { key: 'history', label: `阅读历史 (${sessions.length})` },
          { key: 'notes', label: `笔记 (${notes.length})` },
          { key: 'info', label: '基本信息' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'history' ? (
        <SessionList
          sessions={sessions}
          readonly={readonly}
          onDelete={readonly ? undefined : setDeleteSession}
        />
      ) : null}

      {tab === 'notes' ? (
        <div className="stack">
          <div className="row row--between">
            <span className="small muted">{notes.length} 条笔记</span>
            {readonly ? null : (
              <Link to={`/notes/new?bookId=${book.id}`} className="btn btn--secondary btn--sm">
                新增笔记
              </Link>
            )}
          </div>
          {notes.length === 0 ? (
            <EmptyState
              icon="📝"
              title="还没有笔记"
              description="读到哪里有想法，就记一条。"
              actions={
                readonly ? undefined : (
                  <Link to={`/notes/new?bookId=${book.id}`} className="btn btn--primary">
                    新增笔记
                  </Link>
                )
              }
            />
          ) : (
            <div className="stack">
              {notes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  book={book}
                  readonly={readonly}
                  onEdit={
                    readonly
                      ? undefined
                      : () => navigate(`/notes/${note.id}/edit`, { state: { from: `${location.pathname}${location.search}` } })
                  }
                  onDelete={readonly ? undefined : setDeleteNote}
                />
              ))}
            </div>
          )}
        </div>
      ) : null}

      {tab === 'info' ? (
        <section className="card">
          <dl className="kv">
            <dt>出版社</dt>
            <dd>{book.publisher || '—'}</dd>
            <dt>ISBN</dt>
            <dd>{book.isbn || '—'}</dd>
            <dt>年级 / 学期</dt>
            <dd>
              {book.grade || '—'} / {book.term || '—'}
            </dd>
            <dt>推荐来源</dt>
            <dd>{SOURCE_LABELS[book.source]}</dd>
            <dt>阅读要求</dt>
            <dd>{REQUIREMENT_LABELS[book.requirement]}</dd>
            <dt>推荐日期</dt>
            <dd>{book.recommendedAt ? formatDateCN(book.recommendedAt) : '—'}</dd>
            <dt>计划完成</dt>
            <dd>{book.plannedFinishAt ? formatDateCN(book.plannedFinishAt) : '—'}</dd>
            <dt>完成时间</dt>
            <dd>{book.completedAt ? formatDateTimeCN(book.completedAt) : '—'}</dd>
            <dt>备注</dt>
            <dd>{book.notes || '—'}</dd>
            <dt>创建时间</dt>
            <dd>{formatDateTimeCN(book.createdAt)}</dd>
            <dt>更新时间</dt>
            <dd>{formatDateTimeCN(book.updatedAt)}</dd>
          </dl>
        </section>
      ) : null}

      <ConfirmDialog
        open={deleteBookOpen}
        title="删除这本书？"
        message={`将同时删除 ${sessions.length} 条阅读记录、${notes.length} 条笔记和关联的阅读计划，且不可恢复。`}
        confirmLabel="删除书籍"
        danger
        loading={busy}
        onCancel={() => setDeleteBookOpen(false)}
        onConfirm={() => void confirmDeleteBook()}
      />

      <ConfirmDialog
        open={Boolean(deleteSession)}
        title="删除这条阅读记录？"
        message={
          deleteSession
            ? `将删除 ${deleteSession.date} 的阅读记录。删除后本书进度会按剩余记录重算，且不可恢复。`
            : ''
        }
        confirmLabel="删除记录"
        danger
        loading={busy}
        onCancel={() => setDeleteSession(null)}
        onConfirm={() => void confirmDeleteSession()}
      />

      <ConfirmDialog
        open={Boolean(deleteNote)}
        title="删除这条笔记？"
        message="删除后不可恢复。"
        confirmLabel="删除笔记"
        danger
        loading={busy}
        onCancel={() => setDeleteNote(null)}
        onConfirm={() => void confirmDeleteNote()}
      />

      <ConfirmDialog
        open={finishOpen}
        title="确认这本书已经读完？"
        message="确认后会记录完成时间，并把阅读状态设为“已读完”。"
        confirmLabel="确认已读完"
        loading={busy}
        onCancel={() => setFinishOpen(false)}
        onConfirm={() => void confirmFinish()}
      />
    </div>
  );
}
