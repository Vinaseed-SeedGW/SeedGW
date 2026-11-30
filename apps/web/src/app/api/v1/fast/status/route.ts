import { NextResponse, type NextRequest } from 'next/server';
import { EXTERNAL_API_VERSION } from '@seedgw/contracts/external-api';
import { apiError, verifyExternalApiKey } from '@/server/auth/external-api';
import { readExternalFastStatus } from '@/server/services/external-api';

export const dynamic = 'force-dynamic';

/** Đầu chờ kiểm tra trạng thái đồng bộ FAST cho Hub công ty hoặc hệ thống tích hợp. */
export async function GET(request: NextRequest) {
  const denied = verifyExternalApiKey(
    request,
    ['FAST_WEBHOOK_SECRET', 'COMPANY_HUB_API_KEY'],
    'x-fast-secret',
  );
  if (denied) return denied;

  try {
    const fast = await readExternalFastStatus();
    return NextResponse.json({
      apiVersion: EXTERNAL_API_VERSION,
      fast,
      generatedAt: new Date().toISOString(),
    });
  } catch {
    return apiError(500, 'INTERNAL', 'Không kiểm tra được trạng thái kết nối FAST.');
  }
}
