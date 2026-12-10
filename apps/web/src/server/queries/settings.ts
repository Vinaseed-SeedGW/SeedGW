import 'server-only';
import type { SettingsOverview } from '@seedgw/contracts/settings';
import type { SupportContacts } from '@seedgw/contracts/support-notify';
import { assertCan } from '@/server/auth/can';
import { requireUser } from '@/server/auth/current-user';
import {
  listEmailLog,
  readDealerCodeSequence,
  readSupportNotify,
  readSystemSettings,
} from '@/server/services/settings';

export async function getSettingsOverview(): Promise<SettingsOverview> {
  const user = await requireUser();
  assertCan(user, 'admin.setting.read');

  const [settings, codeSequence] = await Promise.all([
    readSystemSettings({ fresh: true }),
    readDealerCodeSequence(),
  ]);
  return { settings, codeSequence };
}

/** Email nhận phiếu hỗ trợ, thông tin liên hệ và 20 email gần nhất ở trang Tham số. */
export async function getSupportNotifyOverview() {
  const user = await requireUser();
  assertCan(user, 'admin.setting.read');
  const [notify, log] = await Promise.all([readSupportNotify(), listEmailLog()]);
  return { notify, log, smtpConfigured: Boolean(process.env.SMTP_HOST?.trim()) };
}

/** Zalo, số điện thoại, email liên hệ trên trang Hỗ trợ; trường để trống là ẩn thẻ đó. */
export async function getSupportContacts(): Promise<SupportContacts> {
  const user = await requireUser();
  assertCan(user, 'support.request.create');
  const { zaloLink, phone, contactEmail } = await readSupportNotify();
  return { zaloLink, phone, contactEmail };
}
