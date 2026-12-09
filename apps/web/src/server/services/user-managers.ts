import 'server-only';
import type { Prisma } from '@prisma/client';
import { MANAGER_CHAIN_MAX_DEPTH } from '@seedgw/db/org-units';
import { DomainError } from '@/server/services/domain-error';

type Tx = Prisma.TransactionClient;

/** Khoá chung cho mọi lần đổi Quản lý, để hai lần đổi cùng lúc không tạo vòng. */
const MANAGER_TREE_LOCK_KEY = 73_420_02;

type PersonLabel = { employeeCode: string; fullName: string };

export function personLabel(person: PersonLabel): string {
  return `${person.employeeCode} - ${person.fullName}`;
}

/** Nhãn các Quản lý cho nhật ký và danh sách, sắp theo mã. */
export function managersLabel(managers: readonly PersonLabel[]): string | null {
  if (managers.length === 0) return null;
  return [...managers]
    .sort((a, b) => a.employeeCode.localeCompare(b.employeeCode))
    .map(personLabel)
    .join(', ');
}

export async function lockManagerTree(tx: Tx): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${MANAGER_TREE_LOCK_KEY})`;
}

/** Gán userId cho managerId tạo vòng khi userId là chính managerId hoặc là cấp trên (nhiều tầng) của managerId. */
export async function createsManagerCycle(
  tx: Tx,
  userId: string,
  managerId: string,
): Promise<boolean> {
  if (userId === managerId) return true;
  const rows = await tx.$queryRaw<unknown[]>`
    WITH RECURSIVE up (id, depth) AS (
      SELECT manager_id, 1 FROM user_managers WHERE user_id = ${managerId}::uuid
      UNION
      SELECT um.manager_id, up.depth + 1
      FROM user_managers um JOIN up ON um.user_id = up.id
      WHERE up.depth < ${MANAGER_CHAIN_MAX_DEPTH}
    )
    SELECT 1 FROM up WHERE id = ${userId}::uuid LIMIT 1
  `;
  return rows.length > 0;
}

/**
 * Cột users.manager_id giữ Quản lý được gán sớm nhất, để các phần cũ (phiếu duyệt đang ẩn) và việc quay lại
 * bản trước A12 vẫn đúng.
 */
export async function syncPrimaryManager(tx: Tx, userIds: readonly string[]): Promise<void> {
  if (userIds.length === 0) return;
  await tx.$executeRaw`
    UPDATE users u SET manager_id = (
      SELECT um.manager_id FROM user_managers um
      WHERE um.user_id = u.id
      ORDER BY um.assigned_at, um.manager_id
      LIMIT 1
    )
    WHERE u.id = ANY(${[...userIds]}::uuid[])
  `;
}

/** Người được chọn làm Quản lý phải có vai trò xem được nhóm (Quản lý trở lên), không phải chỉ của mình. */
export function assertCanManage(manager: {
  employeeCode: string;
  roles: ReadonlyArray<{ role: { dataScope: string } }>;
}): void {
  if (manager.roles.every(({ role }) => role.dataScope === 'OWN')) {
    throw new DomainError(
      'VALIDATION',
      `${manager.employeeCode} chưa có vai trò Quản lý. Thêm vai trò Quản lý cho người này trước rồi gán nhân viên.`,
      { managerIds: `${manager.employeeCode} chưa có vai trò Quản lý` },
    );
  }
}

type ManagerChange = { added: string[]; removed: string[] };

/**
 * Đặt lại toàn bộ Quản lý của một nhân viên. Người gọi đã kiểm phạm vi và vai trò; hàm này chặn vòng và ghi
 * người gán. Chạy trong transaction của người gọi.
 */
export async function replaceUserManagers(
  tx: Tx,
  input: { userId: string; employeeCode: string; managerIds: readonly string[]; actorId: string },
): Promise<ManagerChange> {
  const current = await tx.userManager.findMany({
    where: { userId: input.userId },
    select: { managerId: true },
  });
  const currentIds = new Set(current.map((row) => row.managerId));
  const nextIds = new Set(input.managerIds);
  const added = [...nextIds].filter((id) => !currentIds.has(id));
  const removed = [...currentIds].filter((id) => !nextIds.has(id));
  if (added.length === 0 && removed.length === 0) return { added, removed };

  await lockManagerTree(tx);
  for (const managerId of added) {
    if (await createsManagerCycle(tx, input.userId, managerId)) {
      throw new DomainError('CONFLICT', 'Gán Quản lý này sẽ tạo vòng quản lý', {
        managerIds: `${input.employeeCode} đang là cấp trên của người được chọn`,
      });
    }
  }
  if (removed.length > 0) {
    await tx.userManager.deleteMany({
      where: { userId: input.userId, managerId: { in: removed } },
    });
  }
  if (added.length > 0) {
    await tx.userManager.createMany({
      data: added.map((managerId) => ({
        userId: input.userId,
        managerId,
        assignedById: input.actorId,
      })),
      skipDuplicates: true,
    });
  }
  await syncPrimaryManager(tx, [input.userId]);
  return { added, removed };
}
