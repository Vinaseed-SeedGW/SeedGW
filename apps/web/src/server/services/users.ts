import 'server-only';
import { Prisma } from '@prisma/client';
import { verify } from 'argon2';
import { roleExceedsActor } from '@seedgw/contracts/access';
import { auditChanges, type AuditChanges } from '@seedgw/contracts/audit';
import type { ChangePasswordInput } from '@seedgw/contracts/auth';
import { formatDateOnly } from '@seedgw/contracts/format';
import {
  type CreatedUser,
  type CreateUserInput,
  type SetUserPasswordInput,
  type UpdateDirectReportsInput,
  type UpdateUserInput,
  type UserAllowedActions,
} from '@seedgw/contracts/users';
import { db } from '@seedgw/db/client';
import type { CurrentUser } from '@/server/auth/current-user';
import { getAssignableOrgUnitIds, getScopedDb } from '@/server/auth/scoped-db';
import { CLEAR_LOGIN_FAILURES, hashPassword } from '@/server/services/credentials';
import { DomainError } from '@/server/services/domain-error';
import {
  assertCanManage,
  createsManagerCycle,
  lockManagerTree,
  managersLabel,
  replaceUserManagers,
  syncPrimaryManager,
} from '@/server/services/user-managers';

const IMPERSONATE_PERMISSION = 'admin.user.impersonate';

export const ROLE_PERMISSIONS_SELECT = {
  id: true,
  code: true,
  name: true,
  dataScope: true,
  permissions: { select: { code: true } },
} satisfies Prisma.RoleSelect;

export const USER_ROLES_SELECT = {
  select: { role: { select: ROLE_PERMISSIONS_SELECT } },
} satisfies Prisma.User$rolesArgs;

type RoleWithPermissions = Prisma.RoleGetPayload<{ select: typeof ROLE_PERMISSIONS_SELECT }>;
type UserRoleRow = { role: RoleWithPermissions };

export function exceedsActor(actor: CurrentUser, roles: readonly RoleWithPermissions[]): boolean {
  return roles.some((role) => roleExceedsActor(actor, role));
}

// Khong cho thao tac tren tai khoan co quyen cao hon, neu khong co the dat lai mat khau
// cua nguoi do roi dang nhap de leo quyen.
function assertWithinActor(actor: CurrentUser, roles: readonly UserRoleRow[]): void {
  if (
    exceedsActor(
      actor,
      roles.map(({ role }) => role),
    )
  ) {
    throw new DomainError('FORBIDDEN', 'Tài khoản này có quyền cao hơn quyền của bạn');
  }
}

export function allowedActionsFor(
  actor: CurrentUser,
  target: { id: string; isActive: boolean; roles: readonly UserRoleRow[] },
): UserAllowedActions {
  const roles = target.roles.map(({ role }) => role);
  const isSelf = target.id === actor.id;
  const edit = !exceedsActor(actor, roles);
  const targetCanImpersonate = roles.some((role) =>
    role.permissions.some(({ code }) => code === IMPERSONATE_PERMISSION),
  );

  return {
    edit,
    lock: edit && !isSelf,
    resetPassword: edit && !isSelf,
    impersonate:
      edit &&
      !isSelf &&
      target.isActive &&
      !targetCanImpersonate &&
      !actor.impersonator &&
      actor.permissions.has(IMPERSONATE_PERMISSION),
  };
}

function emptyToNull(value: string): string | null {
  return value === '' ? null : value;
}

export function dateFromInput(value: string): Date | null {
  return value === '' ? null : new Date(`${value}T00:00:00.000Z`);
}

export function dateToInput(value: Date | null): string {
  return value ? value.toISOString().slice(0, 10) : '';
}

/** Quản lý của một tài khoản, đọc từ bảng user_managers (A12). */
export const MANAGER_LINKS_SELECT = {
  select: { manager: { select: { id: true, employeeCode: true, fullName: true } } },
  orderBy: { assignedAt: 'asc' },
} satisfies Prisma.User$managerLinksArgs;

export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

type AssignmentInput = Pick<CreateUserInput, 'orgUnitId' | 'managerIds' | 'roleIds'>;

