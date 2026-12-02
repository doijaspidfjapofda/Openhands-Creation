import { useState } from 'react';
import { Link } from 'react-router-dom';
import { computeAttention } from '../domain/attention';
import { isDemoData } from '../domain/backup';
import {
  PURCHASE_LABELS,
  PURCHASE_STATUSES,
  PURCHASE_TONE,
  READING_STATUS_LABELS,
  READING_STATUSES,
  STATUS_TONE,
} from '../domain/constants';
import { formatDateCN, formatWeekdayCN } from '../domain/date';
import { computeLast7Days, computeParentStats } from '../domain/stats';
import { useApp } from '../state/useAppData';
import { AttentionList } from '../components/stats/AttentionList';
import { BookProgressList } from '../components/stats/BookProgressList';
import { ConfirmDialog } from '../components/ui/overlay';
import {
  Badge,
  DemoBanner,
  MiniBarChart,
  PageHeader,
  SectionTitle,
  StatCard,
} from '../components/ui/primitives';
import { SettingsIcon } from '../components/ui/icons';

export function ParentPage() {
  const { data, repo, run } = useApp();
  const [confirmClearDemo, setConfirmClearDemo] = useState(false);
  const stats = computeParentStats(data);
  const attention = computeAttention(data);
  const last7 = computeLast7Days(data).map((day) => ({
    label: formatWeekdayCN(day.date).replace('周', ''),
    value: day.pages,
    href: `/reading?date=${day.date}&readonly=1`,
    state: { from: '/parent' },
    ariaLabel: `${formatDateCN(day.date)}，阅读 ${day.pages} 页，查看当天记录`,
  }));
  const demo = isDemoData(data);
  const parentState = { from: '/parent' };
  const shelfLink = (query?: string) => `/shelf?${query ? `${query}&` : ''}readonly=1`;

  const clearDemo = async () => {
    const result = await run(() => repo.clearDemoData(), '已清除演示数据');
    if (result !== null) setConfirmClearDemo(false);
  };

  return (
    <div className="page">
      <PageHeader
        title="家长视图"
        subtitle="只读总览 · 数据来自同一份本地记录"
        actions={
          <Link to="/settings" className="btn btn--ghost btn--icon" aria-label="设置与数据">
            <SettingsIcon />
          </Link>
        }
      />

      {demo ? <DemoBanner onClear={() => setConfirmClearDemo(true)} /> : null}

      <div className="inline-note">
        当前为本地原型，数据仅存当前浏览器/设备，不支持跨设备同步。家长视图与学生视图只是界面切换，不是真实账号权限隔离。
      </div>

      <section>
        <SectionTitle title="阅读总览" hint="点击任意卡片查看明细" />
        <div className="stat-grid">
          <StatCard
            value={stats.totalBooks}
            label="推荐书目"
            hint="全部书单"
            to={shelfLink('')}
            state={parentState}
            ariaLabel={`查看推荐书目，共 ${stats.totalBooks} 本`}
          />
          <StatCard
            value={stats.purchased}
            label="已购"
            to={shelfLink('purchase=owned')}
            state={parentState}
            ariaLabel={`查看已购书籍，共 ${stats.purchased} 本`}
          />
          <StatCard
            value={stats.notPurchased}
            label="未购"
            to={shelfLink('purchase=not_bought')}
            state={parentState}
            ariaLabel={`查看未购书籍，共 ${stats.notPurchased} 本`}
          />
          <StatCard
            value={stats.finished}
            label="已读完"
            to={shelfLink('reading=finished')}
            state={parentState}
            ariaLabel={`查看已读完书籍，共 ${stats.finished} 本`}
          />
          <StatCard
            value={stats.reading}
            label="在读"
            to={shelfLink('reading=reading')}
            state={parentState}
            ariaLabel={`查看在读书籍，共 ${stats.reading} 本`}
          />
          <StatCard
            value={stats.notStarted}
            label="未开始"
            to={shelfLink('reading=not_started')}
            state={parentState}
            ariaLabel={`查看未开始书籍，共 ${stats.notStarted} 本`}
          />
          <StatCard
            value={stats.shelved}
            label="暂时搁置"
            to={shelfLink('reading=shelved')}
            state={parentState}
            ariaLabel={`查看暂时搁置书籍，共 ${stats.shelved} 本`}
          />
          <StatCard
            value={stats.totalPagesRead}
            label="累计阅读页数"
            tone="mint"
            to="/reading?range=all&readonly=1"
            state={parentState}
            ariaLabel={`查看累计阅读页数，共 ${stats.totalPagesRead} 页`}
          />
          <StatCard
            value={stats.weekPages}
            label="本周阅读页数"
            tone="mint"
            to="/reading?range=week&readonly=1"
            state={parentState}
            ariaLabel={`查看本周阅读记录，共 ${stats.weekPages} 页`}
          />
          <StatCard
            value={stats.monthPages}
            label="本月阅读页数"
            tone="mint"
            to="/reading?range=month&readonly=1"
            state={parentState}
            ariaLabel={`查看本月阅读记录，共 ${stats.monthPages} 页`}
          />
          <StatCard
            value={stats.notesCount}
            label="笔记数"
            tone="mint"
            to="/notes?readonly=1"
            state={parentState}
            ariaLabel={`查看全部读书笔记，共 ${stats.notesCount} 条`}
          />
          <StatCard
            value={stats.lastReadingDate ? formatDateCN(stats.lastReadingDate) : '—'}
            label="最近阅读日期"
            to={
              stats.lastReadingDate
                ? `/reading?date=${stats.lastReadingDate}&readonly=1`
                : '/reading?range=all&readonly=1'
            }
            state={parentState}
            ariaLabel={
              stats.lastReadingDate
                ? `查看 ${formatDateCN(stats.lastReadingDate)} 的阅读记录`
                : '查看阅读记录，暂无最近阅读'
            }
          />
        </div>
      </section>

      <section className="card">
        <SectionTitle title="购书状态明细" />
        <div className="row row--wrap">
          {PURCHASE_STATUSES.map((item) => (
            <Badge
              key={item.value}
              tone={PURCHASE_TONE[item.value]}
              to={shelfLink(`purchase=${item.value}`)}
              state={parentState}
              ariaLabel={`查看${item.label}书籍，共 ${stats.purchaseBreakdown[item.value]} 本`}
            >
              {item.label} {stats.purchaseBreakdown[item.value]}
            </Badge>
          ))}
        </div>
      </section>

      <section className="card">
        <SectionTitle title="阅读状态明细" />
        <div className="row row--wrap">
          {READING_STATUSES.map((item) => (
            <Badge
              key={item.value}
              tone={STATUS_TONE[item.value]}
              to={shelfLink(`reading=${item.value}`)}
              state={parentState}
              ariaLabel={`查看${READING_STATUS_LABELS[item.value]}书籍，共 ${
                stats[item.value === 'not_started' ? 'notStarted' : item.value]
              } 本`}
            >
              {READING_STATUS_LABELS[item.value]}{' '}
              {stats[item.value === 'not_started' ? 'notStarted' : item.value]}
            </Badge>
          ))}
        </div>
      </section>

      <section className="card">
        <SectionTitle title="最近 7 天阅读页数" />
        <MiniBarChart data={last7} label="最近 7 天阅读页数，点击某天查看记录" />
      </section>

      <section>
        <SectionTitle title="需要关注" hint={`${attention.length} 项`} />
        <AttentionList items={attention} readonly />
      </section>

      <section>
        <SectionTitle
          title="书目进度"
          action={
            <Link to="/plan" className="small muted">
              阅读计划
            </Link>
          }
        />
        <BookProgressList data={data} readonly />
      </section>

      <div className="row row--wrap">
        <Link to="/plan" className="btn btn--secondary btn--sm">
          查看阅读计划
        </Link>
        <Link to="/settings" className="btn btn--secondary btn--sm">
          设置与数据
        </Link>
      </div>

      <ConfirmDialog
        open={confirmClearDemo}
        title="清除演示数据？"
        message="将删除所有标记为演示的书籍、阅读记录、笔记和计划，不影响真实数据。"
        confirmLabel="清除演示数据"
        danger
        onCancel={() => setConfirmClearDemo(false)}
        onConfirm={() => void clearDemo()}
      />
    </div>
  );
}
