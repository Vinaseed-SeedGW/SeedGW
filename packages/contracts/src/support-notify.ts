import { z } from 'zod';

// A12 (quyết định 37): mỗi phiếu hỗ trợ mới và mỗi phiếu được chuyển lên gửi một email tới địa chỉ quản trị đặt ở
// Quản trị, Tham số. Gửi qua worker, thử lại giãn dần, không gửi trùng theo mã phiếu.

export const SUPPORT_NOTIFY_SETTINGS_KEY = 'supportNotify';
export const SUPPORT_EMAIL_QUEUE = 'support-email';
export const MAX_NOTIFY_EMAILS = 10;
/** Nội dung trong email cắt ở chừng này ký tự, xem đủ qua link. */
export const SUPPORT_EMAIL_BODY_MAX = 500;
/** Phiếu tạo lúc chưa cấu hình máy chủ thư được gửi bù khi worker khởi động lại trong chừng này ngày. */
export const SUPPORT_EMAIL_CATCH_UP_DAYS = 3;

export const supportEmailKind = z.enum(['CREATED', 'ESCALATED', 'TEST']);
export type SupportEmailKind = z.infer<typeof supportEmailKind>;

export const SUPPORT_EMAIL_KIND_LABEL: Record<SupportEmailKind, string> = {
  CREATED: 'Yêu cầu hỗ trợ mới',
  ESCALATED: 'Yêu cầu hỗ trợ được chuyển lên',
  TEST: 'Email thử',
};

/** Trạng thái một email trong bảng email_messages. */
export const emailStatus = z.enum(['PENDING', 'SENT', 'FAILED', 'NOT_CONFIGURED', 'NO_RECIPIENT']);
export type EmailStatus = z.infer<typeof emailStatus>;
export const EMAIL_STATUS_LABEL: Record<EmailStatus, string> = {
  PENDING: 'Đang chờ gửi',
  SENT: 'Đã gửi',
  FAILED: 'Gửi không được',
  NOT_CONFIGURED: 'Chưa cấu hình máy chủ thư',
  NO_RECIPIENT: 'Chưa đặt người nhận',
};

/** Khoá chống gửi trùng: một email cho mỗi phiếu mới, một email cho mỗi lần chuyển lên. */
export function supportEmailKey(kind: Exclude<SupportEmailKind, 'TEST'>, code: string): string {
  return `support-${kind.toLowerCase()}-${code}`;
}

export type EmailLogRow = {
  id: string;
  kind: SupportEmailKind;
  refCode: string | null;
  recipients: string[];
  status: EmailStatus;
  error: string | null;
  attempts: number;
  createdAt: string;
  sentAt: string | null;
};
export const EMAIL_LOG_SIZE = 20;

export type SupportEmailJob = { messageId: string };

const email = z.email('Địa chỉ email không đúng');

/** Tách chuỗi nhiều địa chỉ cách nhau dấu phẩy, chấm phẩy hoặc xuống dòng; bỏ trùng, chữ thường. */
export function splitEmailList(text: string): string[] {
  return [
    ...new Set(
      text
        .split(/[,;\n]/)
        .map((part) => part.trim().toLowerCase())
        .filter((part) => part.length > 0),
    ),
  ];
}

const zaloLink = z
  .string()
  .trim()
  .max(200)
  .refine(
    (value) => value === '' || /^https:\/\/zalo\.me\/[A-Za-z0-9._-]+$/.test(value),
    'Link Zalo có dạng https://zalo.me/ kèm số điện thoại hoặc mã nhóm',
  );

/** Số điện thoại hỗ trợ: chữ số, có thể có dấu cộng đầu, dấu cách hoặc dấu chấm; 8 tới 15 chữ số. */
const supportPhone = z
  .string()
  .trim()
  .max(30)
  .refine(
    (value) => value === '' || (/^\+?[0-9 .]+$/.test(value) && /^(\D*\d){8,15}\D*$/.test(value)),
    'Số điện thoại gồm 8 tới 15 chữ số, có thể có dấu cách hoặc dấu chấm',
  );

const supportEmail = z
  .string()
  .trim()
  .toLowerCase()
  .max(200)
  .refine((value) => value === '' || email.safeParse(value).success, 'Địa chỉ email không đúng');

// 10/12/2026: trang Hỗ trợ hiện Zalo, số điện thoại và email liên hệ. Hai trường mới có mặc định rỗng để giá trị đã
// lưu trước đó vẫn đọc được.
export const supportNotifySettings = z.object({
  emails: z.array(email).max(MAX_NOTIFY_EMAILS),
  zaloLink: zaloLink,
  phone: supportPhone.default(''),
  contactEmail: supportEmail.default(''),
});
export type SupportNotifySettings = z.infer<typeof supportNotifySettings>;

export type SupportNotifyView = SupportNotifySettings & { updatedAt: string | null };

export const DEFAULT_SUPPORT_NOTIFY: SupportNotifySettings = {
  emails: [],
  zaloLink: '',
  phone: '',
  contactEmail: '',
};

