import { NextResponse, type NextRequest } from 'next/server';
import { EXTERNAL_API_VERSION, fastWebhookPayload } from '@seedgw/contracts/external-api';
import { apiError, verifyExternalApiKey } from '@/server/auth/external-api';
import { receiveFastWebhookEvent } from '@/server/services/external-api';

export const dynamic = 'force-dynamic';

/**
 * Đầu chờ nhận sự kiện từ FAST Business Online trong tương lai.
 * Xác thực bằng FAST_WEBHOOK_SECRET (header X-Fast-Secret hoặc Authorization: Bearer).
 */
export async function POST(request: NextRequest) {
  const denied = verifyExternalApiKey(request, ['FAST_WEBHOOK_SECRET'], 'x-fast-secret');
  if (denied) return denied;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, 'VALIDATION', 'Nội dung JSON không hợp lệ.');
  }

  const parsed = fastWebhookPayload.safeParse(body);
  if (!parsed.success) {
    return apiError(
      400,
      'VALIDATION',
      'Dữ liệu sự kiện FAST không hợp lệ.',
      parsed.error.flatten(),
    );
  }

  const data = parsed.data;
  if (data.event === 'PING') {
    return NextResponse.json({
      apiVersion: EXTERNAL_API_VERSION,
      ok: true,
      event: data.event,
      receivedAt: new Date().toISOString(),
    });
  }

  try {
    const result = await receiveFastWebhookEvent(data);
    return NextResponse.json(
      { apiVersion: EXTERNAL_API_VERSION, ok: true, ...result },
      { status: result.duplicate ? 200 : 202 },
    );
  } catch {
    return apiError(500, 'INTERNAL', 'Không ghi nhận được sự kiện từ FAST.');
  }
}
