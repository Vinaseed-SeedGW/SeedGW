import 'server-only';
import type { Prisma } from '@prisma/client';
import { escapeLikePattern, normalizeSearchText } from '@seedgw/contracts/text';
import {
  USER_ORG_UNIT_NONE,
  USER_ORG_UNIT_NONE_SLUG,
  type DirectReportsPanelData,
  type ListUsersInput,
  type ListUsersResult,
  type SelectOption,
  type UserDetail,
  type UserFormOptions,
  type UserSummary,
} from '@seedgw/contracts/users';
import { db } from '@seedgw/db/client';
import { z } from 'zod';
import { assertCan, can } from '@/server/auth/can';
import { requireUser } from '@/server/auth/current-user';
import { getAssignableOrgUnitIds, getScopedDb } from '@/server/auth/scoped-db';
import {
  allowedActionsFor,
  dateToInput,
  exceedsActor,
  MANAGER_LINKS_SELECT,
  ROLE_PERMISSIONS_SELECT,
  USER_ROLES_SELECT,
} from '@/server/services/users';
import { managersLabel } from '@/server/services/user-managers';
import { RETIRED_ROLE_CODES } from '@seedgw/contracts/access';
import { readSettingValue } from '@/server/services/settings';

export const USER_SUMMARY_SELECT = {
  id: true,
  employeeCode: true,
  fullName: true,
  jobTitle: true,
  isActive: true,
  ssoLinkedAt: true,
  createdAt: true,
  orgUnit: { select: { name: true } },
  managerLinks: MANAGER_LINKS_SELECT,
  roles: { select: { role: { select: { name: true } } } },
} satisfies Prisma.UserSelect;

type UserSummaryRow = Prisma.UserGetPayload<{ select: typeof USER_SUMMARY_SELECT }>;

export function toUserSummary(row: UserSummaryRow): UserSummary {
  return {
    id: row.id,
    employeeCode: row.employeeCode,
    fullName: row.fullName,
    orgUnitName: row.orgUnit?.name ?? null,
    jobTitle: row.jobTitle,
    managerLabel: managersLabel(row.managerLinks.map((link) => link.manager)),
    roleNames: row.roles.map((userRole) => userRole.role.name),
    status: row.isActive ? 'ACTIVE' : 'LOCKED',
    ssoLinked: row.ssoLinkedAt !== null,
    createdAt: row.createdAt.toISOString(),
  };
}

export function userWhere({
  q,
  status,
  orgUnitId,
  devicePending,
}: Pick<ListUsersInput, 'q' | 'status' | 'orgUnitId' | 'devicePending'>) {
  const search = q ? normalizeSearchText(q) : '';
  return {
    ...(search ? { searchText: { contains: escapeLikePattern(search) } } : {}),
    ...(status ? { isActive: status === 'ACTIVE' } : {}),
    ...(orgUnitId ? { orgUnitId: orgUnitId === USER_ORG_UNIT_NONE ? null : orgUnitId } : {}),
    ...(devicePending ? { mobileDevices: { some: { status: 'PENDING' as const } } } : {}),
  } satisfies Prisma.UserWhereInput;
}

export function userOrderBy(sort: ListUsersInput['sort']): Prisma.UserOrderByWithRelationInput[] {
  const direction = sort.startsWith('-') ? 'desc' : 'asc';
  const field = sort.replace('-', '') as 'employeeCode' | 'fullName' | 'createdAt';
  return [{ [field]: direction }, { id: 'asc' }];
}

/** Số tài khoản có máy chờ duyệt; chỉ đếm khi đang bật tham số Duyệt máy mới. */
export async function getPendingDeviceUserCount(): Promise<number> {
  const user = await requireUser();
  if (!can(user, 'admin.user.manage')) return 0;
  if ((await readSettingValue('mobileDeviceApprovalRequired')) !== 1) return 0;
  const scoped = await getScopedDb();
  return scoped.user.count({ where: userWhere({ devicePending: true }) });
}

