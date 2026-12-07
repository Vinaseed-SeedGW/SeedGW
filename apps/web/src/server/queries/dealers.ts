import 'server-only';
import type { Prisma } from '@prisma/client';
import type { CheckInRow } from '@seedgw/contracts/check-ins';
import type {
  DealerDetail,
  DealerFormOptions,
  DealerSummary,
  ListDealersInput,
  ListDealersResult,
} from '@seedgw/contracts/dealers';
import { db } from '@seedgw/db/client';
import { mapTileConfig } from '@/server/integrations/map-tiles';
import { assertCan, can } from '@/server/auth/can';
import { requireUser } from '@/server/auth/current-user';
import { getScopedDb } from '@/server/auth/scoped-db';
import { CHECK_IN_ROW_SELECT, toCheckInRow } from '@/server/services/check-in-report';
import { buildDealerWhere } from '@/server/services/dealers';

// A11 (07/12/2026): Điểm check-in chỉ Quản trị xem (admin.dealer.read), không chia theo người, đơn vị phụ trách.
// Chỉ đọc tên, địa chỉ, toạ độ; số điện thoại, chủ, mã số thuế, cấp, người phụ trách không đọc ra.

const SUMMARY_SELECT = {
  id: true,
  name: true,
  status: true,
  address: true,
  provinceName: true,
  lat: true,
  coordSource: true,
  lastVisitedAt: true,
} satisfies Prisma.DealerSelect;

type SummaryRecord = Prisma.DealerGetPayload<{ select: typeof SUMMARY_SELECT }>;

function toSummary(row: SummaryRecord): DealerSummary {
  return {
    id: row.id,
    name: row.name,
    status: row.status,
    address: row.address,
    provinceName: row.provinceName,
    hasLocation: row.lat !== null,
    coordSource: row.lat !== null ? row.coordSource : null,
    lastVisitedAt: row.lastVisitedAt?.toISOString() ?? null,
  };
}

const ORDER_BY: Record<ListDealersInput['sort'], Prisma.DealerOrderByWithRelationInput[]> = {
  name: [{ name: 'asc' }, { id: 'asc' }],
  '-name': [{ name: 'desc' }, { id: 'asc' }],
  '-lastVisitedAt': [{ lastVisitedAt: { sort: 'desc', nulls: 'last' } }, { id: 'asc' }],
  '-updatedAt': [{ updatedAt: 'desc' }, { id: 'asc' }],
};

export async function listDealers(input: ListDealersInput): Promise<ListDealersResult> {
  const user = await requireUser();
  assertCan(user, 'admin.dealer.read');

  const where = await buildDealerWhere(input);
  const [rows, total] = await Promise.all([
    db.dealer.findMany({
      where,
      orderBy: ORDER_BY[input.sort],
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
      select: SUMMARY_SELECT,
    }),
    db.dealer.count({ where }),
  ]);
  return { items: rows.map(toSummary), total, page: input.page, pageSize: input.pageSize };
}

export async function getDealer(id: string): Promise<DealerDetail | null> {
  const user = await requireUser();
  assertCan(user, 'admin.dealer.read');

  const row = await db.dealer.findUnique({
    where: { id },
    select: {
      ...SUMMARY_SELECT,
      wardName: true,
      legacyAdminArea: true,
      lng: true,
      locatedAt: true,
      createdAt: true,
      updatedAt: true,
      mergedInto: { select: { id: true, name: true } },
      checkIns: {
        orderBy: { capturedAt: 'desc' },
        take: 1,
        select: { lat: true, lng: true },
      },
    },
  });
  if (!row) return null;
  return {
    ...toSummary(row),
    wardName: row.wardName,
    legacyAdminArea: row.legacyAdminArea,
    lat: row.lat,
    lng: row.lng,
    locatedAt: row.locatedAt?.toISOString() ?? null,
    lastCheckInPoint: row.checkIns[0] ?? null,
    mergedInto: row.mergedInto,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const VISIT_LIMIT = 30;

/** Tab Viếng thăm: các lượt check-in gần nhất tại điểm, theo phạm vi xem check-in của người dùng. */
export async function listDealerVisits(dealerId: string): Promise<CheckInRow[] | null> {
  const [user, scoped] = await Promise.all([requireUser(), getScopedDb()]);
  if (!can(user, 'sales.check-in.read')) return null;
  const rows = await scoped.checkIn.findMany({
    where: { dealerId },
    orderBy: { capturedAt: 'desc' },
    take: VISIT_LIMIT,
    select: CHECK_IN_ROW_SELECT,
  });
  const now = Date.now();
  return rows.map((row) => toCheckInRow(row, now));
}

export async function getDealerFormOptions(): Promise<DealerFormOptions> {
  const user = await requireUser();
  return { canEdit: can(user, 'admin.dealer.manage'), mapTiles: mapTileConfig() };
}
