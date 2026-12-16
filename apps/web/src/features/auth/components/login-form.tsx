'use client';

import { ArrowRight, Eye, EyeOff, LoaderCircle, Lock, UserRound } from 'lucide-react';
import { useActionState, useState, type ReactNode } from 'react';
import { loginAction } from '@/server/actions/auth';

const LABEL_CLASS = 'mb-1.5 block text-sm font-bold text-text';
const INPUT_CLASS = 'tech-input h-11 w-full rounded-xl pl-10 pr-3 text-sm';

type LoginFormProps = {
  callbackUrl?: string;
  /** Thông báo đặt trên cùng, ví dụ lỗi đăng nhập VNS-SSO. */
  notice?: ReactNode;
  /** Cách đăng nhập khác đặt dưới nút Đăng nhập, nằm trong cùng form để dùng chung Ghi nhớ đăng nhập. */
  alternative?: ReactNode;
};

export function LoginForm({ callbackUrl, notice, alternative }: LoginFormProps) {
  const [result, submit, pending] = useActionState(loginAction, null);
  // Giu ma nhan vien sau khi dang nhap sai, React tu xoa cac o khong kiem soat.
  const [employeeCode, setEmployeeCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={submit} className="mt-5">
      {callbackUrl ? <input type="hidden" name="callbackUrl" value={callbackUrl} /> : null}
      {notice}
      <div>
        <label htmlFor="employeeCode" className={LABEL_CLASS}>
          Mã nhân viên
        </label>
        <div className="relative">
          <UserRound
            size={17}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-text-muted"
          />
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
      </div>
      <div className="mt-4">
        <label htmlFor="password" className={LABEL_CLASS}>
          Mật khẩu
        </label>
        <div className="relative">
          <Lock
            size={17}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-text-muted"
          />
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Nhập mật khẩu"
            className={`${INPUT_CLASS} pr-11`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            className="absolute top-1/2 right-1.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-tech-mint-soft hover:text-brand"
          >
            {showPassword ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
          </button>
        </div>
      </div>
      <label
        htmlFor="remember"
        className="mt-4 flex w-fit cursor-pointer items-start gap-2.5 rounded-xl bg-tech-tint/65 p-3 text-sm text-text transition-colors hover:bg-tech-mint-soft/70"
      >
        <input
          id="remember"
          name="remember"
          type="checkbox"
          className="mt-0.5 size-4 accent-brand"
        />
        <span>
          <span className="font-bold">Ghi nhớ đăng nhập</span>
          <span className="block text-xs text-text-muted">
            Giữ đăng nhập 30 ngày trên máy này. Không chọn trên máy dùng chung.
          </span>
        </span>
      </label>
      {result && !result.ok ? (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-sm font-bold text-danger"
        >
          {result.message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="tech-btn-primary mt-6 inline-flex h-11.5 w-full items-center justify-center gap-2 rounded-xl font-bold disabled:opacity-70"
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
      {alternative}
    </form>
  );
}
