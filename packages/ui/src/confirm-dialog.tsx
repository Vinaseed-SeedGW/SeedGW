'use client';

import { useState, useTransition, type ReactNode } from 'react';
import { cn } from './cn';
import { useToast } from './toast';
import { useModalDialog } from './use-modal-dialog';

type ConfirmResult =
  { ok: true; warnings?: Array<{ message: string }> } | { ok: false; message: string };

type ConfirmDialogProps = {
  title: string;
  confirmLabel: string;
  tone: 'primary' | 'danger';
  successMessage: string;
  onConfirm: () => Promise<ConfirmResult>;
  onClose: () => void;
  children: ReactNode;
};

const TONE_CLASS = {
  primary: 'tech-btn-primary',
  danger: 'bg-danger text-primary-foreground shadow-sm transition-opacity hover:opacity-90',
} as const;

export function ConfirmDialog({
  title,
  confirmLabel,
  tone,
  successMessage,
  onConfirm,
  onClose,
  children,
}: ConfirmDialogProps) {
  const { dialogRef, attachDialog } = useModalDialog();
  const { actions: toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleConfirm() {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await onConfirm();
      if (result.ok) {
        toast.show({ tone: 'success', message: successMessage });
        result.warnings?.forEach(({ message }) => toast.show({ tone: 'warning', message }));
        dialogRef.current?.close();
      } else {
        setErrorMessage(result.message);
      }
    });
  }

  return (
    <dialog
      ref={attachDialog}
      aria-label={title}
      onClose={onClose}
      className="tech-dialog-in m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-surface p-6 text-text shadow-2xl backdrop:bg-(--overlay) backdrop:backdrop-blur-xs"
    >
      <h2 className="tech-title-gradient text-lg font-bold">{title}</h2>
      <div className="mt-2.5 text-text-muted">{children}</div>
      {errorMessage ? (
        <p role="alert" className="mt-3 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
          {errorMessage}
        </p>
      ) : null}
      <div className="mt-6 flex justify-end gap-2.5">
        <button
          type="button"
          className="tech-btn-outline h-10 rounded-xl px-4 font-bold"
          onClick={() => dialogRef.current?.close()}
        >
          Huỷ
        </button>
        <button
          type="button"
          disabled={isPending}
          className={cn('h-10 rounded-xl px-5 font-bold disabled:opacity-70', TONE_CLASS[tone])}
          onClick={handleConfirm}
        >
          {isPending ? 'Đang xử lý...' : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
