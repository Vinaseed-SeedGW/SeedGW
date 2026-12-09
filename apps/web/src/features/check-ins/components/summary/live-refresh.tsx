'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useTransition } from 'react';
import { LIVE_REFRESH_SECONDS } from '@seedgw/contracts/check-in-summary';
import { formatDateTime } from '@seedgw/contracts/format';

/**
 * Xem tới hôm nay thì 60 giây làm mới một lần. Dùng router.refresh: máy chủ tính lại số và React chỉ thay phần
 * đổi, không tải lại trang, không cần API nội bộ (AGENTS.md §4). Tab trình duyệt bị ẩn thì tạm dừng.
 */
export function LiveRefresh({ live, updatedAt }: { live: boolean; updatedAt: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') startTransition(() => router.refresh());
    }, LIVE_REFRESH_SECONDS * 1_000);
    return () => window.clearInterval(timer);
  }, [live, router]);

  const time = formatDateTime(updatedAt).slice(-5);
  if (!live) return <p className="text-sm text-text-muted">Số liệu lúc {time}</p>;
  return (
    <p className="flex items-center gap-2 text-sm text-text-muted" aria-live="polite">
      <span className="tech-live-dot flex-none" aria-hidden />
      <span>
        Trực tiếp, cập nhật lúc {time}
        {isPending ? ', đang làm mới' : ''}
      </span>
    </p>
  );
}
