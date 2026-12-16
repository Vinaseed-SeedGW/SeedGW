'use client';

import { KeyRound, LoaderCircle } from 'lucide-react';
import { useFormStatus } from 'react-dom';
import { ssoLoginAction } from '@/server/actions/auth';

/** Nút đăng nhập bằng tài khoản Vinaseed (VNS-SSO), đặt trong form đăng nhập để dùng chung Ghi nhớ đăng nhập. */
export function SsoLoginButton() {
  const { pending, action } = useFormStatus();
  const busy = pending && action === ssoLoginAction;

  return (
    <div className="mt-5">
      <div className="flex items-center gap-3 text-xs text-text-muted" aria-hidden>
        <span className="h-px flex-1 bg-border" />
        <span>hoặc</span>
        <span className="h-px flex-1 bg-border" />
      </div>
      <button
        type="submit"
        formAction={ssoLoginAction}
        disabled={pending}
        className="tech-btn-outline mt-4 inline-flex h-11.5 w-full items-center justify-center gap-2 rounded-xl font-bold disabled:opacity-70"
      >
        {busy ? (
          <LoaderCircle size={18} className="animate-spin" aria-hidden />
        ) : (
          <KeyRound size={17} aria-hidden />
        )}
        <span>Đăng nhập bằng tài khoản Vinaseed</span>
      </button>
      <p className="mt-2 text-center text-xs text-text-muted">
        Dùng tài khoản VNS-SSO như khi vào WorkHub.
      </p>
    </div>
  );
}

export function SsoLoginNotice({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="mb-4 rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-sm font-bold text-danger"
    >
      {message}
    </p>
  );
}
