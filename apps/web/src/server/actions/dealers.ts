'use server';

import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { z } from 'zod';
import { auditChanges } from '@seedgw/contracts/audit';
import { MAX_EXPORT_ROWS, type ActionResult, type ExportedFile } from '@seedgw/contracts/common';
import {
  DEALER_COORD_SOURCE_LABEL,
  DEALER_STATUS_LABEL,
  dealerFilter,
  MAX_POINT_IMPORT_BYTES,
  updateDealerInput,
  type DealerCoordSource,
  type PointImportPreview,
  type PointImportResult,
} from '@seedgw/contracts/dealers';
import { formatDateTime } from '@seedgw/contracts/format';
import { db } from '@seedgw/db/client';
import { toActionError, validationError } from '@/server/auth/action-error';
import { assertCan } from '@/server/auth/can';
import { requireUser } from '@/server/auth/current-user';
import { getClientIp, writeAudit } from '@/server/services/audit';
import { buildDealerWhere, updateDealer } from '@/server/services/dealers';
import {
  buildPointImportTemplate,
  commitPointImport,
  previewPointImport,
} from '@/server/services/point-import';
import { buildWorkbookBase64, type ExcelColumn } from '@/server/services/excel';
import { DomainError } from '@/server/services/domain-error';

// A11 (07/12/2026): Điểm check-in chỉ Quản trị xem, sửa; Excel chỉ có tên, địa chỉ, toạ độ.

function revalidateDealers() {
  revalidatePath('/quan-tri/diem-check-in', 'layout');
}

export async function updateDealerAction(raw: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    assertCan(user, 'admin.dealer.manage');
    const parsed = updateDealerInput.safeParse(raw);
    if (!parsed.success) return validationError(parsed.error);

    const [outcome, ip] = await Promise.all([updateDealer(parsed.data), getClientIp()]);
    if (Object.keys(outcome.changes).length > 0) {
      after(() =>
        writeAudit({
          actor: user,
          action: 'dealer.update',
          entityType: 'Dealer',
          entityId: outcome.id,
          entityLabel: outcome.label,
          changes: outcome.changes,
          ip,
        }),
      );
    }
    revalidateDealers();
    return { ok: true, data: { id: outcome.id } };
  } catch (error) {
    return toActionError(error);
  }
}

type ExportRow = {
  name: string;
  status: 'ACTIVE' | 'INACTIVE';
  address: string;
  provinceName: string | null;
  legacyAdminArea: string | null;
  lat: number | null;
  lng: number | null;
  coordSource: DealerCoordSource | null;
  lastVisitedAt: Date | null;
};

const EXPORT_COLUMNS: ExcelColumn<ExportRow>[] = [
  { header: 'Tên điểm', width: 34, value: (r) => r.name },
  { header: 'Trạng thái', width: 16, value: (r) => DEALER_STATUS_LABEL[r.status] },
  { header: 'Địa chỉ', width: 44, value: (r) => r.address },
  { header: 'Tỉnh, thành phố', width: 22, value: (r) => r.provinceName ?? '' },
  { header: 'Xã, huyện, tỉnh cũ', width: 40, value: (r) => r.legacyAdminArea ?? '' },
  { header: 'Vĩ độ', width: 11, value: (r) => r.lat ?? '' },
  { header: 'Kinh độ', width: 11, value: (r) => r.lng ?? '' },
  {
    header: 'Nguồn toạ độ',
    width: 20,
    value: (r) => (r.coordSource ? DEALER_COORD_SOURCE_LABEL[r.coordSource] : ''),
  },
  {
    header: 'Lần ghé gần nhất',
    width: 18,
    value: (r) => (r.lastVisitedAt ? formatDateTime(r.lastVisitedAt.toISOString()) : ''),
  },
];

export async function exportDealersAction(
  rawFilter: unknown,
  rawIds: unknown,
): Promise<ActionResult<ExportedFile>> {
  try {
    const user = await requireUser();
    assertCan(user, 'admin.dealer.read');
    const parsed = z
      .object({ filter: dealerFilter, ids: z.array(z.uuid()).max(MAX_EXPORT_ROWS) })
      .safeParse({ filter: rawFilter, ids: rawIds });
    if (!parsed.success) return validationError(parsed.error);

    const where =
      parsed.data.ids.length > 0
        ? { id: { in: parsed.data.ids } }
        : await buildDealerWhere(parsed.data.filter);
    const total = await db.dealer.count({ where });
    if (total > MAX_EXPORT_ROWS) {
      return {
        ok: false,
        code: 'CONFLICT',
        message: 'Có quá nhiều dòng để xuất. Vui lòng thu hẹp bộ lọc.',
      };
    }
    const [rows, ip] = await Promise.all([
      db.dealer.findMany({
        where,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        select: {
          name: true,
          status: true,
          address: true,
          provinceName: true,
          legacyAdminArea: true,
          lat: true,
          lng: true,
          coordSource: true,
          lastVisitedAt: true,
        },
      }),
      getClientIp(),
    ]);
    // Xuất cả danh sách điểm là thao tác nhạy cảm, ghi nhật ký để tra lại ai đã xuất.
    after(() =>
      writeAudit({
        actor: user,
        action: 'dealer.export',
        entityType: 'Dealer',
        entityId: `export-${new Date().toISOString()}`,
        entityLabel: `Xuất ${rows.length} điểm check-in`,
        changes: auditChanges({}, { dealerCount: String(rows.length) }),
        ip,
      }),
    );
    const base64 = await buildWorkbookBase64('Điểm check-in', EXPORT_COLUMNS, rows);
    return { ok: true, data: { fileName: 'diem-check-in.xlsx', base64 } };
  } catch (error) {
    return toActionError(error);
  }
}

async function readImportFile(formData: FormData): Promise<ArrayBuffer> {
  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) {
    throw new DomainError('VALIDATION', 'Vui lòng chọn file Excel');
  }
  if (file.size > MAX_POINT_IMPORT_BYTES) {
    throw new DomainError('VALIDATION', 'File quá lớn, tối đa 5 MB');
  }
  return file.arrayBuffer();
}

export async function previewPointImportAction(
  formData: FormData,
): Promise<ActionResult<PointImportPreview>> {
  try {
    const user = await requireUser();
    assertCan(user, 'admin.dealer.manage');
    return { ok: true, data: await previewPointImport(await readImportFile(formData)) };
  } catch (error) {
    return toActionError(error);
  }
}

export async function commitPointImportAction(
  formData: FormData,
): Promise<ActionResult<PointImportResult>> {
  try {
    const user = await requireUser();
    assertCan(user, 'admin.dealer.manage');
    const [result, ip] = await Promise.all([
      readImportFile(formData).then(commitPointImport),
      getClientIp(),
    ]);
    after(() =>
      writeAudit({
        actor: user,
        action: 'dealer.import',
        entityType: 'Dealer',
        entityId: `import-${new Date().toISOString()}`,
        entityLabel: `Nhập ${result.created} điểm check-in`,
        changes: auditChanges(
          {},
          { dealerCount: String(result.created), 'Bỏ qua vì trùng': String(result.skipped) },
        ),
        ip,
      }),
    );
    revalidateDealers();
    return { ok: true, data: result };
  } catch (error) {
    return toActionError(error);
  }
}

export async function downloadPointImportTemplateAction(): Promise<ActionResult<ExportedFile>> {
  try {
    const user = await requireUser();
    assertCan(user, 'admin.dealer.manage');
    return {
      ok: true,
      data: { fileName: 'mau-diem-check-in.xlsx', base64: await buildPointImportTemplate() },
    };
  } catch (error) {
    return toActionError(error);
  }
}
