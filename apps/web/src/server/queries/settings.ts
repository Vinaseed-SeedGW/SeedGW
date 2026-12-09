import 'server-only';
import type { SettingsOverview } from '@seedgw/contracts/settings';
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

/** Email nhận báo lỗi, link Zalo và 20 email gần nhất ở trang Tham số. */
export async function getSupportNotifyOverview() {
  const user = await requireUser();
  assertCan(user, 'admin.setting.read');
  const [notify, log] = await Promise.all([readSupportNotify(), listEmailLog()]);
  return { notify, log, smtpConfigured: Boolean(process.env.SMTP_HOST?.trim()) };
}

/** Link Zalo cần gấp dưới form Báo lỗi; để trống là ẩn. */
export async function getSupportZaloLink(): Promise<string> {
  const user = await requireUser();
  assertCan(user, 'support.request.create');
  return (await readSupportNotify()).zaloLink;
}
