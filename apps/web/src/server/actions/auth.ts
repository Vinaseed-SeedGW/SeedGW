'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { isRedirectError } from 'next/dist/client/components/redirect-error';
import { after } from 'next/server';
import { AuthError, CredentialsSignin } from 'next-auth';
import {
  changePasswordInput,
  isSessionCookieName,
  LOGIN_LOCK_MINUTES,
  loginInput,
  REMEMBER_LOGIN_COOKIE,
  REMEMBER_LOGIN_DAYS,
} from '@seedgw/contracts/auth';
import type { ActionResult } from '@seedgw/contracts/common';
import { safeLandingPath } from '@seedgw/contracts/landing';
import { DEFAULT_LANDING_PATH } from '@seedgw/contracts/landing';
import { SSO_PROVIDER_ID } from '@seedgw/contracts/sso';
import { toActionError, validationError } from '@/server/auth/action-error';
import { LOGIN_LOCKED_CODE, signIn, signOut } from '@/server/auth/auth';
import { getCurrentUser } from '@/server/auth/current-user';
import { getClientIp, writeAudit } from '@/server/services/audit';
import { stopImpersonation } from '@/server/services/impersonation';
import { isSsoEnabled } from '@/server/services/sso';
import { changeOwnPassword } from '@/server/services/users';

const REMEMBER_MAX_AGE_SECONDS = REMEMBER_LOGIN_DAYS * 86_400;

/**
 * Ghi nhớ: giữ cookie lựa chọn 30 ngày. Không ghi nhớ: xoá cookie lựa chọn và đặt lại cookie phiên không có hạn,
 * để trình duyệt xoá khi đóng. Lần gia hạn sau đó ở middleware cũng bỏ hạn theo cookie lựa chọn.
 */
async function applyRememberChoice(remember: boolean): Promise<void> {
  const store = await cookies();
  if (remember) {
    store.set(REMEMBER_LOGIN_COOKIE, '1', {
      maxAge: REMEMBER_MAX_AGE_SECONDS,
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: process.env.AUTH_URL?.startsWith('https://') ?? false,
    });
    return;
  }
  store.delete(REMEMBER_LOGIN_COOKIE);
  for (const cookie of store.getAll()) {
    if (!isSessionCookieName(cookie.name) || !cookie.value) continue;
    store.set(cookie.name, cookie.value, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: cookie.name.startsWith('__Secure-'),
    });
  }
}

export async function loginAction(
  _previous: ActionResult<never> | null,
  formData: FormData,
): Promise<ActionResult<never> | null> {
  const parsed = loginInput.safeParse({
    employeeCode: formData.get('employeeCode'),
    password: formData.get('password'),
    remember: formData.get('remember'),
  });
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION',
      message: parsed.error.issues[0]?.message ?? 'Thông tin đăng nhập không hợp lệ',
    };
  }

  try {
    const landing = formData.get('callbackUrl');
    const host = (await headers()).get('host') ?? undefined;
    await signIn('credentials', {
      ...parsed.data,
      remember: String(parsed.data.remember),
      redirectTo: safeLandingPath(typeof landing === 'string' ? landing : null, host),
    });
    return null;
  } catch (error) {
    // Đăng nhập đúng thì signIn ném lỗi chuyển hướng: lúc này cookie phiên đã được đặt.
    if (isRedirectError(error)) await applyRememberChoice(parsed.data.remember);
    if (error instanceof CredentialsSignin && error.code === LOGIN_LOCKED_CODE) {
      return {
        ok: false,
        code: 'CONFLICT',
        message: `Tài khoản tạm khoá ${LOGIN_LOCK_MINUTES} phút do nhập sai mật khẩu nhiều lần`,
      };
    }
    if (error instanceof AuthError) {
      return {
        ok: false,
        code: 'UNAUTHENTICATED',
        message: 'Mã nhân viên hoặc mật khẩu không đúng',
      };
    }
    // Next.js dung loi noi bo de chuyen huong sau khi dang nhap thanh cong.
    throw error;
  }
}

/**
 * Nút Đăng nhập bằng tài khoản Vinaseed: lưu lựa chọn Ghi nhớ đăng nhập rồi chuyển sang VNS-SSO.
 * Đăng nhập xong VNS-SSO quay về /api/auth/callback/vns-sso, Auth.js khớp tài khoản (server/services/sso.ts).
 */
export async function ssoLoginAction(formData: FormData): Promise<void> {
  if (!isSsoEnabled()) redirect('/login?sso=loi');
  const landing = formData.get('callbackUrl');
  const host = (await headers()).get('host') ?? undefined;
  const store = await cookies();
  if (formData.get('remember') === 'on') {
    store.set(REMEMBER_LOGIN_COOKIE, '1', {
      maxAge: REMEMBER_MAX_AGE_SECONDS,
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: process.env.AUTH_URL?.startsWith('https://') ?? false,
    });
  } else {
    store.delete(REMEMBER_LOGIN_COOKIE);
  }
  await signIn(SSO_PROVIDER_ID, {
    redirectTo: safeLandingPath(typeof landing === 'string' ? landing : null, host),
  });
}

export async function changePasswordAction(raw: unknown): Promise<ActionResult<never>> {
  try {
    // Khong dung requireUser vi ham do se chuyen huong nguoi dang phai doi mat khau ve chinh trang nay.
    const user = await getCurrentUser();
    if (!user) redirect('/api/session/expired');
    if (user.impersonator) {
      return {
        ok: false,
        code: 'FORBIDDEN',
        message: 'Không thể đổi mật khẩu khi đang đăng nhập thay',
      };
    }

    const parsed = changePasswordInput.safeParse(raw);
    if (!parsed.success) return validationError(parsed.error);

    const [, ip] = await Promise.all([changeOwnPassword(user, parsed.data), getClientIp()]);
    after(() =>
      writeAudit({
        actor: user,
        action: 'user.change-password',
        entityType: 'User',
        entityId: user.id,
        entityLabel: user.employeeCode,
        changes: {},
        ip,
      }),
    );

    // Doi mat khau da thu hoi moi phien cu, ke ca phien nay, nen cap lai phien moi.
    return await signIn('credentials', {
      employeeCode: user.employeeCode,
      password: parsed.data.newPassword,
      redirectTo: DEFAULT_LANDING_PATH,
    });
  } catch (error) {
    return toActionError(error);
  }
}

export async function logoutAction(): Promise<void> {
  const user = await getCurrentUser();
  if (user?.impersonator) {
    const ip = await getClientIp();
    await stopImpersonation(user);
    await writeAudit({
      actor: { id: user.impersonator.id, impersonator: null },
      action: 'user.impersonate-stop',
      entityType: 'User',
      entityId: user.id,
      entityLabel: user.employeeCode,
      changes: {},
      ip,
    });
  }
  await signOut({ redirectTo: '/login' });
}
