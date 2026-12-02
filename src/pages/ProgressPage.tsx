import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../state/useAppData';
import {
  ProgressForm,
  type CorrectionFormInput,
  type NormalSessionFormInput,
} from '../components/reading/ProgressForm';
import { ConfirmDialog } from '../components/ui/overlay';
import { EmptyState, PageHeader } from '../components/ui/primitives';

export function ProgressPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { data, repo, run } = useApp();
  const stateFrom = (location.state as { from?: string } | null)?.from;
  const from = stateFrom ?? (id ? `/shelf/${id}` : '/shelf');
  const returnTo = id ? `/shelf/${id}` : from;
  const detailState = { from: stateFrom && stateFrom !== returnTo ? stateFrom : '/shelf' };
  const [submitting, setSubmitting] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);

  const book = id ? data.books.find((item) => item.id === id) : undefined;

  if (!book) {
    return (
      <div className="page">
        <PageHeader title="更新阅读进度" backTo={from} backState={{ restoreScroll: true }} />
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

  const handleNormal = async (input: NormalSessionFormInput) => {
    setSubmitting(true);
    try {
      const session = await run(
        () => repo.addNormalSession({ bookId: book.id, ...input }),
        '阅读记录已保存',
      );
      if (!session) return;
      const updated = repo.getSnapshot().books.find((item) => item.id === book.id);
      if (updated && updated.currentPage >= updated.totalPages && updated.readingStatus !== 'finished') {
        setFinishOpen(true);
      } else {
        navigate(returnTo, { state: detailState });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCorrection = async (input: CorrectionFormInput) => {
    setSubmitting(true);
    try {
      const result = await run(
        () => repo.addCorrection({ bookId: book.id, ...input }),
        '页码更正已保存',
      );
      if (result) navigate(returnTo, { state: detailState });
    } finally {
      setSubmitting(false);
    }
  };

  const confirmFinish = async () => {
    setSubmitting(true);
    try {
      const result = await run(() => repo.confirmFinished(book.id), '已确认读完');
      if (result) {
        setFinishOpen(false);
        navigate(returnTo, { state: detailState });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="更新阅读进度"
        subtitle={`${book.title} · 第 ${book.currentPage}/${book.totalPages} 页`}
        backTo={from}
        backState={{ restoreScroll: true }}
      />

      <ProgressForm
        book={book}
        submitting={submitting}
        onSubmitNormal={(input) => void handleNormal(input)}
        onSubmitCorrection={(input) => void handleCorrection(input)}
        onCancel={() => navigate(from, { state: { restoreScroll: true } })}
      />

      <ConfirmDialog
        open={finishOpen}
        title="已经读到最后一页了"
        message="是否确认这本书已经读完？确认后会记录完成时间；取消则保留“正在阅读”状态，之后仍可再次确认。"
        confirmLabel="确认已读完"
        cancelLabel="稍后再确认"
        loading={submitting}
        onCancel={() => {
          setFinishOpen(false);
          navigate(returnTo, { state: detailState });
        }}
        onConfirm={() => void confirmFinish()}
      />
    </div>
  );
}
