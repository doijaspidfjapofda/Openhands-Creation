import { useState } from 'react';
import { NOTE_TYPES } from '../../domain/constants';
import type { Book, NoteType, ReadingNote } from '../../domain/types';
import { Button } from '../ui/primitives';
import { Field, Select, TextArea, TextInput } from '../ui/form';

export interface NoteFormValues {
  bookId: string;
  type: NoteType;
  title: string;
  chapter: string;
  page: string;
  quote: string;
  content: string;
  tags: string;
}

export function NoteForm({
  books,
  initial,
  defaultBookId,
  submitLabel,
  submitting,
  onSubmit,
  onCancel,
}: {
  books: Book[];
  initial?: ReadingNote;
  defaultBookId?: string;
  submitLabel: string;
  submitting: boolean;
  onSubmit: (values: NoteFormValues) => void;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<NoteFormValues>(() => ({
    bookId: initial?.bookId ?? defaultBookId ?? books[0]?.id ?? '',
    type: initial?.type ?? 'quote',
    title: initial?.title ?? '',
    chapter: initial?.chapter ?? '',
    page: initial?.page ? String(initial.page) : '',
    quote: initial?.quote ?? '',
    content: initial?.content ?? '',
    tags: initial?.tags?.join('，') ?? '',
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = <K extends keyof NoteFormValues>(key: K, value: NoteFormValues[K]) => {
    setValues((previous) => ({ ...previous, [key]: value }));
  };

  const selectedBook = books.find((book) => book.id === values.bookId);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!values.bookId) next.bookId = '请选择关联书籍';
    if (!values.type) next.type = '请选择笔记类型';
    if (!values.content.trim()) next.content = '请填写个人理解/感悟';
    if (values.page.trim()) {
      const page = Number(values.page);
      if (!Number.isInteger(page) || page <= 0) {
        next.page = '页码必须为正整数';
      } else if (selectedBook && page > selectedBook.totalPages) {
        next.page = `页码不能超过总页数（共 ${selectedBook.totalPages} 页）`;
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  return (
    <form
      className="form-page"
      onSubmit={(event) => {
        event.preventDefault();
        if (!validate()) return;
        onSubmit(values);
      }}
    >
      {Object.keys(errors).length > 0 ? (
        <div className="danger-note" role="alert">
          请检查表单中的必填项。
        </div>
      ) : null}

      <div className="form-grid form-grid--2">
        <Field label="关联书籍" htmlFor="note-book" required error={errors.bookId}>
          <Select
            id="note-book"
            value={values.bookId}
            error={Boolean(errors.bookId)}
            onChange={(event) => set('bookId', event.target.value)}
          >
            <option value="">请选择书籍</option>
            {books.map((book) => (
              <option key={book.id} value={book.id}>
                {book.title}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="笔记类型" htmlFor="note-type" required error={errors.type}>
          <Select
            id="note-type"
            value={values.type}
            error={Boolean(errors.type)}
            onChange={(event) => set('type', event.target.value as NoteType)}
          >
            {NOTE_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="标题" htmlFor="note-title" className="form-grid__full">
          <TextInput
            id="note-title"
            value={values.title}
            placeholder="例如：藤野先生的背影"
            onChange={(event) => set('title', event.target.value)}
          />
        </Field>

        <Field label="章节" htmlFor="note-chapter">
          <TextInput
            id="note-chapter"
            value={values.chapter}
            onChange={(event) => set('chapter', event.target.value)}
          />
        </Field>

        <Field label="页码" htmlFor="note-page" error={errors.page}>
          <TextInput
            id="note-page"
            type="number"
            inputMode="numeric"
            min={1}
            value={values.page}
            error={Boolean(errors.page)}
            placeholder="选填"
            onChange={(event) => set('page', event.target.value)}
          />
        </Field>

        <Field
          label="原文摘录"
          htmlFor="note-quote"
          hint="摘录与个人理解分开保存"
          className="form-grid__full"
        >
          <TextArea
            id="note-quote"
            value={values.quote}
            placeholder="选填，摘抄原文"
            onChange={(event) => set('quote', event.target.value)}
          />
        </Field>

        <Field
          label="个人理解 / 感悟"
          htmlFor="note-content"
          required
          error={errors.content}
          className="form-grid__full"
        >
          <TextArea
            id="note-content"
            value={values.content}
            error={Boolean(errors.content)}
            placeholder="写下你的理解、疑问或感受"
            onChange={(event) => set('content', event.target.value)}
          />
        </Field>

        <Field label="标签" htmlFor="note-tags" hint="用逗号分隔，例如：人物，成长" className="form-grid__full">
          <TextInput
            id="note-tags"
            value={values.tags}
            placeholder="选填"
            onChange={(event) => set('tags', event.target.value)}
          />
        </Field>
      </div>

      <div className="form-footer">
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          取消
        </Button>
        <Button variant="primary" type="submit" disabled={submitting}>
          {submitting ? '保存中…' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
