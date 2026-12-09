import { z } from 'zod';
import { findManagerCycles, MAX_IMPORT_ROWS, splitManagerCodes } from './user-import';
import { MAX_MANAGERS_PER_USER } from './users';

// Cập nhật Quản lý hàng loạt cho tài khoản đã có (F3b; A12: nhiều Quản lý). File mẫu điền sẵn nhân viên trong
// phạm vi và Quản lý hiện tại; chỉ đọc cột mã nhân viên và mã quản lý, cột họ tên để tham khảo. Mỗi dòng thay cả
// danh sách Quản lý của nhân viên đó.

export const MANAGER_IMPORT_COLUMNS = [
  { key: 'employeeCode', header: 'Mã nhân viên (bắt buộc)', width: 24 },
  { key: 'fullName', header: 'Họ tên (chỉ để tham khảo)', width: 32 },
  {
    key: 'managerCode',
    header: 'Mã quản lý (nhiều mã cách nhau dấu phẩy, để trống là bỏ hết)',
    width: 48,
  },
] as const;

export type ManagerImportRaw = {
  rowNumber: number;
  employeeCode: string;
  fullName: string;
  managerCode: string;
};

export type ManagerImportPreviewRow = ManagerImportRaw & {
  managerCodes: string[];
  currentManagerCode: string;
  changed: boolean;
  errors: string[];
};

export type ManagerImportPreview = {
  rows: ManagerImportPreviewRow[];
  changedCount: number;
  errorCount: number;
};

export const commitManagerImportInput = z.object({
  rows: z
    .array(
      z.object({
        rowNumber: z.number().int().positive(),
        employeeCode: z.string().max(200),
        fullName: z.string().max(500),
        managerCode: z.string().max(200),
      }),
    )
    .min(1, 'File không có dòng dữ liệu nào')
    .max(MAX_IMPORT_ROWS, `Mỗi lần chỉ nhập tối đa ${MAX_IMPORT_ROWS} dòng`),
});

export type ManagerImportLookups = {
  /** Nhân viên đang hoạt động trong phạm vi người nhập, theo mã. */
  inScope: ReadonlySet<string>;
  /**
   * Mã đang hoạt động và có vai trò Quản lý trở lên (A12). Quản lý có thể ở đơn vị khác, ngoài phạm vi người
   * nhập; máy chủ kiểm lại khi ghi.
   */
  managerCodes: ReadonlySet<string>;
  /** Các Quản lý hiện tại của mọi nhân viên, để kiểm tra vòng quản lý sau khi đổi. */
  currentManagersOf: ReadonlyMap<string, readonly string[]>;
};

const normalize = (value: string) => value.trim().toUpperCase();

function sameCodes(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((code) => b.includes(code));
}

export function validateManagerImportRows(
  rows: readonly ManagerImportRaw[],
  lookups: ManagerImportLookups,
): ManagerImportPreviewRow[] {
  const countByCode = new Map<string, number>();
  for (const row of rows) {
    const code = normalize(row.employeeCode);
    if (code) countByCode.set(code, (countByCode.get(code) ?? 0) + 1);
  }

  // Vòng quản lý tính trên quan hệ sau khi áp file: quan hệ hiện tại, mỗi dòng trong file thay cả danh sách.
  const managersOf = new Map(lookups.currentManagersOf);
  for (const row of rows) {
    const code = normalize(row.employeeCode);
    if (code) managersOf.set(code, splitManagerCodes(row.managerCode));
  }
  const cycles = findManagerCycles(
    [...managersOf].map(([employeeCode, managerCodes]) => ({ employeeCode, managerCodes })),
  );

  return rows.map((row) => {
    const employeeCode = normalize(row.employeeCode);
    const managerCodes = splitManagerCodes(row.managerCode);
    const currentCodes = [...(lookups.currentManagersOf.get(employeeCode) ?? [])].sort();
    const errors: string[] = [];

    if (!employeeCode) errors.push('Thiếu mã nhân viên');
    else if (!lookups.inScope.has(employeeCode)) {
      errors.push(`Mã nhân viên ${employeeCode} không có, đã khoá hoặc ngoài phạm vi của bạn`);
    }
    if ((countByCode.get(employeeCode) ?? 0) > 1) {
      errors.push(`Mã nhân viên ${employeeCode} bị trùng trong file`);
    }
    if (managerCodes.length > MAX_MANAGERS_PER_USER) {
      errors.push(`Tối đa ${MAX_MANAGERS_PER_USER} Quản lý cho một nhân viên`);
    }
    for (const managerCode of managerCodes) {
      if (managerCode === employeeCode) {
        errors.push('Nhân viên không làm quản lý của chính mình');
      } else if (!lookups.managerCodes.has(managerCode)) {
        errors.push(`Mã quản lý ${managerCode} không có, đã khoá hoặc chưa có vai trò Quản lý`);
      }
    }
    if (errors.length === 0 && employeeCode && cycles.has(employeeCode)) {
      errors.push('Tạo thành vòng quản lý (A quản lý B, B lại quản lý A)');
    }

    return {
      ...row,
      employeeCode,
      managerCode: managerCodes.join(', '),
      managerCodes,
      currentManagerCode: currentCodes.join(', '),
      changed: !sameCodes(managerCodes, currentCodes),
      errors,
    };
  });
}
