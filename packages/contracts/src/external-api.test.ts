import { describe, expect, it } from 'vitest';
import {
  EXTERNAL_API_ENDPOINTS,
  fastWebhookPayload,
  hubDashboardQuery,
  hubSummaryQuery,
} from './external-api';

describe('hop dong dau cho API v1', () => {
  it('chuan hoa ma nhan vien va khoang ngay cua Hub API', () => {
    expect(hubSummaryQuery.parse({ employeeCode: ' kd001 ' })).toEqual({ employeeCode: 'KD001' });
    expect(hubSummaryQuery.parse({})).toEqual({});
    expect(hubSummaryQuery.safeParse({ employeeCode: 'kd 001' }).success).toBe(false);

    expect(
      hubDashboardQuery.parse({ from: '2026-11-01', to: '2026-11-30', employeeCode: 'ql001' }),
    ).toEqual({
      from: '2026-11-01',
      to: '2026-11-30',
      employeeCode: 'QL001',
    });
    expect(hubDashboardQuery.safeParse({ from: '01/11/2026' }).success).toBe(false);
  });

  it('kiem tra payload webhook FAST', () => {
    expect(fastWebhookPayload.parse({ event: 'PING' })).toEqual({ event: 'PING' });
    expect(
      fastWebhookPayload.parse({
        event: 'CUSTOMER_UPSERT',
        eventId: 'evt-1',
        fastCode: 'KH00123',
      }),
    ).toMatchObject({ event: 'CUSTOMER_UPSERT', fastCode: 'KH00123' });
    expect(fastWebhookPayload.safeParse({ event: 'UNKNOWN' }).success).toBe(false);
  });

  it('danh sach endpoint dau cho khong trung duong dan va phuong thuc', () => {
    const keys = EXTERNAL_API_ENDPOINTS.map((item) => `${item.method} ${item.path}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