async function resolveAssignment(
  actor: CurrentUser,
  input: AssignmentInput,
  currentManagerIds: readonly string[],
) {
  const scoped = await getScopedDb();
  const managerIds = [...new Set(input.managerIds)];
  const [orgUnit, roles, assignableUnits, managers] = await Promise.all([
    db.orgUnit.findUnique({ where: { id: input.orgUnitId }, select: { id: true, name: true } }),
    db.role.findMany({
      where: { id: { in: input.roleIds } },
      select: ROLE_PERMISSIONS_SELECT,
      orderBy: { name: 'asc' },
    }),
    getAssignableOrgUnitIds(),
    managerIds.length > 0
      ? scoped.user.findMany({
          where: { id: { in: managerIds } },
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            isActive: true,
            roles: USER_ROLES_SELECT,
          },
        })
      : [],
  ]);

  if (!orgUnit || (assignableUnits && !assignableUnits.has(orgUnit.id))) {
    throw new DomainError('VALIDATION', 'Đơn vị không hợp lệ', {
      orgUnitId: 'Đơn vị không tồn tại hoặc ngoài phạm vi của bạn',
    });
  }
  if (roles.length !== new Set(input.roleIds).size) {
    throw new DomainError('VALIDATION', 'Vai trò không hợp lệ', {
      roleIds: 'Có vai trò không còn tồn tại, vui lòng tải lại trang',
    });
  }
  if (exceedsActor(actor, roles)) {
    throw new DomainError(
      'FORBIDDEN',
      'Bạn không được gán vai trò có quyền cao hơn quyền của mình',
      {
        roleIds: 'Bạn không được gán vai trò có quyền cao hơn quyền của mình',
      },
    );
  }
  // Quản trị đơn vị chỉ chọn được Quản lý trong phạm vi (scoped); Quản trị hệ thống chọn mọi đơn vị.
  if (managers.length !== managerIds.length) {
    throw new DomainError('VALIDATION', 'Quản lý không hợp lệ', {
      managerIds: 'Có người không tồn tại hoặc ngoài phạm vi của bạn',
    });
  }
  for (const manager of managers) {
    const isKept = currentManagerIds.includes(manager.id);
    if (isKept) continue;
    if (!manager.isActive) {
      throw new DomainError('VALIDATION', 'Quản lý không hợp lệ', {
        managerIds: `${manager.employeeCode} đang bị khoá`,
      });
    }
    assertCanManage(manager);
  }
  return { orgUnit, roles, managers, managerIds };
}

function roleNames(roles: readonly { name: string }[]): string {
  return roles
    .map((role) => role.name)
    .sort((a, b) => a.localeCompare(b, 'vi'))
    .join(', ');
}

function profileData(input: Pick<CreateUserInput, keyof CreateUserInput & keyof UpdateUserInput>) {
  return {
    fullName: input.fullName,
    phone: emptyToNull(input.phone),
    email: emptyToNull(input.email),
    jobTitle: emptyToNull(input.jobTitle),
    hiredAt: dateFromInput(input.hiredAt),
    orgUnitId: input.orgUnitId,
  };
}

type CreateUserOutcome = CreatedUser & { changes: AuditChanges };

export async function createUser(
  actor: CurrentUser,
  input: CreateUserInput,
): Promise<CreateUserOutcome> {
  const { orgUnit, roles, managers, managerIds } = await resolveAssignment(actor, input, []);
  const passwordHash = await hashPassword(input.password);

  try {
    // Tài khoản mới chưa có cấp dưới nên gán Quản lý không tạo vòng được.
    const created = await db.$transaction(async (tx) => {
      const row = await tx.user.create({
        data: {
          ...profileData(input),
          employeeCode: input.employeeCode,
          passwordHash,
          mustChangePassword: input.mustChangePassword,
          roles: { create: input.roleIds.map((roleId) => ({ roleId })) },
          managerLinks: {
            create: managerIds.map((managerId) => ({ managerId, assignedById: actor.id })),
          },
        },
        select: { id: true },
      });
      await syncPrimaryManager(tx, [row.id]);
      return row;
    });

    return {
      id: created.id,
      employeeCode: input.employeeCode,
      changes: auditChanges(
        {},
        {
          fullName: input.fullName,
          phone: emptyToNull(input.phone),
          email: emptyToNull(input.email),
          jobTitle: emptyToNull(input.jobTitle),
          hiredAt: formatDateOnly(input.hiredAt),
          orgUnit: orgUnit.name,
          directManager: managersLabel(managers),
          roles: roleNames(roles),
          mustChangePassword: input.mustChangePassword ? 'Có' : 'Không',
        },
      ),
    };
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new DomainError('CONFLICT', 'Mã nhân viên đã tồn tại', {
        employeeCode: 'Mã nhân viên đã tồn tại',
      });
    }
    throw error;
  }
}

type UpdateUserOutcome = { employeeCode: string; changes: AuditChanges };

