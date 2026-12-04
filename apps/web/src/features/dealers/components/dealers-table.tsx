'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  DEALER_LEVEL_LABEL,
  DEALER_LEVELS,
  DEALER_STATUS_LABEL,
  type DealerFilter,
  type DealerFormOptions,
  type DealerOption,
  type DealerSummary,
  type ListDealersResult,
} from '@seedgw/contracts/dealers';
import { formatDate, formatNumber } from '@seedgw/contracts/format';
import { DataTable, selectionColumn, useDataTable, type ColumnDef } from '@seedgw/ui/data-table';
import { StatusBadge } from '@seedgw/ui/status-badge';
import { exportDealersAction } from '@/server/actions/dealers';
import { DealerAssignDialog, DealerBulkDialog, type BulkMode } from './dealer-bulk-dialog';

const SECONDARY_COLUMN = 'max-md:hidden';

const LEVEL_OPTIONS = DEALER_LEVELS.map((level) => ({
  value: String(level),
  label: DEALER_LEVEL_LABEL[level],
}));
const STATUS_OPTIONS = [
  { value: 'dang-hoat-dong', label: DEALER_STATUS_LABEL.ACTIVE },
  { value: 'ngung-hoat-dong', label: DEALER_STATUS_LABEL.INACTIVE },
];
// K7b: đại lý có tỉnh nằm ngoài Tỉnh phụ trách của đơn vị đang quản lý nó.
const AREA_OPTIONS = [{ value: 'ngoai', label: 'Ngoài địa bàn đơn vị' }];

/** Ô lọc Vùng, Tỉnh trên danh sách đại lý (K7b). */
export type DealerAreaFilter = { regions: DealerOption[]; provinces: DealerOption[] };

// Mốc quá hạn theo cấp đại lý đặt ở Tham số (K0).
const VISIT_OPTIONS = [
  { value: 'qua-moc', label: 'Quá mốc chưa ghé lại' },
  { value: 'chua-ghe', label: 'Chưa ghé lần nào' },
];

const ROW_ACTION_CLASS =
  'inline-flex h-8 items-center rounded-md border border-brand bg-surface px-2.5 text-sm font-bold text-brand hover:bg-brand-soft';

