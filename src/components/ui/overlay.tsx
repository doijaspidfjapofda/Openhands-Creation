import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../state/useAppData';
import type { ToastState } from '../../state/AppProvider';
import { Button } from './primitives';
import { AlertIcon, CheckIcon, CloseIcon, InfoIcon } from './icons';

export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="sheet" role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : '弹窗'}>
        <div className="sheet__header">
          <div>
            <h2 className="sheet__title">{title}</h2>
            {subtitle ? <p className="sheet__subtitle">{subtitle}</p> : null}
          </div>
          <button type="button" className="btn btn--ghost btn--icon" aria-label="关闭" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <div className="sheet__body">{children}</div>
        {footer ? <div className="sheet__footer">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = '确认',
  cancelLabel = '取消',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Sheet
      open={open}
      onClose={() => {
        if (!loading) onCancel();
      }}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} disabled={loading}>
            {loading ? '处理中…' : confirmLabel}
          </Button>
        </>
      }
    >
      <div style={{ fontSize: 14, lineHeight: 1.7 }}>{message}</div>
    </Sheet>
  );
}

export function Toast({ toast, onClose }: { toast: ToastState; onClose: () => void }) {
  const icon =
    toast.type === 'success' ? <CheckIcon /> : toast.type === 'error' ? <AlertIcon /> : <InfoIcon />;
  const color =
    toast.type === 'success'
      ? 'var(--success)'
      : toast.type === 'error'
        ? 'var(--danger)'
        : 'var(--info)';

  return createPortal(
    <div className={`toast toast--${toast.type}`} role="status" aria-live="polite">
      <span style={{ color, flexShrink: 0 }}>{icon}</span>
      <div style={{ flex: 1 }}>{toast.message}</div>
      <button type="button" className="toast__close" aria-label="关闭提示" onClick={onClose}>
        ×
      </button>
    </div>,
    document.body,
  );
}

export function ToastHost() {
  const { toast, dismissToast } = useApp();
  return toast ? <Toast toast={toast} onClose={dismissToast} /> : null;
}
