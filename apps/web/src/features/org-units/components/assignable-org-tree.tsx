'use client';

import { UserCog } from 'lucide-react';
import dynamic from 'next/dynamic';
import { createContext, use, useMemo, useState } from 'react';
import { buildOrgTree } from '@seedgw/contracts/org-tree';
import type { OrgUnitAssignScope, OrgUnitRow } from '@seedgw/contracts/org-units';
import { TreeView } from '@seedgw/ui/tree-view';
import { OrgChartView } from '@/features/org-units/components/org-chart-canvas';
import { OrgNodeList, type OrgNode } from '@/features/org-units/components/org-tree';

// Form va Zod chi tai khi can thao tac.
const AssignManagerSheet = dynamic(
  () =>
    import('@/features/org-units/components/assign-manager-sheet').then(
      (m) => m.AssignManagerSheet,
    ),
  { ssr: false },
);

function preloadSheet() {
  void import('@/features/org-units/components/assign-manager-sheet');
}

type AssignContextValue = {
  assignable: ReadonlySet<string> | null;
  open: (unit: OrgUnitRow) => void;
};

const AssignContext = createContext<AssignContextValue | null>(null);

function AssignRowAction({ node }: { node: OrgNode }) {
  const context = use(AssignContext);
  if (!context || (context.assignable && !context.assignable.has(node.id))) return null;

  return (
    <button
      type="button"
      className="text-sm font-bold text-brand hover:text-tech-emerald"
      onPointerEnter={preloadSheet}
      onFocus={preloadSheet}
      onClick={() => context.open(node)}
    >
      Trưởng đơn vị, kiểu tuyến
    </button>
  );
}

function AssignCardAction({ node }: { node: OrgNode }) {
  const context = use(AssignContext);
  if (!context || (context.assignable && !context.assignable.has(node.id))) return null;
  const isRoot = node.parentId === null;

  return (
    <button
      type="button"
      className={
        isRoot
          ? 'inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold text-primary-foreground transition-colors hover:bg-white/25'
          : 'inline-flex items-center gap-1.5 rounded-lg bg-tech-tint px-2.5 py-1 text-xs font-bold text-brand transition-colors hover:bg-tech-mint-soft'
      }
      onPointerEnter={preloadSheet}
      onFocus={preloadSheet}
      onClick={(event) => {
        event.stopPropagation();
        context.open(node);
      }}
    >
      <UserCog size={13} aria-hidden />
      Trưởng đơn vị, kiểu tuyến
    </button>
  );
}

type AssignableOrgTreeProps = { units: OrgUnitRow[]; scope: OrgUnitAssignScope };

export function AssignableOrgTree({ units, scope }: AssignableOrgTreeProps) {
  const [editing, setEditing] = useState<OrgUnitRow | null>(null);
  const roots = useMemo(() => buildOrgTree(units), [units]);
  const value = useMemo<AssignContextValue>(
    () => ({
      assignable: scope.assignableUnitIds ? new Set(scope.assignableUnitIds) : null,
      open: setEditing,
    }),
    [scope.assignableUnitIds],
  );

  return (
    <AssignContext value={value}>
      <OrgChartView
        units={units}
        roots={roots}
        CardActions={AssignCardAction}
        listView={
          <TreeView.Root>
            <OrgNodeList nodes={roots} RowActions={AssignRowAction} />
          </TreeView.Root>
        }
      />
      {editing ? (
        <AssignManagerSheet
          unit={editing}
          managerOptions={scope.managerOptions}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </AssignContext>
  );
}
