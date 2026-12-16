'use client';

import { ArrowLeft, ArrowRight, Check, Lightbulb, Sparkles, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { WebGuideStep } from '@seedgw/contracts/guide';

type Rect = { top: number; left: number; width: number; height: number };

const SPOTLIGHT_PAD = 8;
const POPOVER_GAP = 14;
const VIEWPORT_MARGIN = 16;
const POPOVER_MAX_WIDTH = 400;

function findGuideElement(target: string | null): HTMLElement | null {
  if (!target) return null;
  const elements = document.querySelectorAll<HTMLElement>(`[data-guide="${target}"]`);
  for (const element of elements) {
    const rect = element.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return element;
  }
  return null;
}

function measureRect(element: HTMLElement | null): Rect | null {
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;
  return {
    top: Math.max(4, rect.top - SPOTLIGHT_PAD),
    left: Math.max(4, rect.left - SPOTLIGHT_PAD),
    width: Math.min(window.innerWidth - 8, rect.width + SPOTLIGHT_PAD * 2),
    height: Math.min(window.innerHeight - 8, rect.height + SPOTLIGHT_PAD * 2),
  };
}

function computePopoverStyle(
  spot: Rect | null,
  popoverHeight: number,
  viewport: { width: number; height: number },
  placement: WebGuideStep['placement'],
): { top: number; left: number; width: number } {
  const width = Math.min(POPOVER_MAX_WIDTH, viewport.width - VIEWPORT_MARGIN * 2);

  // Không có mục tiêu cụ thể hoặc màn hình rất hẹp: đặt giữa hoặc neo dưới cùng gọn gàng.
  if (!spot) {
    return {
      top: Math.max(VIEWPORT_MARGIN, Math.round((viewport.height - popoverHeight) / 2)),
      left: Math.round((viewport.width - width) / 2),
      width,
    };
  }

  if (viewport.width < 640) {
    const spotCenterY = spot.top + spot.height / 2;
    const placeTop = spotCenterY > viewport.height * 0.52;
    const top = placeTop
      ? VIEWPORT_MARGIN
      : Math.max(VIEWPORT_MARGIN, viewport.height - popoverHeight - VIEWPORT_MARGIN);
    return { top, left: Math.round((viewport.width - width) / 2), width };
  }

  const spaceBelow = viewport.height - (spot.top + spot.height) - POPOVER_GAP - VIEWPORT_MARGIN;
  const spaceAbove = spot.top - POPOVER_GAP - VIEWPORT_MARGIN;
  const spaceRight = viewport.width - (spot.left + spot.width) - POPOVER_GAP - VIEWPORT_MARGIN;
  const spaceLeft = spot.left - POPOVER_GAP - VIEWPORT_MARGIN;

  const clampX = (rawX: number) =>
    Math.min(Math.max(VIEWPORT_MARGIN, rawX), viewport.width - width - VIEWPORT_MARGIN);
  const clampY = (rawY: number) =>
    Math.min(
      Math.max(VIEWPORT_MARGIN, rawY),
      Math.max(VIEWPORT_MARGIN, viewport.height - popoverHeight - VIEWPORT_MARGIN),
    );

  const centerX = clampX(spot.left + spot.width / 2 - width / 2);
  const centerY = clampY(spot.top + spot.height / 2 - popoverHeight / 2);

  if (placement === 'right' && spaceRight >= width) {
    return { top: centerY, left: spot.left + spot.width + POPOVER_GAP, width };
  }
  if (placement === 'left' && spaceLeft >= width) {
    return { top: centerY, left: spot.left - width - POPOVER_GAP, width };
  }
  if (placement === 'top' && spaceAbove >= popoverHeight) {
    return { top: spot.top - popoverHeight - POPOVER_GAP, left: centerX, width };
  }
  if (placement === 'bottom' && spaceBelow >= popoverHeight) {
    return { top: spot.top + spot.height + POPOVER_GAP, left: centerX, width };
  }

  // Tự chọn phía còn nhiều khoảng trống nhất để thẻ hướng dẫn không che phần tử đang giải thích.
  if (spaceBelow >= popoverHeight || spaceBelow >= spaceAbove) {
    return { top: clampY(spot.top + spot.height + POPOVER_GAP), left: centerX, width };
  }
  if (spaceAbove >= popoverHeight) {
    return { top: clampY(spot.top - popoverHeight - POPOVER_GAP), left: centerX, width };
  }
  if (spaceRight >= width) {
    return { top: centerY, left: spot.left + spot.width + POPOVER_GAP, width };
  }
  if (spaceLeft >= width) {
    return { top: centerY, left: spot.left - width - POPOVER_GAP, width };
  }
  return {
    top: clampY(viewport.height - popoverHeight - VIEWPORT_MARGIN),
    left: centerX,
    width,
  };
}

type GuideSpotlightProps = {
  tourTitle: string;
  steps: readonly WebGuideStep[];
  stepIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onGoTo: (index: number) => void;
  onSkip: () => void;
  onFinish: () => void;
};

/**
 * Lớp phủ làm tối xung quanh và khoét sáng đúng phần tử đang hướng dẫn, kèm thẻ giải thích bám theo
 * khi cuộn hoặc đổi kích thước màn hình.
 */
export function GuideSpotlight({
  tourTitle,
  steps,
  stepIndex,
  onPrev,
  onNext,
  onGoTo,
  onSkip,
  onFinish,
}: GuideSpotlightProps) {
  const step = steps[stepIndex];
  const popoverRef = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<Rect | null>(null);
  const [popoverHeight, setPopoverHeight] = useState(250);
  const [viewport, setViewport] = useState({ width: 1280, height: 800 });

  const updatePositions = useCallback(() => {
    setViewport({ width: window.innerWidth, height: window.innerHeight });
    const element = findGuideElement(step?.target ?? null);
    setSpot(measureRect(element));
    if (popoverRef.current) {
      setPopoverHeight(popoverRef.current.offsetHeight);
    }
  }, [step?.target]);

  useEffect(() => {
    if (!step) return;
    const element = findGuideElement(step.target);
    if (element) {
      const rect = element.getBoundingClientRect();
      const outOfView = rect.top < 84 || rect.bottom > window.innerHeight - 96;
      if (outOfView) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
    }
    updatePositions();
    // Đo lại sau khi cuộn mượt ổn định để khung khoét sáng bám sát phần tử.
    const t1 = window.setTimeout(updatePositions, 180);
    const t2 = window.setTimeout(updatePositions, 420);

    window.addEventListener('resize', updatePositions);
    window.addEventListener('scroll', updatePositions, true);
    const observer =
      element && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updatePositions) : null;
    if (observer && element) observer.observe(element);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', updatePositions);
      window.removeEventListener('scroll', updatePositions, true);
      observer?.disconnect();
    };
  }, [step, updatePositions]);

  useLayoutEffect(() => {
    if (popoverRef.current) {
      setPopoverHeight(popoverRef.current.offsetHeight);
    }
  }, [stepIndex, viewport.width]);

  const isLast = stepIndex >= steps.length - 1;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onSkip();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (isLast) onFinish();
        else onNext();
      } else if (event.key === 'ArrowLeft' && stepIndex > 0) {
        event.preventDefault();
        onPrev();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isLast, onFinish, onNext, onPrev, onSkip, stepIndex]);

  if (!step || typeof document === 'undefined') return null;

  const position = computePopoverStyle(spot, popoverHeight, viewport, step.placement);

  return createPortal(
    <div
      className="fixed inset-0 z-[70]"
      role="dialog"
      aria-modal="true"
      aria-label={`Hướng dẫn ${tourTitle}, bước ${stepIndex + 1} trên ${steps.length}`}
    >
      {/* Nền tối khoét lỗ SVG để phần tử mục tiêu hiện rõ nét bên dưới. */}
      <svg
        className="pointer-events-auto fixed inset-0 size-full"
        width={viewport.width}
        height={viewport.height}
        onClick={onSkip}
        aria-hidden
      >
        <defs>
          <mask id="seedgw-guide-mask">
            <rect width="100%" height="100%" fill="white" />
            {spot ? (
              <rect
                x={spot.left}
                y={spot.top}
                width={spot.width}
                height={spot.height}
                rx={16}
                ry={16}
                fill="black"
              />
            ) : null}
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgb(0 28 16 / 0.58)"
          mask="url(#seedgw-guide-mask)"
        />
      </svg>

      {/* Viền phát sáng ngọc lục bảo quanh vùng đang được hướng dẫn. */}
      {spot ? (
        <div
          aria-hidden
          className="pointer-events-none fixed rounded-2xl border-2 border-tech-mint-bright shadow-[0_0_0_4px_rgb(16_185_129_/_0.22),0_12px_36px_-8px_rgb(0_45_27_/_0.45)] transition-all duration-200 ease-out"
          style={{
            top: spot.top,
            left: spot.left,
            width: spot.width,
            height: spot.height,
          }}
        />
      ) : null}

      {/* Thẻ giải thích từng bước. */}
      <div
        ref={popoverRef}
        className="tech-dialog-in fixed rounded-2xl border border-border bg-surface p-5 text-text shadow-2xl transition-[top,left] duration-200 ease-out"
        style={{
          top: position.top,
          left: position.left,
          width: position.width,
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-tech-mint-soft px-2.5 py-0.5 text-xs font-bold text-brand">
              <Sparkles size={13} aria-hidden />
              {tourTitle}
            </span>
            <span className="text-xs font-bold text-text-muted">
              Bước {stepIndex + 1}/{steps.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onSkip}
            aria-label="Đóng hướng dẫn"
            className="inline-flex size-7 flex-none items-center justify-center rounded-full bg-surface-subtle text-text-muted transition-colors hover:bg-tech-mint-soft hover:text-brand"
          >
            <X size={16} aria-hidden />
          </button>
        </div>

        <h2 className="mt-3 text-lg font-bold text-brand">{step.title}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-text">{step.description}</p>

        {step.tip ? (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-tech-emerald/25 bg-tech-mint-soft/55 px-3 py-2.5 text-xs leading-relaxed text-brand">
            <Lightbulb size={15} className="mt-0.5 flex-none text-tech-emerald" aria-hidden />
            <span>{step.tip}</span>
          </div>
        ) : null}

        {/* Chấm tiến độ: cho phép bấm nhảy tới từng bước nhanh. */}
        <div
          className="mt-4 flex items-center gap-1.5"
          role="tablist"
          aria-label="Tiến độ các bước"
        >
          {steps.map((item, idx) => {
            const active = idx === stepIndex;
            const passed = idx < stepIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Bước ${idx + 1}: ${item.title}`}
                onClick={() => onGoTo(idx)}
                className={`h-2 rounded-full transition-all ${
                  active
                    ? 'w-7 bg-brand'
                    : passed
                      ? 'w-2.5 bg-tech-emerald/75 hover:bg-brand'
                      : 'w-2.5 bg-border hover:bg-tech-emerald/50'
                }`}
              />
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-3.5">
          <button
            type="button"
            onClick={onSkip}
            className="rounded-lg px-2 py-1.5 text-xs font-bold text-text-muted hover:text-brand"
          >
            Bỏ qua
          </button>
          <div className="flex items-center gap-2">
            {stepIndex > 0 ? (
              <button
                type="button"
                onClick={onPrev}
                className="tech-btn-outline inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-sm font-bold"
              >
                <ArrowLeft size={15} aria-hidden />
                Quay lại
              </button>
            ) : null}
            {isLast ? (
              <button
                type="button"
                onClick={onFinish}
                className="tech-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-sm font-bold"
              >
                <Check size={15} aria-hidden />
                Hoàn thành
              </button>
            ) : (
              <button
                type="button"
                onClick={onNext}
                className="tech-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-sm font-bold"
              >
                Tiếp theo
                <ArrowRight size={15} aria-hidden />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
