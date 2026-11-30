'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** Hàng tab cuộn ngang trên điện thoại: tự cuộn để tab đang mở nằm trong tầm nhìn. */
export function ScrollActiveTab({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = ref.current;
    const active = container?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!container || !active) return;
    const overflow = active.getBoundingClientRect().right - container.getBoundingClientRect().right;
    // Chừa thêm một khoảng để thấy còn tab phía sau.
    if (overflow > 0) container.scrollLeft += overflow + 24;
  }, []);
  return (
    <div ref={ref} className="overflow-x-auto">
      {children}
    </div>
  );
}