export async function getUserDetail(id: string): Promise<UserDetail | null> {
  if (!z.uuid().safeParse(id).success) return null;

  const [user, scoped] = await Promise.all([requireUser(), getScopedDb()]);
  assertCan(user, 'admin.user.manage');

  const row = await scoped.user.findUnique({
    where: { id },
    select: {
      id: true,
      employeeCode: true,
      fullName: true,
      phone: true,
      email: true,
      jobTitle: true,
      hiredAt: true,
      orgUnitId: true,
      managerLinks: MANAGER_LINKS_SELECT,
      isActive: true,
      mustChangePassword: true,
      loginLockedUntil: true,
      ssoUsername: true,
      ssoLinkedAt: true,
      roles: USER_ROLES_SELECT,
      mobileDevices: {
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          platform: true,
          status: true,
          lastSeenAt: true,
          isRooted: true,
          createdAt: true,
        },
      },
    },
  });
  if (!row) return null;

  const isLoginLocked = row.loginLockedUntil !== null && row.loginLockedUntil > new Date();
  return {
    id: row.id,
    employeeCode: row.employeeCode,
    fullName: row.fullName,
    phone: row.phone ?? '',
    email: row.email ?? '',
    jobTitle: row.jobTitle ?? '',
    hiredAt: dateToInput(row.hiredAt),
    orgUnitId: row.orgUnitId,
    managerIds: row.managerLinks.map((link) => link.manager.id),
    roleIds: row.roles.map(({ role }) => role.id),
    roleNames: row.roles.map(({ role }) => role.name),
    status: row.isActive ? 'ACTIVE' : 'LOCKED',
    mustChangePassword: row.mustChangePassword,
    loginLockedUntil: isLoginLocked ? (row.loginLockedUntil?.toISOString() ?? null) : null,
    sso: row.ssoLinkedAt
      ? { username: row.ssoUsername, linkedAt: row.ssoLinkedAt.toISOString() }
      : null,
    devices: row.mobileDevices.map((device) => ({
      ...device,
      lastSeenAt: device.lastSeenAt?.toISOString() ?? null,
      createdAt: device.createdAt.toISOString(),
    })),
    allowed: allowedActionsFor(user, row),
  };
}

type FormOptionsContext = { editingUserId: string | null; currentManagerIds: readonly string[] };

/** K7b: đơn vị của nhân viên và mọi đơn vị cha, để chỉ giao đại lý cho nhân viên thuộc đơn vị phụ trách. */
export function unitPathOf(
  units: ReadonlyArray<{ id: string; parentId: string | null }>,
  unitId: string | null,
): string[] {
  const parentOf = new Map(units.map((unit) => [unit.id, unit.parentId]));
  const path: string[] = [];
  for (let at = unitId; at && !path.includes(at); at = parentOf.get(at) ?? null) path.push(at);
  return path;
}

export function buildOrgUnitLabels(
  units: ReadonlyArray<{ id: string; name: string; parentId: string | null }>,
): SelectOption[] {
  const byId = new Map(units.map((unit) => [unit.id, unit]));

  function pathOf(unit: { name: string; parentId: string | null }): string {
    const parent = unit.parentId ? byId.get(unit.parentId) : undefined;
    return parent ? `${pathOf(parent)} / ${unit.name}` : unit.name;
  }

  return units
    .map((unit) => ({ value: unit.id, label: pathOf(unit) }))
    .sort((a, b) => a.label.localeCompare(b.label, 'vi'));
}

export async function getUserFormOptions({
  editingUserId,
  currentManagerIds,
}: FormOptionsContext): Promise<UserFormOptions> {
  const [user, scoped, assignableUnits] = await Promise.all([
    requireUser(),
    getScopedDb(),
    getAssignableOrgUnitIds(),
  ]);
  assertCan(user, 'admin.user.manage');

  const [units, roles, managers] = await Promise.all([
    db.orgUnit.findMany({ select: { id: true, name: true, parentId: true } }),
    db.role.findMany({ orderBy: { name: 'asc' }, select: ROLE_PERMISSIONS_SELECT }),
    scoped.user.findMany({
      // A12: chỉ người có vai trò Quản lý trở lên (xem được nhóm). Giữ Quản lý hiện tại dù đã khoá hoặc đổi vai trò,
      // nếu không ô chọn sẽ âm thầm bỏ giá trị.
      where: {
        OR: [
          { isActive: true, roles: { some: { role: { dataScope: { not: 'OWN' } } } } },
          ...(currentManagerIds.length > 0 ? [{ id: { in: [...currentManagerIds] } }] : []),
        ],
        ...(editingUserId ? { id: { not: editingUserId } } : {}),
      },
      orderBy: { employeeCode: 'asc' },
      select: { id: true, employeeCode: true, fullName: true },
    }),
  ]);

  const labels = buildOrgUnitLabels(units);
  return {
    orgUnits: assignableUnits ? labels.filter((unit) => assignableUnits.has(unit.value)) : labels,
    roles: roles
      .filter((role) => !exceedsActor(user, [role]) && !RETIRED_ROLE_CODES.has(role.code))
      .map((role) => ({ value: role.id, label: role.name })),
    managers: managers.map((manager) => ({
      value: manager.id,
      label: `${manager.employeeCode} - ${manager.fullName}`,
    })),
  };
}

