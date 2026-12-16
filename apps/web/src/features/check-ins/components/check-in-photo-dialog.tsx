'use client';

import { X } from 'lucide-react';
import { CHECK_IN_PLACE_KIND_LABEL, type CheckInRow } from '@seedgw/contracts/check-ins';
import { formatDateTime } from '@seedgw/contracts/format';
import { useModalDialog } from '@seedgw/ui/use-modal-dialog';

export function CheckInPhotoDialog({ row, onClose }: { row: CheckInRow; onClose: () => void }) {
  const { dialogRef, attachDialog } = useModalDialog();
  const title = `Ảnh check-in của ${row.employeeName}`;

  return (
    <dialog
      ref={attachDialog}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="tech-dialog-in m-auto w-[calc(100%-2rem)] max-w-xl rounded-2xl border border-border bg-surface p-5 text-text shadow-2xl backdrop:bg-(--overlay) backdrop:backdrop-blur-xs"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="tech-title-gradient text-lg font-bold">{title}</h2>
          <p className="mt-0.5 text-sm text-text-muted">
            {formatDateTime(row.capturedAt)}, {row.placeName}
            {row.placeKind === 'OTHER' ? ` (${CHECK_IN_PLACE_KIND_LABEL.OTHER})` : ''}
          </p>
        </div>
        <button
          type="button"
          aria-label="Đóng"
          onClick={() => dialogRef.current?.close()}
          className="inline-flex size-8 flex-none items-center justify-center rounded-full bg-surface-subtle text-text-muted transition-colors hover:bg-tech-mint-soft hover:text-brand"
        >
          <X size={18} aria-hidden />
        </button>
      </div>
      {row.photoUrl ? (
        // Ảnh tải thẳng từ kho ảnh bằng link có hạn, không qua bộ tối ưu ảnh của Next.
        <div className="mt-4 overflow-hidden rounded-xl border border-border bg-tech-tint/50">
          <img
            src={row.photoUrl}
            alt={`Ảnh check-in lúc ${formatDateTime(row.capturedAt)} tại ${row.placeName}`}
            className="max-h-[70vh] w-full object-contain"
          />
        </div>
      ) : null}
      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="tech-btn-primary h-9.5 rounded-xl px-5 font-bold"
        >
          Đóng
        </button>
      </div>
    </dialog>
  );
}
