import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeBook } from '../../test/fixtures';
import { ProgressForm } from './ProgressForm';

const baseBook = makeBook({
  currentPage: 50,
  totalPages: 100,
  readingStatus: 'reading',
});

function renderForm(overrides: Partial<Parameters<typeof ProgressForm>[0]> = {}) {
  const onSubmitNormal = vi.fn();
  const onSubmitCorrection = vi.fn();
  const onCancel = vi.fn();
  render(
    <ProgressForm
      book={baseBook}
      submitting={false}
      onSubmitNormal={onSubmitNormal}
      onSubmitCorrection={onSubmitCorrection}
      onCancel={onCancel}
      {...overrides}
    />,
  );
  return { onSubmitNormal, onSubmitCorrection, onCancel };
}

describe('ProgressForm', () => {
  it('previews pages and submits a normal session', async () => {
    const user = userEvent.setup();
    const { onSubmitNormal } = renderForm();

    await user.type(screen.getByLabelText(/当前结束页码/), '60');
    expect(screen.getByText('本次新增')).toBeInTheDocument();
    expect(screen.getByText('10 页')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '保存阅读记录' }));
    expect(onSubmitNormal).toHaveBeenCalledWith(
      expect.objectContaining({ endPage: 60 }),
    );
  });

  it('switches to correction mode when the page goes backwards', async () => {
    const user = userEvent.setup();
    const { onSubmitCorrection } = renderForm();

    await user.type(screen.getByLabelText(/当前结束页码/), '40');
    expect(screen.getByLabelText(/更正原因/)).toBeInTheDocument();

    const save = screen.getByRole('button', { name: '保存更正' });
    expect(save).toBeDisabled();

    await user.type(screen.getByLabelText(/更正原因/), '之前把页码记错了');
    expect(save).toBeEnabled();
    await user.click(save);

    expect(onSubmitCorrection).toHaveBeenCalledWith(
      expect.objectContaining({ endPage: 40, reason: '之前把页码记错了' }),
    );
  });

  it('blocks submission when the page is unchanged', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText(/当前结束页码/), '50');
    expect(screen.getByText(/页码未变化/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '保存阅读记录' })).toBeDisabled();
  });

  it('shows an error when the page exceeds the book total', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText(/当前结束页码/), '101');
    expect(screen.getByText(/不能超过总页数/)).toBeInTheDocument();
  });

  it('allows a correction but not normal reading for a finished book', async () => {
    const user = userEvent.setup();
    renderForm({
      book: makeBook({ currentPage: 100, totalPages: 100, readingStatus: 'finished' }),
    });

    expect(screen.getByText(/这本书已读完/)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/当前结束页码/), '90');
    expect(screen.getByRole('button', { name: '保存更正' })).toBeDisabled();
    await user.type(screen.getByLabelText(/更正原因/), '记错了');
    expect(screen.getByRole('button', { name: '保存更正' })).toBeEnabled();
  });
});
