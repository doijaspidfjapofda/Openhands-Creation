import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { DEMO_BANNER_TEXT } from '../../domain/constants';
import { ArrowLeftIcon } from './icons';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
  block?: boolean;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  block = false,
  className = '',
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[
        'btn',
        `btn--${variant}`,
        size === 'sm' ? 'btn--sm' : '',
        block ? 'btn--block' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    />
  );
}

export type BadgeTone = 'mint' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export function Badge({
  tone = 'neutral',
  children,
  className = '',
  to,
  state,
  ariaLabel,
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
  to?: string;
  state?: unknown;
  ariaLabel?: string;
}) {
  const classes = ['badge', `badge--${tone}`, to ? 'badge--link' : '', className]
    .filter(Boolean)
    .join(' ');
  if (to) {
    return (
      <Link to={to} state={state} className={classes} aria-label={ariaLabel}>
        {children}
      </Link>
    );
  }
  return <span className={classes}>{children}</span>;
}

export function Chip({
  active = false,
  children,
  className = '',
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type={type}
      className={['chip', active ? 'chip--active' : '', className].filter(Boolean).join(' ')}
      aria-pressed={active}
      {...rest}
    >
      {children}
    </button>
  );
}

export function ProgressBar({ value, className = '' }: { value: number; className?: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={['progress', className].filter(Boolean).join(' ')}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
    >
      <div className="progress__fill" style={{ width: `${clamped}%` }} />
    </div>
  );
}

export function EmptyState({
  icon = '📖',
  title,
  description,
  actions,
}: {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty__icon" aria-hidden="true">
        {icon}
      </div>
      <div className="empty__title">{title}</div>
      {description ? <div className="empty__desc">{description}</div> : null}
      {actions ? <div className="empty__actions">{actions}</div> : null}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  backTo,
  backState,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  backTo?: string;
  backState?: unknown;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div className="row" style={{ alignItems: 'flex-start', minWidth: 0 }}>
        {backTo ? (
          <Link to={backTo} state={backState} className="btn btn--ghost btn--icon" aria-label="返回">
            <ArrowLeftIcon />
          </Link>
        ) : null}
        <div className="page-header__main">
          <h1 className="page-title">{title}</h1>
          {subtitle ? <p className="page-subtitle">{subtitle}</p> : null}
        </div>
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </header>
  );
}

export function Tabs<T extends string>({
  items,
  active,
  onChange,
}: {
  items: ReadonlyArray<{ key: T; label: string }>;
  active: T;
  onChange: (key: T) => void;
}) {
  return (
    <div className="tabs" role="tablist">
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          role="tab"
          aria-selected={active === item.key}
          className={['tab', active === item.key ? 'tab--active' : ''].filter(Boolean).join(' ')}
          onClick={() => onChange(item.key)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function StatCard({
  value,
  label,
  hint,
  tone = 'default',
  to,
  state,
  ariaLabel,
}: {
  value: ReactNode;
  label: string;
  hint?: string;
  tone?: 'default' | 'mint';
  to?: string;
  state?: unknown;
  ariaLabel?: string;
}) {
  const classes = [
    'stat-card',
    tone === 'mint' ? 'stat-card--mint' : '',
    to ? 'stat-card--link' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const content = (
    <>
      <div className="stat-card__value">{value}</div>
      <div className="stat-card__label">{label}</div>
      {hint ? <div className="stat-card__hint">{hint}</div> : null}
    </>
  );

  if (to) {
    return (
      <Link to={to} state={state} className={classes} aria-label={ariaLabel}>
        {content}
      </Link>
    );
  }
  return <div className={classes}>{content}</div>;
}

export function MiniBarChart({
  data,
  label = '近期阅读页数',
}: {
  data: Array<{ label: string; value: number; href?: string; state?: unknown; ariaLabel?: string }>;
  label?: string;
}) {
  const max = Math.max(1, ...data.map((item) => item.value));
  return (
    <div className="mini-chart" role="group" aria-label={label}>
      {data.map((item, index) => {
        const content = (
          <>
            <div
              className="mini-chart__bar"
              style={{ height: `${Math.max(2, (item.value / max) * 100)}%` }}
              title={`${item.label}：${item.value} 页`}
            />
            <span className="mini-chart__label">{item.label}</span>
          </>
        );
        return item.href ? (
          <Link
            key={`${item.label}-${index}`}
            to={item.href}
            state={item.state}
            className="mini-chart__col mini-chart__col--link"
            aria-label={item.ariaLabel ?? `${item.label}，阅读 ${item.value} 页`}
          >
            {content}
          </Link>
        ) : (
          <div className="mini-chart__col" key={`${item.label}-${index}`}>
            {content}
          </div>
        );
      })}
    </div>
  );
}

export function SectionTitle({
  title,
  hint,
  action,
}: {
  title: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="section-title">
      <div className="row" style={{ gap: 8 }}>
        <h2>{title}</h2>
        {hint ? <span className="section-title__hint">{hint}</span> : null}
      </div>
      {action}
    </div>
  );
}

export function DemoBanner({ onClear }: { onClear?: () => void }) {
  return (
    <div className="demo-banner" role="status">
      <span className="demo-banner__tag">演示</span>
      <div style={{ flex: 1 }}>{DEMO_BANNER_TEXT}</div>
      {onClear ? (
        <Button size="sm" variant="secondary" onClick={onClear}>
          清除演示数据
        </Button>
      ) : null}
    </div>
  );
}

export function PillCount({ children }: { children: ReactNode }) {
  return <span className="pill-count">{children}</span>;
}
