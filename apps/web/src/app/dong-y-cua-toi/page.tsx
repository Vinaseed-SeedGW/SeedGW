import {
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  CONSENT_ACTION_LABEL,
  CONSENT_CHANNEL_LABEL,
  LOCATION_CONSENT,
  shortConsentCode,
} from '@seedgw/contracts/consents';
import { formatDateTime } from '@seedgw/contracts/format';
import { PageHeader } from '@seedgw/ui/page-header';
import { StatusBadge } from '@seedgw/ui/status-badge';
import { ConsentPageFrame } from '@/features/consents/components/consent-page-frame';
import { OwnConsentButtons } from '@/features/consents/components/own-consent-buttons';
import { getMyConsents } from '@/server/queries/consents';

export const metadata: Metadata = { title: 'Đồng ý của tôi' };

const HEADER_CELL =
  'border-b border-border px-4 py-3 text-left text-xs font-bold tracking-wide text-brand uppercase whitespace-nowrap';
const BODY_CELL = 'border-b border-border/60 px-4 py-3.5 align-top';

export default async function MyConsentsPage() {
  const { user, status, records } = await getMyConsents();

  return (
    <ConsentPageFrame>
      <PageHeader.Root>
        <PageHeader.Heading>
          <PageHeader.Title>Đồng ý của tôi</PageHeader.Title>
          <PageHeader.Description>
            Mỗi lần bạn đồng ý hay rút lại được ghi vào sổ đồng ý, kèm toàn văn bạn đã đọc và mã
            kiểm chứng. Mở từng dòng để in hoặc lưu PDF giấy xác nhận.
          </PageHeader.Description>
        </PageHeader.Heading>
        <PageHeader.Actions>
          <Link
            href="/kiem-chung-dong-y"
            className="tech-btn-outline inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-bold"
          >
            <FileCheck2 size={16} aria-hidden />
            Kiểm chứng một mã
          </Link>
        </PageHeader.Actions>
      </PageHeader.Root>

      {/* Thẻ trạng thái đồng ý hiện tại */}
      <section
        className="tech-kpi-card tech-reveal mt-5 rounded-2xl p-5 sm:p-6"
        data-accent={status.accepted ? 'emerald' : 'warning'}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <span
              className={`flex size-12 flex-none items-center justify-center rounded-2xl ${
                status.accepted
                  ? 'bg-tech-mint-soft text-brand ring-1 ring-tech-emerald/25'
                  : 'bg-warning-soft text-text ring-1 ring-warning/45'
              }`}
            >
              {status.accepted ? (
                <ShieldCheck size={24} aria-hidden />
              ) : (
                <ShieldAlert size={24} aria-hidden />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-text">{LOCATION_CONSENT.title}</h2>
                <StatusBadge
                  tone={status.accepted ? 'brand' : 'warning'}
                  icon={
                    status.accepted ? (
                      <CheckCircle2 size={13} aria-hidden />
                    ) : (
                      <ShieldAlert size={13} aria-hidden />
                    )
                  }
                >
                  {status.accepted ? 'Đã đồng ý' : 'Chưa đồng ý'}
                </StatusBadge>
              </div>
              <p className="mt-1 text-sm text-text-muted">
                {status.accepted && status.acceptedAt
                  ? `Bạn đã đồng ý lúc ${formatDateTime(status.acceptedAt)}.`
                  : 'Bạn chưa đồng ý hoặc đã rút lại đồng ý.'}
              </p>
            </div>
          </div>

          {user.impersonator ? (
            <p className="rounded-xl bg-surface-subtle px-3.5 py-2 text-sm text-text-muted">
              Đang đăng nhập thay nên không đồng ý hay rút lại thay người khác được.
            </p>
          ) : (
            <OwnConsentButtons accepted={status.accepted} />
          )}
        </div>

        <details className="group mt-5 rounded-xl border border-border/80 bg-tech-tint/55 p-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-bold text-brand">
            <span className="inline-flex items-center gap-2">
              <Sparkles size={16} className="text-tech-emerald" aria-hidden />
              Xem toàn văn nội dung đồng ý
            </span>
            <ChevronDown
              size={18}
              aria-hidden
              className="transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="mt-3 space-y-3 border-t border-border/70 pt-3 text-sm">
            <p className="text-text">{LOCATION_CONSENT.intro}</p>
            {LOCATION_CONSENT.sections.map((section) => (
              <div key={section.heading} className="rounded-xl bg-surface p-3.5">
                <h3 className="font-bold text-brand">{section.heading}</h3>
                <ul className="mt-1.5 ml-5 grid list-disc gap-1 text-text-muted">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </details>
      </section>

      {/* Sổ đồng ý */}
      <section className="tech-reveal tech-delay-1 mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold text-brand">Sổ đồng ý của bạn</h2>
            <StatusBadge tone="neutral">{records.length} bản ghi</StatusBadge>
          </div>
          <Link
            href="/kiem-chung-dong-y"
            className="text-sm font-bold text-brand hover:text-tech-emerald hover:underline"
          >
            Kiểm chứng một mã
          </Link>
        </div>

        {records.length === 0 ? (
          <div className="tech-panel rounded-2xl p-8 text-center text-text-muted">
            Chưa có lần đồng ý hay rút lại nào.
          </div>
        ) : (
          <div className="tech-panel overflow-x-auto rounded-2xl">
            <table className="w-full text-left text-sm">
              <thead className="bg-tech-tint/85">
                <tr>
                  <th className={HEADER_CELL}>Thời điểm</th>
                  <th className={HEADER_CELL}>Hành động</th>
                  <th className={`${HEADER_CELL} max-md:hidden`}>Kênh</th>
                  <th className={HEADER_CELL}>Mã kiểm chứng</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr
                    key={record.id}
                    className="transition-colors hover:bg-tech-mint-soft/35 last:[&>td]:border-b-0"
                  >
                    <td className={`${BODY_CELL} font-bold whitespace-nowrap text-text`}>
                      {formatDateTime(record.recordedAt)}
                    </td>
                    <td className={BODY_CELL}>
                      <StatusBadge tone={record.action === 'ACCEPT' ? 'brand' : 'warning'}>
                        {CONSENT_ACTION_LABEL[record.action]}
                      </StatusBadge>
                    </td>
                    <td className={`${BODY_CELL} text-text-muted max-md:hidden`}>
                      {CONSENT_CHANNEL_LABEL[record.channel]}
                      {record.deviceName ? `, ${record.deviceName}` : ''}
                    </td>
                    <td className={BODY_CELL}>
                      <Link
                        href={`/giay-xac-nhan-dong-y/${record.id}`}
                        className="inline-flex items-center rounded-full bg-tech-mint-soft/80 px-3 py-1 text-xs font-bold whitespace-nowrap text-brand ring-1 ring-tech-emerald/25 transition-colors hover:bg-brand hover:text-primary-foreground"
                      >
                        {shortConsentCode(record.recordHash)}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </ConsentPageFrame>
  );
}
