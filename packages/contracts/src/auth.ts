import { z } from 'zod';

export const LOGIN_MAX_FAILURES = 10;
export const LOGIN_FAILURE_WINDOW_MINUTES = 15;
export const LOGIN_LOCK_MINUTES = 5;
export const CHANGE_PASSWORD_PATH = '/doi-mat-khau';

// 02/12/2026: web có ô Ghi nhớ đăng nhập. Không chọn: đóng trình duyệt là thoát, bỏ không quá 12 giờ phải đăng
// nhập lại như trước. Có chọn: giữ 30 ngày kể từ lần dùng gần nhất, giống app điện thoại.
export const SESSION_IDLE_HOURS = 12;
export const REMEMBER_LOGIN_DAYS = 30;
/** Cookie ghi lựa chọn để middleware biết có giữ cookie phiên qua lần đóng trình duyệt hay không. */
export const REMEMBER_LOGIN_COOKIE = 'seedgw-ghi-nho';

const SESSION_COOKIE_NAME = /^(__Secure-)?authjs\.session-token(\.\d+)?$/;

/** Cookie phiên của Auth.js, kể cả khi bị chia thành nhiều phần .0, .1. */
export function isSessionCookieName(name: string): boolean {
  return SESSION_COOKIE_NAME.test(name);
}

/**
 * Bỏ Expires, Max-Age khỏi dòng Set-Cookie của cookie phiên còn giá trị, để trình duyệt xoá khi đóng.
 * Dòng xoá cookie (giá trị rỗng) giữ nguyên để việc đăng xuất vẫn chạy.
 */
export function asBrowserSessionCookie(setCookie: string): string {
  const [pair = ''] = setCookie.split(';');
  const eq = pair.indexOf('=');
  if (
    eq < 0 ||
    !isSessionCookieName(pair.slice(0, eq).trim()) ||
    pair.slice(eq + 1).trim() === ''
  ) {
    return setCookie;
  }
  return setCookie.replace(/;\s*(expires|max-age)=[^;]*/gi, '');
}

export const loginInput = z.object({
  employeeCode: z.string().trim().toUpperCase().min(1, 'Vui lòng nhập mã nhân viên'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
  // Form gửi "on", Auth.js chuyển giá trị thành chuỗi nên nhận cả "true".
  remember: z.preprocess(
    (value) => value === true || value === 'true' || value === 'on',
    z.boolean(),
  ),
});
export type LoginInput = z.infer<typeof loginInput>;

// 30/11/2026: chỉ yêu cầu tối thiểu 8 ký tự (theo yêu cầu), bỏ bắt có chữ, số và cấm chứa mã nhân viên.
// Giới hạn độ dài để tránh tốn CPU khi băm mật khẩu quá dài.
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_HINT = `Ít nhất ${PASSWORD_MIN_LENGTH} ký tự.`;
export const passwordPolicy = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Mật khẩu cần ít nhất ${PASSWORD_MIN_LENGTH} ký tự`)
  .max(128, 'Mật khẩu tối đa 128 ký tự');

export const changePasswordInput = z
  .object({
    currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại'),
    newPassword: passwordPolicy,
    confirmPassword: z.string().min(1, 'Vui lòng nhập lại mật khẩu mới'),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu nhập lại không khớp',
  })
  .refine((value) => value.newPassword !== value.currentPassword, {
    path: ['newPassword'],
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại',
  });
export type ChangePasswordInput = z.infer<typeof changePasswordInput>;
