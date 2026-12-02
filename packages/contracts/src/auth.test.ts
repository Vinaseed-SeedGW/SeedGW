import { describe, expect, it } from 'vitest';
import { asBrowserSessionCookie, isSessionCookieName, loginInput } from './auth';

describe('Ghi nhớ đăng nhập trên web', () => {
  it('nhận ra cookie phiên Auth.js, kể cả bản chia nhỏ', () => {
    expect(isSessionCookieName('__Secure-authjs.session-token')).toBe(true);
    expect(isSessionCookieName('authjs.session-token.1')).toBe(true);
    expect(isSessionCookieName('authjs.csrf-token')).toBe(false);
    expect(isSessionCookieName('seedgw-ghi-nho')).toBe(false);
  });

  it('bỏ hạn của cookie phiên còn giá trị để trình duyệt xoá khi đóng', () => {
    const line =
      '__Secure-authjs.session-token=abc.def; Path=/; Expires=Thu, 01 Jan 2027 00:00:00 GMT; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax';
    expect(asBrowserSessionCookie(line)).toBe(
      '__Secure-authjs.session-token=abc.def; Path=/; HttpOnly; Secure; SameSite=Lax',
    );
  });

  it('giữ nguyên dòng xoá cookie phiên khi đăng xuất và cookie khác', () => {
    const logout =
      'authjs.session-token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; HttpOnly; SameSite=Lax';
    expect(asBrowserSessionCookie(logout)).toBe(logout);
    const csrf = 'authjs.csrf-token=x; Path=/; Max-Age=900; HttpOnly';
    expect(asBrowserSessionCookie(csrf)).toBe(csrf);
  });

  it('ô Ghi nhớ: form gửi "on", Auth.js gửi "true", không chọn thì không gửi', () => {
    const base = { employeeCode: 'kd001', password: 'x' };
    expect(loginInput.parse({ ...base, remember: 'on' }).remember).toBe(true);
    expect(loginInput.parse({ ...base, remember: 'true' }).remember).toBe(true);
    expect(loginInput.parse({ ...base, remember: null }).remember).toBe(false);
    expect(loginInput.parse({ ...base, remember: 'false' }).remember).toBe(false);
    expect(loginInput.parse(base).employeeCode).toBe('KD001');
  });
});
