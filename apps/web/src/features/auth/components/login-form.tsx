'use client';

import { ArrowRight, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { useActionState, useState } from 'react';
import { loginAction } from '@/server/actions/auth';

const LABEL_CLASS = 'mb-1.5 block text-sm font-bold text-text';
const INPUT_CLASS =
  'h-10.5 w-full rounded-lg border border-input bg-surface px-3 text-sm transition-colors outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft';

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const [result, submit, pending] = useActionState(loginAction, null);
  // Giu ma nhan vien sau khi dang nhap sai, React tu xoa cac o khong kiem soat.
  const [employeeCode, setEmployeeCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={submit} className="mt-5">
      {callbackUrl ? <input type="hidden" name="callbackUrl" value={callbackUrl} /> : null}
      <div>
        <label htmlFor="employeeCode" className={LABEL_CLASS}>
          Mã nhân viên
        </label>
        <input
          id="employeeCode"
          name="employeeCode"
          autoComplete="username"
          placeholder="Ví dụ KD001"
          value={employeeCode}
          onChange={(event) => setEmployeeCode(event.target.value)}
          className={INPUT_CLASS}
        />
      </div>
      <div className="mt-4">
        <label htmlFor="password" className={LABEL_CLASS}>
          Mật khẩu
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Nhập mật khẩu"
            className={`${INPUT_CLASS} pr-10`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            className="absolute top-1/2 right-1.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-text-muted hover:bg-surface-subtle hover:text-brand"
          >
            {showPassword ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
          </button>
        </div>
      </div>
      <label
        htmlFor="remember"
        className="mt-4 flex w-fit cursor-pointer items-start gap-2 text-sm text-text"
      >
        <input
          id="remember"
          name="remember"
          type="checkbox"
          className="mt-0.5 size-4 accent-brand"
        />
        <span>
          Ghi nhớ đăng nhập
          <span className="block text-text-muted">
            Giữ đăng nhập 30 ngày trên máy này. Không chọn trên máy dùng chung.
          </span>
        </span>
      </label>
      {result && !result.ok ? (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger"
        >
          {result.message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand font-bold text-primary-foreground shadow-sm transition-colors hover:bg-brand-hover disabled:opacity-70"
      >
        {pending ? (
          <>
            <LoaderCircle size={18} className="animate-spin" aria-hidden />
            <span>Đang đăng nhập...</span>
          </>
        ) : (
          <>
            <span>Đăng nhập</span>
            <ArrowRight size={17} aria-hidden />
          </>
        )}
      </button>
    </form>
  );
}