export async function updateUser(
  actor: CurrentUser,
  input: UpdateUserInput,
): Promise<UpdateUserOutcome | null> {
  const scoped = await getScopedDb();
  const current = await scoped.user.findUnique({
    where: { id: input.id },
    select: {
      employeeCode: true,
      fullName: true,
      phone: true,
      email: true,
      jobTitle: true,
      hiredAt: true,
      orgUnit: { select: { name: true } },
      managerLinks: MANAGER_LINKS_SELECT,
      roles: USER_ROLES_SELECT,
    },
  });
  if (!current) return null;
  assertWithinActor(actor, current.roles);

  if (input.managerIds.includes(input.id)) {
    throw new DomainError('VALIDATION', 'Quản lý không hợp lệ', {
      managerIds: 'Một người không thể tự quản lý chính mình',
    });
  }

  const currentManagers = current.managerLinks.map(({ manager }) => manager);
  const { orgUnit, roles, managers, managerIds } = await resolveAssignment(
    actor,
    input,
    currentManagers.map((manager) => manager.id),
  );
  const currentRoles = current.roles.map(({ role }) => role);
  const nextRoleIds = new Set(input.roleIds);
  const rolesChanged =
    currentRoles.length !== nextRoleIds.size ||
    currentRoles.some((role) => !nextRoleIds.has(role.id));

  // Dam bao luon con it nhat mot quan tri vien va khong tu nang quyen.
  if (rolesChanged && input.id === actor.id) {
    throw new DomainError('CONFLICT', 'Không thể tự đổi vai trò của chính mình', {
      roleIds: 'Không thể tự đổi vai trò của chính mình',
    });
  }

  const changes = auditChanges(
    {
      fullName: current.fullName,
      phone: current.phone,
      email: current.email,
      jobTitle: current.jobTitle,
      hiredAt: formatDateOnly(dateToInput(current.hiredAt)),
      orgUnit: current.orgUnit?.name ?? null,
      directManager: managersLabel(currentManagers),
      roles: roleNames(currentRoles),
    },
    {
      fullName: input.fullName,
      phone: emptyToNull(input.phone),
      email: emptyToNull(input.email),
      jobTitle: emptyToNull(input.jobTitle),
      hiredAt: formatDateOnly(input.hiredAt),
      orgUnit: orgUnit.name,
      directManager: managersLabel(managers),
      roles: roleNames(roles),
    },
  );

  if (Object.keys(changes).length > 0) {
    await db.$transaction(async (tx) => {
      await replaceUserManagers(tx, {
        userId: input.id,
        employeeCode: current.employeeCode,
        managerIds,
        actorId: actor.id,
      });
      await tx.user.update({ where: { id: input.id }, data: profileData(input) });
      if (rolesChanged) {
        await tx.userRole.deleteMany({ where: { userId: input.id } });
        await tx.userRole.createMany({
          data: input.roleIds.map((roleId) => ({ userId: input.id, roleId })),
        });
      }
    });
  }
  return { employeeCode: current.employeeCode, changes };
}

type SetUsersActiveOutcome = {
  changed: Array<{ id: string; employeeCode: string }>;
  skipped: number;
};

export async function setUsersActive(
  actor: CurrentUser,
  ids: readonly string[],
  isActive: boolean,
): Promise<SetUsersActiveOutcome> {
  const scoped = await getScopedDb();
  const rows = await scoped.user.findMany({
    where: { id: { in: [...ids] }, isActive: !isActive },
    select: { id: true, employeeCode: true, roles: USER_ROLES_SELECT },
  });
  const changed = rows
    .filter(
      (row) =>
        row.id !== actor.id &&
        !exceedsActor(
          actor,
          row.roles.map(({ role }) => role),
        ),
    )
    .map(({ id, employeeCode }) => ({ id, employeeCode }));
  const changedIds = changed.map((row) => row.id);

  if (changedIds.length > 0) {
    await (isActive
      ? db.user.updateMany({
          where: { id: { in: changedIds } },
          data: { isActive: true, ...CLEAR_LOGIN_FAILURES },
        })
      : // Tang phien ban va thu hoi thiet bi cung luc de dien thoai bi dang xuat o lan goi tiep theo.
        db.$transaction([
          db.user.updateMany({
            where: { id: { in: changedIds } },
            data: { isActive: false, sessionVersion: { increment: 1 } },
          }),
          db.mobileDevice.updateMany({
            where: { userId: { in: changedIds }, status: { not: 'REVOKED' } },
            data: { status: 'REVOKED', revokedAt: new Date() },
          }),
        ]));
  }
  return { changed, skipped: ids.length - changed.length };
}

