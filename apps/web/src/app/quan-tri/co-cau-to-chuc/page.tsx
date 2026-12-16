import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@seedgw/ui/page-header';
import { AssignableOrgTree } from '@/features/org-units/components/assignable-org-tree';
import { ManagedOrgTree } from '@/features/org-units/components/managed-org-tree';
import { OrgTreeReadOnly } from '@/features/org-units/components/org-tree';
import { can, requirePermission } from '@/server/auth/can';
import {
  getOrgUnitAssignScope,
  listManagerOptions,
  listOrgUnits,
} from '@/server/queries/org-units';

export const metadata: Metadata = { title: 'Cơ cấu tổ chức' };

export default async function OrgStructurePage() {
  const user = await requirePermission('admin.org-unit.read');

  return (
    <>
      <PageHeader.Root>
        <PageHeader.Heading>
          <PageHeader.Title>Cơ cấu tổ chức</PageHeader.Title>
          <PageHeader.Description>
            Sơ đồ phân cấp Công ty, Miền, Vùng, Khu vực.
            {can(user, 'admin.org-unit.manage')
              ? ' Kéo thẻ đơn vị thả vào đơn vị khác để chuyển cấp, hoặc bấm dấu + để thêm đơn vị con.'
              : ''}
          </PageHeader.Description>
        </PageHeader.Heading>
      </PageHeader.Root>
      <div className="mt-4">
        <Suspense
          fallback={
            <div className="grid gap-4" aria-busy>
              <div className="tech-shimmer h-14 rounded-2xl" />
              <div className="tech-shimmer h-[520px] rounded-2xl" />
            </div>
          }
        >
          {can(user, 'admin.org-unit.manage') ? (
            <ManagedResults />
          ) : can(user, 'admin.org-unit.assign') ? (
            <AssignableResults />
          ) : (
            <ReadOnlyResults />
          )}
        </Suspense>
      </div>
    </>
  );
}

async function ManagedResults() {
  const [units, managerOptions] = await Promise.all([listOrgUnits(), listManagerOptions()]);
  return <ManagedOrgTree units={units} managerOptions={managerOptions} />;
}

async function AssignableResults() {
  const [units, scope] = await Promise.all([listOrgUnits(), getOrgUnitAssignScope()]);
  return <AssignableOrgTree units={units} scope={scope} />;
}

async function ReadOnlyResults() {
  return <OrgTreeReadOnly units={await listOrgUnits()} />;
}
