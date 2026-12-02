import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { CreateBookInput, UpdateBookInput } from '../domain/types';
import { useApp } from '../state/useAppData';
import { BookForm, type BookFormValues } from '../components/book/BookForm';
import { EmptyState, PageHeader } from '../components/ui/primitives';

export function BookFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, repo, run } = useApp();
  const [submitting, setSubmitting] = useState(false);

  const isEdit = Boolean(id);
  const book = id ? data.books.find((item) => item.id === id) : undefined;

  if (isEdit && !book) {
    return (
      <div className="page">
        <PageHeader title="编辑书籍" backTo="/shelf" />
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

  const handleSubmit = async (values: BookFormValues) => {
    setSubmitting(true);
    try {
      const createInput: CreateBookInput = {
        title: values.title,
        author: values.author,
        publisher: values.publisher,
        isbn: values.isbn,
        totalPages: Number(values.totalPages),
        grade: values.grade,
        term: values.term,
        source: values.source,
        requirement: values.requirement,
        recommendedAt: values.recommendedAt || undefined,
        plannedFinishAt: values.plannedFinishAt || undefined,
        purchaseStatus: values.purchaseStatus,
        readingStatus: values.readingStatus,
        notes: values.notes,
        cover: { emoji: values.coverEmoji, color: values.coverColor },
      };

      if (isEdit && book) {
        const updateInput: UpdateBookInput = {
          ...createInput,
          recommendedAt: values.recommendedAt || null,
          plannedFinishAt: values.plannedFinishAt || null,
        };
        const updated = await run(() => repo.updateBook(book.id, updateInput), '书籍已更新');
        if (updated) navigate(`/shelf/${book.id}`);
      } else {
        const created = await run(() => repo.createBook(createInput), '书籍已添加');
        if (created) navigate(`/shelf/${created.id}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title={isEdit ? '编辑书籍' : '添加书籍'}
        subtitle={isEdit ? '修改书籍信息与阅读状态' : '新书默认当前页 0，状态为未开始'}
        backTo={isEdit && book ? `/shelf/${book.id}` : '/shelf'}
      />
      <BookForm
        initial={book}
        submitLabel={isEdit ? '保存修改' : '添加书籍'}
        submitting={submitting}
        onSubmit={(values) => void handleSubmit(values)}
        onCancel={() => navigate(isEdit && book ? `/shelf/${book.id}` : '/shelf')}
      />
    </div>
  );
}
