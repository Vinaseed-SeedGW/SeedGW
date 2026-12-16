import { z } from 'zod';

/**
 * Đăng nhập một lần qua VNS-SSO (Keycloak của Vinaseed, realm VNS-SSO), 16/12/2026. SeedGW không tự tạo tài khoản:
 * người đăng nhập SSO phải khớp một tài khoản đang có, theo thứ tự mã liên kết đã lưu, tên đăng nhập SSO trùng mã
 * nhân viên, rồi email đã xác minh trùng đúng một tài khoản. Vai trò, đơn vị vẫn quản lý trong SeedGW.
 */
export const SSO_PROVIDER_ID = 'vns-sso';
export const SSO_PROVIDER_NAME = 'VNS-SSO';

/** Thông tin VNS-SSO trả về trong id_token (OpenID Connect). */
export const ssoProfile = z.object({
  sub: z.string().min(1),
  preferred_username: z.string().optional(),
  email: z.string().optional(),
  email_verified: z.boolean().optional(),
  name: z.string().optional(),
});
export type SsoProfile = z.infer<typeof ssoProfile>;

/** Mã lỗi trên đường dẫn /login?sso=... khi đăng nhập SSO không vào được. */
export const ssoLoginError = z.enum(['khong-khop', 'da-khoa', 'trung', 'loi']);
export type SsoLoginError = z.infer<typeof ssoLoginError>;

export const SSO_LOGIN_ERROR_MESSAGE: Record<SsoLoginError, string> = {
  'khong-khop':
    'Tài khoản VNS-SSO chưa khớp với tài khoản SeedGW nào. Vui lòng liên hệ quản trị để cập nhật mã nhân viên hoặc email.',
  'da-khoa': 'Tài khoản SeedGW của bạn đang bị khoá. Vui lòng liên hệ quản trị.',
  trung:
    'Tài khoản SeedGW này đã liên kết với một tài khoản VNS-SSO khác. Vui lòng liên hệ quản trị.',
  loi: 'Chưa đăng nhập được qua VNS-SSO. Vui lòng thử lại hoặc đăng nhập bằng mã nhân viên.',
};

export function readSsoLoginError(value: string | string[] | undefined): SsoLoginError | null {
  const parsed = ssoLoginError.safeParse(typeof value === 'string' ? value : undefined);
  return parsed.success ? parsed.data : null;
}

/** Tài khoản SeedGW đem ra so khi khớp, chỉ những trường cần cho quyết định. */
export type SsoCandidate = {
  id: string;
  isActive: boolean;
  ssoSubject: string | null;
};

export type SsoMatch =
  { status: 'ok'; userId: string; link: boolean } | { status: Exclude<SsoLoginError, 'loi'> };

/**
 * Chọn tài khoản cho một lượt đăng nhập SSO. Email chỉ dùng khi đã xác minh và trùng đúng một tài khoản,
 * để email nhập sai ở một tài khoản không mở được tài khoản của người khác.
 */
export function pickSsoMatch(input: {
  subject: string;
  bySubject: SsoCandidate | null;
  byUsername: SsoCandidate | null;
  byEmail: readonly SsoCandidate[];
  emailVerified: boolean;
}): SsoMatch {
  const { subject, bySubject, byUsername, byEmail, emailVerified } = input;
  if (bySubject) {
    return bySubject.isActive
      ? { status: 'ok', userId: bySubject.id, link: false }
      : { status: 'da-khoa' };
  }
  const emailMatch = emailVerified && byEmail.length === 1 ? (byEmail[0] ?? null) : null;
  const candidate = byUsername ?? emailMatch;
  if (!candidate) return { status: 'khong-khop' };
  if (candidate.ssoSubject !== null && candidate.ssoSubject !== subject) return { status: 'trung' };
  if (!candidate.isActive) return { status: 'da-khoa' };
  return { status: 'ok', userId: candidate.id, link: true };
}

export const unlinkSsoInput = z.object({ id: z.uuid() });
export type UnlinkSsoInput = z.infer<typeof unlinkSsoInput>;
