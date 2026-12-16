'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Compass, Image as ImageIcon, MapPin, Route } from 'lucide-react';
import {
  CHECK_IN_FLAG_LABEL,
  CHECK_IN_PLACE_KIND_LABEL,
  formatKm,
  type CheckInRow,
  type ListCheckInsInput,
  type ListCheckInsResult,
} from '@seedgw/contracts/check-ins';
import {
  formatDateTime,
  formatNumber,
  isoDateToDisplay,
  vietnamToday,
} from '@seedgw/contracts/format';
import { MAP_PATH } from '@seedgw/contracts/landing';
import { DataTable, type ColumnDef } from '@seedgw/ui/data-table';
import { StatusBadge } from '@seedgw/ui/status-badge';
import { exportCheckInsAction } from '@/server/actions/check-ins';
import { CheckInPhotoDialog } from './check-in-photo-dialog';

const SECONDARY_COLUMN = 'max-md:hidden';
const WRAP_COLUMN = 'min-w-56 whitespace-normal!';

const FLAG_OPTIONS = [{ value: '1', label: 'Chỉ dòng có cờ hoặc km ước tính' }];

function mapsUrl(row: CheckInRow): string {
  return `https://www.google.com/maps/search/?api=1&query=${row.lat},${row.lng}`;
}

/** Mở trang Bản đồ đúng nhân viên và ngày của dòng (V2b). */
function dayMapHref(row: CheckInRow): string {
  const day = isoDateToDisplay(vietnamToday(new Date(row.capturedAt)));
  const params = new URLSearchParams({ 'nhan-vien': row.employeeCode, ngay: day });
  return `${MAP_PATH}?${params.toString()}`;
}

function initialOf(name: string): string {
  const words = name.trim().split(/\s+/);
  return (words[words.length - 1]?.charAt(0) ?? '').toLocaleUpperCase('vi');
}

const ROAD_COLUMN: ColumnDef<CheckInRow> = {
  id: 'roadDistanceKm',
  header: 'Khoảng cách (km)',
  meta: { label: 'Khoảng cách (km)', className: 'text-right' },
  cell: ({ row }) =>
    row.original.roadDistanceKm === null ? (
      <span className="text-text-muted">Đang tính</span>
    ) : (
      <>
        <span className="font-bold text-text">{formatKm(row.original.roadDistanceKm)}</span>
        {row.original.isRoadEstimated ? (
          <span className="block text-xs text-text-muted">ước tính</span>
        ) : null}
      </>
    ),
};

function columns(
  onViewPhoto: (row: CheckInRow) => void,
  roadEnabled: boolean,
): ColumnDef<CheckInRow>[] {
  return [
    {
      id: 'employee',
      header: 'Nhân viên',
      meta: { label: 'Nhân viên' },
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden
            className="flex size-8 flex-none items-center justify-center rounded-xl bg-tech-mint-soft text-xs font-bold text-brand ring-1 ring-tech-emerald/25"
          >
            {initialOf(row.original.employeeName)}
          </span>
          <div className="min-w-0">
            <span className="block font-bold text-text">{row.original.employeeName}</span>
            <span className="block text-xs text-text-muted">
              {row.original.employeeCode}
              {row.original.orgUnitName ? `, ${row.original.orgUnitName}` : ''}
            </span>
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'capturedAt',
      header: 'Thời gian',
      meta: { label: 'Thời gian' },
      cell: ({ row }) => (
        <>
          <span className="font-bold text-text">{formatDateTime(row.original.capturedAt)}</span>
          <Link
            href={dayMapHref(row.original)}
            className="mt-1 inline-flex w-fit items-center gap-1 rounded-full bg-tech-mint-soft/75 px-2 py-0.5 text-xs font-bold text-brand transition-colors hover:bg-tech-mint-soft"
          >
            <Route size={12} aria-hidden />
            Xem hành trình
          </Link>
        </>
      ),
    },
    {
      id: 'place',
      header: 'Nơi check-in',
      meta: { label: 'Nơi check-in', className: WRAP_COLUMN },
      cell: ({ row }) => (
        <>
          <span className="font-bold text-text">{row.original.placeName}</span>
          {row.original.placeKind === 'OTHER' ? (
            <span className="mt-0.5 block text-xs text-text-muted">
              {CHECK_IN_PLACE_KIND_LABEL.OTHER}
            </span>
          ) : null}
        </>
      ),
    },
    {
      id: 'address',
      header: 'Địa chỉ',
      meta: { label: 'Địa chỉ', className: `${WRAP_COLUMN} ${SECONDARY_COLUMN}` },
      cell: ({ row }) => (
        <>
          <span className="text-sm text-text">
            {row.original.address ?? <span className="text-text-muted">Đang lấy địa chỉ</span>}
          </span>
          <a
            href={mapsUrl(row.original)}
            target="_blank"
            rel="noreferrer"
            className="mt-1 flex w-fit items-center gap-1 text-xs font-bold text-tech-emerald hover:text-brand"
          >
            <MapPin size={13} aria-hidden />
            Xem trên bản đồ
            {row.original.accuracyM !== null
              ? `, sai số ${formatNumber(row.original.accuracyM)} m`
              : ''}
          </a>
        </>
      ),
    },
    {
      accessorKey: 'note',
      header: 'Ghi chú',
      meta: { label: 'Ghi chú', className: `${WRAP_COLUMN} ${SECONDARY_COLUMN}` },
      cell: ({ row }) => (
        <>
          {row.original.note}
          {row.original.flags.length > 0 ? (
            <div className="mt-1 flex flex-wrap gap-1">
              {row.original.flags.map((flag) => (
                <StatusBadge key={flag} tone="warning" className="whitespace-normal">
                  {CHECK_IN_FLAG_LABEL[flag]}
                  {flag === 'FAR_FROM_DEALER' && row.original.dealerDistanceM !== null
                    ? `, cách ${formatNumber(row.original.dealerDistanceM)} m`
                    : ''}
                </StatusBadge>
              ))}
            </div>
          ) : null}
          {row.original.farReason ? (
            <span className="mt-1 block text-xs text-text-muted">
              Lý do: {row.original.farReason}
            </span>
          ) : null}
        </>
      ),
    },
    ...(roadEnabled ? [ROAD_COLUMN] : []),
    {
      id: 'gpsDistanceKm',
      header: 'Km theo GPS',
      meta: { label: 'Km theo GPS', className: 'text-right' },
      cell: ({ row }) =>
        row.original.gpsDistanceKm === null ? (
          <span className="text-text-muted">Đang tính</span>
        ) : (
          <>
            <span className="font-bold text-text">{formatKm(row.original.gpsDistanceKm)}</span>
            {row.original.isDistanceEstimated ? (
              <span className="block text-xs text-text-muted">ước tính</span>
            ) : null}
          </>
        ),
    },
    {
      id: 'photo',
      header: 'Ảnh',
      meta: { label: 'Ảnh' },
      cell: ({ row }) =>
        row.original.photoUrl ? (
          <button
            type="button"
            onClick={() => onViewPhoto(row.original)}
            className="tech-btn-outline inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-bold"
          >
            <ImageIcon size={14} aria-hidden />
            Xem ảnh
          </button>
        ) : (
          <span className="text-xs text-text-muted">Chưa có hoặc đã hết hạn lưu</span>
        ),
    },
  ];
}

