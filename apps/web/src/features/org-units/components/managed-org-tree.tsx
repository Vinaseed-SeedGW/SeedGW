'use client';

import { ArrowRightLeft, Pencil, Trash2 } from 'lucide-react';
import dynamic from 'next/dynamic';
import { createContext, use, useCallback, useMemo, useState } from 'react';
import { MAX_ORG_DEPTH, buildOrgTree, checkOrgUnitMove } from '@seedgw/contracts/org-tree';
import type { ManagerOption, OrgUnitRow } from '@seedgw/contracts/org-units';
import { TreeView } from '@seedgw/ui/tree-view';
import { OrgChartView } from '@/features/org-units/components/org-chart-canvas';
import { OrgNodeList, type OrgNode } from '@/features/org-units/components/org-tree';
import type { OrgPanel } from '@/features/org-units/components/org-unit-panel';

// Form va Zod chi tai khi can thao tac.
const OrgUnitPanel = dynamic(
  () => import('@/features/org-units/components/org-unit-panel').then((m) => m.OrgUnitPanel),
  { ssr: false },
);

function preloadPanel() {
  void import('@/features/org-units/components/org-unit-panel');
}

const OpenPanelContext = createContext<((panel: OrgPanel) => void) | null>(null);

const ACTION_CLASS = 'text-sm font-bold text-brand hover:text-tech-emerald';

function ManagedRowActions({ node }: { node: OrgNode }) {
  const open = use(OpenPanelContext);
  const isRoot = node.parentId === null;

  return (
    <>
      {node.depth < MAX_ORG_DEPTH ? (
        <button
          type="button"
          className={ACTION_CLASS}
          onPointerEnter={preloadPanel}
          onFocus={preloadPanel}
          onClick={() => open?.({ type: 'create', parent: node })}
        >
          Thêm cấp dưới
        </button>
      ) : null}
      <button
        type="button"
        className={ACTION_CLASS}
        onPointerEnter={preloadPanel}
        onFocus={preloadPanel}
        onClick={() => open?.({ type: 'edit', unit: node })}
      >
        Sửa
      </button>
      {isRoot ? null : (
        <>
          <button
            type="button"
            className={ACTION_CLASS}
            onPointerEnter={preloadPanel}
            onFocus={preloadPanel}
            onClick={() => open?.({ type: 'move', unit: node })}
          >
            Chuyển
          </button>
          <button
            type="button"
            className="text-sm font-bold text-danger"
            onPointerEnter={preloadPanel}
            onFocus={preloadPanel}
            onClick={() => open?.({ type: 'delete', unit: node })}
          >
            Xoá
          </button>
        </>
      )}
    </>
  );
}

function ManagedCardActions({ node }: { node: OrgNode }) {
  const open = use(OpenPanelContext);
  const isRoot = node.parentId === null;
  const pill = isRoot
    ? 'inline-flex items-center gap-1 rounded-lg bg-white/15 px-2 py-1 text-xs font-bold text-primary-foreground transition-colors hover:bg-white/25'
    : 'inline-flex items-center gap-1 rounded-lg bg-tech-tint px-2 py-1 text-xs font-bold text-brand transition-colors hover:bg-tech-mint-soft';

  return (
    <>
      <button
        type="button"
        className={pill}
        onPointerEnter={preloadPanel}
        onFocus={preloadPanel}
        onClick={(event) => {
          event.stopPropagation();
          open?.({ type: 'edit', unit: node });
        }}
      >
        <Pencil size={12} aria-hidden />
        Sửa
      </button>
      {isRoot ? null : (
        <>
          <button
            type="button"
            className={pill}
            onPointerEnter={preloadPanel}
            onFocus={preloadPanel}
            onClick={(event) => {
              event.stopPropagation();
              open?.({ type: 'move', unit: node });
            }}
          >
            <ArrowRightLeft size={12} aria-hidden />
            Chuyển
          </button>
          <button
            type="button"
            className="ml-auto inline-flex items-center gap-1 rounded-lg bg-danger-soft px-2 py-1 text-xs font-bold text-danger transition-colors hover:bg-danger hover:text-primary-foreground"
            onPointerEnter={preloadPanel}
            onFocus={preloadPanel}
            onClick={(event) => {
              event.stopPropagation();
              open?.({ type: 'delete', unit: node });
            }}
          >
            <Trash2 size={12} aria-hidden />
            Xoá
          </button>
        </>
      )}
    </>
  );
}

type ManagedOrgTreeProps = {
  units: OrgUnitRow[];
  managerOptions: ManagerOption[];
};

export function ManagedOrgTree({ units, managerOptions }: ManagedOrgTreeProps) {
  const [panel, setPanel] = useState<OrgPanel | null>(null);
  const roots = useMemo(() => buildOrgTree(units), [units]);
  const unitsById = useMemo(() => new Map(units.map((unit) => [unit.id, unit])), [units]);

  const canDrag = useCallback((id: string) => unitsById.get(id)?.parentId !== null, [unitsById]);
  const canDrop = useCallback(
    (draggedId: string, targetId: string) => checkOrgUnitMove(units, draggedId, targetId).ok,
    [units],
  );
  const handleDrop = useCallback(
    (draggedId: string, targetId: string) => {
      const unit = unitsById.get(draggedId);
      const target = unitsById.get(targetId);
      if (unit && target) setPanel({ type: 'confirm-move', unit, target });
    },
    [unitsById],
  );
  const handleQuickAdd = useCallback((parent: OrgNode) => {
    preloadPanel();
    setPanel({ type: 'create', parent });
  }, []);

  return (
    <OpenPanelContext value={setPanel}>
      <OrgChartView
        units={units}
        roots={roots}
        canDrag={canDrag}
        canDrop={canDrop}
        onDrop={handleDrop}
        onQuickAddChild={handleQuickAdd}
        CardActions={ManagedCardActions}
        listView={
          <TreeView.Root canDrag={canDrag} canDrop={canDrop} onDrop={handleDrop}>
            <OrgNodeList
              nodes={roots}
              RowActions={ManagedRowActions}
              dragHandle={<TreeView.DragHandle />}
            />
          </TreeView.Root>
        }
      />
      {panel ? (
        <OrgUnitPanel
          panel={panel}
          units={units}
          managerOptions={managerOptions}
          onClose={() => setPanel(null)}
        />
      ) : null}
    </OpenPanelContext>
  );
}
