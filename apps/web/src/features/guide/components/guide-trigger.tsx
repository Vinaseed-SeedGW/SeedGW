'use client';

import { CircleHelp, PlayCircle, Sparkles } from 'lucide-react';
import { WEB_GUIDE_TOURS } from '@seedgw/contracts/guide';
import { GUIDE_PATH } from '@seedgw/contracts/landing';
import { AppShell } from '@seedgw/ui/app-shell';
import { useGuide } from './guide-provider';

/**
 * Nút Hướng dẫn trên thanh xanh góc phải: cách duy nhất để xem lại hướng dẫn tương tác của trang hiện tại
 * sau lần tự hiện đầu tiên, hoặc mở trang Video và tài liệu HDSD.
 */
export function GuideTrigger() {
  const { state, actions } = useGuide();
  const currentTour = state.currentTourId ? WEB_GUIDE_TOURS[state.currentTourId] : null;

  return (
    <div data-guide="guide-trigger">
      <AppShell.Dropdown
        ariaLabel="Hướng dẫn sử dụng"
        label={
          <>
            <CircleHelp size={18} aria-hidden />
            <span className="max-xl:hidden">Hướng dẫn</span>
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
          <button type="button" className="app-dropdown-item" onClick={actions.startCurrentTour}>
            <Sparkles aria-hidden />
            <span>Hướng dẫn {currentTour.title.toLowerCase()}</span>
          </button>
        ) : null}
        <AppShell.DropdownLink href={GUIDE_PATH}>
          <PlayCircle aria-hidden />
          <span>Video và hướng dẫn từng trang</span>
        </AppShell.DropdownLink>
      </AppShell.Dropdown>
    </div>
  );
}
