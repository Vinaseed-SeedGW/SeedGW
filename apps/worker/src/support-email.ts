import nodemailer, { type Transporter } from 'nodemailer';
import { formatDateTime } from '@seedgw/contracts/format';
import { supportContext } from '@seedgw/contracts/support';
import {
  buildSupportEmail,
  buildTestEmail,
  SUPPORT_EMAIL_CATCH_UP_DAYS,
} from '@seedgw/contracts/support-notify';
import { db } from '@seedgw/db/client';

// A12: gửi email báo lỗi qua SMTP. Tài khoản gửi thư nằm trong biến môi trường trên máy chủ, không lưu trong
// CSDL, không hiện ra giao diện. Lỗi thì ném ra để BullMQ thử lại giãn dần; hết lượt thì ghi Lỗi hệ thống.

type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  from: string;
};

export function readSmtpConfig(env: NodeJS.ProcessEnv = process.env): SmtpConfig | null {
  const host = env.SMTP_HOST?.trim();
  const user = env.SMTP_USER?.trim() ?? '';
  const from = env.SMTP_FROM?.trim() || user;
  if (!host || !from) return null;
  const port = Number(env.SMTP_PORT?.trim() || 587);
  return {
    host,
    port: Number.isFinite(port) ? port : 587,
    // Cổng 465 dùng TLS ngay từ đầu; cổng 587 nâng lên TLS bằng STARTTLS.
    secure: env.SMTP_SECURE?.trim() ? env.SMTP_SECURE.trim() === 'true' : port === 465,
    user,
    password: env.SMTP_PASSWORD ?? '',
    from,
  };
}

let transporter: Transporter | null = null;

function smtpTransport(config: SmtpConfig): Transporter {
  transporter ??= nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: config.user ? { user: config.user, pass: config.password } : undefined,
    connectionTimeout: 20_000,
    greetingTimeout: 20_000,
    socketTimeout: 30_000,
  });
  return transporter;
}

function publicUrl(path: string): string {
  const base = (process.env.APP_PUBLIC_URL ?? process.env.AUTH_URL ?? '')
    .trim()
    .replace(/\/+$/, '');
  return `${base}${path}`;
}

/** Lỗi SMTP có thể kèm tên đăng nhập; chỉ giữ dòng đầu, bỏ địa chỉ email, cắt ngắn. */
function cleanError(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  return (text.split('\n')[0] ?? '').replace(/[\w.+-]+@[\w.-]+/g, '...').slice(0, 300);
}

async function composeSupport(
  kind: 'CREATED' | 'ESCALATED',
  code: string,
): Promise<{ subject: string; text: string; html: string } | null> {
  const request = await db.supportRequest.findUnique({
    where: { code },
    select: {
      createdAt: true,
      escalatedAt: true,
      escalationNote: true,
      context: true,
      purgedAt: true,
      requester: { select: { employeeCode: true, fullName: true } },
      orgUnit: { select: { name: true } },
      messages: {
        where: { fromRequester: true },
        orderBy: { createdAt: 'asc' },
        take: 1,
        select: { body: true },
      },
    },
  });
  if (!request || request.purgedAt) return null;
  const context = supportContext.catch({}).parse(request.context);
  const page = [context.page, context.screen, context.appVersion && `app ${context.appVersion}`]
    .filter(Boolean)
    .join(', ');
  return buildSupportEmail({
    kind,
    code,
    requesterCode: request.requester.employeeCode,
    requesterName: request.requester.fullName,
    orgUnitName: request.orgUnit?.name ?? null,
    createdAt: formatDateTime(
      (kind === 'ESCALATED'
        ? (request.escalatedAt ?? request.createdAt)
        : request.createdAt
      ).toISOString(),
    ),
    page: page || null,
    body: request.messages[0]?.body ?? '',
    escalationNote: kind === 'ESCALATED' ? request.escalationNote : null,
    link: publicUrl(`/quan-tri/ho-tro/${encodeURIComponent(code)}`),
  });
}

