import type { Metadata } from 'next';
import { readSsoLoginError, SSO_LOGIN_ERROR_MESSAGE } from '@seedgw/contracts/sso';
import { AuthPageLayout } from '@/features/auth/components/auth-page-layout';
import { LoginForm } from '@/features/auth/components/login-form';
import { SsoLoginButton, SsoLoginNotice } from '@/features/auth/components/sso-login';
import { isSsoEnabled } from '@/server/services/sso';

export const metadata: Metadata = { title: 'Đăng nhập' };

type LoginPageProps = {
  searchParams: Promise<{
    callbackUrl?: string | string[];
    sso?: string | string[];
    error?: string | string[];
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { callbackUrl, sso, error } = await searchParams;
  const ssoEnabled = isSsoEnabled();
  // ?error= do Auth.js gắn khi lượt VNS-SSO bị huỷ hoặc hỏng giữa chừng.
  const ssoError = readSsoLoginError(sso) ?? (error ? 'loi' : null);

  return (
    <AuthPageLayout title="Đăng nhập">
      <LoginForm
        callbackUrl={typeof callbackUrl === 'string' ? callbackUrl : undefined}
        notice={ssoError ? <SsoLoginNotice message={SSO_LOGIN_ERROR_MESSAGE[ssoError]} /> : null}
        alternative={ssoEnabled ? <SsoLoginButton /> : null}
      />
    </AuthPageLayout>
  );
}
