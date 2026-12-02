import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { computeAttention } from '../domain/attention';
import { isDemoData } from '../domain/backup';
import { monthActivitySummary } from '../domain/calendar';
import { formatDateCN, formatWeekdayCN, parseISODate, todayISO } from '../domain/date';
import {
  computeContinueReading,
  computeLast7Days,
  computeOverview,
  computeRecentNormalSessions,
} from '../domain/stats';
import { useApp } from '../state/useAppData';
import { BookCover } from '../components/book/BookCover';
import { NoteCard } from '../components/note/NoteCard';
import { AttentionList } from '../components/stats/AttentionList';
import { SessionList } from '../components/reading/SessionList';
import { ConfirmDialog } from '../components/ui/overlay';
import { CalendarIcon, SettingsIcon } from '../components/ui/icons';
import {
  Button,
  DemoBanner,
  EmptyState,
  MiniBarChart,
  PageHeader,
  ProgressBar,
  SectionTitle,
  StatCard,
} from '../components/ui/primitives';

export function HomePage() {
  const { data, repo, run } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [confirmLoadDemo, setConfirmLoadDemo] = useState(false);
  const [confirmClearDemo, setConfirmClearDemo] = useState(false);
  const from = `${location.pathname}${location.search}`;
  const homeState = { from: '/' };

  const today = todayISO();
  const now = parseISODate(today);
  const overview = computeOverview(data);
  const monthSummary = monthActivitySummary(data, now.getFullYear(), now.getMonth());
  const continueBooks = computeContinueReading(data).slice(0, 3);
  const recent = computeRecentNormalSessions(data, 5);
  const attention = computeAttention(data).slice(0, 3);
  const last7 = computeLast7Days(data).map((day) => ({
    label: formatWeekdayCN(day.date).replace('周', ''),
    value: day.pages,
    href: `/reading?date=${day.date}`,
    state: homeState,
    ariaLabel: `${formatDateCN(day.date)}，阅读 ${day.pages} 页，查看当天记录`,
  }));
  const recentNotes = [...data.notes]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 3);
  const booksMap = useMemo(() => new Map(data.books.map((book) => [book.id, book])), [data.books]);
  const hasBooks = data.books.length > 0;
  const demo = isDemoData(data);

  const loadDemo = async () => {
    const result = await run(() => repo.loadDemoData(), '已加载演示数据');
    if (result !== null) setConfirmLoadDemo(false);
  };

  const clearDemo = async () => {
    const result = await run(() => repo.clearDemoData(), '已清除演示数据');
    if (result !== null) setConfirmClearDemo(false);
  };

  return (
    <div className="page">
      <PageHeader
        title={`${data.settings.studentName}，${data.settings.grade}`}
        subtitle={`${formatDateCN(today)} ${formatWeekdayCN(today)} · 把每一次阅读留成记录`}
        actions={
          <Link to="/settings" className="btn btn--ghost btn--icon" aria-label="设置与数据">
            <SettingsIcon />
          </Link>
        }
      />

      {demo ? <DemoBanner onClear={() => setConfirmClearDemo(true)} /> : null}

      {!hasBooks ? (
        <EmptyState
          icon="📚"
          title="还没有书籍"
          description="可以先加载一份演示数据体验完整流程，或从添加第一本书开始。"
          actions={
            <>
              <Button variant="primary" onClick={() => setConfirmLoadDemo(true)}>
                加载示例数据
              </Button>
              <Link to="/shelf/new" className="btn btn--secondary">
                添加第一本书
              </Link>
            </>
          }
        />
      ) : (
        <>
          <section className="hero-card" aria-label="本月阅读概览">
            <div className="hero-card__eyebrow">本月阅读</div>
            <div className="hero-card__title">
              <Link to="/reading?range=month" state={homeState} className="hero-card__link">
                {monthSummary.readingDays} 天 · {monthSummary.pages} 页
              </Link>
            </div>
            <div className="hero-card__meta">
              <Link to="/reading?range=all" state={homeState} className="hero-card__link">
                累计 {overview.totalPagesRead} 页
              </Link>
              <span>·</span>
              <Link to="/notes" state={homeState} className="hero-card__link">
                {overview.notesCount} 条笔记
              </Link>
              <span>·</span>
              <Link
                to={
                  overview.lastReadingDate
                    ? `/reading?date=${overview.lastReadingDate}`
                    : '/reading?range=all'
                }
                state={homeState}
                className="hero-card__link"
              >
                最近阅读{' '}
                {overview.lastReadingDate ? formatDateCN(overview.lastReadingDate) : '暂无'}
              </Link>
            </div>
            <div className="row row--wrap">
              <Link to="/calendar" className="btn btn--primary btn--sm">
                <CalendarIcon size={16} />
                查看阅读日历
              </Link>
              <Link to="/reading?range=month" state={homeState} className="btn btn--secondary btn--sm">
                查看本月记录
              </Link>
              <Link to="/plan" className="btn btn--secondary btn--sm">
                阅读计划
              </Link>
            </div>
          </section>

          <section aria-label="阅读统计">
            <div className="stat-grid">
              <StatCard
                value={overview.totalBooks}
                label="推荐书目"
                hint="全部书单"
                to="/shelf"
                state={homeState}
                ariaLabel={`查看推荐书目，共 ${overview.totalBooks} 本`}
              />
              <StatCard
                value={overview.purchased}
                label="已购"
                to="/shelf?purchase=owned"
                state={homeState}
                ariaLabel={`查看已购书籍，共 ${overview.purchased} 本`}
              />
              <StatCard
                value={overview.notPurchased}
                label="未购"
                to="/shelf?purchase=not_bought"
                state={homeState}
                ariaLabel={`查看未购书籍，共 ${overview.notPurchased} 本`}
              />
              <StatCard
                value={overview.finished}
                label="已读完"
                to="/shelf?reading=finished"
                state={homeState}
                ariaLabel={`查看已读完书籍，共 ${overview.finished} 本`}
              />
              <StatCard
                value={overview.reading}
                label="在读"
                to="/shelf?reading=reading"
                state={homeState}
                ariaLabel={`查看在读书籍，共 ${overview.reading} 本`}
              />
              <StatCard
                value={overview.notStarted}
                label="未开始"
                to="/shelf?reading=not_started"
                state={homeState}
                ariaLabel={`查看未开始书籍，共 ${overview.notStarted} 本`}
              />
              <StatCard
                value={overview.totalPagesRead}
                label="累计阅读页数"
                tone="mint"
                to="/reading?range=all"
                state={homeState}
                ariaLabel={`查看累计阅读页数，共 ${overview.totalPagesRead} 页`}
              />
              <StatCard
                value={overview.notesCount}
                label="笔记数"
                tone="mint"
                to="/notes"
                state={homeState}
                ariaLabel={`查看全部读书笔记，共 ${overview.notesCount} 条`}
              />
            </div>
          </section>

          <section>
            <SectionTitle
              title="继续阅读"
              hint={continueBooks.length > 0 ? `共 ${continueBooks.length} 本在读` : undefined}
              action={
                <Link to="/shelf" className="small muted">
                  全部书架
                </Link>
              }
            />
            {continueBooks.length === 0 ? (
              <div className="inline-note">暂时没有正在阅读的书。</div>
            ) : (
              <div className="stack">
                {continueBooks.map((book) => {
                  const percent = Math.min(
                    100,
                    (book.currentPage / Math.max(1, book.totalPages)) * 100,
                  );
                  const openDetail = () =>
                    navigate(`/shelf/${book.id}`, { state: { from } });
                  return (
                    <article
                      className="card card--link"
                      key={book.id}
                      role="link"
                      tabIndex={0}
                      aria-label={`查看《${book.title}》详情`}
                      onClick={openDetail}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          openDetail();
                        }
                      }}
                    >
                      <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
                        <BookCover book={book} />
                        <div style={{ flex: 1, minWidth: 0 }} className="stack">
                          <div className="row row--between" style={{ gap: 8 }}>
                            <span className="strong">{book.title}</span>
                            <span className="small muted">{Math.round(percent)}%</span>
                          </div>
                          <div className="small muted">
                            {book.currentPage}/{book.totalPages} 页 · {book.author || '作者未填写'}
                          </div>
                          <ProgressBar value={percent} />
                          <div className="row row--between" style={{ marginTop: 2 }}>
                            <span className="caption muted">继续记录今天的阅读</span>
                            <Link
                              to={`/shelf/${book.id}/progress`}
                              state={{ from }}
                              className="btn btn--primary btn--sm"
                              onClick={(event) => event.stopPropagation()}
                            >
                              更新进度
                            </Link>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section>
            <SectionTitle
              title="最近阅读"
              action={
                <span className="row" style={{ gap: 10 }}>
                  <Link to="/reading?range=all" state={homeState} className="small muted">
                    全部记录
                  </Link>
                  <Link to="/calendar" className="small muted">
                    阅读日历
                  </Link>
                </span>
              }
            />
            <SessionList
              sessions={recent.map((item) => item.session)}
              books={booksMap}
              showBook
            />
          </section>

          <section>
            <SectionTitle
              title="最近笔记"
              action={
                <Link to="/notes" state={homeState} className="small muted">
                  全部笔记
                </Link>
              }
            />
            {recentNotes.length === 0 ? (
              <div className="inline-note">还没有读书笔记。</div>
            ) : (
              <div className="stack">
                {recentNotes.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    book={booksMap.get(note.bookId)}
                  />
                ))}
              </div>
            )}
          </section>

          <section>
            <SectionTitle title="阅读日历摘要" hint="打开应用不会自动打卡" />
            <div className="card">
              <div className="row row--between" style={{ marginBottom: 8 }}>
                <span className="small muted">最近 7 天阅读页数</span>
                <Link to="/calendar" className="small muted">
                  查看月历
                </Link>
              </div>
              <MiniBarChart data={last7} label="最近 7 天阅读页数，点击某天查看记录" />
            </div>
          </section>

          <section>
            <SectionTitle
              title="需要关注"
              action={
                <Link to="/parent" className="small muted">
                  家长视图
                </Link>
              }
            />
            <AttentionList items={attention} />
          </section>
        </>
      )}

      <ConfirmDialog
        open={confirmLoadDemo}
        title="加载示例数据？"
        message="将用 8 本示例书、阅读记录、笔记和计划替换当前数据。示例数据会显示“演示”标识，可随时在设置中清除。"
        confirmLabel="加载示例数据"
        onCancel={() => setConfirmLoadDemo(false)}
        onConfirm={() => void loadDemo()}
      />

      <ConfirmDialog
        open={confirmClearDemo}
        title="清除演示数据？"
        message="将删除所有标记为演示的书籍、阅读记录、笔记和计划，不影响你自己添加的真实数据。"
        confirmLabel="清除演示数据"
        danger
        onCancel={() => setConfirmClearDemo(false)}
        onConfirm={() => void clearDemo()}
      />
    </div>
  );
}
