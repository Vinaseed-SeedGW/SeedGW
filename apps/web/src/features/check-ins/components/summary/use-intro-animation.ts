'use client';

import { useEffect, useState } from 'react';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(REDUCED_MOTION).matches;
}

/**
 * Bật hiệu ứng ở lần mở đầu rồi tắt, để tự làm mới 60 giây không vẽ lại từ đầu. Máy bật giảm chuyển động thì
 * không chạy hiệu ứng.
 */
export function useIntroAnimation(durationMs = 1_200): boolean {
  const [active, setActive] = useState(() => !prefersReducedMotion());
  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => setActive(false), durationMs);
    return () => window.clearTimeout(timer);
  }, [active, durationMs]);
  return active;
}
