'use client';

import { useState, type ReactNode } from 'react';
import { Image as ImageIcon, MapPin } from 'lucide-react';
import {
  DEALER_PROPOSAL_STATUS_LABEL,
  type DealerProposalRow,
  type ListDealerProposalsResult,
} from '@seedgw/contracts/dealer-proposals';
import { formatDateTime, formatNumber } from '@seedgw/contracts/format';
import { DataTable, type ColumnDef } from '@seedgw/ui/data-table';
import { StatusBadge, type StatusTone } from '@seedgw/ui/status-badge';
import {
  ApproveProposalSheet,
  DuplicateList,
  DuplicateProposalDialog,
  RejectProposalDialog,
} from './dealer-proposal-dialogs';

const PROPOSAL_STATUS_TONE: Record<DealerProposalRow['status'], StatusTone> = {
  PENDING: 'warning',
  APPROVED: 'brand',
  DUPLICATE: 'neutral',
  REJECTED: 'danger',
};

const SECONDARY_COLUMN = 'max-md:hidden';
const WRAP_COLUMN = 'min-w-56 whitespace-normal!';
const PRIMARY_BUTTON =
  'inline-flex h-9.5 items-center rounded-md bg-brand px-3 font-bold text-primary-foreground hover:bg-brand-hover';
const SECONDARY_BUTTON =
  'inline-flex h-9.5 items-center rounded-md border border-border bg-surface px-3 font-bold hover:bg-brand-soft';

type Review = { row: DealerProposalRow; kind: 'approve' | 'reject' | 'duplicate' };

function mapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

/** Đề xuất thêm trên web: không có ảnh, vị trí lúc chụp; toạ độ chọn trên bản đồ nếu có. */
function WebLocation({ row }: { row: DealerProposalRow }) {
  return (
    <>
      <span>Thêm trên web</span>
      {row.lat !== null && row.lng !== null ? (
        <a
          href={mapsUrl(row.lat, row.lng)}
          target="_blank"
          rel="noreferrer"
          className="mt-1 flex items-center gap-1 text-sm text-brand"
        >
          <MapPin size={14} aria-hidden />
          Xem toạ độ đã chọn
        </a>
      ) : (
        <span className="block text-sm text-text-muted">
          Chưa có toạ độ, lấy ở lần check-in đầu tiên tại điểm
        </span>
      )}
    </>
  );
}

function ResultCell({
  row,
  dealerBasePath,
}: {
  row: DealerProposalRow;
  dealerBasePath: string | null;
}) {
  if (row.status === 'PENDING') {
    return (
      <>
        <StatusBadge tone={PROPOSAL_STATUS_TONE.PENDING}>
          {DEALER_PROPOSAL_STATUS_LABEL.PENDING}
        </StatusBadge>
        <span className="mt-1 block text-sm text-text-muted">
          {row.currentApproverName
            ? `Người duyệt: ${row.currentApproverName}`
            : 'Chưa có người duyệt, Quản trị hệ thống duyệt thay'}
        </span>
      </>
    );
  }
  return (
    <>
      <StatusBadge tone={PROPOSAL_STATUS_TONE[row.status]}>
        {DEALER_PROPOSAL_STATUS_LABEL[row.status]}
      </StatusBadge>
      {row.dealer && dealerBasePath ? (
        <a href={`${dealerBasePath}/${row.dealer.id}`} className="mt-1 block text-sm text-brand">
          {row.dealer.name}
        </a>
      ) : row.dealer ? (
        <span className="mt-1 block text-sm">{row.dealer.name}</span>
      ) : null}
      <span className="block text-sm text-text-muted">
        {row.reviewedByName ?? ''}
        {row.reviewedAt ? `, ${formatDateTime(row.reviewedAt)}` : ''}
      </span>
      {row.reviewNote ? <span className="block text-sm">{row.reviewNote}</span> : null}
    </>
  );
}

