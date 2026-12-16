import 'server-only';
import {
  pickSsoMatch,
  ssoProfile,
  type SsoCandidate,
  type SsoLoginError,
} from '@seedgw/contracts/sso';
import { auditChanges } from '@seedgw/contracts/audit';
import { db } from '@seedgw/db/client';
import { writeAudit } from '@/server/services/audit';

export type SsoConfig = { issuer: string; clientId: string; clientSecret: string };

/** Cấu hình VNS-SSO trong biến môi trường; thiếu một biến thì tắt đăng nhập SSO. */
export function readSsoConfig(): SsoConfig | null {
  const issuer = process.env.SSO_ISSUER?.trim();
  const clientId = process.env.SSO_CLIENT_ID?.trim();
  const clientSecret = process.env.SSO_CLIENT_SECRET?.trim();
  if (!issuer || !clientId || !clientSecret) return null;
  return { issuer: issuer.replace(/\/+$/, ''), clientId, clientSecret };
}

export function isSsoEnabled(): boolean {
  return readSsoConfig() !== null;
}

const CANDIDATE_SELECT = { id: true, isActive: true, ssoSubject: true } as const;

export type SsoLoginResult =
  | {
      status: 'ok';
      user: { id: string; employeeCode: string; fullName: string; sessionVersion: number };
    }
  | { status: SsoLoginError };

async function onlyOne(rows: Promise<SsoCandidate[]>): Promise<SsoCandidate | null> {
  const found = await rows;
  return found.length === 1 ? (found[0] ?? null) : null;
}

/**
 * Tìm tài khoản SeedGW cho một lượt đăng nhập VNS-SSO, lần đầu thì ghi liên kết và nhật ký.
 * Không bao giờ tự tạo tài khoản mới.
 */
export async function resolveSsoLogin(raw: unknown, ip: string | null): Promise<SsoLoginResult> {
  const parsed = ssoProfile.safeParse(raw);
  if (!parsed.success) return { status: 'loi' };
  const profile = parsed.data;
  const username = profile.preferred_username?.trim() ?? '';
  const email = profile.email?.trim() ?? '';

  const [bySubject, byUsername, byEmail] = await Promise.all([
    db.user.findUnique({ where: { ssoSubject: profile.sub }, select: CANDIDATE_SELECT }),
    username
      ? onlyOne(
          db.user.findMany({
            where: { employeeCode: { equals: username, mode: 'insensitive' } },
            select: CANDIDATE_SELECT,
            take: 2,
          }),
        )
      : Promise.resolve(null),
    email
      ? db.user.findMany({
          where: { email: { equals: email, mode: 'insensitive' } },
          select: CANDIDATE_SELECT,
          take: 2,
        })
      : Promise.resolve([]),
  ]);

  const match = pickSsoMatch({
    subject: profile.sub,
    bySubject,
    byUsername,
    byEmail,
    emailVerified: profile.email_verified === true,
  });
  if (match.status !== 'ok') return match;

  const user = await db.user.update({
    where: { id: match.userId },
    data: match.link
      ? { ssoSubject: profile.sub, ssoUsername: username || email || null, ssoLinkedAt: new Date() }
      : { ssoUsername: username || email || null },
    select: { id: true, employeeCode: true, fullName: true, sessionVersion: true },
  });
  if (match.link) {
    await writeAudit({
      actor: { id: user.id, impersonator: null },
      action: 'user.sso-link',
      entityType: 'User',
      entityId: user.id,
      entityLabel: user.employeeCode,
      changes: auditChanges({}, { ssoUsername: username || email || null }),
      ip,
    });
  }
  return { status: 'ok', user };
}
