'use client';

import {
  Building2,
  ChevronDown,
  ChevronUp,
  GripVertical,
  ListTree,
  Maximize2,
  Minimize2,
  Network,
  Plus,
  RotateCcw,
  Search,
  UserRound,
  Users,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type DragEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { MAX_ORG_DEPTH, orgLevelLabel } from '@seedgw/contracts/org-tree';
import type { OrgUnitRow } from '@seedgw/contracts/org-units';
import type { OrgNode } from '@/features/org-units/components/org-tree';

type ViewMode = 'chart' | 'list';

type OrgChartViewProps = {
  units: OrgUnitRow[];
  roots: OrgNode[];
  /** Cho phép kéo thẻ thả vào thẻ khác để chuyển đơn vị cha. */
  canDrag?: (id: string) => boolean;
  canDrop?: (draggedId: string, targetId: string) => boolean;
  onDrop?: (draggedId: string, targetId: string) => void;
  /** Bấm nút dấu cộng ở đáy thẻ để thêm nhanh đơn vị cấp dưới. */
  onQuickAddChild?: (parent: OrgNode) => void;
  /** Thanh thao tác trên mỗi thẻ sơ đồ (Sửa, Chuyển, Xoá hoặc gán Trưởng đơn vị). */
  CardActions?: ComponentType<{ node: OrgNode }>;
  /** Khung hiển thị dạng danh sách cây khi người dùng chuyển chế độ xem. */
  listView: ReactNode;
};

const NEVER = () => false;
const MIN_ZOOM = 0.55;
const MAX_ZOOM = 1.25;
const ZOOM_STEP = 0.1;

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

/** Tính tổng số nhân viên bao gồm đơn vị hiện tại và toàn bộ các cấp dưới. */
function countSubtreeMembers(node: OrgNode): number {
  return (
    node.memberCount + node.children.reduce((sum, child) => sum + countSubtreeMembers(child), 0)
  );
}

/** Thu thập mọi tổ tiên của các đơn vị khớp tìm kiếm để tự động mở nhánh. */
function collectMatchingAncestors(
  nodes: OrgNode[],
  query: string,
): {
  matchedIds: Set<string>;
  expandedAncestors: Set<string>;
} {
  const matchedIds = new Set<string>();
  const expandedAncestors = new Set<string>();
  if (!query) return { matchedIds, expandedAncestors };

  function walk(node: OrgNode, ancestors: string[]) {
    const haystack = normalizeText(`${node.name} ${node.code} ${node.managerName ?? ''}`);
    if (haystack.includes(query)) {
      matchedIds.add(node.id);
      for (const ancestorId of ancestors) expandedAncestors.add(ancestorId);
    }
    const nextAncestors = [...ancestors, node.id];
    for (const child of node.children) walk(child, nextAncestors);
  }

  for (const root of nodes) walk(root, []);
  return { matchedIds, expandedAncestors };
}

function levelAccent(depth: number): 'emerald' | 'olive' | 'warning' | undefined {
  if (depth === 2) return 'emerald';
  if (depth === 3) return 'olive';
  return undefined;
}

export function OrgChartView({
  units,
  roots,
  canDrag = NEVER,
  canDrop = NEVER,
  onDrop,
  onQuickAddChild,
  CardActions,
  listView,
}: OrgChartViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('chart');
  const [zoom, setZoom] = useState(1);
  const [searchText, setSearchText] = useState('');
  const [collapsedIds, setCollapsedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const panStartRef = useRef<{
    x: number;
    y: number;
    scrollLeft: number;
    scrollTop: number;
  } | null>(null);

  const unitsById = useMemo(() => new Map(units.map((unit) => [unit.id, unit])), [units]);
  const totalMembers = useMemo(
    () => units.reduce((sum, unit) => sum + unit.memberCount, 0),
    [units],
  );
  const normalizedQuery = normalizeText(searchText.trim());
  const { matchedIds, expandedAncestors } = useMemo(
    () => collectMatchingAncestors(roots, normalizedQuery),
    [roots, normalizedQuery],
  );

  const toggleCollapse = useCallback((id: string) => {
    setCollapsedIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  const expandAll = useCallback(() => setCollapsedIds(new Set()), []);

  const collapseToRegions = useCallback(() => {
    // Thu gọn từ cấp Miền (depth >= 2) có đơn vị con để nhìn tổng quan gọn gàng.
    const next = new Set<string>();
    function walk(node: OrgNode) {
      if (node.depth >= 2 && node.children.length > 0) next.add(node.id);
      for (const child of node.children) walk(child);
    }
    for (const root of roots) walk(root);
    setCollapsedIds(next);
  }, [roots]);

  const endDrag = useCallback(() => {
    setDraggingId(null);
    setDropTargetId(null);
  }, []);

  const handleNodeDrop = useCallback(
    (targetId: string) => {
      if (draggingId && canDrop(draggingId, targetId)) {
        onDrop?.(draggingId, targetId);
      }
      setDraggingId(null);
      setDropTargetId(null);
    },
    [draggingId, canDrop, onDrop],
  );

  // Kéo nền sơ đồ bằng chuột để di chuyển khung nhìn khi sơ đồ rộng.
  function handlePanStart(event: MouseEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest('[data-org-card="true"]') || target.closest('button')) return;
    const viewport = viewportRef.current;
    if (!viewport) return;
    setIsPanning(true);
    panStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      scrollLeft: viewport.scrollLeft,
      scrollTop: viewport.scrollTop,
    };
  }

  function handlePanMove(event: MouseEvent<HTMLDivElement>) {
    if (!isPanning || !panStartRef.current || !viewportRef.current) return;
    const dx = event.clientX - panStartRef.current.x;
    const dy = event.clientY - panStartRef.current.y;
    viewportRef.current.scrollLeft = panStartRef.current.scrollLeft - dx;
    viewportRef.current.scrollTop = panStartRef.current.scrollTop - dy;
  }

  function handlePanEnd() {
    setIsPanning(false);
    panStartRef.current = null;
  }

  const draggingUnit = draggingId ? unitsById.get(draggingId) : null;
  const interactiveDrag = Boolean(onDrop);

  return (
    <div className="grid gap-4">
      {/* Thanh công cụ kính mờ: thống kê nhanh, tìm kiếm, chuyển chế độ xem, zoom */}
      <div className="tech-glass-surface tech-reveal flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="tablist"
            aria-label="Chế độ xem cơ cấu tổ chức"
            className="inline-flex rounded-xl bg-tech-tint p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'chart'}
              onClick={() => setViewMode('chart')}
              className={`inline-flex h-8.5 items-center gap-1.5 rounded-lg px-3.5 text-sm font-bold transition-all ${
                viewMode === 'chart'
                  ? 'bg-gradient-to-r from-brand to-tech-emerald text-primary-foreground shadow-xs'
                  : 'text-text-muted hover:text-brand'
              }`}
            >
              <Network size={15} aria-hidden />
              Sơ đồ
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={`inline-flex h-8.5 items-center gap-1.5 rounded-lg px-3.5 text-sm font-bold transition-all ${
                viewMode === 'list'
                  ? 'bg-gradient-to-r from-brand to-tech-emerald text-primary-foreground shadow-xs'
                  : 'text-text-muted hover:text-brand'
              }`}
            >
              <ListTree size={15} aria-hidden />
              Danh sách
            </button>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-tech-mint-soft px-3 py-1 text-xs font-bold text-brand ring-1 ring-tech-emerald/25">
            <Building2 size={14} aria-hidden />
            {units.length} đơn vị
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-bold text-text-muted ring-1 ring-border">
            <Users size={14} aria-hidden />
            {totalMembers} nhân viên
          </span>
        </div>

        {viewMode === 'chart' ? (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-60 max-w-full">
              <Search
                size={15}
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-text-muted"
              />
              <input
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Tìm đơn vị, mã, trưởng ĐV"
                aria-label="Tìm đơn vị trên sơ đồ"
                className="tech-input h-9 w-full rounded-xl pr-3 pl-9 text-sm"
              />
            </div>

            <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface p-1">
              <button
                type="button"
                aria-label="Thu nhỏ sơ đồ"
                title="Thu nhỏ"
                disabled={zoom <= MIN_ZOOM}
                onClick={() =>
                  setZoom((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))))
                }
                className="inline-flex size-7 items-center justify-center rounded-lg text-brand hover:bg-tech-mint-soft disabled:opacity-40"
              >
                <ZoomOut size={15} aria-hidden />
              </button>
              <span className="min-w-11 text-center text-xs font-bold text-text">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="Phóng to sơ đồ"
                title="Phóng to"
                disabled={zoom >= MAX_ZOOM}
                onClick={() =>
                  setZoom((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))))
                }
                className="inline-flex size-7 items-center justify-center rounded-lg text-brand hover:bg-tech-mint-soft disabled:opacity-40"
              >
                <ZoomIn size={15} aria-hidden />
              </button>
              <button
                type="button"
                aria-label="Đưa về 100%"
                title="Về 100%"
                onClick={() => setZoom(1)}
                className="inline-flex size-7 items-center justify-center rounded-lg text-text-muted hover:bg-tech-mint-soft hover:text-brand"
              >
                <RotateCcw size={14} aria-hidden />
              </button>
            </div>

            <button
              type="button"
              onClick={expandAll}
              className="tech-btn-outline inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold"
              title="Mở rộng toàn bộ nhánh"
            >
              <Maximize2 size={14} aria-hidden />
              Mở hết
            </button>
            <button
              type="button"
              onClick={collapseToRegions}
              className="tech-btn-outline inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold"
              title="Thu gọn để xem tổng quan Miền"
            >
              <Minimize2 size={14} aria-hidden />
              Thu gọn
            </button>
          </div>
        ) : null}
      </div>

      {viewMode === 'list' ? (
        <div className="tech-panel tech-reveal rounded-2xl p-4">{listView}</div>
      ) : (
        <div className="tech-panel tech-reveal relative overflow-hidden rounded-2xl">
          {/* Dải hướng dẫn trạng thái khi đang kéo thả hoặc tìm kiếm */}
          {draggingUnit ? (
            <div
              role="status"
              className="flex flex-wrap items-center gap-2 border-b border-tech-emerald/30 bg-tech-mint-soft px-4 py-2.5 text-sm font-bold text-brand"
            >
              <span className="tech-live-dot flex-none" aria-hidden />
              <span>
                Đang kéo {draggingUnit.name} ({draggingUnit.code}) - thả vào đơn vị đích có viền
                xanh sáng để chuyển nhánh.
              </span>
            </div>
          ) : normalizedQuery ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-tech-tint/80 px-4 py-2 text-xs font-bold text-brand">
              <span>
                {matchedIds.size > 0
                  ? `Tìm thấy ${matchedIds.size} đơn vị khớp với "${searchText.trim()}"`
                  : `Không tìm thấy đơn vị nào khớp với "${searchText.trim()}"`}
              </span>
              <button
                type="button"
                onClick={() => setSearchText('')}
                className="text-brand hover:underline"
              >
                Xoá tìm kiếm
              </button>
            </div>
          ) : interactiveDrag ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-surface/90 px-4 py-2 text-xs text-text-muted">
              <span>
                Mẹo: kéo bất kỳ thẻ đơn vị nào thả vào đơn vị khác để chuyển cấp, bấm dấu + ở đáy
                thẻ để thêm đơn vị con, hoặc kéo vùng nền trống để di chuyển sơ đồ.
              </span>
            </div>
          ) : null}

          {/* Vùng vẽ sơ đồ có lưới điểm, kéo nền và phóng to/thu nhỏ */}
          <div
            ref={viewportRef}
            onMouseDown={handlePanStart}
            onMouseMove={handlePanMove}
            onMouseUp={handlePanEnd}
            onMouseLeave={handlePanEnd}
            className={`org-chart-canvas max-h-[76vh] min-h-[540px] overflow-auto p-8 select-none ${
              isPanning ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <div
              className="mx-auto flex w-max min-w-full justify-center pb-10 transition-transform duration-150"
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: 'top center',
              }}
            >
              <div className="flex items-start justify-center gap-10">
                {roots.map((root) => (
                  <OrgChartBranch
                    key={root.id}
                    node={root}
                    collapsedIds={collapsedIds}
                    expandedAncestors={expandedAncestors}
                    matchedIds={matchedIds}
                    hasQuery={Boolean(normalizedQuery)}
                    draggingId={draggingId}
                    dropTargetId={dropTargetId}
                    canDrag={canDrag}
                    canDrop={canDrop}
                    onStartDrag={setDraggingId}
                    onEndDrag={endDrag}
                    onSetDropTarget={setDropTargetId}
                    onDrop={handleNodeDrop}
                    onToggleCollapse={toggleCollapse}
                    onQuickAddChild={onQuickAddChild}
                    CardActions={CardActions}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type BranchProps = {
  node: OrgNode;
  collapsedIds: ReadonlySet<string>;
  expandedAncestors: ReadonlySet<string>;
  matchedIds: ReadonlySet<string>;
  hasQuery: boolean;
  draggingId: string | null;
  dropTargetId: string | null;
  canDrag: (id: string) => boolean;
  canDrop: (draggedId: string, targetId: string) => boolean;
  onStartDrag: (id: string) => void;
  onEndDrag: () => void;
  onSetDropTarget: (id: string | null) => void;
  onDrop: (targetId: string) => void;
  onToggleCollapse: (id: string) => void;
  onQuickAddChild?: (parent: OrgNode) => void;
  CardActions?: ComponentType<{ node: OrgNode }>;
};

function OrgChartBranch(props: BranchProps) {
  const {
    node,
    collapsedIds,
    expandedAncestors,
    matchedIds,
    hasQuery,
    draggingId,
    dropTargetId,
    canDrag,
    canDrop,
    onStartDrag,
    onEndDrag,
    onSetDropTarget,
    onDrop,
    onToggleCollapse,
    onQuickAddChild,
    CardActions,
  } = props;

  const isRoot = node.parentId === null;
  const isCollapsed = collapsedIds.has(node.id) && !expandedAncestors.has(node.id);
  const draggable = canDrag(node.id);
  const isDragging = draggingId === node.id;
  const isValidDrop = draggingId !== null && canDrop(draggingId, node.id);
  const isDropOver = dropTargetId === node.id && isValidDrop;
  const isInvalidDuringDrag = draggingId !== null && !isDragging && !isValidDrop;
  const isMatched = hasQuery && matchedIds.has(node.id);
  const isDimmedBySearch = hasQuery && !isMatched && !expandedAncestors.has(node.id);
  const totalStaff = countSubtreeMembers(node);

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    if (!isValidDrop) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    onSetDropTarget(node.id);
  }

  return (
    <div className="flex flex-col items-center">
      {/* Thẻ đơn vị trên sơ đồ */}
      <div
        data-org-card="true"
        draggable={draggable}
        onDragStart={(event) => {
          if (!draggable) return;
          event.stopPropagation();
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData('text/plain', node.id);
          onStartDrag(node.id);
        }}
        onDragEnd={onEndDrag}
        onDragOver={handleDragOver}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            onSetDropTarget(null);
          }
        }}
        onDrop={(event) => {
          if (!isValidDrop) return;
          event.preventDefault();
          event.stopPropagation();
          onDrop(node.id);
        }}
        data-accent={levelAccent(node.depth)}
        className={`group relative w-66 rounded-2xl p-4 transition-all duration-200 select-text ${
          isRoot ? 'tech-hero-surface text-primary-foreground' : 'tech-kpi-card text-text'
        } ${draggable ? 'cursor-grab active:cursor-grabbing' : ''} ${
          isDragging ? 'scale-95 opacity-45 ring-2 ring-brand' : ''
        } ${
          isValidDrop && !isDropOver
            ? 'ring-2 ring-tech-mint/75 ring-offset-2 ring-offset-background'
            : ''
        } ${
          isDropOver
            ? 'scale-[1.04] bg-tech-mint-soft! text-text! ring-2 ring-brand ring-offset-2 ring-offset-background'
            : ''
        } ${isInvalidDuringDrag ? 'opacity-40' : ''} ${
          isMatched ? 'ring-2 ring-warning ring-offset-2 ring-offset-background' : ''
        } ${isDimmedBySearch ? 'opacity-45' : ''}`}
      >
        {/* Nhãn nổi bật khi di chuột kéo đơn vị vào đúng đích */}
        {isDropOver ? (
          <span className="pointer-events-none absolute -top-3.5 left-1/2 z-20 -translate-x-1/2 rounded-full bg-brand px-3 py-0.5 text-xs font-bold whitespace-nowrap text-primary-foreground shadow-md">
            Thả để chuyển vào đây
          </span>
        ) : null}

        {/* Dòng đầu thẻ: tay nắm kéo thả, huy hiệu cấp, mã đơn vị */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            {draggable ? (
              <span
                aria-hidden
                title="Kéo để chuyển đơn vị"
                className={`flex-none ${isRoot ? 'text-primary-foreground/75' : 'text-text-muted group-hover:text-brand'}`}
              >
                <GripVertical size={15} />
              </span>
            ) : null}
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                isRoot && !isDropOver
                  ? 'tech-glass-pill text-primary-foreground'
                  : 'bg-tech-mint-soft text-brand ring-1 ring-tech-emerald/25'
              }`}
            >
              {orgLevelLabel(node.depth)}
            </span>
          </div>
          <span
            className={`truncate text-xs font-bold ${
              isRoot && !isDropOver ? 'text-primary-foreground/80' : 'text-text-muted'
            }`}
          >
            {node.code}
          </span>
        </div>

        {/* Tên đơn vị */}
        <h3
          className={`mt-2.5 text-base leading-snug font-bold break-words ${
            isRoot && !isDropOver ? 'text-primary-foreground' : 'text-brand'
          }`}
        >
          {node.name}
        </h3>

        {/* Trưởng đơn vị & Số lượng nhân sự */}
        <div
          className={`mt-2.5 grid gap-1.5 text-xs ${
            isRoot && !isDropOver ? 'text-primary-foreground/90' : 'text-text-muted'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <UserRound size={13} className="flex-none opacity-80" aria-hidden />
            <span className="truncate">
              {node.managerName ? node.managerName : 'Chưa có trưởng đơn vị'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold ${
                isRoot && !isDropOver
                  ? 'bg-white/15 text-primary-foreground'
                  : 'bg-tech-tint text-brand'
              }`}
            >
              <Users size={12} aria-hidden />
              {node.memberCount} trực thuộc
            </span>
            {node.children.length > 0 && totalStaff > node.memberCount ? (
              <span className="opacity-85">Tổng {totalStaff} NV</span>
            ) : null}
          </div>
        </div>

        {/* Thanh thao tác nhanh của thẻ */}
        {CardActions ? (
          <div
            className={`mt-3 flex flex-wrap items-center gap-2 border-t pt-2.5 ${
              isRoot && !isDropOver ? 'border-white/20' : 'border-border/70'
            }`}
          >
            <CardActions node={node} />
          </div>
        ) : null}

        {/* Nút dấu + tròn nổi ở đáy thẻ để thêm nhanh đơn vị cấp dưới */}
        {onQuickAddChild && node.depth < MAX_ORG_DEPTH ? (
          <button
            type="button"
            title={`Thêm cấp dưới của ${node.name}`}
            aria-label={`Thêm cấp dưới của ${node.name}`}
            onClick={(event) => {
              event.stopPropagation();
              onQuickAddChild(node);
            }}
            className="absolute -bottom-3.5 left-1/2 z-10 inline-flex size-7 -translate-x-1/2 items-center justify-center rounded-full border-2 border-surface bg-gradient-to-br from-brand to-tech-emerald text-primary-foreground shadow-md transition-transform hover:scale-110"
          >
            <Plus size={15} aria-hidden />
          </button>
        ) : null}
      </div>

      {/* Nút thu gọn / mở rộng nhánh con */}
      {node.children.length > 0 ? (
        <div className={onQuickAddChild && node.depth < MAX_ORG_DEPTH ? 'mt-5' : 'mt-2.5'}>
          <button
            type="button"
            onClick={() => onToggleCollapse(node.id)}
            aria-expanded={!isCollapsed}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-bold text-brand shadow-xs transition-colors hover:border-tech-emerald hover:bg-tech-mint-soft"
          >
            {isCollapsed ? (
              <ChevronDown size={13} aria-hidden />
            ) : (
              <ChevronUp size={13} aria-hidden />
            )}
            <span>
              {isCollapsed
                ? `Mở ${node.children.length} đơn vị con`
                : `${node.children.length} đơn vị con`}
            </span>
          </button>
        </div>
      ) : null}

      {/* Nhánh con đệ quy kèm đường nối sơ đồ */}
      {node.children.length > 0 && !isCollapsed ? (
        <div className="org-chart-children">
          {node.children.map((child) => (
            <div key={child.id} className="org-chart-child">
              <OrgChartBranch {...props} node={child} />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
