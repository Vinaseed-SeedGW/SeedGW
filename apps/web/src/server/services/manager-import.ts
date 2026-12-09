import 'server-only';
import { auditChanges, type AuditChanges } from '@seedgw/contracts/audit';
import type { ExportedFile } from '@seedgw/contracts/common';
import {
  MANAGER_IMPORT_COLUMNS,
  validateManagerImportRows,
  type ManagerImportPreview,
  type ManagerImportRaw,
} from '@seedgw/contracts/manager-import';
import { MAX_IMPORT_ROWS } from '@seedgw/contracts/user-import';
import { db } from '@seedgw/db/client';
import { getScopedDb } from '@/server/auth/scoped-db';
import { DomainError } from '@/server/services/domain-error';
import { buildWorkbookBase64, readFirstSheet } from '@/server/services/excel';
import { managersLabel, replaceUserManagers } from '@/server/services/user-managers';
import type { CurrentUser } from '@/server/auth/current-user';

// Cập nhật Quản lý hàng loạt (F3b; A12: một nhân viên có nhiều Quản lý): mỗi dòng thay cả danh sách Quản lý
// của tài khoản trong phạm vi người nhập.

function normalizeHeader(text: string): string {
  return text.replace(/\s+/g, ' ').trim().toLowerCase();
}

export async function parseManagerImportFile(data: ArrayBuffer): Promise<ManagerImportRaw[]> {
  const sheetRows = await readFirstSheet(data, MANAGER_IMPORT_COLUMNS.length);
  if (!sheetRows) {
    throw new DomainError('VALIDATION', 'Không đọc được file. Vui lòng dùng file .xlsx theo mẫu.');
  }
  const [header, ...body] = sheetRows;
  const isTemplate =
    header !== undefined &&
    MANAGER_IMPORT_COLUMNS.every(
      (column, index) =>
        normalizeHeader(header.cells[index] ?? '') === normalizeHeader(column.header),
    );
  if (!isTemplate) {
    throw new DomainError('VALIDATION', 'File không đúng mẫu. Vui lòng tải file mẫu và nhập lại.');
  }
  const rows = body.filter(({ cells }) => cells.some((cell) => cell.trim() !== ''));
  if (rows.length === 0) throw new DomainError('VALIDATION', 'File không có dòng dữ liệu nào.');
  if (rows.length > MAX_IMPORT_ROWS) {
    throw new DomainError('VALIDATION', `Mỗi lần chỉ nhập tối đa ${MAX_IMPORT_ROWS} dòng.`);
  }
  return rows.map(({ rowNumber, cells }) => ({
    rowNumber,
    employeeCode: cells[0] ?? '',
    fullName: cells[1] ?? '',
    managerCode: cells[2] ?? '',
  }));
}

async function loadLookups() {
  const scoped = await getScopedDb();
  const [inScope, managers, links] = await Promise.all([
    scoped.user.findMany({ where: { isActive: true }, select: { employeeCode: true } }),
    // Quản lý có thể ở đơn vị khác (Quản trị hệ thống gán chéo); máy chủ vẫn kiểm phạm vi khi ghi.
    db.user.findMany({
      where: { isActive: true, roles: { some: { role: { dataScope: { not: 'OWN' } } } } },
      select: { employeeCode: true },
    }),
    db.userManager.findMany({
      select: {
        user: { select: { employeeCode: true } },
        manager: { select: { employeeCode: true } },
      },
    }),
  ]);
  const currentManagersOf = new Map<string, string[]>();
  for (const link of links) {
    const list = currentManagersOf.get(link.user.employeeCode) ?? [];
    list.push(link.manager.employeeCode);
    currentManagersOf.set(link.user.employeeCode, list);
  }
  return {
    inScope: new Set(inScope.map((user) => user.employeeCode)),
    managerCodes: new Set(managers.map((user) => user.employeeCode)),
    currentManagersOf,
  };
}

