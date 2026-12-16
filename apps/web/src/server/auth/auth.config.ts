import type { NextAuthConfig } from 'next-auth';
import { REMEMBER_LOGIN_DAYS, SESSION_IDLE_HOURS } from '@seedgw/contracts/auth';
import { DEFAULT_LANDING_PATH } from '@seedgw/contracts/landing';
import { SSO_PROVIDER_ID } from '@seedgw/contracts/sso';

// Hạn dài nhất của JWT và cookie là hạn Ghi nhớ đăng nhập; phiên không ghi nhớ bị cắt ở callback jwt.
const SESSION_MAX_AGE_SECONDS = REMEMBER_LOGIN_DAYS * 86_400;
const SESSION_IDLE_SECONDS = SESSION_IDLE_HOURS * 3_600;

// File nay chay o middleware nen khong duoc import database hoac argon2.
export const authConfig = {
  trustHost: true,
  session: { strategy: 'jwt', maxAge: SESSION_MAX_AGE_SECONDS },
  // Lỗi đăng nhập qua VNS-SSO (huỷ, hết hạn) quay về trang đăng nhập kèm ?error=, không dùng trang lỗi mặc định.
  pages: { signIn: '/login', error: '/login' },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const isLoggedIn = Boolean(auth?.user);
      if (request.nextUrl.pathname === '/login') {
        return isLoggedIn
          ? Response.redirect(new URL(DEFAULT_LANDING_PATH, request.nextUrl))
          : true;
      }
      return isLoggedIn;
    },
    // Chi lay du lieu luc dang nhap. Du lieu gui len qua trigger update do client kiem soat.
    jwt({ token, user, account }) {
      const now = Math.floor(Date.now() / 1000);
      if (user?.id) {
        const viaSso = account?.provider === SSO_PROVIDER_ID;
        token.authMethod = viaSso ? 'sso' : 'password';
        // Với VNS-SSO, Auth.js thay user.id bằng UUID ngẫu nhiên; id tài khoản SeedGW do profile() trả về nằm ở
        // account.providerAccountId (auth.ts).
        token.userId = viaSso && account ? account.providerAccountId : user.id;
        token.employeeCode = user.employeeCode;
        token.fullName = user.fullName;
        token.sessionVersion = user.sessionVersion;
        token.remember = user.remember === true;
      }
      // Không ghi nhớ: bỏ không quá 12 giờ thì thoát. Nằm trong JWT đã ký nên sửa cookie lựa chọn không kéo dài được.
      if (!token.remember && token.lastActive !== undefined) {
        if (now - token.lastActive > SESSION_IDLE_SECONDS) return null;
      }
      token.lastActive = now;
      return token;
    },
    session({ session, token }) {
      session.user.id = token.userId;
      session.user.employeeCode = token.employeeCode;
      session.user.fullName = token.fullName;
      session.user.sessionVersion = token.sessionVersion;
      session.user.authMethod = token.authMethod ?? 'password';
      return session;
    },
  },
} satisfies NextAuthConfig;
