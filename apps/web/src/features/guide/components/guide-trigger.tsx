'use client';

import { BookOpen, CircleHelp, PlayCircle, RotateCcw, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { WEB_GUIDE_TOURS } from '@seedgw/contracts/guide';
import { GUIDE_PATH } from '@seedgw/contracts/landing';
import { AppShell } from '@seedgw/ui/app-shell';
import { useGuide } from './guide-provider';

/**
 * Nút Hướng dẫn trên thanh xanh góc phải: bật lại hướng dẫn tương tác cho trang hiện tại,
 * đặt lại chế độ hướng dẫn lần đầu hoặc mở trang Video và tài liệu HDSD.
 */
export function GuideTrigger() {
  const { state, actions } = useGuide();
  const [resetDone, setResetDone] = useState(false);
  const currentTour = state.currentTourId ? WEB_GUIDE_TOURS[state.currentTourId] : null;

  return (
    <div data-guide="guide-trigger">
      <AppShell.Dropdown
        ariaLabel="Hướng dẫn sử dụng"
        label={
          <>
            <CircleHelp size={18} aria-hidden />
            <span className="max-md:hidden">Hướng dẫn</span>
          </>
        }
        hrefs={[GUIDE_PATH]}
        align="end"
        tone="bar"
      >
        <AppShell.DropdownNote>
          <span className="block font-bold text-text">Hướng dẫn sử dụng SeedGW</span>
          <span className="block text-xs text-text-muted">
            Trực quan từng bước ngay trên màn hình hoặc xem video đầy đủ.
          </span>
        </AppShell.DropdownNote>
        <AppShell.DropdownDivider />
        {currentTour ? (
          <button
            type="button"
            className="app-dropdown-item"
            onClick={() => {
              setResetDone(false);
              actions.startCurrentTour();
            }}
          >
            <Sparkles aria-hidden />
            <span>Hướng dẫn {currentTour.title.toLowerCase()}</span>
          </button>
        ) : null}
        <AppShell.DropdownLink href={GUIDE_PATH}>
          <PlayCircle aria-hidden />
          <span>Video và tài liệu HDSD</span>
        </AppShell.DropdownLink>
        <AppShell.DropdownDivider />
        <button
          type="button"
          className="app-dropdown-item"
          onClick={() => {
            actions.resetAllTours();
            setResetDone(true);
            if (currentTour) {
              actions.startCurrentTour();
            }
          }}
        >
          <RotateCcw aria-hidden />
          <span>{resetDone ? 'Đã bật lại hướng dẫn lần đầu' : 'Bật lại hướng dẫn lần đầu'}</span>
        </button>
        <div className="px-3.5 pt-1 pb-2">
          <Link
            href={GUIDE_PATH}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-tech-emerald hover:text-brand"
          >
            <BookOpen size={13} aria-hidden />
            Mở trung tâm hướng dẫn theo từng trang
          </Link>
        </div>
      </AppShell.Dropdown>
    </div>
  );
}