function columns(
  basePath: string,
  onAssign: ((dealer: DealerSummary) => void) | null,
): ColumnDef<DealerSummary>[] {
  const list: ColumnDef<DealerSummary>[] = [
    selectionColumn<DealerSummary>(),
    {
      id: 'code',
      header: 'Mã đại lý',
      meta: { label: 'Mã đại lý', sortKey: 'code' },
      cell: ({ row }) => (
        <Link href={`${basePath}/${row.original.id}`} className="text-brand">
          {row.original.code ?? 'Chưa có mã FAST'}
          {row.original.legacyCode ? (
            <span className="block text-sm text-text-muted">{row.original.legacyCode}</span>
          ) : null}
        </Link>
      ),
    },
    {
      accessorKey: 'name',
      header: 'Tên đại lý',
      meta: { label: 'Tên đại lý', sortKey: 'name', className: 'min-w-40 whitespace-normal!' },
      cell: ({ row }) => (
        <>
          {row.original.name}
          <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-text-muted">
            <span>{DEALER_LEVEL_LABEL[row.original.level]}</span>
            {row.original.status === 'INACTIVE' ? (
              <StatusBadge tone="neutral">{DEALER_STATUS_LABEL.INACTIVE}</StatusBadge>
            ) : null}
          </span>
        </>
      ),
    },
    {
      id: 'phone',
      header: 'Điện thoại',
      meta: { label: 'Điện thoại', className: SECONDARY_COLUMN },
      cell: ({ row }) => row.original.phone ?? <span className="text-text-muted">Chưa có</span>,
    },
    {
      id: 'province',
      header: 'Tỉnh, thành phố',
      meta: {
        label: 'Tỉnh, thành phố',
        className: `${SECONDARY_COLUMN} min-w-24 whitespace-normal!`,
      },
      // Toạ độ ghi thành dòng phụ dưới tỉnh để bảng vừa màn 1280 px mà không mất thông tin.
      cell: ({ row }) => (
        <>
          {row.original.provinceName ?? ''}
          <span className="block text-sm text-text-muted">
            {row.original.hasLocation ? 'Đã có toạ độ' : 'Chưa có toạ độ'}
          </span>
        </>
      ),
    },
    {
      id: 'orgUnit',
      header: 'Đơn vị phụ trách',
      meta: {
        label: 'Đơn vị phụ trách',
        className: `${SECONDARY_COLUMN} min-w-32 max-w-48 break-words whitespace-normal!`,
      },
      cell: ({ row }) =>
        row.original.orgUnitName ?? <span className="text-text-muted">Chưa có đơn vị</span>,
    },
    {
      id: 'assignee',
      header: 'Nhân viên phụ trách',
      meta: { label: 'Nhân viên phụ trách', className: 'min-w-32 max-w-48 whitespace-normal!' },
      cell: ({ row }) =>
        row.original.assignedUserName ?? (
          <span className="text-text-muted">
            Chờ gán
            {row.original.legacyAssigneeName
              ? ` (hệ thống cũ: ${row.original.legacyAssigneeName})`
              : ''}
          </span>
        ),
    },
    {
      id: 'lastVisitedAt',
      header: 'Lần ghé gần nhất',
      meta: {
        label: 'Lần ghé gần nhất',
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

  if (onAssign) {
    list.push({
      id: 'assign',
      header: 'Thao tác',
      enableHiding: false,
      meta: { label: 'Thao tác', className: 'text-right' },
      cell: ({ row }) => (
        <button type="button" className={ROW_ACTION_CLASS} onClick={() => onAssign(row.original)}>
          Gán nhân viên
        </button>
      ),
    });
  }
  return list;
}

function getDealerId(dealer: DealerSummary) {
  return dealer.id;
}

type Props = {
  data: ListDealersResult;
  filter: DealerFilter;
  basePath: string;
  orgUnitFilter: DealerOption[];
  areaFilter: DealerAreaFilter;
  editOptions: DealerFormOptions | null;
};

export function DealersTable({
  data,
  filter,
  basePath,
  orgUnitFilter,
  areaFilter,
  editOptions,
}: Props) {
  const [assignTarget, setAssignTarget] = useState<DealerSummary | null>(null);
  const showOrgUnitFilter = orgUnitFilter.length > 1 || Boolean(filter.orgUnitId);

  return (
    <DataTable.Root
      columns={columns(basePath, editOptions ? setAssignTarget : null)}
      data={data.items}
      getRowId={getDealerId}
      total={data.total}
      page={data.page}
      pageSize={data.pageSize}
    >
      <DataTable.Toolbar>
        <DataTable.Search placeholder="Tìm mã, tên, điện thoại, mã số thuế, nhân viên" />
        <DataTable.Filters>
          <DataTable.SelectFilter
            param="cap"
            label="Lọc theo cấp"
            allLabel="Tất cả các cấp"
            options={LEVEL_OPTIONS}
          />
          <DataTable.SelectFilter
            param="trang-thai"
            label="Lọc theo trạng thái"
            allLabel="Mọi trạng thái"
            options={STATUS_OPTIONS}
          />
          {showOrgUnitFilter ? (
            <DataTable.MenuFilter
              param="don-vi"
              label="Lọc theo đơn vị phụ trách"
              allLabel="Tất cả đơn vị"
              options={orgUnitFilter}
            />
          ) : null}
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
            param="dia-ban"
            label="Lọc theo địa bàn"
            allLabel="Trong và ngoài địa bàn"
            options={AREA_OPTIONS}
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
        {editOptions?.canMoveOrgUnit ? (
          <MoveOrgUnitButton filter={filter} total={data.total} options={editOptions} />
        ) : null}
      </DataTable.Toolbar>
      {editOptions ? <SelectedBulkBar filter={filter} options={editOptions} /> : null}
      <DataTable.Body emptyMessage="Không có đại lý nào khớp bộ lọc." />
      <DataTable.Pagination itemLabel="đại lý" />
      {assignTarget && editOptions ? (
        <DealerAssignDialog
          key={assignTarget.id}
          dealer={assignTarget}
          options={editOptions}
          onClose={() => setAssignTarget(null)}
        />
      ) : null}
    </DataTable.Root>
  );
}

const TOOLBAR_BUTTON_CLASS =
  'inline-flex h-9 flex-none items-center rounded-md border border-brand bg-surface px-3 font-bold text-brand hover:bg-brand-soft disabled:opacity-50';

/** Đổi đơn vị hàng loạt cho các dòng đã chọn, hoặc mọi đại lý khớp bộ lọc khi chưa chọn dòng. */
function MoveOrgUnitButton({
  filter,
  total,
  options,
}: {
  filter: DealerFilter;
  total: number;
  options: DealerFormOptions;
}) {
  const { state, actions } = useDataTable();
  const [open, setOpen] = useState(false);
  const selected = state.selectedIds.length;
  const scopeLabel =
    selected > 0
      ? `${formatNumber(selected)} đại lý đã chọn`
      : `tất cả ${formatNumber(total)} đại lý đang lọc`;

  return (
    <>
      <button
        type="button"
        className={TOOLBAR_BUTTON_CLASS}
        disabled={total === 0}
        onClick={() => setOpen(true)}
      >
        Đổi đơn vị
      </button>
      {open ? (
        <DealerBulkDialog
          mode="MOVE"
          scopeLabel={scopeLabel}
          target={{ filter, ids: state.selectedIds }}
          options={options}
          onClose={() => setOpen(false)}
          onDone={actions.clearSelection}
        />
      ) : null}
    </>
  );
}

/** Thanh thao tác hàng loạt chỉ hiện khi đã tích chọn một hoặc nhiều đại lý. */
function SelectedBulkBar({
  filter,
  options,
}: {
  filter: DealerFilter;
  options: DealerFormOptions;
}) {
  const { state, actions } = useDataTable();
  const [mode, setMode] = useState<BulkMode | null>(null);
  const selected = state.selectedIds.length;

  return (
    <>
      <DataTable.BulkActions>
        <button type="button" className={ROW_ACTION_CLASS} onClick={() => setMode('ASSIGN')}>
          Gán nhân viên
        </button>
        {options.canMoveOrgUnit ? (
          <button type="button" className={ROW_ACTION_CLASS} onClick={() => setMode('MOVE')}>
            Đổi đơn vị
          </button>
        ) : null}
      </DataTable.BulkActions>
      {mode ? (
        <DealerBulkDialog
          mode={mode}
          scopeLabel={`${formatNumber(selected)} đại lý đã chọn`}
          target={{ filter, ids: state.selectedIds }}
          options={options}
          onClose={() => setMode(null)}
          onDone={actions.clearSelection}
        />
      ) : null}
    </>
  );
}
