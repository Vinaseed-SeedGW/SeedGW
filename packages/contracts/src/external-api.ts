import { z } from 'zod';

// Đầu chờ tích hợp v1 (30/11/2026):
// 1) Hub trung tâm công ty gọi vào SeedGW (/api/v1/hub/*) bằng COMPANY_HUB_API_KEY.
// 2) FAST Business Online đẩy sự kiện hoặc kiểm tra trạng thái (/api/v1/fast/*) bằng FAST_WEBHOOK_SECRET.

export const EXTERNAL_API_VERSION = 'v1';

export const employeeCodeParam = z
  .string()
  .trim()
  .toUpperCase()
  .min(1)
  .max(50)
  .regex(/^[A-Z0-9._-]+$/, 'Mã nhân viên không hợp lệ');

export const hubSummaryQuery = z.object({
  employeeCode: employeeCodeParam.optional(),
});
export type HubSummaryQuery = z.infer<typeof hubSummaryQuery>;

export const hubDashboardQuery = z.object({
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  employeeCode: employeeCodeParam.optional(),
  orgUnitCode: z.string().trim().min(1).max(50).optional(),
});
export type HubDashboardQuery = z.infer<typeof hubDashboardQuery>;

export const fastWebhookEventKind = z.enum([
  'PING',
  'SYNC_REQUEST',
  'CUSTOMER_UPSERT',
  'CUSTOMER_INACTIVE',
]);
export type FastWebhookEventKind = z.infer<typeof fastWebhookEventKind>;

export const fastWebhookPayload = z.object({
  event: fastWebhookEventKind,
  eventId: z.string().trim().min(1).max(100).optional(),
  occurredAt: z.iso.datetime().optional(),
  fastCode: z.string().trim().min(1).max(60).optional(),
  note: z.string().trim().max(500).optional(),
});
export type FastWebhookPayload = z.infer<typeof fastWebhookPayload>;

export type ExternalApiEndpointInfo = {
  group: 'COMPANY_HUB' | 'FAST';
  method: 'GET' | 'POST';
  path: string;
  authEnv: 'COMPANY_HUB_API_KEY' | 'FAST_WEBHOOK_SECRET';
  summary: string;
};

export const EXTERNAL_API_ENDPOINTS: readonly ExternalApiEndpointInfo[] = [
  {
    group: 'COMPANY_HUB',
    method: 'GET',
    path: '/api/v1/hub/manifest',
    authEnv: 'COMPANY_HUB_API_KEY',
    summary: 'Thông tin ứng dụng SeedGW, phiên bản, module và danh sách endpoint cho Hub công ty.',
  },
  {
    group: 'COMPANY_HUB',
    method: 'GET',
    path: '/api/v1/hub/summary',
    authEnv: 'COMPANY_HUB_API_KEY',
    summary:
      'Số việc chờ xử lý và thông báo chưa đọc theo mã nhân viên (?employeeCode=) hoặc toàn hệ thống.',
  },
  {
    group: 'COMPANY_HUB',
    method: 'GET',
    path: '/api/v1/hub/dashboard',
    authEnv: 'COMPANY_HUB_API_KEY',
    summary:
      'Chỉ số check-in, độ phủ đại lý, km và tuyến theo kỳ (?from=&to=&employeeCode=&orgUnitCode=).',
  },
  {
    group: 'FAST',
    method: 'GET',
    path: '/api/v1/fast/status',
    authEnv: 'FAST_WEBHOOK_SECRET',
    summary: 'Trạng thái kết nối FAST, lần đồng bộ gần nhất và số lượng đại lý đã ghép mã FAST.',
  },
  {
    group: 'FAST',
    method: 'POST',
    path: '/api/v1/fast/webhook',
    authEnv: 'FAST_WEBHOOK_SECRET',
    summary:
      'Đầu chờ nhận sự kiện từ FAST (PING, SYNC_REQUEST, CUSTOMER_UPSERT, CUSTOMER_INACTIVE).',
  },
];