const BASE_COLUMNS: ColumnDef<DealerProposalRow>[] = [
  {
    accessorKey: 'name',
    header: 'Điểm đề xuất',
    meta: { label: 'Điểm đề xuất', className: WRAP_COLUMN },
    cell: ({ row }) => (
      <>
        <span className="font-bold">{row.original.name}</span>
        <span className="block text-sm text-text-muted">{row.original.address}</span>
      </>
    ),
  },
  {
    id: 'location',
    header: 'Vị trí',
    meta: { label: 'Vị trí', className: WRAP_COLUMN },
    cell: ({ row }) =>
      row.original.source === 'WEB' ? (
        <WebLocation row={row.original} />
      ) : (
        <>
          {row.original.checkInAddress ?? (
            <span className="text-text-muted">Chưa lấy được địa chỉ</span>
          )}
          <a
            href={mapsUrl(row.original.lat ?? 0, row.original.lng ?? 0)}
            target="_blank"
            rel="noreferrer"
            className="mt-1 flex items-center gap-1 text-sm text-brand"
          >
            <MapPin size={14} aria-hidden />
            Xem trên bản đồ
            {row.original.accuracyM !== null
              ? `, sai số ${formatNumber(Math.round(row.original.accuracyM))} m`
              : ''}
          </a>
          {row.original.photoUrl ? (
            <a
              href={row.original.photoUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 flex items-center gap-1 text-sm font-bold text-brand"
            >
              <ImageIcon size={14} aria-hidden />
              Xem ảnh
            </a>
          ) : (
            <span className="block text-sm text-text-muted">Ảnh chưa có hoặc đã hết hạn lưu</span>
          )}
        </>
      ),
  },
  {
    accessorKey: 'proposedByName',
    header: 'Nhân viên',
    meta: { label: 'Nhân viên', className: SECONDARY_COLUMN },
    cell: ({ row }) => (
      <>
        {row.original.proposedByName}
        <span className="block text-sm text-text-muted">
          {row.original.proposedByCode}, {formatDateTime(row.original.capturedAt)}
        </span>
        {row.original.orgUnitName ? (
          <span className="block text-sm text-text-muted">{row.original.orgUnitName}</span>
        ) : null}
      </>
    ),
  },
];

// Kết quả đứng ngay sau tên để trên điện thoại không phải kéo ngang mới thấy.
function resultColumns(dealerBasePath: string | null): ColumnDef<DealerProposalRow>[] {
  const [name, ...rest] = BASE_COLUMNS;
  return [
    ...(name ? [name] : []),
    {
      accessorKey: 'status',
      header: 'Kết quả',
      meta: { label: 'Kết quả', className: WRAP_COLUMN },
      cell: ({ row }) => <ResultCell row={row.original} dealerBasePath={dealerBasePath} />,
    },
    ...rest,
  ];
}

function reviewColumns(onReview: (review: Review) => void): ColumnDef<DealerProposalRow>[] {
  return [
    ...BASE_COLUMNS,
    {
      id: 'duplicates',
      header: 'Có thể trùng',
      meta: { label: 'Có thể trùng', className: WRAP_COLUMN },
      cell: ({ row }) => <DuplicateList row={row.original} />,
    },
    {
      id: 'actions',
      header: 'Xử lý',
      meta: { label: 'Xử lý' },
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onReview({ row: row.original, kind: 'approve' })}
            className={PRIMARY_BUTTON}
          >
            Duyệt
          </button>
          {row.original.duplicates.length > 0 ? (
            <button
              type="button"
              onClick={() => onReview({ row: row.original, kind: 'duplicate' })}
              className={SECONDARY_BUTTON}
            >
              Trùng
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onReview({ row: row.original, kind: 'reject' })}
            className={SECONDARY_BUTTON}
          >
            Từ chối
          </button>
        </div>
      ),
    },
  ];
}

function getProposalId(row: DealerProposalRow) {
  return row.id;
}

