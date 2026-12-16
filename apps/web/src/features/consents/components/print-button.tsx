'use client';

import { Printer } from 'lucide-react';

/** Mở hộp in của trình duyệt; chọn "Lưu dưới dạng PDF" để có bản điện tử. */
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="tech-btn-primary inline-flex h-10 items-center gap-2 rounded-xl px-5 font-bold print:hidden"
    >
      <Printer size={16} aria-hidden />
      In hoặc lưu PDF
    </button>
  );
}
