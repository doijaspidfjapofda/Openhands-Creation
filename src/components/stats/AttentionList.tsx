import { Link, useLocation } from 'react-router-dom';
import type { AttentionItem, AttentionType } from '../../domain/attention';

const ICONS: Record<AttentionType, string> = {
  teacher_unpurchased: '📌',
  purchased_not_started: '⏳',
  stagnant: '🐢',
  plan_behind: '🗓',
};

function toneClass(type: AttentionType): string {
  if (type === 'purchased_not_started') return 'attention-item--info';
  return '';
}

export function AttentionList({ items, readonly = false }: { items: AttentionItem[]; readonly?: boolean }) {
  const location = useLocation();
  const from = `${location.pathname}${location.search}`;

  if (items.length === 0) {
    return <div className="inline-note">目前没有需要特别关注的书。</div>;
  }

  return (
    <div className="attention-list">
      {items.map((item) => (
        <Link
          key={item.id}
          to={readonly ? `/shelf/${item.bookId}?readonly=1` : `/shelf/${item.bookId}`}
          state={{ from, readonly }}
          className={['attention-item', toneClass(item.type)].filter(Boolean).join(' ')}
        >
          <span className="attention-item__icon" aria-hidden="true">
            {ICONS[item.type]}
          </span>
          <div>
            <div className="attention-item__title">{item.title}</div>
            <div className="attention-item__message">{item.message}</div>
          </div>
        </Link>
      ))}
    </div>
  );
}
