import 'server-only';
import { createHash } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import type { AuditChanges } from '@seedgw/contracts/audit';
import {
  DUPLICATE_TABS,
  fillFromMerged,
  FILL_FIELD_LABEL,
  mergeBlockReason,
  NEARBY_DUPLICATE_M,
  type DismissDuplicateInput,
  type DuplicateKind,
  type DuplicateTab,
  type FillableDealer,
  type ListDuplicatesInput,
  type ListDuplicatesResult,
  type MergeDealersInput,
} from '@seedgw/contracts/dealer-cleanup';
import { normalizeSearchText } from '@seedgw/contracts/text';
import { distanceMeters } from '@seedgw/contracts/track-distance';
import { db } from '@seedgw/db/client';
import { DomainError } from './domain-error';

// A11 (07/12/2026): điểm check-in không chia theo người, đơn vị; trang Điểm trùng chỉ mở cho quyền
// admin.dealer.cleanup nên đọc bằng db, nơi gọi tự kiểm quyền.

export type DealerAuditOutcome = { id: string; label: string; changes: AuditChanges };

const METERS_PER_DEGREE = 111_320;

type Group = { kind: DuplicateKind; value: string; ids: string[]; search: string };

function nameAddressKey(row: { name: string; address: string; provinceName: string | null }) {
  const name = normalizeSearchText(row.name);
  const address = normalizeSearchText(row.address);
  if (name.length < 2 || address.length < 2) return null;
  return `${name}|${address}|${row.provinceName ?? ''}`;
}

const hashKey = (key: string) => createHash('sha256').update(key).digest('hex').slice(0, 40);

/** Nhóm cùng tên và địa chỉ (bỏ dấu, hoa thường) trong cùng tỉnh; khoảng 16 nghìn điểm nên gom trong bộ nhớ. */
async function nameAddressGroups(skip: ReadonlySet<string>): Promise<Group[]> {
  const rows = await db.dealer.findMany({
    where: { status: 'ACTIVE' },
    select: { id: true, name: true, address: true, provinceName: true },
  });
  const groups = new Map<string, { ids: string[]; search: string }>();
  for (const row of rows) {
    const key = nameAddressKey(row);
    if (!key) continue;
    const group = groups.get(key) ?? {
      ids: [],
      search: normalizeSearchText(`${row.name} ${row.address}`),
    };
    group.ids.push(row.id);
    groups.set(key, group);
  }
  return [...groups.entries()]
    .map(([key, group]) => ({ kind: 'NAME_ADDRESS' as const, value: hashKey(key), ...group }))
    .filter((group) => group.ids.length > 1 && !skip.has(group.value));
}

/**
 * Cụm điểm có toạ độ đã xác nhận cách nhau dưới 100 m. Chia ô lưới cỡ 100 m để chỉ so các điểm ở ô kề nhau;
 * cụm nối tiếp (A gần B, B gần C) gộp chung một nhóm.
 */
async function nearbyGroups(skip: ReadonlySet<string>): Promise<Group[]> {
  const rows = await db.dealer.findMany({
    where: {
      status: 'ACTIVE',
      lat: { not: null },
      lng: { not: null },
      coordSource: { in: ['CHECK_IN', 'MANUAL'] },
    },
    select: { id: true, name: true, address: true, lat: true, lng: true },
  });
  const points = rows.flatMap((row) =>
    row.lat !== null && row.lng !== null ? [{ ...row, lat: row.lat, lng: row.lng }] : [],
  );
  const cell = NEARBY_DUPLICATE_M / METERS_PER_DEGREE;
  const grid = new Map<string, number[]>();
  points.forEach((point, index) => {
    const key = `${Math.floor(point.lat / cell)}:${Math.floor(point.lng / cell)}`;
    grid.set(key, [...(grid.get(key) ?? []), index]);
  });
  const parent = points.map((_, index) => index);
  const find = (index: number): number => {
    let root = index;
    while (parent[root] !== root) root = parent[root] ?? root;
    return root;
  };
  points.forEach((point, index) => {
    const row = Math.floor(point.lat / cell);
    const col = Math.floor(point.lng / cell);
    // Một độ kinh độ ngắn hơn một độ vĩ độ nên xét thêm hai ô hai bên theo chiều ngang.
    for (let dRow = -1; dRow <= 1; dRow += 1) {
      for (let dCol = -2; dCol <= 2; dCol += 1) {
        for (const other of grid.get(`${row + dRow}:${col + dCol}`) ?? []) {
          if (other <= index) continue;
          const target = points[other];
          if (target && distanceMeters(point, target) <= NEARBY_DUPLICATE_M) {
            parent[find(other)] = find(index);
          }
        }
      }
    }
  });
  const clusters = new Map<number, typeof points>();
  points.forEach((point, index) => {
    const root = find(index);
    clusters.set(root, [...(clusters.get(root) ?? []), point]);
  });
  return [...clusters.values()]
    .filter((members) => members.length > 1)
    .map((members) => {
      const ids = members.map((member) => member.id).sort();
      return {
        kind: 'NEARBY' as const,
        value: ids[0] ?? '',
        ids,
        search: normalizeSearchText(members.map((m) => `${m.name} ${m.address}`).join(' ')),
      };
    })
    .filter((group) => !skip.has(group.value));
}

