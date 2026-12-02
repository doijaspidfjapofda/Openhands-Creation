import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { NOTE_TYPES } from '../domain/constants';
import type { NoteType, ReadingNote } from '../domain/types';
import { useApp } from '../state/useAppData';
import { NoteCard } from '../components/note/NoteCard';
import { ConfirmDialog } from '../components/ui/overlay';
import { Select, TextInput } from '../components/ui/form';
import { Button, EmptyState, PageHeader } from '../components/ui/primitives';

export function NotesPage() {
  const { data, repo, run } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('q') ?? '';
  const bookId = searchParams.get('book') ?? 'all';
  const typeParam = searchParams.get('type');
  const type: NoteType | 'all' = NOTE_TYPES.some((item) => item.value === typeParam)
    ? (typeParam as NoteType)
    : 'all';
  const [deleteTarget, setDeleteTarget] = useState<ReadingNote | null>(null);
  const [busy, setBusy] = useState(false);
  const readonly = searchParams.get('readonly') === '1';
  const backFrom =
    (location.state as { from?: string } | null)?.from ?? (readonly ? '/parent' : undefined);

  const booksMap = useMemo(() => new Map(data.books.map((book) => [book.id, book])), [data.books]);
  const hasFilters = search.trim().length > 0 || bookId !== 'all' || type !== 'all';
  const from = `${location.pathname}${location.search}`;

  const setParam = (key: string, value: string, replace = false) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace });
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.notes
      .filter((note) => {
        if (bookId !== 'all' && note.bookId !== bookId) return false;
        if (type !== 'all' && note.type !== type) return false;
        if (query) {
          const haystack = [note.title, note.quote, note.content, ...(note.tags ?? [])]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [bookId, data.notes, search, type]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const result = await run(() => repo.deleteNote(deleteTarget.id), '笔记已删除');
      if (result !== null) setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const resetFilters = () => {
    const next = new URLSearchParams();
    if (readonly) next.set('readonly', '1');
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="page">
      <PageHeader
        title="读书笔记"
        subtitle={`共 ${data.notes.length} 条 · 摘录与个人理解分开保存${readonly ? ' · 家长只读' : ''}`}
        backTo={backFrom}
        backState={backFrom ? { restoreScroll: true } : undefined}
        actions={
          readonly ? undefined : (
            <Link to="/notes/new" className="btn btn--primary btn--sm">
              新增笔记
            </Link>
          )
        }
      />

      {readonly ? (
        <div className="inline-note">家长视图只读模式：可查看笔记详情，不能新增、编辑或删除笔记。</div>
      ) : null}

      <div className="search-row">
        <TextInput
          aria-label="搜索笔记"
          placeholder="搜索标题、摘录、感悟或标签"
          value={search}
          onChange={(event) => setParam('q', event.target.value, true)}
        />
      </div>

      <div className="form-grid form-grid--2">
        <Select
          aria-label="按书籍筛选"
          value={bookId}
          onChange={(event) => setParam('book', event.target.value)}
        >
          <option value="all">全部书籍</option>
          {data.books.map((book) => (
            <option key={book.id} value={book.id}>
              {book.title}
            </option>
          ))}
        </Select>
        <Select
          aria-label="按类型筛选"
          value={type}
          onChange={(event) => setParam('type', event.target.value)}
        >
          <option value="all">全部类型</option>
          {NOTE_TYPES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="row row--between">
        <span className="small muted">共 {filtered.length} 条</span>
        {hasFilters ? (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            清除筛选
          </Button>
        ) : null}
      </div>

      {data.books.length === 0 ? (
        <EmptyState
          icon="📚"
          title="请先添加书籍"
          description="笔记必须关联一本书。添加书籍后就可以记录摘录和感悟。"
          actions={
            readonly ? undefined : (
              <Link to="/shelf/new" className="btn btn--primary">
                添加书籍
              </Link>
            )
          }
        />
      ) : data.notes.length === 0 ? (
        <EmptyState
          icon="📝"
          title="还没有笔记"
          description="读到哪里有想法，就记一条。"
          actions={
            readonly ? undefined : (
              <Link to="/notes/new" className="btn btn--primary">
                新增笔记
              </Link>
            )
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="没有符合条件的笔记"
          description="试试调整搜索关键词或筛选条件。"
          actions={
            <Button variant="secondary" onClick={resetFilters}>
              清除筛选
            </Button>
          }
        />
      ) : (
        <div className="stack">
          {filtered.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              book={booksMap.get(note.bookId)}
              readonly={readonly}
              onEdit={
                readonly
                  ? undefined
                  : () => navigate(`/notes/${note.id}/edit`, { state: { from } })
              }
              onDelete={readonly ? undefined : setDeleteTarget}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="删除这条笔记？"
        message="删除后不可恢复。"
        confirmLabel="删除笔记"
        danger
        loading={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
