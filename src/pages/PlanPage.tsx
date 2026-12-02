import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GOAL_PERIODS } from '../domain/constants';
import {
  diffDays,
  endOfMonth,
  endOfWeek,
  formatDateCN,
  startOfMonth,
  startOfWeek,
  todayISO,
} from '../domain/date';
import { computeGoalProgress } from '../domain/stats';
import type { GoalPeriod, ReadingGoal } from '../domain/types';
import { useApp } from '../state/useAppData';
import { ConfirmDialog, Sheet } from '../components/ui/overlay';
import { Button, EmptyState, PageHeader, ProgressBar, SectionTitle } from '../components/ui/primitives';
import { Field, Select, TextInput } from '../components/ui/form';

interface GoalFormState {
  periodType: GoalPeriod;
  targetPages: string;
  startDate: string;
  endDate: string;
  bookId: string;
}

export function PlanPage() {
  const today = todayISO();
  const { data, repo, run, notify } = useApp();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<ReadingGoal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ReadingGoal | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<GoalFormState>(() => ({
    periodType: 'week',
    targetPages: '120',
    startDate: startOfWeek(today),
    endDate: endOfWeek(today),
    bookId: '',
  }));

  const openCreate = () => {
    setEditing(null);
    setForm({
      periodType: 'week',
      targetPages: '120',
      startDate: startOfWeek(today),
      endDate: endOfWeek(today),
      bookId: '',
    });
    setSheetOpen(true);
  };

  const openEdit = (goal: ReadingGoal) => {
    setEditing(goal);
    setForm({
      periodType: goal.periodType,
      targetPages: String(goal.targetPages),
      startDate: goal.startDate,
      endDate: goal.endDate,
      bookId: goal.bookId ?? '',
    });
    setSheetOpen(true);
  };

  const changePeriod = (periodType: GoalPeriod) => {
    setForm((previous) => ({
      ...previous,
      periodType,
      startDate: periodType === 'week' ? startOfWeek(today) : startOfMonth(today),
      endDate: periodType === 'week' ? endOfWeek(today) : endOfMonth(today),
    }));
  };

  const save = async () => {
    const targetPages = Number(form.targetPages);
    if (!Number.isInteger(targetPages) || targetPages <= 0) {
      notify('目标页数必须为正整数', 'error');
      return;
    }
    if (form.startDate > form.endDate) {
      notify('开始日期不能晚于结束日期', 'error');
      return;
    }
    setBusy(true);
    try {
      if (editing) {
        const result = await run(
          () =>
            repo.updateGoal(editing.id, {
              periodType: form.periodType,
              targetPages,
              startDate: form.startDate,
              endDate: form.endDate,
              bookId: form.bookId || null,
            }),
          '阅读目标已更新',
        );
        if (result) setSheetOpen(false);
      } else {
        const result = await run(
          () =>
            repo.createGoal({
              periodType: form.periodType,
              targetPages,
              startDate: form.startDate,
              endDate: form.endDate,
              bookId: form.bookId || undefined,
            }),
          '阅读目标已创建',
        );
        if (result) setSheetOpen(false);
      }
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const result = await run(() => repo.deleteGoal(deleteTarget.id), '阅读目标已删除');
      if (result !== null) setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const goalCards = data.goals.map((goal) => ({
    goal,
    progress: computeGoalProgress(goal, data),
  }));
  const bookPlans = data.books.filter((book) => book.plannedFinishAt);

  return (
    <div className="page">
      <PageHeader
        title="阅读计划"
        subtitle="建议性计划，不强制每天打卡"
        backTo="/"
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            新建目标
          </Button>
        }
      />

      <section>
        <SectionTitle title="本周 / 本月目标" hint={`共 ${data.goals.length} 个`} />
        {goalCards.length === 0 ? (
          <EmptyState
            icon="🗓"
            title="还没有阅读目标"
            description="可以设置本周或本月目标页数，也可以给单本书设置计划完成日期。"
            actions={
              <Button variant="primary" onClick={openCreate}>
                设置目标
              </Button>
            }
          />
        ) : (
          <div className="stack">
            {goalCards.map(({ goal, progress }) => {
              const periodLabel =
                GOAL_PERIODS.find((item) => item.value === goal.periodType)?.label ?? '目标';
              const book = goal.bookId
                ? data.books.find((item) => item.id === goal.bookId)
                : undefined;
              return (
                <div className="card plan-card" key={goal.id}>
                  <div className="plan-card__head">
                    <div>
                      <span className="plan-card__title">{periodLabel}目标</span>
                      <div className="small muted">
                        {formatDateCN(goal.startDate)} – {formatDateCN(goal.endDate)}
                        {book ? ` · ${book.title}` : ' · 全部书籍'}
                      </div>
                    </div>
                    <div className="row" style={{ gap: 4 }}>
                      <Button variant="ghost" size="sm" onClick={() => openEdit(goal)}>
                        编辑
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(goal)}
                        style={{ color: 'var(--danger)' }}
                      >
                        删除
                      </Button>
                    </div>
                  </div>
                  <div className="row row--between">
                    <span className="small muted">
                      已完成 {progress.actualPages} / {goal.targetPages} 页
                    </span>
                    <span className="strong">{Math.round(progress.percent)}%</span>
                  </div>
                  <ProgressBar value={progress.percent} />
                  <div className="small muted">
                    {progress.remaining > 0 ? `还差 ${progress.remaining} 页` : '目标已完成'}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <SectionTitle title="单书计划" hint={`${bookPlans.length} 本`} />
        {bookPlans.length === 0 ? (
          <div className="inline-note">
            还没有单书计划。可以在书籍编辑页填写“计划完成日期”，这里会自动计算剩余天数与建议日均页数。
          </div>
        ) : (
          <div className="list">
            {bookPlans.map((book) => {
              const remainingDays = diffDays(today, book.plannedFinishAt!);
              const remainingPages = Math.max(0, book.totalPages - book.currentPage);
              const suggested = Math.ceil(remainingPages / Math.max(1, remainingDays));
              return (
                <Link key={book.id} to={`/shelf/${book.id}`} className="list-item">
                  <div className="list-item__main">
                    <div className="list-item__title">{book.title}</div>
                    <div className="list-item__meta">
                      计划 {formatDateCN(book.plannedFinishAt!)}
                      {remainingDays >= 0 ? ` · 还有 ${remainingDays} 天` : ' · 已过期'}
                    </div>
                    <div className="small muted">
                      剩余 {remainingPages} 页
                      {remainingPages > 0 ? ` · 建议每天约 ${suggested} 页` : ' · 已读完'}
                    </div>
                  </div>
                  <span className="small muted">查看</span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? '编辑阅读目标' : '新建阅读目标'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSheetOpen(false)} disabled={busy}>
              取消
            </Button>
            <Button variant="primary" onClick={() => void save()} disabled={busy}>
              {busy ? '保存中…' : '保存目标'}
            </Button>
          </>
        }
      >
        <div className="form-grid">
          <Field label="周期" htmlFor="goal-period">
            <Select
              id="goal-period"
              value={form.periodType}
              onChange={(event) => changePeriod(event.target.value as GoalPeriod)}
            >
              {GOAL_PERIODS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="目标页数" htmlFor="goal-target" required>
            <TextInput
              id="goal-target"
              type="number"
              inputMode="numeric"
              min={1}
              value={form.targetPages}
              onChange={(event) =>
                setForm((previous) => ({ ...previous, targetPages: event.target.value }))
              }
            />
          </Field>

          <Field label="开始日期" htmlFor="goal-start">
            <TextInput
              id="goal-start"
              type="date"
              value={form.startDate}
              onChange={(event) =>
                setForm((previous) => ({ ...previous, startDate: event.target.value }))
              }
            />
          </Field>

          <Field label="结束日期" htmlFor="goal-end">
            <TextInput
              id="goal-end"
              type="date"
              value={form.endDate}
              onChange={(event) =>
                setForm((previous) => ({ ...previous, endDate: event.target.value }))
              }
            />
          </Field>

          <Field label="关联书籍" htmlFor="goal-book" hint="不选则统计全部书籍">
            <Select
              id="goal-book"
              value={form.bookId}
              onChange={(event) =>
                setForm((previous) => ({ ...previous, bookId: event.target.value }))
              }
            >
              <option value="">全部书籍</option>
              {data.books.map((book) => (
                <option key={book.id} value={book.id}>
                  {book.title}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="删除这个阅读目标？"
        message="删除后不可恢复，历史阅读记录不会被删除。"
        confirmLabel="删除目标"
        danger
        loading={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
