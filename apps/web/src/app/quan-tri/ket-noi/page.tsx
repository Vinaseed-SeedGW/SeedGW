import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { EXTERNAL_API_ENDPOINTS } from '@seedgw/contracts/external-api';
import {
  FAST_SYNC_STATUS_LABEL,
  type FastOverview,
  type FastSyncStatus,
} from '@seedgw/contracts/fast';
import { formatDateTime, formatNumber } from '@seedgw/contracts/format';
import { PageHeader } from '@seedgw/ui/page-header';
import { StatusBadge, type StatusTone } from '@seedgw/ui/status-badge';
import { FastConnectionFormEdit } from '@/features/connections/components/fast-connection-form';
import { FastSyncNowButton } from '@/features/connections/components/fast-sync-now';
import { can, requirePermission } from '@/server/auth/can';
import { getFastOverview } from '@/server/queries/fast';
import { APP_NAME } from '@seedgw/config/brand';
import { FEATURES } from '@seedgw/contracts/features';

export const metadata: Metadata = { title: 'Kết nối' };

const STATUS_TONE: Record<FastSyncStatus, StatusTone> = {
  RUNNING: 'warning',
  OK: 'brand',
  FAILED: 'danger',
  SKIPPED: 'neutral',
};

function Section({
  title,
  children,
  aside,
}: {
  title: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="rounded-md border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{title}</h2>
        {aside}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-sm text-text-muted">{label}</dt>
      <dd className="text-xl font-bold">{value}</dd>
    </div>
  );
}

function ConnectionSummary({ overview }: { overview: FastOverview }) {
  const { connection } = overview;
  if (!connection.configured) return <p className="text-text-muted">Chưa nhập cấu hình FAST.</p>;
  return (
    <dl className="grid gap-2 sm:grid-cols-[160px_1fr]">
      <dt className="text-text-muted">Địa chỉ API</dt>
      <dd className="break-all">{connection.baseUrl}</dd>
      <dt className="text-text-muted">Tên đăng nhập</dt>
      <dd>{connection.username}</dd>
      <dt className="text-text-muted">Đồng bộ</dt>
      <dd>{connection.enabled ? 'Đang bật' : 'Đang tắt'}</dd>
    </dl>
  );
}

