import { NextResponse, type NextRequest } from 'next/server';
import { APP_NAME } from '@seedgw/config/brand';
import { EXTERNAL_API_ENDPOINTS, EXTERNAL_API_VERSION } from '@seedgw/contracts/external-api';
import { FEATURES } from '@seedgw/contracts/features';
import { verifyExternalApiKey } from '@/server/auth/external-api';

export const dynamic = 'force-dynamic';

/** Đầu chờ Hub công ty: trả metadata để Hub tổng tự nhận diện và gắn SeedGW lên giao diện. */
export async function GET(request: NextRequest) {
  const denied = verifyExternalApiKey(request, ['COMPANY_HUB_API_KEY']);
  if (denied) return denied;

  const baseUrl = (process.env.AUTH_URL?.trim() || request.nextUrl.origin).replace(/\/$/, '');
  return NextResponse.json({
    apiVersion: EXTERNAL_API_VERSION,
    app: {
      code: 'seedgw',
      name: APP_NAME,
      description: 'Quản trị thị trường, check-in, tuyến viếng thăm và danh mục đại lý Vinaseed.',
      version: process.env.APP_VERSION ?? 'dev',
      baseUrl,
      entryPaths: {
        hub: '/hub',
        dashboard: '/dashboard',
        checkIn: '/kinh-doanh/check-in',
        dealers: '/kinh-doanh/dai-ly',
        customers: '/kinh-doanh/khach-hang',
        support: '/quan-tri/ho-tro',
      },
    },
    features: FEATURES,
    endpoints: EXTERNAL_API_ENDPOINTS,
    generatedAt: new Date().toISOString(),
  });
}
