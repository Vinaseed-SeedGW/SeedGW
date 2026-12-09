import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { FORBIDDEN_PATH, isSystemAdmin } from '@seedgw/contracts/access';
import {
  getHiddenRuntimeInfo,
  getSystemFeatures,
  summarizeSystemFeatures,
} from '@seedgw/contracts/feature-catalog';
import { formatNumber } from '@seedgw/contracts/format';
import { FEATURES } from '@seedgw/contracts/features';
import { FeatureCatalogView } from '@/features/system-features/components/feature-catalog-view';
import { requirePermission } from '@/server/auth/can';

export const metadata: Metadata = { title: 'Tính năng hệ thống' };

export default async function SystemFeaturesPage() {
  if (!FEATURES.advancedAdmin) notFound();
  const user = await requirePermission('admin.role.manage');
  if (!isSystemAdmin(user.roleCodes, user.permissions)) redirect(FORBIDDEN_PATH);

  const items = getSystemFeatures();
  const counts = summarizeSystemFeatures(items);
  const runtime = getHiddenRuntimeInfo();
  const disabledFlags = runtime.flags.filter((flag) => !flag.enabled);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <div>
        <h1 className="text-2xl font-bold text-brand">Tính năng hệ thống</h1>
        <p className="mt-1 text-text-muted">
          Tổng hợp tính năng SeedGW đã hoạt động, đang tạm ẩn và đang hoàn thiện. Chỉ hiển thị với
          vai trò Quản trị hệ thống.
        </p>
      </div>

      <section aria-label="Tổng quan trạng thái tính năng">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard label="Tổng số nhóm tính năng" value={counts.total} />
          <SummaryCard
            label="Đang hoạt động"
            value={counts.active}
            note="Đã bật trên phần mềm"
            accent="brand"
          />
          <SummaryCard
            label="Đang tạm ẩn"
            value={counts.hidden}
            note="Ẩn bằng cờ, tham số hoặc biến môi trường"
          />
          <SummaryCard
            label="Đang hoàn thiện"
            value={counts.inProgress}
            note="Còn thử trên máy thật, chờ IT hoặc FAST"
          />
        </div>
      </section>

      <section
        aria-labelledby="co-tinh-nang-an"
        className="rounded-lg border border-border bg-surface p-4"
      >
        <h2 id="co-tinh-nang-an" className="text-lg font-bold text-brand">
          Trạng thái cờ tính năng đang chạy (packages/contracts/src/features.ts)
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
          {runtime.flags.map((flag) => (
            <div
              key={flag.key}
              className="rounded-md border border-border bg-surface-subtle p-3 text-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <code className="font-bold text-text">{flag.key}</code>
                <span
                  className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                    flag.enabled
                      ? 'bg-brand-soft text-brand'
                      : 'border border-border bg-surface text-text-muted'
                  }`}
                >
                  {flag.enabled ? 'Đang bật' : 'Đang ẩn'}
                </span>
              </div>
              <p className="mt-1.5 text-text-muted">{flag.label}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 grid gap-1 text-sm text-text-muted">
          <p>
            <strong className="text-text">Cờ đang tắt ({disabledFlags.length}):</strong>{' '}
            {disabledFlags.length > 0
              ? disabledFlags.map((flag) => flag.key).join(', ')
              : 'Không có'}
          </p>
          <p>
            <strong className="text-text">
              Tham số đang ẩn khỏi trang Tham số ({runtime.hiddenSettings.length}):
            </strong>{' '}
            {runtime.hiddenSettings.length > 0
              ? runtime.hiddenSettings.map((setting) => setting.label).join(', ')
              : 'Không có'}
          </p>
          <p>
            <strong className="text-text">
              Đường dẫn bị chặn truy cập ({runtime.hiddenPaths.length}):
            </strong>{' '}
            {runtime.hiddenPaths.length > 0 ? runtime.hiddenPaths.join(', ') : 'Không có'}
          </p>
        </div>
      </section>

      <FeatureCatalogView items={items} counts={counts} />
    </div>
  );
}

function SummaryCard({
  label,
  value,
  note,
  accent,
}: {
  label: string;
  value: number;
  note?: string;
  accent?: 'brand';
}) {
  return (
    <div
      className={`grid min-w-0 content-start gap-1 rounded-lg border p-4 ${
        accent === 'brand' ? 'border-brand bg-brand-soft' : 'border-border bg-surface'
      }`}
    >
      <span className="text-sm text-text-muted">{label}</span>
      <span className="text-2xl font-bold text-brand tabular-nums">{formatNumber(value)}</span>
      {note ? <span className="text-xs text-text-muted">{note}</span> : null}
    </div>
  );
}