async function dismissedValues(kind: DuplicateKind): Promise<Set<string>> {
  const rows = await db.dealerDuplicateDismissal.findMany({
    where: { kind },
    select: { value: true },
  });
  return new Set(rows.map((row) => row.value));
}

const MEMBER_SELECT = {
  id: true,
  code: true,
  name: true,
  address: true,
  provinceName: true,
  lat: true,
  lng: true,
  coordSource: true,
  _count: { select: { checkIns: true } },
} satisfies Prisma.DealerSelect;

/** Nhóm điểm nghi trùng. Nhóm ít điểm lên trước vì thường là trùng thật. */
export async function listDuplicates(input: ListDuplicatesInput): Promise<ListDuplicatesResult> {
  const [nameSkip, nearSkip] = await Promise.all([
    dismissedValues('NAME_ADDRESS'),
    dismissedValues('NEARBY'),
  ]);
  const [byName, byDistance] = await Promise.all([
    nameAddressGroups(nameSkip),
    nearbyGroups(nearSkip),
  ]);
  const byTab: Record<DuplicateTab, Group[]> = {
    'cung-ten-dia-chi': byName,
    'gan-nhau': byDistance,
  };
  const q = input.q ? normalizeSearchText(input.q) : '';
  const groups = byTab[input.tab]
    .filter((group) => !q || group.search.includes(q))
    .sort((a, b) => a.ids.length - b.ids.length || a.search.localeCompare(b.search));
  const start = (input.page - 1) * input.pageSize;
  const page = groups.slice(start, start + input.pageSize);
  const ids = page.flatMap((group) => group.ids);
  const members = ids.length
    ? await db.dealer.findMany({
        where: { id: { in: ids } },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        select: MEMBER_SELECT,
      })
    : [];
  return {
    items: page.map((group) => ({
      kind: group.kind,
      value: group.value,
      members: members
        .filter((member) => group.ids.includes(member.id))
        .map((member) => ({
          id: member.id,
          hasFastCode: Boolean(member.code),
          name: member.name,
          address: member.address,
          provinceName: member.provinceName,
          checkInCount: member._count.checkIns,
          hasLocation: member.lat !== null && member.lng !== null,
          coordSource: member.coordSource,
        })),
    })),
    total: groups.length,
    page: input.page,
    pageSize: input.pageSize,
    counts: Object.fromEntries(DUPLICATE_TABS.map((tab) => [tab, byTab[tab].length])) as Record<
      DuplicateTab,
      number
    >,
  };
}

const MERGE_SELECT = {
  id: true,
  code: true,
  name: true,
  phone: true,
  ownerName: true,
  ownerPhone: true,
  taxCode: true,
  provinceName: true,
  lat: true,
  lng: true,
  coordSource: true,
  lastVisitedAt: true,
} satisfies Prisma.DealerSelect;

/**
 * Gộp điểm trùng (A7b): check-in, điểm trong tuyến, đề xuất toạ độ và điểm con chuyển sang bản giữ lại; ô trống
 * của bản giữ lại lấy từ bản gộp; bản gộp chuyển Ngừng hoạt động, ghi đã gộp vào đâu, không xoá.
 */
