import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatKm, type CheckInRow } from '@seedgw/contracts/check-ins';
import {
  DEALER_COORD_SOURCE_LABEL,
  DEALER_STATUS_LABEL,
  type DealerDetail,
  type DealerFormOptions,
} from '@seedgw/contracts/dealers';
import { formatDateTime } from '@seedgw/contracts/format';
import { StatusBadge } from '@seedgw/ui/status-badge';
import { DealerEditForm } from './dealer-edit-form';
import { APP_NAME } from '@seedgw/config/brand';

type Props = {
  dealer: DealerDetail;
  /** Trang danh sách điểm, dùng cho liên kết sang điểm đã gộp vào. */
  basePath: string;
  editOptions: DealerFormOptions | null;
  visits: CheckInRow[] | null;
};

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-text-muted">{label}</dt>
      <dd className="mt-0.5">{children || <span className="text-text-muted">Chưa có</span>}</dd>
    </div>
  );
}

/** A11: hồ sơ Điểm check-in ở Quản trị, chỉ gồm tên, địa chỉ, toạ độ và các lượt ghé. */
export function DealerProfile({ dealer, basePath, editOptions, visits }: Props) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-bold text-brand">{dealer.name}</h1>
        <StatusBadge tone={dealer.status === 'ACTIVE' ? 'brand' : 'neutral'} size="md">
          {DEALER_STATUS_LABEL[dealer.status]}
        </StatusBadge>
      </div>
      {dealer.mergedInto ? (
        <p className="mt-2 rounded-md bg-warning-soft px-3 py-2">
          Điểm này đã gộp vào{' '}
          <Link
            href={`${basePath}/${dealer.mergedInto.id}`}
            className="font-bold text-brand hover:underline"
          >
            {dealer.mergedInto.name}
          </Link>
          , dữ liệu check-in đã chuyển sang điểm đó.
        </p>
      ) : null}
      <section className="mt-5 rounded-md border border-border bg-surface p-4">
        <h2 className="text-lg font-bold">Thông tin</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Item label="Địa chỉ">
            {[dealer.address, dealer.provinceName].filter(Boolean).join(', ')}
          </Item>
          <Item label="Xã, huyện, tỉnh cũ (trước 01/07/2025)">{dealer.legacyAdminArea}</Item>
          <Item label="Toạ độ">
            {dealer.lat !== null && dealer.lng !== null ? (
              <>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${dealer.lat},${dealer.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-brand"
                >
                  {dealer.lat.toFixed(6)}, {dealer.lng.toFixed(6)}
                </a>
                {dealer.coordSource ? (
                  <span className="block text-sm text-text-muted">
                    {DEALER_COORD_SOURCE_LABEL[dealer.coordSource]}
                  </span>
                ) : null}
              </>
            ) : (
              ''
            )}
          </Item>
        </dl>
        {dealer.coordSource === 'GEOCODED' ? (
          <p className="mt-3 text-sm text-text-muted">
            Toạ độ ước lượng từ địa chỉ, có thể lệch vài km. Lần check-in đầu tại điểm sẽ tạo đề
            xuất toạ độ thật ở tab Duyệt toạ độ.
          </p>
        ) : null}
      </section>

      {editOptions ? (
        <section className="mt-5 rounded-md border border-border bg-surface p-4">
          <h2 className="text-lg font-bold">Sửa thông tin trên {APP_NAME}</h2>
          <div className="mt-3">
            <DealerEditForm dealer={dealer} options={editOptions} />
          </div>
        </section>
      ) : null}

      {visits ? <Visits visits={visits} /> : null}
    </>
  );
}

function Visits({ visits }: { visits: CheckInRow[] }) {
  const cell = 'border-b border-border px-2.5 py-1.5 align-top';
  return (
    <section className="mt-5 rounded-md border border-border bg-surface p-4">
      <h2 className="text-lg font-bold">Viếng thăm</h2>
      {visits.length === 0 ? (
        <p className="mt-2 text-text-muted">Chưa có lượt check-in nào tại điểm này.</p>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                {['Thời gian', 'Nhân viên', 'Nơi check-in', 'Ghi chú', 'Km theo GPS'].map(
                  (header) => (
                    <th key={header} className={`${cell} font-bold whitespace-nowrap`}>
                      {header}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {visits.map((visit) => (
                <tr key={visit.id}>
                  <td className={`${cell} whitespace-nowrap`}>
                    {formatDateTime(visit.capturedAt)}
                  </td>
                  <td className={cell}>{visit.employeeName}</td>
                  <td className={cell}>{visit.placeName}</td>
                  <td className={cell}>{visit.note}</td>
                  <td className={`${cell} text-right`}>
                    {visit.gpsDistanceKm === null ? '' : formatKm(visit.gpsDistanceKm)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
