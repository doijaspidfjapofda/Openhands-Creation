import type { Book } from '../../domain/types';

export function BookCover({ book, size = 'md' }: { book: Book; size?: 'md' | 'lg' }) {
  const color = book.cover?.color ?? '#DDEDE3';
  const emoji = book.cover?.emoji;
  const lightText = color === '#4F8069' || color === '#293A32';
  return (
    <div
      className={['book-cover', size === 'lg' ? 'book-cover--lg' : ''].filter(Boolean).join(' ')}
      style={{ background: color, color: lightText ? '#FFFFFF' : 'var(--ink)' }}
      aria-hidden="true"
    >
      {emoji || book.title.slice(0, 1)}
    </div>
  );
}
