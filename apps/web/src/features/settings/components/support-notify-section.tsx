import { formatDateTime } from '@seedgw/contracts/format';
import {
  EMAIL_STATUS_LABEL,
  SUPPORT_EMAIL_KIND_LABEL,
  type EmailLogRow,
  type EmailStatus,
  type SupportNotifyView,
} from '@seedgw/contracts/support-notify';
import { StatusBadge, type StatusTone } from '@seedgw/ui/status-badge';
import { SettingsSection } from '@/features/settings/components/settings-section';
import {
  SendTestEmailButton,
  SupportNotifyForm,
} from '@/features/settings/components/support-notify-form';

const STATUS_TONE: Record<EmailStatus, StatusTone> = {
  PENDING: 'neutral',
  SENT: 'brand',
  FAILED: 'danger',
  NOT_CONFIGURED: 'warning',
  NO_RECIPIENT: 'warning',
};

type Overview = { notify: SupportNotifyView; log: EmailLogRow[]; smtpConfigured: boolean };

/** Khung Hỗ trợ ở trang Tham số: người nhận phiếu, liên hệ, gửi thử và 20 email gần nhất. */
export function SupportNotifySection({
  overview,
  canManage,
}: {
  overview: Overview;
  canManage: boolean;
}) {
  const { notify, log, smtpConfigured } = overview;
  return (
    <SettingsSection title="Hỗ trợ">
      {smtpConfigured ? null : (
        <p className="mb-3 rounded-md bg-warning-soft px-2.5 py-2 text-sm">
          Máy chủ chưa có tài khoản gửi thư. Phiếu vẫn ghi nhận đủ; email được gửi bù cho phiếu
          trong 3 ngày gần nhất khi cấu hình xong.
        </p>
      )}
      {canManage ? (
        <SupportNotifyForm key={notify.updatedAt ?? 'new'} notify={notify} />
      ) : (
        <dl className="grid gap-2 text-sm">
          <div>
            <dt className="text-text-muted">Email nhận phiếu hỗ trợ</dt>
            <dd>{notify.emails.length > 0 ? notify.emails.join(', ') : 'Chưa đặt'}</dd>
          </div>
          <div>
            <dt className="text-text-muted">Link Zalo</dt>
            <dd className="break-all">{notify.zaloLink || 'Không dùng'}</dd>
          </div>
          <div>
            <dt className="text-text-muted">Số điện thoại</dt>
            <dd>{notify.phone || 'Không dùng'}</dd>
          </div>
          <div>
            <dt className="text-text-muted">Email liên hệ</dt>
            <dd className="break-all">{notify.contactEmail || 'Không dùng'}</dd>
          </div>
        </dl>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">Email gần đây</h3>
        {canManage ? (
          <SendTestEmailButton disabled={notify.emails.length === 0 || !smtpConfigured} />
        ) : null}
      </div>
      {log.length === 0 ? (
        <p className="mt-2 text-sm text-text-muted">Chưa có email nào.</p>
      ) : (
        <ul className="mt-2 grid gap-2">
          {log.map((row) => (
            <li key={row.id} className="rounded-md border border-border px-3 py-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={STATUS_TONE[row.status]}>
                  {EMAIL_STATUS_LABEL[row.status]}
                </StatusBadge>
                <span className="font-bold">
                  {SUPPORT_EMAIL_KIND_LABEL[row.kind]}
                  {row.kind === 'TEST' ? '' : ` ${row.refCode ?? ''}`}
                </span>
                <span className="text-text-muted">
                  {formatDateTime(row.sentAt ?? row.createdAt)}
                  {row.attempts > 1 ? `, ${row.attempts} lần thử` : ''}
                </span>
              </div>
              {row.recipients.length > 0 ? (
                <p className="mt-1 break-all text-text-muted">Tới {row.recipients.join(', ')}</p>
              ) : null}
              {row.error ? <p className="mt-1 break-words text-danger">{row.error}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </SettingsSection>
  );
}
