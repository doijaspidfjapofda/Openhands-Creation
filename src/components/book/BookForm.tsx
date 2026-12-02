import { useState } from 'react';
import {
  BOOK_SOURCES,
  COVER_COLORS,
  COVER_EMOJIS,
  PURCHASE_STATUSES,
  READING_REQUIREMENTS,
  READING_STATUSES,
} from '../../domain/constants';
import type {
  Book,
  BookSource,
  PurchaseStatus,
  ReadingRequirement,
  ReadingStatus,
} from '../../domain/types';
import { Button } from '../ui/primitives';
import { Field, Select, TextArea, TextInput } from '../ui/form';

export interface BookFormValues {
  title: string;
  author: string;
  publisher: string;
  isbn: string;
  totalPages: string;
  grade: string;
  term: string;
  source: BookSource;
  requirement: ReadingRequirement;
  recommendedAt: string;
  plannedFinishAt: string;
  purchaseStatus: PurchaseStatus;
  readingStatus: ReadingStatus;
  notes: string;
  coverEmoji: string;
  coverColor: string;
}

export function BookForm({
  initial,
  submitLabel,
  submitting,
  onSubmit,
  onCancel,
}: {
  initial?: Book;
  submitLabel: string;
  submitting: boolean;
  onSubmit: (values: BookFormValues) => void;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<BookFormValues>(() => ({
    title: initial?.title ?? '',
    author: initial?.author ?? '',
    publisher: initial?.publisher ?? '',
    isbn: initial?.isbn ?? '',
    totalPages: initial ? String(initial.totalPages) : '',
    grade: initial?.grade ?? '初一',
    term: initial?.term ?? '上学期',
    source: initial?.source ?? 'other',
    requirement: initial?.requirement ?? 'optional',
    recommendedAt: initial?.recommendedAt ?? '',
    plannedFinishAt: initial?.plannedFinishAt ?? '',
    purchaseStatus: initial?.purchaseStatus ?? 'not_bought',
    readingStatus: initial?.readingStatus ?? 'not_started',
    notes: initial?.notes ?? '',
    coverEmoji: initial?.cover?.emoji ?? COVER_EMOJIS[0],
    coverColor: initial?.cover?.color ?? COVER_COLORS[0],
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = <K extends keyof BookFormValues>(key: K, value: BookFormValues[K]) => {
    setValues((previous) => ({ ...previous, [key]: value }));
  };

  const statusOptions = initial
    ? READING_STATUSES
    : READING_STATUSES.filter(
        (item) => item.value === 'not_started' || item.value === 'shelved',
      );

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!values.title.trim()) next.title = '请填写书名';
    const totalPages = Number(values.totalPages);
    if (!Number.isInteger(totalPages) || totalPages <= 0) {
      next.totalPages = '总页数必须为正整数';
    } else if (initial && totalPages < initial.currentPage) {
      next.totalPages = `不能小于当前页（第 ${initial.currentPage} 页），请先更正或删除超额记录`;
    }
    if (values.readingStatus === 'finished') {
      const total = Number.isInteger(totalPages) ? totalPages : initial?.totalPages ?? 0;
      if (!initial || initial.currentPage < total) {
        next.readingStatus = '当前页尚未达到总页数，不能设为已读完';
      }
    }
    if (values.readingStatus === 'not_started' && initial && initial.currentPage > 0) {
      next.readingStatus = '当前页不为 0，不能设为未开始';
    }
    if (
      values.recommendedAt &&
      values.plannedFinishAt &&
      values.plannedFinishAt < values.recommendedAt
    ) {
      next.plannedFinishAt = '计划完成日期不能早于推荐日期';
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
          请检查表单中的必填项和日期范围。
        </div>
      ) : null}

      <div className="form-grid form-grid--2">
        <Field label="书名" htmlFor="book-title" required error={errors.title} className="form-grid__full">
          <TextInput
            id="book-title"
            value={values.title}
            error={Boolean(errors.title)}
            placeholder="例如：西游记"
            onChange={(event) => set('title', event.target.value)}
          />
        </Field>

        <Field label="作者" htmlFor="book-author">
          <TextInput
            id="book-author"
            value={values.author}
            placeholder="例如：吴承恩"
            onChange={(event) => set('author', event.target.value)}
          />
        </Field>

        <Field
          label="总页数"
          htmlFor="book-total-pages"
          required
          error={errors.totalPages}
          hint="必须为正整数"
        >
          <TextInput
            id="book-total-pages"
            type="number"
            inputMode="numeric"
            min={1}
            value={values.totalPages}
            error={Boolean(errors.totalPages)}
            placeholder="例如：800"
            onChange={(event) => set('totalPages', event.target.value)}
          />
        </Field>

        <Field label="出版社" htmlFor="book-publisher">
          <TextInput
            id="book-publisher"
            value={values.publisher}
            onChange={(event) => set('publisher', event.target.value)}
          />
        </Field>

        <Field label="ISBN" htmlFor="book-isbn">
          <TextInput
            id="book-isbn"
            value={values.isbn}
            onChange={(event) => set('isbn', event.target.value)}
          />
        </Field>

        <Field label="年级" htmlFor="book-grade">
          <TextInput
            id="book-grade"
            value={values.grade}
            onChange={(event) => set('grade', event.target.value)}
          />
        </Field>

        <Field label="学期" htmlFor="book-term">
          <TextInput
            id="book-term"
            value={values.term}
            onChange={(event) => set('term', event.target.value)}
          />
        </Field>

        <Field label="推荐来源" htmlFor="book-source">
          <Select
            id="book-source"
            value={values.source}
            onChange={(event) => set('source', event.target.value as BookSource)}
          >
            {BOOK_SOURCES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="阅读要求" htmlFor="book-requirement">
          <Select
            id="book-requirement"
            value={values.requirement}
            onChange={(event) => set('requirement', event.target.value as ReadingRequirement)}
          >
            {READING_REQUIREMENTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="推荐日期" htmlFor="book-recommended-at">
          <TextInput
            id="book-recommended-at"
            type="date"
            value={values.recommendedAt}
            onChange={(event) => set('recommendedAt', event.target.value)}
          />
        </Field>

        <Field label="计划完成日期" htmlFor="book-planned-finish" error={errors.plannedFinishAt}>
          <TextInput
            id="book-planned-finish"
            type="date"
            value={values.plannedFinishAt}
            error={Boolean(errors.plannedFinishAt)}
            onChange={(event) => set('plannedFinishAt', event.target.value)}
          />
        </Field>

        <Field label="购书状态" htmlFor="book-purchase">
          <Select
            id="book-purchase"
            value={values.purchaseStatus}
            onChange={(event) => set('purchaseStatus', event.target.value as PurchaseStatus)}
          >
            {PURCHASE_STATUSES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="阅读状态"
          htmlFor="book-reading-status"
          error={errors.readingStatus}
          hint={initial ? undefined : '新书默认从未开始或暂时搁置开始'}
        >
          <Select
            id="book-reading-status"
            value={values.readingStatus}
            error={Boolean(errors.readingStatus)}
            onChange={(event) => set('readingStatus', event.target.value as ReadingStatus)}
          >
            {statusOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="封面" hint="仅使用固定薄荷绿色板，不使用渐变" className="form-grid__full">
          <div className="row row--wrap" role="group" aria-label="选择封面颜色">
            {COVER_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`选择封面颜色 ${color}`}
                aria-pressed={values.coverColor === color}
                onClick={() => set('coverColor', color)}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 8,
                  background: color,
                  border:
                    values.coverColor === color
                      ? '2px solid var(--ink)'
                      : '1px solid var(--border)',
                }}
              />
            ))}
            <span style={{ width: 8 }} />
            {COVER_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-label={`选择封面图标 ${emoji}`}
                aria-pressed={values.coverEmoji === emoji}
                onClick={() => set('coverEmoji', emoji)}
                className={['chip', values.coverEmoji === emoji ? 'chip--active' : '']
                  .filter(Boolean)
                  .join(' ')}
                style={{ minWidth: 40, padding: 0 }}
              >
                {emoji}
              </button>
            ))}
          </div>
        </Field>

        <Field label="备注" htmlFor="book-notes" className="form-grid__full">
          <TextArea
            id="book-notes"
            value={values.notes}
            placeholder="例如：老师指定必读，配合名著阅读课。"
            onChange={(event) => set('notes', event.target.value)}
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
