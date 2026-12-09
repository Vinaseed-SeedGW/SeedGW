'use client';

import { useEffect, useRef, useState } from 'react';
import { formatNumber } from '@seedgw/contracts/format';
import { prefersReducedMotion } from './use-intro-animation';

const DURATION_MS = 700;

/** Số chạy từ 0 lên ở lần mở đầu; lần làm mới sau hiện thẳng số mới. */
export function CountUp({ value, decimals = 0 }: { value: number; decimals?: 0 | 1 }) {
  const factor = decimals === 1 ? 10 : 1;
  const format = (shown: number) => formatNumber(Math.round(shown * factor) / factor);
  const [shown, setShown] = useState(value);
  const done = useRef(false);

  useEffect(() => {
    if (done.current || prefersReducedMotion() || value === 0) {
      done.current = true;
      setShown(value);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / DURATION_MS);
      setShown(value * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(tick);
      else done.current = true;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <>
      <span aria-hidden>{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  );
}