/**
 * Gửi một email trong nhật ký. Đã gửi rồi thì bỏ qua (chống gửi trùng khi việc chạy lại). Chưa cấu hình máy chủ
 * thư thì đánh dấu để gửi bù sau, không ném lỗi.
 */
export async function sendSupportEmail(
  messageId: string,
  attempt: { made: number; max: number },
): Promise<{ status: string }> {
  const row = await db.emailMessage.findUnique({ where: { id: messageId } });
  if (!row) return { status: 'MISSING' };
  if (row.status === 'SENT') return { status: 'SENT' };
  if (row.recipients.length === 0) {
    await db.emailMessage.update({ where: { id: row.id }, data: { status: 'NO_RECIPIENT' } });
    return { status: 'NO_RECIPIENT' };
  }
  const config = readSmtpConfig();
  if (!config) {
    await db.emailMessage.update({ where: { id: row.id }, data: { status: 'NOT_CONFIGURED' } });
    return { status: 'NOT_CONFIGURED' };
  }

  const mail =
    row.kind === 'TEST'
      ? buildTestEmail(row.refCode ?? 'quản trị', publicUrl('/quan-tri/tham-so'))
      : row.refCode && (row.kind === 'CREATED' || row.kind === 'ESCALATED')
        ? await composeSupport(row.kind, row.refCode)
        : null;
  if (!mail) {
    await db.emailMessage.update({
      where: { id: row.id },
      data: { status: 'FAILED', error: 'Không còn phiếu để gửi' },
    });
    return { status: 'FAILED' };
  }

  try {
    await smtpTransport(config).sendMail({
      from: config.from,
      to: row.recipients,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    });
  } catch (error) {
    // Lần cuối thì để FAILED; các lần trước giữ PENDING để biết còn thử lại.
    const final = attempt.made + 1 >= attempt.max;
    await db.emailMessage.update({
      where: { id: row.id },
      data: {
        status: final ? 'FAILED' : 'PENDING',
        error: cleanError(error),
        attempts: { increment: 1 },
        subject: mail.subject,
      },
    });
    throw new Error(`Gửi email ${row.refCode ?? row.kind} không được: ${cleanError(error)}`);
  }
  await db.emailMessage.update({
    where: { id: row.id },
    data: {
      status: 'SENT',
      error: null,
      sentAt: new Date(),
      attempts: { increment: 1 },
      subject: mail.subject,
    },
  });
  return { status: 'SENT' };
}

/** Dòng PENDING chưa có việc sau chừng này thì coi như việc bị mất (Redis lỗi lúc web xếp). */
const PENDING_GRACE_MS = 2 * 60_000;

export type EmailCatchUp = { messageId: string; jobId: string };

/**
 * Email chưa gửi trong 3 ngày gần nhất: việc trong hàng đợi bị mất (Redis lỗi lúc web xếp hoặc khởi động lại),
 * hoặc lúc trước chưa cấu hình máy chủ thư. Dòng PENDING dùng lại jobId là id dòng: việc cũ còn (đang chờ thử lại)
 * thì BullMQ bỏ qua, không gửi hai lần. Dòng chờ cấu hình thư dùng jobId riêng vì việc cũ đã xong.
 */
export async function pendingEmails(now = new Date()): Promise<EmailCatchUp[]> {
  const since = new Date(now.getTime() - SUPPORT_EMAIL_CATCH_UP_DAYS * 86_400_000);
  const configured = readSmtpConfig() !== null;
  const rows = await db.emailMessage.findMany({
    where: {
      createdAt: { gte: since },
      OR: [
        { status: 'PENDING', createdAt: { lt: new Date(now.getTime() - PENDING_GRACE_MS) } },
        ...(configured ? [{ status: 'NOT_CONFIGURED' }] : []),
      ],
    },
    select: { id: true, status: true },
    orderBy: { createdAt: 'asc' },
    take: 200,
  });
  return rows.map((row) => ({
    messageId: row.id,
    jobId: row.status === 'PENDING' ? row.id : `${row.id}-smtp`,
  }));
}
