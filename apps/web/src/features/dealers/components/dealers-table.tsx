'use client';

import Link from 'next/link';
import {
  DEALER_COORD_SOURCE_LABEL,
  DEALER_STATUS_LABEL,
  type DealerFilter,
  type DealerOption,
  type DealerSummary,
  type ListDealersResult,
} from '@seedgw/contracts/dealers';
import { formatDate } from '@seedgw/contracts/format';
import { DataTable, selectionColumn, type ColumnDef } from '@seedgw/ui/data-table';
import { StatusBadge } from '@seedgw/ui/status-badge';
import { exportDealersAction } from '@/server/actions/dealers';

const SECONDARY_COLUMN = 'max-md:hidden';

const STATUS_OPTIONS = [
  { value: 'dang-hoat-dong', label: DEALER_STATUS_LABEL.ACTIVE },
  { value: 'ngung-hoat-dong', label: DEALER_STATUS_LABEL.INACTIVE },
];

// A11: toạ độ ước lượng từ địa chỉ có thể lệch vài km, lần check-in đầu tại điểm sẽ đề xuất toạ độ thật.
const LOCATION_OPTIONS = [
  { value: 'chua-co', label: 'Chưa có toạ độ' },
  { value: 'uoc-luong', label: DEALER_COORD_SOURCE_LABEL.GEOCODED },
  { value: 'da-xac-nhan', label: 'Đã xác nhận (check-in, nhập tay)' },
];

const VISIT_OPTIONS = [{ value: 'chua-ghe', label: 'Chưa ghé lần nào' }];

/** Ô lọc Vùng, Tỉnh trên danh sách điểm (K7b). */
export type DealerAreaFilter = { regions: DealerOption[]; provinces: DealerOption[] };

function locationLabel(dealer: DealerSummary): string {
  if (!dealer.hasLocation) return 'Chưa có toạ độ';
  return dealer.coordSource ? DEALER_COORD_SOURCE_LABEL[dealer.coordSource] : 'Đã có toạ độ';
}

function columns(basePath: string): ColumnDef<DealerSummary>[] {
  return [
    selectionColumn<DealerSummary>(),
    {
      accessorKey: 'name',
      header: 'Tên điểm',
      meta: { label: 'Tên điểm', sortKey: 'name', className: 'min-w-40 whitespace-normal!' },
      cell: ({ row }) => (
        <>
          <Link href={`${basePath}/${row.original.id}`} className="font-bold text-brand">
            {row.original.name}
          </Link>
          {row.original.status === 'INACTIVE' ? (
            <span className="mt-0.5 block">
              <StatusBadge tone="neutral">{DEALER_STATUS_LABEL.INACTIVE}</StatusBadge>
            </span>
          ) : null}
        </>
      ),
    },
    {
      id: 'address',
      header: 'Địa chỉ',
      meta: { label: 'Địa chỉ', className: 'min-w-48 max-w-96 whitespace-normal!' },
      cell: ({ row }) => row.original.address,
    },
    {
      id: 'province',
      header: 'Tỉnh, thành phố',
      meta: {
        label: 'Tỉnh, thành phố',
        className: `${SECONDARY_COLUMN} min-w-24 whitespace-normal!`,
      },
      cell: ({ row }) => row.original.provinceName ?? '',
    },
    {
      id: 'location',
      header: 'Toạ độ',
      meta: { label: 'Toạ độ', className: `${SECONDARY_COLUMN} min-w-28 whitespace-normal!` },
      cell: ({ row }) => (
        <span className={row.original.hasLocation ? undefined : 'text-text-muted'}>
          {locationLabel(row.original)}
        </span>
      ),
    },
    {
      id: 'lastVisitedAt',
      header: 'Lần ghé gần nhất',
      meta: {
        label: 'Lần ghé gần nhất',
        sortKey: '-lastVisitedAt',
        className: `${SECONDARY_COLUMN} min-w-24 whitespace-normal!`,
      },
      cell: ({ row }) =>
        row.original.lastVisitedAt ? (
          formatDate(row.original.lastVisitedAt)
        ) : (
          <span className="text-text-muted">Chưa ghé</span>
        ),
    },
  ];
}

function getDealerId(dealer: DealerSummary) {
  return dealer.id;
}

type Props = {
  data: ListDealersResult;
  filter: DealerFilter;
  basePath: string;
  areaFilter: DealerAreaFilter;
};

export function DealersTable({ data, filter, basePath, areaFilter }: Props) {
  return (
    <DataTable.Root
      columns={columns(basePath)}
      data={data.items}
      getRowId={getDealerId}
      total={data.total}
      page={data.page}
      pageSize={data.pageSize}
    >
      <DataTable.Toolbar>
        <DataTable.Search placeholder="Tìm tên, địa chỉ" />
        <DataTable.Filters>
          <DataTable.SelectFilter
            param="trang-thai"
            label="Lọc theo trạng thái"
            allLabel="Mọi trạng thái"
            options={STATUS_OPTIONS}
          />
          <DataTable.SelectFilter
            param="vung"
            label="Lọc theo vùng"
            allLabel="Tất cả vùng"
            options={areaFilter.regions}
            resetParams={['tinh']}
          />
          <DataTable.SelectFilter
            param="tinh"
            label="Lọc theo tỉnh"
            allLabel="Tất cả tỉnh"
            options={areaFilter.provinces}
          />
          <DataTable.SelectFilter
            param="toa-do"
            label="Lọc theo toạ độ"
            allLabel="Mọi toạ độ"
            options={LOCATION_OPTIONS}
          />
          <DataTable.SelectFilter
            param="ghe-tham"
            label="Lọc theo lần ghé thăm"
            allLabel="Mọi lần ghé thăm"
            options={VISIT_OPTIONS}
          />
        </DataTable.Filters>
        <DataTable.Columns />
        <DataTable.Export action={(ids) => exportDealersAction(filter, ids)} />
      </DataTable.Toolbar>
      <DataTable.Body emptyMessage="Không có điểm check-in nào khớp bộ lọc." />
      <DataTable.Pagination itemLabel="điểm" />
    </DataTable.Root>
  );
}
