import 'server-only';
import { cookies, headers } from 'next/headers';
import NextAuth, { CredentialsSignin, type User } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Keycloak from 'next-auth/providers/keycloak';
import { loginInput, REMEMBER_LOGIN_COOKIE } from '@seedgw/contracts/auth';
import { SSO_PROVIDER_ID, SSO_PROVIDER_NAME } from '@seedgw/contracts/sso';
import { checkCredentials } from '@/server/services/credentials';
import { isIpBlocked, recordIpFailure } from '@/server/services/login-rate-limit';
import { readSsoConfig, resolveSsoLogin } from '@/server/services/sso';
import { authConfig } from './auth.config';

export const LOGIN_LOCKED_CODE = 'login_locked';
// Mã tạm cho lượt SSO không khớp tài khoản; callback signIn đổi thành chuyển về /login?sso=<mã lỗi>.
const SSO_REJECT_PREFIX = 'sso-tu-choi:';

class LoginLockedError extends CredentialsSignin {
  override code = LOGIN_LOCKED_CODE;
}

function ssoProvider() {
  const config = readSsoConfig();
  if (!config) return [];
  return [
    Keycloak({
      id: SSO_PROVIDER_ID,
      name: SSO_PROVIDER_NAME,
      issuer: config.issuer,
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      authorization: { params: { scope: 'openid profile email' } },
      async profile(profile): Promise<User> {
        const requestHeaders = await headers();
        const ip = requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
        const result = await resolveSsoLogin(profile, ip);
        if (result.status !== 'ok') {
          return {
            id: `${SSO_REJECT_PREFIX}${result.status}`,
            employeeCode: '',
            fullName: '',
            sessionVersion: -1,
          };
        }
        // Lựa chọn Ghi nhớ đăng nhập đặt vào cookie trước khi chuyển sang VNS-SSO (ssoLoginAction).
        const remember = (await cookies()).get(REMEMBER_LOGIN_COOKIE)?.value === '1';
        return { ...result.user, remember };
      },
    }),
  ];
}

export const { auth, handlers, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    signIn({ account }) {
      if (account?.provider !== SSO_PROVIDER_ID) return true;
      // id do profile() trả về nằm ở providerAccountId; user.id là UUID ngẫu nhiên của Auth.js.
      const id = account.providerAccountId;
      return id.startsWith(SSO_REJECT_PREFIX)
        ? `/login?sso=${id.slice(SSO_REJECT_PREFIX.length)}`
        : true;
    },
  },
  providers: [
    Credentials({
      credentials: { employeeCode: {}, password: {}, remember: {} },
      async authorize(raw, request) {
        const parsed = loginInput.safeParse(raw);
        if (!parsed.success) return null;

        // D6: một máy sai quá nhiều lần với nhiều mã nhân viên thì tạm chặn theo IP.
        const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
        if (await isIpBlocked(ip)) throw new LoginLockedError();
        const result = await checkCredentials(parsed.data.employeeCode, parsed.data.password);
        if (result.status === 'locked') throw new LoginLockedError();
        if (result.status === 'invalid') await recordIpFailure(ip);
        return result.status === 'ok' ? { ...result.user, remember: parsed.data.remember } : null;
      },
    }),
    ...ssoProvider(),
  ],
});
