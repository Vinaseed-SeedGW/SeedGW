import 'server-only';
import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { widestDataScope, type DataScope } from '@seedgw/contracts/access';
import { db } from '@seedgw/db/client';
import { getOrgUnitTreeIds, getTeamUserIds } from '@seedgw/db/org-units';
import { scopedDb, type ScopedDb } from '@seedgw/db/scoped-client';

export type ExternalAuthEnv = 'COMPANY_HUB_API_KEY' | 'FAST_WEBHOOK_SECRET';

export function apiError(
  status: number,
  code: 'UNAUTHENTICATED' | 'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION' | 'INTEGRATION' | 'INTERNAL',
  message: string,
  details?: unknown,
): NextResponse {
  return NextResponse.json(
    { code, message, ...(details !== undefined ? { details } : {}) },
    { status },
  );
}

function readToken(request: NextRequest, extraHeader?: string): string | null {
  const auth = request.headers.get('authorization');
  if (auth && auth.toLowerCase().startsWith('bearer ')) {
    const bearer = auth.slice(7).trim();
    if (bearer.length > 0) return bearer;
  }
  if (extraHeader) {
    const custom = request.headers.get(extraHeader)?.trim();
    if (custom) return custom;
  }
  const fallback = request.headers.get('x-api-key')?.trim();
  return fallback || null;
}

function safeEquals(a: string, b: string): boolean {
  const left = Buffer.from(a, 'utf8');
  const right = Buffer.from(b, 'utf8');
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/**
 * Xác thực đầu chờ API v1 bằng khoá chia sẻ trong biến môi trường.
 * Chưa cấu hình khoá thì luôn từ chối 503 để không mở cửa mặc định.
 */
export function verifyExternalApiKey(
  request: NextRequest,
  envNames: readonly ExternalAuthEnv[],
  extraHeader?: string,
): NextResponse | null {
  const configured = envNames
    .map((name) => process.env[name]?.trim() ?? '')
    .filter((value) => value.length >= 16);
  if (configured.length === 0) {
    return apiError(
      503,
      'INTEGRATION',
      'Đầu chờ API chưa được bật khoá truy cập trên máy chủ SeedGW.',
    );
  }
  const provided = readToken(request, extraHeader);
  if (!provided) {
    return apiError(401, 'UNAUTHENTICATED', 'Thiếu khoá xác thực API trong header.');
  }
  if (!configured.some((secret) => safeEquals(provided, secret))) {
    return apiError(403, 'FORBIDDEN', 'Khoá xác thực API không hợp lệ.');
  }
  return null;
}

export type ExternalUserContext = {
  id: string;
  employeeCode: string;
  fullName: string;
  orgUnitId: string | null;
  orgUnitName: string | null;
  dataScope: DataScope;
  permissions: ReadonlySet<string>;
  scoped: ScopedDb;
};

/** Dựng phạm vi dữ liệu thật của một nhân viên để Hub công ty luôn nhận đúng dữ liệu người đó được xem. */
export async function resolveExternalUser(
  employeeCode: string,
): Promise<ExternalUserContext | null> {
  const record = await db.user.findUnique({
    where: { employeeCode },
    select: {
      id: true,
      employeeCode: true,
      fullName: true,
      orgUnitId: true,
      orgUnit: { select: { name: true } },
      isActive: true,
      roles: {
        select: {
          role: {
            select: { dataScope: true, permissions: { select: { code: true } } },
          },
        },
      },
    },
  });
  if (!record || !record.isActive) return null;

  const roles = record.roles.map((row) => row.role);
  const dataScope = widestDataScope(roles.map((role) => role.dataScope));
  const permissions = new Set(roles.flatMap((role) => role.permissions.map((p) => p.code)));
  const orgUnitTreeIds =
    dataScope === 'ORG_UNIT_TREE' && record.orgUnitId
      ? await getOrgUnitTreeIds(record.orgUnitId)
      : [];
  const teamUserIds = dataScope === 'TEAM' ? await getTeamUserIds(record.id) : [];

  return {
    id: record.id,
    employeeCode: record.employeeCode,
    fullName: record.fullName,
    orgUnitId: record.orgUnitId,
    orgUnitName: record.orgUnit?.name ?? null,
    dataScope,
    permissions,
    scoped: scopedDb({
      dataScope,
      userId: record.id,
      orgUnitId: record.orgUnitId,
      orgUnitTreeIds,
      teamUserIds,
    }),
  };
}

/** Client toàn công ty dùng khi Hub công ty gọi báo cáo tổng (không truyền employeeCode). */
export function systemWideScopedDb(): ScopedDb {
  return scopedDb({
    dataScope: 'ALL',
    userId: '00000000-0000-0000-0000-000000000000',
    orgUnitId: null,
    orgUnitTreeIds: [],
    teamUserIds: [],
  });
}
