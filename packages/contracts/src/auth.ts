import { z } from 'zod';

export const LOGIN_MAX_FAILURES = 10;
export const LOGIN_FAILURE_WINDOW_MINUTES = 15;
export const LOGIN_LOCK_MINUTES = 5;
export const CHANGE_PASSWORD_PATH = '/doi-mat-khau';

export const loginInput = z.object({
  employeeCode: z.string().trim().toUpperCase().min(1, 'Vui lòng nhập mã nhân viên'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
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