export async function previewManagerImport(
  rows: readonly ManagerImportRaw[],
): Promise<ManagerImportPreview> {
  const validated = validateManagerImportRows(rows, await loadLookups());
  return {
    rows: validated,
    changedCount: validated.filter((row) => row.errors.length === 0 && row.changed).length,
    errorCount: validated.filter((row) => row.errors.length > 0).length,
  };
}

export type ManagerChange = { id: string; employeeCode: string; changes: AuditChanges };

/** Ghi trong một giao dịch; còn dòng lỗi thì không ghi dòng nào. */
export async function commitManagerImport(
  actor: CurrentUser,
  rows: readonly ManagerImportRaw[],
): Promise<ManagerChange[]> {
  const validated = validateManagerImportRows(rows, await loadLookups());
  if (validated.some((row) => row.errors.length > 0)) {
    throw new DomainError('VALIDATION', 'File còn dòng lỗi. Vui lòng sửa và xem trước lại.');
  }
  const changed = validated.filter((row) => row.changed);
  if (changed.length === 0) return [];

  const codes = [...new Set(changed.flatMap((row) => [row.employeeCode, ...row.managerCodes]))];
  const scoped = await getScopedDb();
  const [employees, managers] = await Promise.all([
    scoped.user.findMany({
      where: { employeeCode: { in: changed.map((row) => row.employeeCode) } },
      select: {
        id: true,
        employeeCode: true,
        managerLinks: {
          select: { manager: { select: { employeeCode: true, fullName: true } } },
        },
      },
    }),
    db.user.findMany({
      where: { employeeCode: { in: codes } },
      select: { id: true, employeeCode: true, fullName: true },
    }),
  ]);
  const employeeByCode = new Map(employees.map((user) => [user.employeeCode, user]));
  const byCode = new Map(managers.map((user) => [user.employeeCode, user]));

  // Phạm vi nhân viên đã kiểm ở bước xác thực; vòng quản lý kiểm lại trong giao dịch.
  return db.$transaction(async (tx) => {
    const results: ManagerChange[] = [];
    for (const row of changed) {
      const employee = employeeByCode.get(row.employeeCode);
      if (!employee) continue;
      const next = row.managerCodes.flatMap((code) => {
        const manager = byCode.get(code);
        return manager ? [manager] : [];
      });
      await replaceUserManagers(tx, {
        userId: employee.id,
        employeeCode: employee.employeeCode,
        managerIds: next.map((manager) => manager.id),
        actorId: actor.id,
      });
      results.push({
        id: employee.id,
        employeeCode: employee.employeeCode,
        changes: auditChanges(
          { directManager: managersLabel(employee.managerLinks.map((link) => link.manager)) },
          { directManager: managersLabel(next) },
        ),
      });
    }
    return results;
  });
}

/** File mẫu điền sẵn nhân viên đang hoạt động trong phạm vi và quản lý hiện tại. */
export async function buildManagerImportTemplate(): Promise<ExportedFile> {
  const scoped = await getScopedDb();
  const users = await scoped.user.findMany({
    where: { isActive: true },
    orderBy: { employeeCode: 'asc' },
    select: {
      employeeCode: true,
      fullName: true,
      managerLinks: { select: { manager: { select: { employeeCode: true } } } },
    },
  });
  const [code, name, manager] = MANAGER_IMPORT_COLUMNS;
  const base64 = await buildWorkbookBase64(
    'Quản lý',
    [
      {
        header: code.header,
        width: code.width,
        numberFormat: '@',
        value: (row) => row.employeeCode,
      },
      { header: name.header, width: name.width, value: (row) => row.fullName },
      {
        header: manager.header,
        width: manager.width,
        numberFormat: '@',
        value: (row) =>
          row.managerLinks
            .map((link) => link.manager.employeeCode)
            .sort()
            .join(', '),
      },
    ],
    users,
  );
  return { fileName: 'cap-nhat-quan-ly.xlsx', base64 };
}