function getCheckInId(row: CheckInRow) {
  return row.id;
}

type Props = { data: ListCheckInsResult; input: ListCheckInsInput };

export function CheckInsTable({ data, input }: Props) {
  const [viewing, setViewing] = useState<CheckInRow | null>(null);
  const filter = {
    from: input.from,
    to: input.to,
    q: input.q,
    placeKind: input.placeKind,
    flaggedOnly: input.flaggedOnly,
  };

  return (
    <DataTable.Root
      columns={columns(setViewing, data.roadEnabled)}
      data={data.items}
      getRowId={getCheckInId}
      total={data.total}
      page={data.page}
      pageSize={data.pageSize}
    >
      {/* Dải KPI tóm tắt nhanh theo bộ lọc hiện tại */}
      <div data-guide="check-in-kpis" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="tech-kpi-card tech-reveal flex items-center gap-3.5 rounded-2xl p-4">
          <span className="flex size-11 flex-none items-center justify-center rounded-xl bg-tech-mint-soft text-brand">
            <MapPin size={22} aria-hidden />
          </span>
          <div className="min-w-0">
            <span className="block text-xs font-bold text-text-muted uppercase">
              Tổng lượt check-in
            </span>
            <span className="block text-2xl font-bold text-brand">{formatNumber(data.total)}</span>
          </div>
        </div>
        {data.roadEnabled ? (
          <div
            className="tech-kpi-card tech-reveal tech-delay-1 flex items-center gap-3.5 rounded-2xl p-4"
            data-accent="emerald"
          >
            <span className="flex size-11 flex-none items-center justify-center rounded-xl bg-tech-mint-soft text-tech-emerald">
              <Route size={22} aria-hidden />
            </span>
            <div className="min-w-0">
              <span className="block text-xs font-bold text-text-muted uppercase">
                Km theo đường đi
              </span>
              <span className="block text-2xl font-bold text-brand">
                {formatKm(data.totalRoadDistanceKm)} km
              </span>
            </div>
          </div>
        ) : null}
        <div
          className="tech-kpi-card tech-reveal tech-delay-2 flex items-center gap-3.5 rounded-2xl p-4"
          data-accent="olive"
        >
          <span className="flex size-11 flex-none items-center justify-center rounded-xl bg-brand-soft text-brand">
            <Compass size={22} aria-hidden />
          </span>
          <div className="min-w-0">
            <span className="block text-xs font-bold text-text-muted uppercase">Km theo GPS</span>
            <span className="block text-2xl font-bold text-brand">
              {formatKm(data.totalGpsDistanceKm)} km
            </span>
          </div>
        </div>
      </div>

      <div data-guide="check-in-toolbar">
        <DataTable.Toolbar>
          <DataTable.Search placeholder="Tìm nhân viên theo tên hoặc mã" />
          <DataTable.Filters>
            <DataTable.DateFilter param="tu-ngay" label="Từ ngày" />
            <DataTable.DateFilter param="den-ngay" label="Đến ngày" />
            <DataTable.SelectFilter
              param="co-co"
              label="Lọc dòng có cờ"
              allLabel="Tất cả các dòng"
              options={FLAG_OPTIONS}
            />
          </DataTable.Filters>
          <DataTable.Export action={(ids) => exportCheckInsAction(filter, ids)} />
        </DataTable.Toolbar>
      </div>
      <div data-guide="check-in-table">
        <DataTable.Body emptyMessage="Không có lượt check-in nào trong khoảng ngày và bộ lọc này." />
      </div>
      <DataTable.Pagination itemLabel="lượt check-in" />
      {viewing ? <CheckInPhotoDialog row={viewing} onClose={() => setViewing(null)} /> : null}
    </DataTable.Root>
  );
}
