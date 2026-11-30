import { NextResponse, type NextRequest } from 'next/server';
import { APP_NAME } from '@seedgw/config/brand';
import { EXTERNAL_API_VERSION, hubSummaryQuery } from '@seedgw/contracts/external-api';
import { apiError, verifyExternalApiKey } from '@/server/auth/external-api';
import { readExternalHubSummary } from '@/server/services/external-api';

export const dynamic = 'force-dynamic';

/** Đầu chờ Hub công ty: tóm tắt việc chờ xử lý và check-in hôm nay theo nhân viên hoặc toàn hệ thống. */
export async function GET(request: NextRequest) {
  const denied = verifyExternalApiKey(request, ['COMPANY_HUB_API_KEY']);
  if (denied) return denied;

  const parsed = hubSummaryQuery.safeParse({
    employeeCode: request.nextUrl.searchParams.get('employeeCode') ?? undefined,
  });
  if (!parsed.success) {
    return apiError(400, 'VALIDATION', 'Tham số truy vấn không hợp lệ.', parsed.error.flatten());
  }

  try {
    const result = await readExternalHubSummary(parsed.data);
    if (!result.ok) {
      return apiError(404, 'NOT_FOUND', 'Không tìm thấy tài khoản đang hoạt động theo mã này.');
    }
    return NextResponse.json({
      apiVersion: EXTERNAL_API_VERSION,
      app: APP_NAME,
      ...result.data,
      generatedAt: new Date().toISOString(),
    });
  } catch {
    return apiError(500, 'INTERNAL', 'Không tổng hợp được số liệu tóm tắt Hub.');
  }
}