/** Thông tin liên hệ hiện trên trang Hỗ trợ; trường rỗng là ẩn thẻ đó. */
export type SupportContacts = Pick<SupportNotifySettings, 'zaloLink' | 'phone' | 'contactEmail'>;

/** Đường dẫn gọi điện: bỏ dấu cách và dấu chấm. */
export function phoneHref(phone: string): string {
  return `tel:${phone.replace(/[ .]/g, '')}`;
}

/** Đọc giá trị đã lưu; dòng hỏng hoặc thiếu thì coi như chưa đặt. */
export function resolveSupportNotify(value: unknown): SupportNotifySettings {
  const parsed = supportNotifySettings.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_SUPPORT_NOTIFY;
}

export const saveSupportNotifyInput = z.object({
  emails: z
    .string()
    .max(2000)
    .transform((text, ctx) => {
      const list = splitEmailList(text);
      // Báo lỗi gắn vào ô emails (không theo từng phần tử) để form hiện được ngay dưới ô.
      const wrong = list.find((value) => !email.safeParse(value).success);
      if (wrong) {
        ctx.addIssue({ code: 'custom', message: `Địa chỉ email không đúng: ${wrong}` });
        return z.NEVER;
      }
      if (list.length > MAX_NOTIFY_EMAILS) {
        ctx.addIssue({ code: 'custom', message: `Tối đa ${MAX_NOTIFY_EMAILS} địa chỉ` });
        return z.NEVER;
      }
      return list;
    }),
  zaloLink,
  phone: supportPhone,
  contactEmail: supportEmail,
});
export type SaveSupportNotifyInput = z.infer<typeof saveSupportNotifyInput>;

/** Form trên trang Tham số: địa chỉ để trong một ô, cách nhau dấu phẩy. */
export const supportNotifyForm = z.object({
  emails: z.string().max(2000),
  zaloLink: z.string().max(200),
  phone: z.string().max(30),
  contactEmail: z.string().max(200),
});
export type SupportNotifyForm = z.infer<typeof supportNotifyForm>;

export type SupportEmailFacts = {
  kind: Exclude<SupportEmailKind, 'TEST'>;
  code: string;
  requesterCode: string;
  requesterName: string;
  orgUnitName: string | null;
  createdAt: string;
  page: string | null;
  body: string;
  escalationNote: string | null;
  link: string;
};

function clip(text: string, max: number): string {
  const clean = text.trim();
  return clean.length > max ? `${clean.slice(0, max - 3).trimEnd()}...` : clean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Nội dung email báo lỗi: mã phiếu, người gửi, đơn vị, giờ, trang đang mở, nội dung tối đa 500 ký tự, link mở
 * phiếu. Không đính kèm ảnh, không có mật khẩu hay token.
 */
export function buildSupportEmail(facts: SupportEmailFacts): {
  subject: string;
  text: string;
  html: string;
} {
  const title = SUPPORT_EMAIL_KIND_LABEL[facts.kind];
  const rows: Array<[string, string]> = [
    ['Mã phiếu', facts.code],
    ['Người gửi', `${facts.requesterName} (${facts.requesterCode})`],
    ['Đơn vị', facts.orgUnitName ?? 'Chưa có đơn vị'],
    ['Thời gian', facts.createdAt],
    ...(facts.page ? ([['Trang hoặc màn hình', facts.page]] as Array<[string, string]>) : []),
    ...(facts.escalationNote
      ? ([['Lý do chuyển lên', clip(facts.escalationNote, SUPPORT_EMAIL_BODY_MAX)]] as Array<
          [string, string]
        >)
      : []),
  ];
  const body = clip(facts.body, SUPPORT_EMAIL_BODY_MAX);
  const text = [
    `${title} ${facts.code}`,
    '',
    ...rows.map(([label, value]) => `${label}: ${value}`),
    '',
    'Nội dung:',
    body,
    '',
    `Mở phiếu: ${facts.link}`,
  ].join('\n');
  const html = [
    `<p><strong>${escapeHtml(title)} ${escapeHtml(facts.code)}</strong></p>`,
    '<table cellpadding="4" style="border-collapse:collapse">',
    ...rows.map(
      ([label, value]) => `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`,
    ),
    '</table>',
    `<p style="white-space:pre-wrap">${escapeHtml(body)}</p>`,
    `<p><a href="${escapeHtml(facts.link)}">Mở phiếu ${escapeHtml(facts.code)}</a></p>`,
  ].join('');
  return { subject: `[SeedGW] ${title} ${facts.code}`, text, html };
}

/** Email thử từ trang Tham số, để kiểm tra máy chủ thư và người nhận. */
export function buildTestEmail(
  sentBy: string,
  link: string,
): {
  subject: string;
  text: string;
  html: string;
} {
  const line = `Email thử từ SeedGW, gửi bởi ${sentBy}. Nhận được email này là máy chủ thư đã cấu hình đúng.`;
  return {
    subject: '[SeedGW] Email thử',
    text: `${line}\n\n${link}`,
    html: `<p>${escapeHtml(line)}</p><p><a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p>`,
  };
}