type SetPasswordOutcome = { employeeCode: string };

export async function setUserPassword(
  actor: CurrentUser,
  input: SetUserPasswordInput,
): Promise<SetPasswordOutcome | null> {
  const { id } = input;
  if (id === actor.id) {
    throw new DomainError('CONFLICT', 'Vui lòng dùng trang Đổi mật khẩu cho tài khoản của mình');
  }

  const scoped = await getScopedDb();
  const target = await scoped.user.findUnique({
    where: { id },
    select: { employeeCode: true, roles: USER_ROLES_SELECT },
  });
  if (!target) return null;
  assertWithinActor(actor, target.roles);

  const passwordHash = await hashPassword(input.password);
  await db.user.update({
    where: { id },
    data: {
      passwordHash,
      mustChangePassword: input.mustChangePassword,
      sessionVersion: { increment: 1 },
      ...CLEAR_LOGIN_FAILURES,
    },
  });
  return { employeeCode: target.employeeCode };
}

export async function changeOwnPassword(
  user: CurrentUser,
  input: ChangePasswordInput,
): Promise<void> {
  const record = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (!(await verify(record.passwordHash, input.currentPassword))) {
    throw new DomainError('VALIDATION', 'Mật khẩu hiện tại không đúng', {
      currentPassword: 'Mật khẩu hiện tại không đúng',
    });
  }

  await db.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(input.newPassword),
      mustChangePassword: false,
      sessionVersion: { increment: 1 },
      ...CLEAR_LOGIN_FAILURES,
    },
  });
}

type SetDeviceOutcome = {
  userId: string;
  employeeCode: string;
  deviceName: string;
  previousStatus: string;
};

