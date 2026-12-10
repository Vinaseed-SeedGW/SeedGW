import 'server-only';
import { DATA_SCOPE_LABEL } from '@seedgw/contracts/roles';
import type { MyProfile } from '@seedgw/contracts/users';
import { requireUser } from '@/server/auth/current-user';
import { getScopedDb } from '@/server/auth/scoped-db';

/** Hồ sơ của người đang đăng nhập; đăng nhập thay thì là hồ sơ của người được đăng nhập thay. */
export async function getMyProfile(): Promise<MyProfile> {
  const user = await requireUser();
  const scoped = await getScopedDb();
  const row = await scoped.user.findFirst({
    where: { id: user.id },
    select: {
      employeeCode: true,
      fullName: true,
      jobTitle: true,
      phone: true,
      email: true,
      orgUnit: { select: { name: true } },
      roles: { select: { role: { select: { name: true } } } },
      managerLinks: {
        orderBy: { manager: { employeeCode: 'asc' } },
        select: { manager: { select: { employeeCode: true, fullName: true } } },
      },
    },
  });
  return {
    employeeCode: row?.employeeCode ?? user.employeeCode,
    fullName: row?.fullName ?? user.fullName,
    jobTitle: row?.jobTitle ?? null,
    phone: row?.phone ?? null,
    email: row?.email ?? null,
    orgUnitName: row?.orgUnit?.name ?? null,
    roleNames: row?.roles.map(({ role }) => role.name) ?? [],
    dataScopeLabel: DATA_SCOPE_LABEL[user.dataScope],
    managers: row?.managerLinks.map(({ manager }) => manager) ?? [],
  };
}
