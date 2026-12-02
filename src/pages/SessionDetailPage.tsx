import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import {
  formatDateWithWeekday,
  formatDateTimeCN,
  formatMinutes,
} from '../domain/date';
import { SESSION_TYPE_LABELS } from '../domain/constants';
import { useApp } from '../state/useAppData';
import { Badge, EmptyState, PageHeader } from '../components/ui/primitives';

export function SessionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { data } = useApp();
  const session = id ? data.sessions.find((item) => item.id === id) : undefined;
  const book = session ? data.books.find((item) => item.id === session.bookId) : undefined;
  const readonly =
    Boolean((location.state as { readonly?: boolean } | null)?.readonly) ||
    searchParams.get('readonly') === '1';
  const from =
    (location.state as { from?: string } | null)?.from ??
    (readonly ? '/reading?range=all&readonly=1' : '/reading');

  if (!session) {
    return (
      <div className="page">
        <PageHeader title="阅读记录详情" backTo={from} backState={{ restoreScroll: true }} />
        <EmptyState
          icon="🗓"
          title="阅读记录不存在"
          description="这条记录可能已经被删除。"
          actions={
            <Link to="/reading" className="btn btn--primary">
              返回阅读记录
            </Link>
          }
        />
      </div>
    );
  }

  const current = `${location.pathname}${location.search}`;

  return (
    <div className="page">
      <PageHeader
        title="阅读记录详情"
        subtitle={`${formatDateWithWeekday(session.date)}${readonly ? ' · 家长只读' : ''}`}
        backTo={from}
        backState={{ restoreScroll: true }}
        actions={
          book ? (
            <Link
              to={readonly ? `/shelf/${book.id}?readonly=1` : `/shelf/${book.id}`}
              state={{ from: current, readonly }}
              className="btn btn--secondary btn--sm"
            >
              查看书籍
            </Link>
          ) : undefined
        }
      />

      <section className="card">
        <div className="row row--wrap" style={{ marginBottom: 12 }}>
          <Badge tone={session.type === 'normal' ? 'success' : 'warning'}>
            {SESSION_TYPE_LABELS[session.type]}
          </Badge>
          {book ? (
            <Link
              to={readonly ? `/shelf/${book.id}?readonly=1` : `/shelf/${book.id}`}
              state={{ from: current, readonly }}
              className="strong"
            >
              {book.title}
            </Link>
          ) : (
            <span className="muted">关联书籍已删除</span>
          )}
        </div>

        <dl className="kv">
          <dt>日期</dt>
          <dd>{formatDateWithWeekday(session.date)}</dd>
          <dt>页码</dt>
          <dd>
            {session.startPage} → {session.endPage} 页
          </dd>
          <dt>本次新增</dt>
          <dd>{session.pagesRead} 页</dd>
          <dt>阅读时长</dt>
          <dd>{formatMinutes(session.durationMinutes ?? 0)}</dd>
          <dt>章节</dt>
          <dd>{session.chapter || '—'}</dd>
          <dt>摘要</dt>
          <dd>{session.summary || '—'}</dd>
          {session.type === 'correction' ? (
            <>
              <dt>更正原因</dt>
              <dd>{session.correctionReason || '—'}</dd>
              <dt>统计口径</dt>
              <dd>页码更正不计入阅读页数、阅读天数与阅读日历。</dd>
            </>
          ) : null}
          <dt>记录时间</dt>
          <dd>{formatDateTimeCN(session.createdAt)}</dd>
        </dl>
      </section>

      <div className="inline-note">
        阅读记录详情为只读视图。需要修改进度时，请回到书籍详情使用“更新进度”。
      </div>
    </div>
  );
}
