'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import {
  approveDealerProposalInput,
  DUPLICATE_REASON_LABEL,
  type DealerProposalRow,
} from '@seedgw/contracts/dealer-proposals';
import { guessProvinceFromAddress, PROVINCES } from '@seedgw/contracts/provinces';
import { shortProvinceName } from '@seedgw/contracts/regions';
import { formatNumber } from '@seedgw/contracts/format';
import { ConfirmDialog } from '@seedgw/ui/confirm-dialog';
import { Form } from '@seedgw/ui/form';
import { FormSheet } from '@seedgw/ui/form-sheet';
import {
  approveDealerProposalAction,
  markDuplicateDealerProposalAction,
  rejectDealerProposalAction,
} from '@/server/actions/dealer-proposals';

type ApproveValues = z.input<typeof approveDealerProposalInput>;

const PROVINCE_OPTIONS = PROVINCES.map((name) => ({ value: name, label: shortProvinceName(name) }));

type DialogProps = { row: DealerProposalRow; onClose: () => void };

/** A11: người duyệt sửa lại tên, địa chỉ, tỉnh rồi tạo điểm check-in; tỉnh đoán từ địa chỉ lúc chụp. */
export function ApproveProposalSheet({ row, onClose }: DialogProps) {
  const form = useForm<ApproveValues>({
    resolver: zodResolver(approveDealerProposalInput),
    defaultValues: {
      id: row.id,
      name: row.name,
      address: row.address,
      provinceName: row.provinceName ?? guessProvinceFromAddress(row.address),
    },
  });

  return (
    <FormSheet.Root title="Duyệt điểm mới" onClose={onClose}>
      <p className="mb-3 text-sm text-text-muted">
        Tạo điểm check-in với toạ độ lúc chụp. Lượt check-in kèm đề xuất được tính là lượt ghé thăm
        điểm này.
      </p>
      <Form.Root
        form={form}
        action={approveDealerProposalAction}
        successMessage="Đã tạo điểm check-in"
        onSuccess={onClose}
      >
        <Form.Field name="name" label="Tên điểm">
          <Form.Input autoComplete="off" />
        </Form.Field>
        <Form.Field name="address" label="Địa chỉ">
          <Form.Input autoComplete="off" />
        </Form.Field>
        <Form.Field
          name="provinceName"
          label="Tỉnh, thành phố"
          hint="Đoán từ địa chỉ lúc chụp, kiểm tra lại trước khi tạo"
        >
          <Form.Select options={PROVINCE_OPTIONS} emptyLabel="Chưa chọn" />
        </Form.Field>
        <Form.Error />
        <Form.Actions>
          <Form.Submit>Tạo điểm</Form.Submit>
          <FormSheet.Close>Huỷ</FormSheet.Close>
        </Form.Actions>
      </Form.Root>
    </FormSheet.Root>
  );
}

export function RejectProposalDialog({ row, onClose }: DialogProps) {
  const [note, setNote] = useState('');
  return (
    <ConfirmDialog
      title="Từ chối đề xuất điểm mới"
      confirmLabel="Từ chối"
      tone="danger"
      successMessage="Đã từ chối đề xuất"
      onClose={onClose}
      onConfirm={() => rejectDealerProposalAction({ id: row.id, note })}
    >
      <p>
        Không tạo điểm <b>{row.name}</b>. Nhân viên nhận thông báo kèm lý do trên app.
      </p>
      <label className="mt-3 block font-bold" htmlFor="reject-note">
        Lý do (từ 5 tới 500 ký tự)
      </label>
      <textarea
        id="reject-note"
        value={note}
        maxLength={500}
        onChange={(event) => setNote(event.target.value)}
        className="mt-1 min-h-20 w-full rounded-md border border-border bg-surface p-2"
      />
    </ConfirmDialog>
  );
}

/** Đề xuất trùng một điểm có sẵn: chọn điểm đó, lượt check-in được gắn vào điểm này. */
export function DuplicateProposalDialog({ row, onClose }: DialogProps) {
  const [dealerId, setDealerId] = useState(row.duplicates[0]?.id ?? '');
  const [note, setNote] = useState('');
  return (
    <ConfirmDialog
      title="Trùng điểm có sẵn"
      confirmLabel="Đánh dấu trùng"
      tone="primary"
      successMessage="Đã gắn lượt check-in vào điểm có sẵn"
      onClose={onClose}
      onConfirm={() => markDuplicateDealerProposalAction({ id: row.id, dealerId, note })}
    >
      <p>
        Không tạo điểm mới cho <b>{row.name}</b>. Lượt check-in kèm đề xuất được tính là lượt ghé
        thăm điểm chọn dưới đây.
      </p>
      <fieldset className="mt-3">
        <legend className="font-bold">Điểm có sẵn</legend>
        {row.duplicates.map((candidate) => (
          <label key={candidate.id} className="mt-2 flex gap-2">
            <input
              type="radio"
              name="duplicate-dealer"
              value={candidate.id}
              checked={dealerId === candidate.id}
              onChange={() => setDealerId(candidate.id)}
              className="mt-1"
            />
            <span>
              <span className="font-bold">{candidate.name}</span>
              <span className="block text-sm text-text-muted">{candidate.address}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <label className="mt-3 block font-bold" htmlFor="duplicate-note">
        Ghi chú
      </label>
      <textarea
        id="duplicate-note"
        value={note}
        maxLength={500}
        onChange={(event) => setNote(event.target.value)}
        className="mt-1 min-h-16 w-full rounded-md border border-border bg-surface p-2"
      />
    </ConfirmDialog>
  );
}

/** Điểm có thể trùng. Không có liên kết vì người duyệt ở Kinh doanh không mở được danh sách điểm (A11). */
export function DuplicateList({ row }: { row: DealerProposalRow }) {
  if (row.duplicates.length === 0) {
    return <span className="text-sm text-text-muted">Không thấy điểm trùng</span>;
  }
  return (
    <ul className="space-y-1">
      {row.duplicates.map((candidate) => (
        <li key={candidate.id}>
          <span className="font-bold">{candidate.name}</span>
          <span className="block text-sm text-text-muted">{candidate.address}</span>
          <span className="block text-sm text-text-muted">
            {candidate.reasons.map((reason) => DUPLICATE_REASON_LABEL[reason]).join(', ')}
            {candidate.distanceM !== null ? `, cách ${formatNumber(candidate.distanceM)} m` : ''}
          </span>
        </li>
      ))}
    </ul>
  );
}
