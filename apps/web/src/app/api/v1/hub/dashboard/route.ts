import { NextResponse, type NextRequest } from 'next/server';
import { APP_NAME } from '@seedgw/config/brand';
import { EXTERNAL_API_VERSION, hubDashboardQuery } from '@seedgw/contracts/external-api';
import { apiError, verifyExternalApiKey } from '@/server/auth/external-api';
import { readExternalHubDashboard } from '@/server/services/external-api';

export const dynamic = 'force-dynamic';

/** Đầu chờ Hub công ty: số liệu Dashboard check-in gọn để nhúng widget lên Hub tổng của công ty. */
export async function GET(request: NextRequest) {
  const denied = verifyExternalApiKey(request, ['COMPANY_HUB_API_KEY']);
  if (denied) return denied;

  const parsed = hubDashboardQuery.safeParse({
    from: request.nextUrl.searchParams.get('from') ?? undefined,
    to: request.nextUrl.searchParams.get('to') ?? undefined,
    employeeCode: request.nextUrl.searchParams.get('employeeCode') ?? undefined,
    orgUnitCode: request.nextUrl.searchParams.get('orgUnitCode') ?? undefined,
  });
  if (!parsed.success) {
    return apiError(
      400,
      'VALIDATION',
      'Tham số lọc Dashboard không hợp lệ.',
      parsed.error.flatten(),
    );
  }

  try {
    const result = await readExternalHubDashboard(parsed.data);
    if (!result.ok) {
      const message =
        result.reason === 'UNIT_NOT_FOUND'
          ? 'Không tìm thấy đơn vị theo mã orgUnitCode.'
          : 'Không tìm thấy tài khoản đang hoạt động theo mã này.';
      return apiError(404, 'NOT_FOUND', message);
    }
    return NextResponse.json({
      apiVersion: EXTERNAL_API_VERSION,
      app: APP_NAME,
      ...result.data,
      generatedAt: new Date().toISOString(),
    });
  } catch {
    return apiError(500, 'INTERNAL', 'Không lấy được số liệu Dashboard cho Hub công ty.');
  }
}