export async function listUsers(input: ListUsersInput): Promise<ListUsersResult> {
  const [user, scoped] = await Promise.all([requireUser(), getScopedDb()]);
  assertCan(user, 'admin.user.read');

  const where = userWhere(input);
  const [rows, total] = await Promise.all([
    scoped.user.findMany({
      where,
      orderBy: userOrderBy(input.sort),
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
      select: USER_SUMMARY_SELECT,
    }),
    scoped.user.count({ where }),
  ]);

  return {
    items: rows.map(toUserSummary),
    total,
    page: input.page,
    pageSize: input.pageSize,
  };
}

/** Bộ lọc Đơn vị trên danh sách tài khoản: đơn vị đang có tài khoản trong phạm vi, kèm số tài khoản. */
export async function listUserOrgUnitFilter(): Promise<SelectOption[]> {
  const [user, scoped] = await Promise.all([requireUser(), getScopedDb()]);
  assertCan(user, 'admin.user.read');
  const [groups, units] = await Promise.all([
    scoped.user.groupBy({ by: ['orgUnitId'], _count: { _all: true } }),
    db.orgUnit.findMany({ select: { id: true, name: true, parentId: true } }),
  ]);
  const counts = new Map(groups.map((group) => [group.orgUnitId, group._count._all]));
  const options = buildOrgUnitLabels(units)
    .filter((unit) => counts.has(unit.value))
    .map((unit) => ({ value: unit.value, label: `${unit.label} (${counts.get(unit.value)})` }));
  const unassigned = counts.get(null);
  if (unassigned) {
    options.push({ value: USER_ORG_UNIT_NONE_SLUG, label: `Chưa có đơn vị (${unassigned})` });
  }
  return options;
}

/**
 * Nhân viên được giao cho một Quản lý và người có thể thêm vào nhóm (A12: người đã có Quản lý khác vẫn thêm được).
 * Quản lý thấy dữ liệu của những người này và người được giao cho các Quản lý trong nhóm (nhiều tầng).
 */
export async function getDirectReportsPanel(managerId: string): Promise<DirectReportsPanelData> {
  const [user, scoped] = await Promise.all([requireUser(), getScopedDb()]);
  assertCan(user, 'admin.user.manage');

  const [manager, reports, others, units] = await Promise.all([
    scoped.user.findUnique({ where: { id: managerId }, select: { orgUnitId: true } }),
    scoped.user.findMany({
      where: { managerLinks: { some: { managerId } } },
      orderBy: { employeeCode: 'asc' },
      select: {
        id: true,
        employeeCode: true,
        fullName: true,
        jobTitle: true,
        isActive: true,
        orgUnit: { select: { name: true } },
      },
    }),
    scoped.user.findMany({
      where: {
        isActive: true,
        id: { not: managerId },
        managerLinks: { none: { managerId } },
      },
      orderBy: { employeeCode: 'asc' },
      select: {
        id: true,
        employeeCode: true,
        fullName: true,
        orgUnitId: true,
        managerLinks: MANAGER_LINKS_SELECT,
        roles: USER_ROLES_SELECT,
      },
    }),
    db.orgUnit.findMany({ select: { id: true, name: true, parentId: true } }),
  ]);

  // Không đưa vào danh sách người có quyền cao hơn người sửa: máy chủ cũng chặn khi lưu.
  const candidates = others.filter(
    (row) =>
      !exceedsActor(
        user,
        row.roles.map(({ role }) => role),
      ),
  );
  const usedUnits = new Set(candidates.map((row) => row.orgUnitId));
  return {
    reports: reports.map((row) => ({
      id: row.id,
      employeeCode: row.employeeCode,
      fullName: row.fullName,
      orgUnitName: row.orgUnit?.name ?? null,
      jobTitle: row.jobTitle,
      status: row.isActive ? 'ACTIVE' : 'LOCKED',
    })),
    candidates: candidates.map((row) => ({
      id: row.id,
      employeeCode: row.employeeCode,
      fullName: row.fullName,
      orgUnitId: row.orgUnitId,
      currentManagerLabel: managersLabel(row.managerLinks.map((link) => link.manager)),
    })),
    orgUnits: buildOrgUnitLabels(units).filter((unit) => usedUnits.has(unit.value)),
    defaultOrgUnitId: manager?.orgUnitId ?? null,
  };
}
