'use client';

import { X } from 'lucide-react';
import type { MouseEvent, ReactNode } from 'react';
import { useModalDialog } from './use-modal-dialog';

function closeParentDialog(event: MouseEvent<HTMLElement>) {
  event.currentTarget.closest('dialog')?.close();
}

type RootProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
};

// Dung dialog cua trinh duyet de co san khoa focus, phim Escape va nen mo.
function Root({ title, onClose, children }: RootProps) {
  const { attachDialog } = useModalDialog();

  return (
    <dialog
      ref={attachDialog}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="tech-sheet-in ml-auto h-dvh max-h-dvh w-full max-w-110 border-l border-border bg-surface text-text shadow-2xl backdrop:bg-(--overlay) backdrop:backdrop-blur-xs"
    >
      <div className="flex h-full flex-col overflow-y-auto p-6">
        <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
          <h2 className="tech-title-gradient text-lg font-bold">{title}</h2>
          <button
            type="button"
            aria-label="Đóng"
            className="inline-flex size-8 items-center justify-center rounded-full bg-surface-subtle text-text-muted transition-colors hover:bg-tech-mint-soft hover:text-brand"
            onClick={closeParentDialog}
          >
            <X size={18} aria-hidden />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </dialog>
  );
}

function Close({ children }: { children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={closeParentDialog}
      className="tech-btn-outline h-10 rounded-xl px-4 font-bold"
    >
      {children}
    </button>
  );
}

export const FormSheet = { Root, Close };