type TableFrameProps = {
  data: ListDealerProposalsResult;
  columns: ColumnDef<DealerProposalRow>[];
  emptyMessage: string;
  toolbar?: ReactNode;
  children?: ReactNode;
};

function TableFrame({ data, columns, emptyMessage, toolbar, children }: TableFrameProps) {
  return (
    <DataTable.Root
      columns={columns}
      data={data.items}
      getRowId={getProposalId}
      total={data.total}
      page={data.page}
      pageSize={data.pageSize}
    >
      {toolbar}
      <DataTable.Body emptyMessage={emptyMessage} />
      <DataTable.Pagination itemLabel="đề xuất" />
      {children}
    </DataTable.Root>
  );
}

type ReviewTableProps = { data: ListDealerProposalsResult };

function ReviewTable({ data }: ReviewTableProps) {
  const [review, setReview] = useState<Review | null>(null);
  const close = () => setReview(null);
  return (
    <TableFrame
      data={data}
      columns={reviewColumns(setReview)}
      emptyMessage="Không có đề xuất điểm mới nào chờ duyệt."
    >
      {review?.kind === 'approve' ? (
        <ApproveProposalSheet row={review.row} onClose={close} />
      ) : null}
      {review?.kind === 'reject' ? <RejectProposalDialog row={review.row} onClose={close} /> : null}
      {review?.kind === 'duplicate' ? (
        <DuplicateProposalDialog row={review.row} onClose={close} />
      ) : null}
    </TableFrame>
  );
}

/** Quản lý, Lãnh đạo đơn vị duyệt ở Cần duyệt. */
export function DealerProposalsApproverTable({ data }: ReviewTableProps) {
  return <ReviewTable data={data} />;
}

/** Quản trị hệ thống duyệt thay ở Quản trị, Điểm check-in, tab Điểm mới. */
export function DealerProposalsOverrideTable({ data }: ReviewTableProps) {
  return <ReviewTable data={data} />;
}

type ResultTableProps = {
  data: ListDealerProposalsResult;
  /** Trang điểm check-in để mở điểm đã tạo; null khi người xem không mở được danh sách điểm. */
  dealerBasePath: string | null;
  emptyMessage: string;
  toolbar?: ReactNode;
};

/** Chỉ xem: trạng thái, người duyệt, kết quả. */
export function DealerProposalsResultTable({
  data,
  dealerBasePath,
  emptyMessage,
  toolbar,
}: ResultTableProps) {
  return (
    <TableFrame
      data={data}
      columns={resultColumns(dealerBasePath)}
      emptyMessage={emptyMessage}
      toolbar={toolbar}
    />
  );
}

const STATUS_FILTER_OPTIONS = [
  { value: 'cho-duyet', label: 'Chờ duyệt' },
  { value: 'da-duyet', label: 'Đã duyệt' },
  { value: 'trung', label: 'Trùng điểm có sẵn' },
  { value: 'tu-choi', label: 'Từ chối' },
];

/** Đề xuất điểm mới theo phạm vi: tìm, lọc trạng thái và ngày chụp. */
export function DealerProposalsInScopeTable({
  data,
  emptyMessage,
}: {
  data: ListDealerProposalsResult;
  emptyMessage: string;
}) {
  return (
    <DealerProposalsResultTable
      data={data}
      dealerBasePath={null}
      emptyMessage={emptyMessage}
      toolbar={
        <DataTable.Toolbar>
          <DataTable.Search placeholder="Tìm tên, địa chỉ, nhân viên" />
          <DataTable.Filters>
            <DataTable.SelectFilter
              param="trang-thai"
              label="Lọc theo trạng thái"
              allLabel="Mọi trạng thái"
              options={STATUS_FILTER_OPTIONS}
            />
            <DataTable.DateFilter param="tu-ngay" label="Từ ngày" />
            <DataTable.DateFilter param="den-ngay" label="Đến ngày" />
          </DataTable.Filters>
        </DataTable.Toolbar>
      }
    />
  );
}
