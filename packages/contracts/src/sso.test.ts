import { describe, expect, it } from 'vitest';
import { pickSsoMatch, readSsoLoginError, type SsoCandidate } from './sso';

const active = (id: string, ssoSubject: string | null = null): SsoCandidate => ({
  id,
  isActive: true,
  ssoSubject,
});

describe('khop tai khoan dang nhap VNS-SSO', () => {
  it('uu tien ma lien ket da luu', () => {
    expect(
      pickSsoMatch({
        subject: 's1',
        bySubject: active('a', 's1'),
        byUsername: active('b'),
        byEmail: [],
        emailVerified: true,
      }),
    ).toEqual({ status: 'ok', userId: 'a', link: false });
  });

  it('lan dau khop theo ma nhan vien va lien ket', () => {
    expect(
      pickSsoMatch({
        subject: 's1',
        bySubject: null,
        byUsername: active('b'),
        byEmail: [active('c')],
        emailVerified: true,
      }),
    ).toEqual({ status: 'ok', userId: 'b', link: true });
  });

  it('chi khop email khi da xac minh va trung dung mot tai khoan', () => {
    const base = { subject: 's1', bySubject: null, byUsername: null };
    expect(pickSsoMatch({ ...base, byEmail: [active('c')], emailVerified: true })).toEqual({
      status: 'ok',
      userId: 'c',
      link: true,
    });
    expect(pickSsoMatch({ ...base, byEmail: [active('c')], emailVerified: false }).status).toBe(
      'khong-khop',
    );
    expect(
      pickSsoMatch({ ...base, byEmail: [active('c'), active('d')], emailVerified: true }).status,
    ).toBe('khong-khop');
  });

  it('tu choi tai khoan da khoa hoac da lien ket SSO khac', () => {
    const base = { subject: 's1', bySubject: null, byEmail: [], emailVerified: true };
    expect(
      pickSsoMatch({ ...base, byUsername: { id: 'b', isActive: false, ssoSubject: null } }).status,
    ).toBe('da-khoa');
    expect(pickSsoMatch({ ...base, byUsername: active('b', 's2') }).status).toBe('trung');
    expect(
      pickSsoMatch({
        ...base,
        bySubject: { id: 'a', isActive: false, ssoSubject: 's1' },
        byUsername: null,
      }).status,
    ).toBe('da-khoa');
  });

  it('doc ma loi tren duong dan', () => {
    expect(readSsoLoginError('trung')).toBe('trung');
    expect(readSsoLoginError('la')).toBeNull();
    expect(readSsoLoginError(['trung'])).toBeNull();
  });
});
