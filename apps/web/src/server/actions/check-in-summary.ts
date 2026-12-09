'use server';

import { checkInSummaryInput, type SummaryRankingRow } from '@seedgw/contracts/check-in-summary';
import type { ActionResult, ExportedFile } from '@seedgw/contracts/common';
import { toActionError, validationError } from '@/server/auth/action-error';
import { assertCan } from '@/server/auth/can';
import { requireUser } from '@/server/auth/current-user';
import { readSummaryRanking } from '@/server/services/check-in-summary';
import { buildWorkbookBase64, type ExcelColumn } from '@/server/services/excel';

const RANKING_COLUMNS: ReadonlyArray<ExcelColumn<SummaryRankingRow>> = [
  { header: 'Mã nhân viên', width: 14, value: (row) => row.code, numberFormat: '@' },
  { header: 'Họ tên', width: 28, value: (row) => row.name },
  { header: 'Đơn vị', width: 36, value: (row) => row.orgUnitName ?? '' },
  { header: 'Lượt check-in', width: 14, value: (row) => row.visits },
  { header: 'Ngày đi', width: 10, value: (row) => row.days },
  { header: 'Km', width: 10, value: (row) => row.km },
  { header: 'Lượt có cờ', width: 12, value: (row) => row.flagged },
];

/** Xuất bảng xếp hạng nhân viên của kỳ đang xem ở tab Tổng hợp, đúng phạm vi dữ liệu người xem. */
export async function exportSummaryRankingAction(
  rawInput: unknown,
): Promise<ActionResult<ExportedFile>> {
  try {
    const user = await requireUser();
    assertCan(user, 'sales.dashboard.read');
    const parsed = checkInSummaryInput.safeParse(rawInput);
    if (!parsed.success) return validationError(parsed.error);
    const input = parsed.data;
    const rows = await readSummaryRanking(input);
    const base64 = await buildWorkbookBase64('Xếp hạng', RANKING_COLUMNS, rows);
    const range = input.from === input.to ? input.from : `${input.from}_${input.to}`;
    return { ok: true, data: { fileName: `tong-hop-check-in_${range}.xlsx`, base64 } };
  } catch (error) {
    return toActionError(error);
  }
}
