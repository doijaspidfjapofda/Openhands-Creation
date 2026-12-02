import { useState } from 'react';
import { todayISO } from '../../domain/date';
import type { Book } from '../../domain/types';
import { Button, ProgressBar } from '../ui/primitives';
import { Field, TextArea, TextInput } from '../ui/form';

export interface NormalSessionFormInput {
  endPage: number;
  date: string;
  durationMinutes?: number;
  chapter?: string;
  summary?: string;
}

export interface CorrectionFormInput {
  endPage: number;
  date: string;
  reason: string;
}

export function ProgressForm({
  book,
  submitting,
  onSubmitNormal,
  onSubmitCorrection,
  onCancel,
}: {
  book: Book;
  submitting: boolean;
  onSubmitNormal: (input: NormalSessionFormInput) => void;
  onSubmitCorrection: (input: CorrectionFormInput) => void;
  onCancel: () => void;
}) {
  const [endPage, setEndPage] = useState('');
  const [date, setDate] = useState(todayISO());
  const [duration, setDuration] = useState('');
  const [chapter, setChapter] = useState('');
  const [summary, setSummary] = useState('');
  const [reason, setReason] = useState('');
  const today = todayISO();

  const parsed = endPage.trim() === '' ? Number.NaN : Number(endPage);
  const isInteger = Number.isInteger(parsed);
  const isCorrection = isInteger && parsed < book.currentPage;
  const isSame = isInteger && parsed === book.currentPage;
  const isOver = isInteger && parsed > book.totalPages;
  const isNegative = isInteger && parsed < 0;
  const isFuture = date > today;
  const bookFinished = book.readingStatus === 'finished' && book.currentPage >= book.totalPages;

  const durationNumber = duration.trim() === '' ? undefined : Number(duration);
  const durationValid =
    durationNumber === undefined ||
    (Number.isInteger(durationNumber) && durationNumber >= 0 && durationNumber <= 1440);

  const newPages = isInteger && parsed > book.currentPage ? parsed - book.currentPage : 0;
  const afterRate =
    isInteger && parsed >= 0 && parsed <= book.totalPages
      ? Math.min(100, (parsed / book.totalPages) * 100)
      : 0;

  const correctionReasonValid = !isCorrection || reason.trim().length > 0;
  const canSubmit =
    isInteger &&
    !isSame &&
    !isOver &&
    !isNegative &&
    !isFuture &&
    durationValid &&
    correctionReasonValid &&
    (!bookFinished || isCorrection) &&
    !submitting;

  const submit = () => {
    if (!canSubmit) return;
    if (isCorrection) {
      onSubmitCorrection({ endPage: parsed, date, reason: reason.trim() });
    } else {
      onSubmitNormal({
        endPage: parsed,
        date,
        durationMinutes: durationNumber,
        chapter: chapter.trim() || undefined,
        summary: summary.trim() || undefined,
      });
    }
  };

  return (
    <form
      className="form-page"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="card card--mint">
        <div className="row row--between">
          <div>
            <div className="caption muted">当前进度</div>
            <div className="strong">
              第 {book.currentPage} 页 / 共 {book.totalPages} 页
            </div>
          </div>
          <div className="strong">{Math.round((book.currentPage / book.totalPages) * 100)}%</div>
        </div>
        <div style={{ marginTop: 8 }}>
          <ProgressBar value={(book.currentPage / book.totalPages) * 100} />
        </div>
      </div>

      {bookFinished ? (
        <div className="inline-note">
          这本书已读完，不能继续新增正常阅读记录。如需修正页码，可填写低于当前页的页码并说明原因。
        </div>
      ) : null}

      <div className="form-grid form-grid--2">
        <Field
          label="当前结束页码"
          htmlFor="progress-end-page"
          required
          error={
            isOver
              ? `不能超过总页数（共 ${book.totalPages} 页）`
              : isNegative
                ? '页码不能小于 0'
                : undefined
          }
          hint={isCorrection ? '低于当前页将进入更正流程' : '必须大于当前页且不超过总页数'}
        >
          <TextInput
            id="progress-end-page"
            type="number"
            inputMode="numeric"
            min={1}
            max={book.totalPages}
            value={endPage}
            error={isOver || isNegative}
            placeholder={`大于 ${book.currentPage}，最多 ${book.totalPages}`}
            onChange={(event) => setEndPage(event.target.value)}
          />
        </Field>

        <Field
          label="阅读日期"
          htmlFor="progress-date"
          required
          error={isFuture ? '阅读日期不能晚于今天' : undefined}
          hint="补录过去日期会保留实际日期"
        >
          <TextInput
            id="progress-date"
            type="date"
            max={today}
            value={date}
            error={isFuture}
            onChange={(event) => setDate(event.target.value)}
          />
        </Field>

        {isCorrection ? null : (
          <>
            <Field label="阅读时长（分钟）" htmlFor="progress-duration" error={!durationValid ? '需为 0–1440 的整数' : undefined}>
              <TextInput
                id="progress-duration"
                type="number"
                inputMode="numeric"
                min={0}
                max={1440}
                value={duration}
                error={!durationValid}
                placeholder="选填"
                onChange={(event) => setDuration(event.target.value)}
              />
            </Field>

            <Field label="章节" htmlFor="progress-chapter">
              <TextInput
                id="progress-chapter"
                value={chapter}
                placeholder="选填，例如：第三回"
                onChange={(event) => setChapter(event.target.value)}
              />
            </Field>

            <Field label="摘要" htmlFor="progress-summary" className="form-grid__full">
              <TextArea
                id="progress-summary"
                value={summary}
                placeholder="选填，简单记一句本次读到哪里、印象最深的内容"
                onChange={(event) => setSummary(event.target.value)}
              />
            </Field>
          </>
        )}

        {isCorrection ? (
          <Field
            label="更正原因"
            htmlFor="progress-reason"
            required
            error={!correctionReasonValid ? '请填写更正原因' : undefined}
            hint="更正不计新增阅读页数、不计入阅读日历"
            className="form-grid__full"
          >
            <TextArea
              id="progress-reason"
              value={reason}
              error={!correctionReasonValid}
              placeholder="例如：之前把页码记错了，实际只读到第 45 页"
              onChange={(event) => setReason(event.target.value)}
            />
          </Field>
        ) : null}
      </div>

      {isSame ? (
        <div className="inline-note">页码未变化，不生成阅读记录。</div>
      ) : isCorrection ? (
        <div className="inline-note">
          本次将保存为“页码更正”，新增阅读页数计为 0，不计入阅读天数与阅读日历。
        </div>
      ) : isInteger && !isOver && !isNegative ? (
        <div className="card card--flat">
          <div className="row row--between">
            <span className="muted">本次新增</span>
            <span className="strong">{newPages} 页</span>
          </div>
          <div className="row row--between">
            <span className="muted">更新后完成率</span>
            <span className="strong">{Math.round(afterRate)}%</span>
          </div>
          <div style={{ marginTop: 8 }}>
            <ProgressBar value={afterRate} />
          </div>
        </div>
      ) : null}

      <div className="form-footer">
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          取消
        </Button>
        <Button variant="primary" type="submit" disabled={!canSubmit}>
          {submitting ? '保存中…' : isCorrection ? '保存更正' : '保存阅读记录'}
        </Button>
      </div>
    </form>
  );
}
