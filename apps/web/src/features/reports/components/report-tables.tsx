'use client';

import { useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { formatKm } from '@seedgw/contracts/check-ins';
import { formatDate, formatNumber } from '@seedgw/contracts/format';
import {
  ratioPercent,
  type DealerReportRow,
  type ReportResult,
  type ReportTarget,
  type StaffReportRow,
  type UnitReportRow,
} from '@seedgw/contracts/reports';
import { DataTable, type ColumnDef } from '@seedgw/ui/data-table';
import { downloadFile } from '@seedgw/ui/download-file';
import { useToast } from '@seedgw/ui/toast';
import { exportReportAction } from '@/server/actions/reports';

const SECONDARY = 'max-md:hidden';
const NUMBER = 'text-right tabular-nums';

function percent(part: number, whole: number | null | undefined): string {
  const value = whole ? ratioPercent(part, whole) : null;
  return value === null ? '' : `${String(value).replace('.', ',')}%`;
}

function progress(actual: number, target: number | undefined): string {
  if (!target) return formatNumber(actual);
  return `${formatNumber(actual)} / ${formatNumber(target)}, ${percent(actual, target)}`;
}

function targetColumns<
  T extends { visits: number; dealersVisited: number; target: ReportTarget | null },
>(withTarget: boolean): ColumnDef<T>[] {
  return [
    {
      id: 'visits',
      header: withTarget ? 'Lượt ghé thăm / chỉ tiêu' : 'Lượt ghé thăm',
      meta: { label: 'Lượt ghé thăm', className: NUMBER },
      cell: ({ row }) => progress(row.original.visits, row.original.target?.visitCountTarget),
    },
    {
      id: 'dealers',
      header: withTarget ? 'Điểm được ghé / chỉ tiêu' : 'Điểm được ghé',
      meta: { label: 'Điểm được ghé', className: NUMBER },
      cell: ({ row }) =>
        progress(row.original.dealersVisited, row.original.target?.dealerCoverageTarget),
    },
  ];
}

function staffColumns(withTarget: boolean): ColumnDef<StaffReportRow>[] {
  return [
    {
      accessorKey: 'name',
      header: 'Nhân viên',
      meta: { label: 'Nhân viên', className: 'min-w-44 whitespace-normal!' },
      cell: ({ row }) => (
        <>
          <span className="font-bold">{row.original.name}</span>
          <span className="block text-sm text-text-muted">
            {row.original.code}
            {row.original.orgUnitName ? `, ${row.original.orgUnitName}` : ''}
          </span>
        </>
      ),
    },
    ...targetColumns<StaffReportRow>(withTarget),
    {
      id: 'km',
      header: 'Km',
      meta: { label: 'Km', className: `${NUMBER} ${SECONDARY}` },
      cell: ({ row }) => formatKm(row.original.km),
    },
  ];
}

function unitColumns(withTarget: boolean): ColumnDef<UnitReportRow>[] {
  return [
    {
      accessorKey: 'name',
      header: 'Đơn vị',
      meta: { label: 'Đơn vị', className: 'min-w-48 whitespace-normal!' },
      cell: ({ row }) => (
        <>
          <span className="font-bold">{row.original.name}</span>
          <span className="block text-sm text-text-muted">{row.original.code}</span>
        </>
      ),
    },
    ...targetColumns<UnitReportRow>(withTarget),
    {
      id: 'km',
      header: 'Km',
      meta: { label: 'Km', className: `${NUMBER} ${SECONDARY}` },
      cell: ({ row }) => formatKm(row.original.km),
    },
  ];
}

const DEALER_COLUMNS: ColumnDef<DealerReportRow>[] = [
  {
    accessorKey: 'name',
    header: 'Điểm check-in',
    meta: { label: 'Điểm check-in', className: 'min-w-48 whitespace-normal!' },
    cell: ({ row }) => (
      <>
        <span className="font-bold">{row.original.name}</span>
        <span className="block text-sm text-text-muted">{row.original.address}</span>
      </>
    ),
  },
  {
    accessorKey: 'visits',
    header: 'Lượt ghé thăm',
    meta: { label: 'Lượt ghé thăm', className: NUMBER },
    cell: ({ row }) => formatNumber(row.original.visits),
  },
  {
    id: 'last',
    header: 'Lần ghé gần nhất trong kỳ',
    meta: { label: 'Lần ghé gần nhất', className: SECONDARY },
    cell: ({ row }) => (row.original.lastVisitedAt ? formatDate(row.original.lastVisitedAt) : ''),
  },
];

function staffId(row: StaffReportRow) {
  return row.code;
}
function unitId(row: UnitReportRow) {
  return row.id;
}
function dealerId(row: DealerReportRow) {
  return row.id;
}

export function ExportReportButton() {
  const searchParams = useSearchParams();
  const { actions: toast } = useToast();
  const [isPending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const result = await exportReportAction(Object.fromEntries(searchParams.entries()));
          if (result.ok) downloadFile(result.data);
          else toast.show({ tone: 'error', message: result.message });
        })
      }
      className="inline-flex h-9.5 items-center rounded-md border border-brand bg-surface px-3 font-bold text-brand hover:bg-brand-soft"
    >
      {isPending ? 'Đang xuất' : 'Xuất Excel'}
    </button>
  );
}

export function ReportTable({ result }: { result: ReportResult }) {
  if (result.group === 'diem') {
    return (
      <DataTable.Root
        columns={DEALER_COLUMNS}
        data={result.rows}
        getRowId={dealerId}
        total={result.total}
        page={result.page}
        pageSize={result.pageSize}
      >
        <DataTable.Body emptyMessage="Chưa có điểm nào được ghé trong phạm vi và kỳ đang lọc." />
        <DataTable.Pagination itemLabel="điểm" />
      </DataTable.Root>
    );
  }
  const withTarget = result.targetMonths !== null;
  if (result.group === 'don-vi') {
    return (
      <DataTable.Root
        columns={unitColumns(withTarget)}
        data={result.rows}
        getRowId={unitId}
        total={result.rows.length}
        page={1}
        pageSize={Math.max(result.rows.length, 1)}
      >
        <DataTable.Body emptyMessage="Không có đơn vị nào trong phạm vi." />
      </DataTable.Root>
    );
  }
  return (
    <DataTable.Root
      columns={staffColumns(withTarget)}
      data={result.rows}
      getRowId={staffId}
      total={result.rows.length}
      page={1}
      pageSize={Math.max(result.rows.length, 1)}
    >
      <DataTable.Body emptyMessage="Không có nhân viên nào trong phạm vi và bộ lọc." />
    </DataTable.Root>
  );
}