export async function mergeDealers(
  actorId: string,
  input: MergeDealersInput,
): Promise<DealerAuditOutcome[]> {
  const ids = [input.keptId, ...new Set(input.mergedIds)];
  const found = await db.dealer.findMany({
    where: { id: { in: ids }, status: 'ACTIVE' },
    select: MERGE_SELECT,
  });
  const kept = found.find((dealer) => dealer.id === input.keptId);
  const merged = found.filter((dealer) => dealer.id !== input.keptId);
  if (!kept || merged.length !== ids.length - 1) {
    throw new DomainError('NOT_FOUND', 'Có điểm đã gộp hoặc ngừng hoạt động, tải lại trang');
  }
  const asCandidate = (dealer: { code: string | null }) => ({ hasFastCode: Boolean(dealer.code) });
  const blocked = mergeBlockReason(asCandidate(kept), merged.map(asCandidate));
  if (blocked) throw new DomainError('CONFLICT', blocked);

  const fill = fillFromMerged(kept as FillableDealer, merged as FillableDealer[]);
  const coordFrom =
    fill.lat !== undefined
      ? merged.find((dealer) => dealer.lat === fill.lat && dealer.lng === fill.lng)
      : undefined;
  const filledLabels = [
    ...new Set((Object.keys(fill) as (keyof FillableDealer)[]).map((key) => FILL_FIELD_LABEL[key])),
  ];
  const lastVisits = [kept, ...merged]
    .map((dealer) => dealer.lastVisitedAt?.getTime() ?? 0)
    .filter((time) => time > 0);

  return db.$transaction(async (tx) => {
    const keptPending = await tx.dealerLocationProposal.count({
      where: { dealerId: kept.id, status: 'PENDING' },
    });
    const outcomes: DealerAuditOutcome[] = [];
    for (const dealer of merged) {
      const checkIns = await tx.checkIn.updateMany({
        where: { dealerId: dealer.id },
        data: { dealerId: kept.id },
      });
      const stops = await tx.routePlanStop.updateMany({
        where: { dealerId: dealer.id },
        data: { dealerId: kept.id },
      });
      // Mỗi điểm chỉ có một đề xuất toạ độ đang chờ: bản giữ lại đã có thì bỏ đề xuất chờ của bản gộp.
      if (keptPending > 0) {
        await tx.dealerLocationProposal.deleteMany({
          where: { dealerId: dealer.id, status: 'PENDING' },
        });
      }
      const proposals = await tx.dealerLocationProposal.updateMany({
        where: { dealerId: dealer.id },
        data: { dealerId: kept.id },
      });
      const children = await tx.dealer.updateMany({
        where: { parentId: dealer.id },
        data: { parentId: kept.id },
      });
      await tx.dealer.update({
        where: { id: dealer.id },
        data: { status: 'INACTIVE', mergedIntoId: kept.id },
      });
      await tx.dealerMerge.create({
        data: {
          keptId: kept.id,
          mergedId: dealer.id,
          actorId,
          movedCheckIns: checkIns.count,
          movedStops: stops.count,
          movedProposals: proposals.count,
          movedChildren: children.count,
          filledFields: filledLabels,
        },
      });
      outcomes.push({
        id: dealer.id,
        label: dealer.name,
        changes: {
          status: { before: 'Đang hoạt động', after: 'Ngừng hoạt động' },
          mergedInto: { before: null, after: kept.name },
          movedData: {
            before: null,
            after: `${checkIns.count} check-in, ${proposals.count} đề xuất toạ độ`,
          },
        },
      });
    }

    await tx.dealer.update({
      where: { id: kept.id },
      data: {
        ...fill,
        ...(fill.lat !== undefined
          ? { locatedAt: new Date(), coordSource: coordFrom?.coordSource ?? 'MANUAL' }
          : {}),
        ...(lastVisits.length ? { lastVisitedAt: new Date(Math.max(...lastVisits)) } : {}),
      },
    });
    outcomes.push({
      id: kept.id,
      label: kept.name,
      changes: {
        ...(fill.provinceName ? { province: { before: null, after: fill.provinceName } } : {}),
        ...(fill.lat !== undefined
          ? { location: { before: null, after: `${fill.lat}, ${fill.lng}` } }
          : {}),
        'Gộp từ': { before: null, after: merged.map((dealer) => dealer.name).join(', ') },
      },
    });
    return outcomes;
  });
}

/** Nhóm đã xem và không phải trùng (hai cửa hàng khác nhau cùng tên, hai điểm sát nhau ...). */
export async function dismissDuplicate(
  actorId: string,
  input: DismissDuplicateInput,
): Promise<void> {
  await db.dealerDuplicateDismissal.upsert({
    where: { kind_value: { kind: input.kind, value: input.value } },
    update: {},
    create: { kind: input.kind, value: input.value, dismissedById: actorId },
  });
}
