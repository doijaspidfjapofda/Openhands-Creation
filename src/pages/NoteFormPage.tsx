import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { NoteType } from '../domain/types';
import { useApp } from '../state/useAppData';
import { NoteForm, type NoteFormValues } from '../components/note/NoteForm';
import { EmptyState, PageHeader } from '../components/ui/primitives';

export function NoteFormPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { data, repo, run } = useApp();
  const stateFrom = (location.state as { from?: string } | null)?.from;
  const [submitting, setSubmitting] = useState(false);

  const isEdit = Boolean(id);
  const note = id ? data.notes.find((item) => item.id === id) : undefined;
  const defaultBookId = searchParams.get('bookId') ?? undefined;
  const backTo = stateFrom ?? (defaultBookId ? `/shelf/${defaultBookId}` : '/notes');

  if (data.books.length === 0) {
    return (
      <div className="page">
        <PageHeader title={isEdit ? '编辑笔记' : '新增笔记'} backTo={backTo} backState={{ restoreScroll: true }} />
        <EmptyState
          icon="📚"
          title="请先添加书籍"
          description="笔记必须关联一本书。添加书籍后就可以记录摘录和感悟。"
          actions={
            <Link to="/shelf/new" className="btn btn--primary">
              添加书籍
            </Link>
          }
        />
      </div>
    );
  }

  if (isEdit && !note) {
    return (
      <div className="page">
        <PageHeader title="编辑笔记" backTo={backTo} backState={{ restoreScroll: true }} />
        <EmptyState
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

  const handleSubmit = async (values: NoteFormValues) => {
    setSubmitting(true);
    try {
      const tags = values.tags
        .split(/[,，]/)
        .map((tag) => tag.trim())
        .filter(Boolean);
      const page = values.page.trim() ? Number(values.page) : undefined;
      const payload = {
        bookId: values.bookId,
        type: values.type as NoteType,
        title: values.title,
        chapter: values.chapter,
        page,
        quote: values.quote,
        content: values.content,
        tags,
      };

      if (isEdit && note) {
        const result = await run(() => repo.updateNote(note.id, payload), '笔记已更新');
        if (result) navigate(backTo, { state: { restoreScroll: true } });
      } else {
        const result = await run(() => repo.createNote(payload), '笔记已添加');
        if (result) navigate(backTo, { state: { restoreScroll: true } });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title={isEdit ? '编辑笔记' : '新增笔记'}
        subtitle="摘录与个人理解分开保存"
        backTo={backTo}
        backState={{ restoreScroll: true }}
      />
      <NoteForm
        books={data.books}
        initial={note}
        defaultBookId={defaultBookId}
        submitLabel={isEdit ? '保存修改' : '添加笔记'}
        submitting={submitting}
        onSubmit={(values) => void handleSubmit(values)}
        onCancel={() => navigate(backTo, { state: { restoreScroll: true } })}
      />
    </div>
  );
}
