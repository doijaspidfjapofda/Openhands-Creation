import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeBook } from '../../test/fixtures';
import { BookForm } from './BookForm';

describe('BookForm', () => {
  it('requires a title and a positive page count', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <BookForm submitLabel="添加书籍" submitting={false} onSubmit={onSubmit} onCancel={vi.fn()} />,
    );

    await user.click(screen.getByRole('button', { name: '添加书籍' }));
    expect(screen.getByText('请填写书名')).toBeInTheDocument();
    expect(screen.getByText('总页数必须为正整数')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits valid values', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <BookForm submitLabel="添加书籍" submitting={false} onSubmit={onSubmit} onCancel={vi.fn()} />,
    );

    await user.type(screen.getByLabelText(/书名/), '测试书');
    await user.type(screen.getByLabelText(/总页数/), '100');
    await user.click(screen.getByRole('button', { name: '添加书籍' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ title: '测试书', totalPages: '100' }),
    );
  });

  it('prevents reducing the total below the current page when editing', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <BookForm
        initial={makeBook({ title: '旧书', totalPages: 100, currentPage: 50 })}
        submitLabel="保存修改"
        submitting={false}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    const total = screen.getByLabelText(/总页数/);
    await user.clear(total);
    await user.type(total, '40');
    await user.click(screen.getByRole('button', { name: '保存修改' }));

    expect(screen.getByText(/不能小于当前页/)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
