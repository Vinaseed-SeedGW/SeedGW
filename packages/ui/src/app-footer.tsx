import type { ReactNode } from 'react';
import { FOOTER } from '@seedgw/config/footer';
import { cn } from './cn';
import { Logo } from './logo';

function Copyright() {
  return (
    <span>
      Bản quyền {/* Ky hieu nay trong font rat nho nen phai phong to, xem BRAND.md muc 2. */}
      <span className="align-[-0.4em] text-[2em] leading-[0]">©</span> {FOOTER.year} thuộc{' '}
      {FOOTER.department}
    </span>
  );
}

function Contact() {
  return (
    <span>
      Liên hệ {FOOTER.department}: Email{' '}
      <a className="font-bold text-brand hover:text-tech-emerald" href={`mailto:${FOOTER.email}`}>
        {FOOTER.email}
      </a>
      , SĐT{' '}
      <a className="font-bold text-brand hover:text-tech-emerald" href={`tel:${FOOTER.phone}`}>
        {FOOTER.phone}
      </a>
    </span>
  );
}

const FOOTER_CLASS =
  'border-border bg-surface/90 backdrop-blur-md text-text-muted flex flex-wrap items-center justify-between border-t text-sm';

/** `extra`: lối tắt đặt cuối chân trang, ví dụ link Hỗ trợ. Chân trang giữ logo Vinaseed theo quy ước. */
export function AppFooter({ variant, extra }: { variant: 'full' | 'compact'; extra?: ReactNode }) {
  if (variant === 'compact') {
    return (
      <footer className={cn(FOOTER_CLASS, 'gap-x-6 gap-y-1.5 px-4 py-3 sm:px-6 lg:px-8')}>
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-x-6 gap-y-1.5">
          <Copyright />
          <span className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <Contact />
            {extra}
          </span>
        </div>
      </footer>
    );
  }

  return (
    <footer className={cn(FOOTER_CLASS, 'gap-x-6 gap-y-2 px-6 py-4')}>
      <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Logo variant="color" size="s" />
          <Copyright />
        </div>
        <Contact />
      </div>
    </footer>
  );
}