// Moi nhan vien chi co mot thiet bi dang dung, duyet thiet bi moi se thu hoi thiet bi cu.
export async function setMobileDeviceStatus(
  actor: CurrentUser,
  deviceId: string,
  status: 'ACTIVE' | 'REVOKED',
): Promise<SetDeviceOutcome | null> {
  const scoped = await getScopedDb();
  const device = await scoped.mobileDevice.findUnique({
    where: { id: deviceId },
    select: {
      name: true,
      status: true,
      userId: true,
      user: { select: { employeeCode: true, isActive: true, roles: USER_ROLES_SELECT } },
    },
  });
  if (!device) return null;
  assertWithinActor(actor, device.user.roles);

  if (status === 'ACTIVE' && (device.status !== 'PENDING' || !device.user.isActive)) {
    throw new DomainError('CONFLICT', 'Chỉ duyệt được thiết bị đang chờ của tài khoản hoạt động');
  }
  if (status === 'REVOKED' && device.status === 'REVOKED') {
    throw new DomainError('CONFLICT', 'Thiết bị này đã được thu hồi');
  }

  const now = new Date();
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM users WHERE id = ${device.userId}::uuid FOR UPDATE`;
    if (status === 'ACTIVE') {
      await tx.mobileDevice.updateMany({
        where: { userId: device.userId, status: 'ACTIVE' },
        data: { status: 'REVOKED', revokedAt: now },
      });
    }
    await tx.mobileDevice.update({
      where: { id: deviceId },
      data: status === 'ACTIVE' ? { status, approvedAt: now } : { status, revokedAt: now },
    });
  });

  return {
    userId: device.userId,
    employeeCode: device.user.employeeCode,
    deviceName: device.name,
    previousStatus: device.status,
  };
}

export type DirectReportChange = {
  kind: 'ADD' | 'REMOVE';
  id: string;
  employeeCode: string;
  changes: AuditChanges;
};

/**
 * Thêm người vào nhóm của một Quản lý hoặc bỏ khỏi nhóm (A12: người được thêm giữ các Quản lý khác).
 * Mọi người liên quan phải trong phạm vi và không có quyền cao hơn người sửa; lỗi một người thì không ghi ai.
 */
export async function updateDirectReports(
  actor: CurrentUser,
  input: UpdateDirectReportsInput,
): Promise<DirectReportChange[]> {
  const scoped = await getScopedDb();
  const addIds = [...new Set(input.addIds)];
  const removeIds = [...new Set(input.removeIds)].filter((id) => !addIds.includes(id));

  const [manager, members] = await Promise.all([
    scoped.user.findUnique({
      where: { id: input.managerId },
      select: {
        id: true,
        employeeCode: true,
        fullName: true,
        isActive: true,
        roles: USER_ROLES_SELECT,
      },
    }),
    scoped.user.findMany({
      where: { id: { in: [...addIds, ...removeIds] } },
      select: {
        id: true,
        employeeCode: true,
        isActive: true,
        managerLinks: MANAGER_LINKS_SELECT,
        roles: USER_ROLES_SELECT,
      },
    }),
  ]);
  if (!manager) {
    throw new DomainError(
      'NOT_FOUND',
      'Không tìm thấy tài khoản quản lý hoặc ngoài phạm vi của bạn',
    );
  }
  if (addIds.length > 0 && !manager.isActive) {
    throw new DomainError('CONFLICT', 'Tài khoản này đang bị khoá, không thêm người vào nhóm được');
  }
  if (members.length !== addIds.length + removeIds.length) {
    throw new DomainError('VALIDATION', 'Có nhân viên không tồn tại hoặc ngoài phạm vi của bạn');
  }
  assertWithinActor(actor, manager.roles);
  for (const member of members) assertWithinActor(actor, member.roles);
  if (addIds.length > 0) assertCanManage(manager);

  const managerIdsOf = (member: (typeof members)[number]) =>
    member.managerLinks.map((link) => link.manager.id);
  const toAdd = members.filter(
    (member) => addIds.includes(member.id) && !managerIdsOf(member).includes(manager.id),
  );
  const inactive = toAdd.find((member) => !member.isActive);
  if (inactive) {
    throw new DomainError('CONFLICT', `Tài khoản ${inactive.employeeCode} đang bị khoá`);
  }
  const toRemove = members.filter(
    (member) => removeIds.includes(member.id) && managerIdsOf(member).includes(manager.id),
  );

  await db.$transaction(async (tx) => {
    if (toAdd.length > 0) {
      await lockManagerTree(tx);
      for (const member of toAdd) {
        if (await createsManagerCycle(tx, member.id, manager.id)) {
          throw new DomainError(
            'CONFLICT',
            `${member.employeeCode} đang là cấp trên của ${manager.employeeCode}, thêm vào sẽ tạo vòng quản lý`,
          );
        }
      }
      await tx.userManager.createMany({
        data: toAdd.map((member) => ({
          userId: member.id,
          managerId: manager.id,
          assignedById: actor.id,
        })),
        skipDuplicates: true,
      });
    }
    if (toRemove.length > 0) {
      await tx.userManager.deleteMany({
        where: { managerId: manager.id, userId: { in: toRemove.map((member) => member.id) } },
      });
    }
    await syncPrimaryManager(
      tx,
      [...toAdd, ...toRemove].map((member) => member.id),
    );
  });

  const managersOf = (member: (typeof members)[number]) =>
    member.managerLinks.map((link) => link.manager);
  return [
    ...toAdd.map((member) => ({
      kind: 'ADD' as const,
      id: member.id,
      employeeCode: member.employeeCode,
      changes: auditChanges(
        { directManager: managersLabel(managersOf(member)) },
        { directManager: managersLabel([...managersOf(member), manager]) },
      ),
    })),
    ...toRemove.map((member) => ({
      kind: 'REMOVE' as const,
      id: member.id,
      employeeCode: member.employeeCode,
      changes: auditChanges(
        { directManager: managersLabel(managersOf(member)) },
        {
          directManager: managersLabel(managersOf(member).filter((item) => item.id !== manager.id)),
        },
      ),
    })),
  ];
}

/**
 * Bỏ liên kết VNS-SSO (16/12/2026), ví dụ khi liên kết nhầm người. Lần đăng nhập SSO sau sẽ khớp lại theo mã nhân
 * viên hoặc email. Thu hồi phiên web đang mở để người đang dùng liên kết cũ phải đăng nhập lại.
 */
export async function unlinkUserSso(
  actor: CurrentUser,
  id: string,
): Promise<{ employeeCode: string; ssoUsername: string | null } | null> {
  const scoped = await getScopedDb();
  const target = await scoped.user.findUnique({
    where: { id },
    select: { employeeCode: true, ssoUsername: true, ssoLinkedAt: true, roles: USER_ROLES_SELECT },
  });
  if (!target) return null;
  assertWithinActor(actor, target.roles);
  if (!target.ssoLinkedAt) {
    throw new DomainError('CONFLICT', 'Tài khoản này chưa liên kết VNS-SSO');
  }
  await db.user.update({
    where: { id },
    data: {
      ssoSubject: null,
      ssoUsername: null,
      ssoLinkedAt: null,
      sessionVersion: { increment: 1 },
    },
  });
  return { employeeCode: target.employeeCode, ssoUsername: target.ssoUsername };
}