export default async function ConnectionsPage() {
  if (!FEATURES.advancedAdmin) notFound();
  const user = await requirePermission('admin.connection.read');
  const canManage = can(user, 'admin.connection.manage');
  const overview = await getFastOverview();
  const { stats } = overview;
  const externalStatus = {
    hubKeyReady: (process.env.COMPANY_HUB_API_KEY?.trim().length ?? 0) >= 16,
    fastWebhookReady: (process.env.FAST_WEBHOOK_SECRET?.trim().length ?? 0) >= 16,
    vietmapGeocodeReady: Boolean(process.env.VIETMAP_API_KEY?.trim()),
    vietmapTileReady: Boolean(
      process.env.MAP_TILE_URL?.trim() && process.env.MAP_TILE_API_KEY?.trim(),
    ),
  };

  return (
    <>
      <PageHeader.Root>
        <PageHeader.Heading>
          <PageHeader.Title>Kết nối</PageHeader.Title>
          <PageHeader.Description>
            Đồng bộ danh mục khách hàng từ FAST Business Online sang {APP_NAME} theo API FAST cấp
            (đặc tả bản 1.7). FAST là gốc cho tên, địa chỉ, điện thoại, mã số thuế, trạng thái;{' '}
            {APP_NAME} giữ tên, địa chỉ và toạ độ điểm check-in. Công nợ, hoá đơn tạm chưa đồng bộ.
          </PageHeader.Description>
        </PageHeader.Heading>
      </PageHeader.Root>

      <div className="mt-5 grid max-w-5xl gap-4 xl:grid-cols-2">
        <Section title="Cấu hình FAST">
          {canManage ? (
            <FastConnectionFormEdit
              key={overview.connection.updatedAt ?? 'moi'}
              connection={overview.connection}
            />
          ) : (
            <ConnectionSummary overview={overview} />
          )}
          {overview.connection.updatedAt ? (
            <p className="mt-3 text-sm text-text-muted">
              Lưu lần cuối {formatDateTime(overview.connection.updatedAt)}. Mật khẩu được mã hoá
              trước khi lưu.
            </p>
          ) : null}
        </Section>

        <Section title="Đồng bộ khách hàng" aside={canManage ? <FastSyncNowButton /> : null}>
          <dl className="grid grid-cols-2 gap-3">
            <Stat label="Khách hàng nhận từ FAST" value={formatNumber(stats.fastCustomers)} />
            <Stat
              label={`Đã ghép với điểm check-in ${APP_NAME}`}
              value={formatNumber(stats.matchedDealers)}
            />
            <Stat
              label={`Điểm check-in ${APP_NAME} có mã FAST`}
              value={formatNumber(stats.dealersWithCode)}
            />
            <Stat
              label="Có mã nhưng chưa có trên FAST"
              value={
                stats.dealersNotOnFast === null ? 'Chưa biết' : formatNumber(stats.dealersNotOnFast)
              }
            />
          </dl>
          <p className="mt-3 text-sm text-text-muted">
            Tự đồng bộ {overview.syncMinutes} phút một lần (đổi ở{' '}
            <Link href="/quan-tri/tham-so" className="text-brand hover:underline">
              Tham số
            </Link>
            ).{' '}
            {stats.lastFullSyncAt
              ? `Lần lấy toàn bộ gần nhất ${formatDateTime(stats.lastFullSyncAt)}.`
              : 'Chưa lấy toàn bộ lần nào; số điểm chưa có trên FAST hiện sau lần đầu.'}
          </p>
        </Section>
      </div>

      <div className="mt-4 max-w-5xl">
        <Section title="Các lần đồng bộ gần nhất">
          {overview.runs.length === 0 ? (
            <p className="text-text-muted">Chưa đồng bộ lần nào.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table-stack w-full text-left">
                <thead className="text-sm text-text-muted">
                  <tr>
                    <th scope="col" className="py-1 pr-3 font-normal">
                      Bắt đầu
                    </th>
                    <th scope="col" className="py-1 pr-3 font-normal">
                      Cách chạy
                    </th>
                    <th scope="col" className="py-1 pr-3 font-normal">
                      Kết quả
                    </th>
                    <th scope="col" className="py-1 font-normal">
                      Chi tiết
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {overview.runs.map((run) => (
                    <tr key={run.id} className="border-t border-border align-top">
                      <td className="py-1.5 pr-3 md:whitespace-nowrap" data-label="Bắt đầu">
                        {formatDateTime(run.startedAt)}
                      </td>
                      <td className="py-1.5 pr-3 md:whitespace-nowrap" data-label="Cách chạy">
                        {run.trigger === 'MANUAL' ? 'Bấm đồng bộ' : 'Tự động'}
                        <span className="block text-sm text-text-muted">
                          {run.sinceAt ? `Sửa từ ${formatDateTime(run.sinceAt)}` : 'Lấy toàn bộ'}
                        </span>
                      </td>
                      <td className="py-1.5 pr-3" data-label="Kết quả">
                        <StatusBadge tone={STATUS_TONE[run.status]}>
                          {FAST_SYNC_STATUS_LABEL[run.status]}
                        </StatusBadge>
                      </td>
                      <td
                        className="py-1.5 text-sm"
                        data-label={run.message ? 'Chi tiết' : undefined}
                      >
                        {run.message ?? ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      </div>

      {overview.errors.length > 0 ? (
        <div className="mt-4 max-w-5xl">
          <Section title="Dòng lỗi của lần có lỗi gần nhất">
            <ul className="grid gap-1.5">
              {overview.errors.map((error) => (
                <li key={error.id} className="text-sm">
                  <span className="font-bold">{error.fastCode ?? 'Không rõ mã'}</span>:{' '}
                  {error.message}
                </li>
              ))}
            </ul>
          </Section>
        </div>
      ) : null}

      <div className="mt-4 max-w-5xl">
        <Section title="Đầu chờ API kết nối Hub Công ty, FAST và Vietmap">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <KeyBadge
              label="API Hub Công ty"
              envName="COMPANY_HUB_API_KEY"
              ready={externalStatus.hubKeyReady}
            />
            <KeyBadge
              label="Webhook FAST"
              envName="FAST_WEBHOOK_SECRET"
              ready={externalStatus.fastWebhookReady}
            />
            <KeyBadge
              label="Vietmap địa chỉ"
              envName="VIETMAP_API_KEY"
              ready={externalStatus.vietmapGeocodeReady}
            />
            <KeyBadge
              label="Vietmap bản đồ nền"
              envName="MAP_TILE_API_KEY"
              ready={externalStatus.vietmapTileReady}
            />
          </div>
          <p className="mt-3 text-sm text-text-muted">
            Khi cần nối Hub trung tâm công ty hoặc webhook FAST, đặt khoá ngẫu nhiên ít nhất 32 ký
            tự trong tệp biến môi trường máy chủ (seedgw.env) rồi khởi động lại web. Chưa đặt khoá
            thì API tự khoá (trả HTTP 503).
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="table-stack w-full text-left text-sm">
              <thead className="text-text-muted">
                <tr>
                  <th scope="col" className="py-1.5 pr-3 font-normal">
                    Phương thức
                  </th>
                  <th scope="col" className="py-1.5 pr-3 font-normal">
                    Đường dẫn
                  </th>
                  <th scope="col" className="py-1.5 pr-3 font-normal">
                    Khoá xác thực
                  </th>
                  <th scope="col" className="py-1.5 font-normal">
                    Mục đích
                  </th>
                </tr>
              </thead>
              <tbody>
                {EXTERNAL_API_ENDPOINTS.map((endpoint) => (
                  <tr
                    key={`${endpoint.method}-${endpoint.path}`}
                    className="border-t border-border align-top"
                  >
                    <td className="py-2 pr-3 font-bold whitespace-nowrap" data-label="Phương thức">
                      {endpoint.method}
                    </td>
                    <td className="py-2 pr-3 md:whitespace-nowrap" data-label="Đường dẫn">
                      <code>{endpoint.path}</code>
                    </td>
                    <td className="py-2 pr-3 md:whitespace-nowrap" data-label="Khoá xác thực">
                      <code>{endpoint.authEnv}</code>
                    </td>
                    <td className="py-2 text-text-muted" data-label="Mục đích">
                      {endpoint.summary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </div>
    </>
  );
}

function KeyBadge({ label, envName, ready }: { label: string; envName: string; ready: boolean }) {
  return (
    <div className="rounded-md border border-border bg-surface-subtle p-3 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-text">{label}</span>
        <StatusBadge tone={ready ? 'brand' : 'neutral'}>{ready ? 'Đã bật' : 'Đầu chờ'}</StatusBadge>
      </div>
      <code className="mt-1 block text-xs text-text-muted">{envName}</code>
    </div>
  );
}
