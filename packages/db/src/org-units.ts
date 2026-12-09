import { db } from './client';

export async function getOrgUnitTreeIds(rootId: string): Promise<string[]> {
  const rows = await db.$queryRaw<Array<{ id: string }>>`
    WITH RECURSIVE tree AS (
      SELECT id FROM org_units WHERE id = ${rootId}::uuid
      UNION
      SELECT child.id FROM org_units child JOIN tree ON child.parent_id = tree.id
    )
    SELECT id FROM tree
  `;
  return rows.map((row) => row.id);
}

/** Do sau toi da khi di cay Quan ly, chan truong hop du lieu cu co vong. */
export const MANAGER_CHAIN_MAX_DEPTH = 50;

/**
 * Pham vi TEAM (vai tro Quan ly, A12): chinh minh va nguoi dang hoat dong duoc gan cho minh, nhieu tang
 * (nguoi duoc gan cho cac Quan ly cap duoi). Di qua ca Quan ly da khoa de khong mat nhan vien cua ho.
 */
export async function getTeamUserIds(managerId: string): Promise<string[]> {
  // Đi qua cả Quản lý đã khoá để không mất nhân viên của họ; chỉ trả người đang hoạt động.
  const rows = await db.$queryRaw<Array<{ id: string }>>`
    WITH RECURSIVE team (id, depth) AS (
      SELECT user_id, 1 FROM user_managers WHERE manager_id = ${managerId}::uuid
      UNION
      SELECT um.user_id, team.depth + 1
      FROM user_managers um JOIN team ON um.manager_id = team.id
      WHERE team.depth < ${MANAGER_CHAIN_MAX_DEPTH}
    )
    SELECT DISTINCT u.id FROM team JOIN users u ON u.id = team.id
    WHERE u.is_active AND u.id <> ${managerId}::uuid
  `;
  return [managerId, ...rows.map((row) => row.id)];
}

/** Đơn vị và mọi đơn vị cha của nó, dùng tìm Quản trị đơn vị nhận yêu cầu hỗ trợ (T1). */
export async function getOrgUnitAncestorIds(unitId: string): Promise<string[]> {
  const rows = await db.$queryRaw<Array<{ id: string }>>`
    WITH RECURSIVE chain AS (
      SELECT id, parent_id FROM org_units WHERE id = ${unitId}::uuid
      UNION
      SELECT parent.id, parent.parent_id FROM org_units parent JOIN chain ON chain.parent_id = parent.id
    )
    SELECT id FROM chain
  `;
  return rows.map((row) => row.id);
}
