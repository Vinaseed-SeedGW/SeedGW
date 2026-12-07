import 'server-only';
import type { Prisma } from '@prisma/client';
import { checkInFlag, type CheckInFlag, type CheckInPlaceKind } from '@seedgw/contracts/check-ins';
import {
  bucketSeries,
  lastYearRange,
  monthsInRange,
  coversWholeMonths,
  previousRange,
  workdaysInRange,
  type DashboardInput,
  type DashboardRanking,
  type DashboardResult,
  type PeriodFigures,
} from '@seedgw/contracts/dashboard';
import {
  effectiveUnitTarget,
  effectiveUserTarget,
  type TargetSource,
  type TargetValues,
} from '@seedgw/contracts/target-assignments';
import type { ScopedDb } from '@seedgw/db/scoped-client';
import { vietnamDayStart, vietnamNextDayStart, vietnamToday } from '@seedgw/contracts/format';
import { db } from '@seedgw/db/client';
import { getOrgUnitTreeIds } from '@seedgw/db/org-units';
import { getScopedDb } from '@/server/auth/scoped-db';
import { listProvinceRegions, listRegions, readProvinceFilter } from './regions';

const DAY_MS = 86_400_000;
const RANKING_SIZE = 20;
const NOT_CHECKED_IN_LIST_SIZE = 50;
// Đọc tỉnh của các điểm đã ghé theo từng lô để câu lệnh không quá nhiều tham số.
const POINT_LOOKUP_CHUNK = 5_000;
// Nhân viên đi thị trường là tài khoản vai trò Cán bộ nhân viên (duyệt K0); đổi theo khi có F3b.
const FIELD_STAFF_ROLE = 'staff';

const NO_REGION = 'Chưa có vùng';
const NO_UNIT = 'Chưa có đơn vị';

type VisitPair = { orgUnitId: string | null; dealerId: string | null; _count: { _all: number } };

/**
 * Điểm được ghé theo đơn vị của người check-in và theo vùng của tỉnh điểm (A11). Chỉ đọc từ lượt check-in trong
 * phạm vi người xem, không đếm trên cả danh sách điểm.
 */
async function pointBreakdown(pairs: VisitPair[]): Promise<DashboardResult['points']> {
  const dealerIds = [...new Set(pairs.flatMap((row) => (row.dealerId ? [row.dealerId] : [])))];
  const unitIds = [...new Set(pairs.flatMap((row) => (row.orgUnitId ? [row.orgUnitId] : [])))];
  const chunks: string[][] = [];
  for (let index = 0; index < dealerIds.length; index += POINT_LOOKUP_CHUNK) {
    chunks.push(dealerIds.slice(index, index + POINT_LOOKUP_CHUNK));
  }
  const [provinceRows, units, regions, provinces] = await Promise.all([
    Promise.all(
      chunks.map((ids) =>
        db.dealer.findMany({
          where: { id: { in: ids } },
          select: { id: true, provinceName: true },
        }),
      ),
    ),
    db.orgUnit.findMany({ where: { id: { in: unitIds } }, select: { id: true, name: true } }),
    listRegions(),
    listProvinceRegions(),
  ]);
  const provinceOf = new Map(provinceRows.flat().map((row) => [row.id, row.provinceName]));
  const regionName = new Map(regions.map((region) => [region.id, region.name]));
  const regionOfProvince = new Map<string, string>(
    provinces.map((row) => [row.name, (row.regionId && regionName.get(row.regionId)) || NO_REGION]),
  );
  const unitName = new Map(units.map((unit) => [unit.id, unit.name]));

  const byRegion = new Map<string, { points: Set<string>; visits: number }>();
  const byUnit = new Map<string, { points: Set<string>; visits: number }>();
  const add = (
    map: Map<string, { points: Set<string>; visits: number }>,
    key: string,
    dealerId: string,
    visits: number,
  ) => {
    const entry = map.get(key) ?? { points: new Set<string>(), visits: 0 };
    entry.points.add(dealerId);
    entry.visits += visits;
    map.set(key, entry);
  };
  for (const row of pairs) {
    if (!row.dealerId) continue;
    const province = provinceOf.get(row.dealerId) ?? null;
    add(
      byRegion,
      (province && regionOfProvince.get(province)) || NO_REGION,
      row.dealerId,
      row._count._all,
    );
    add(
      byUnit,
      row.orgUnitId ? (unitName.get(row.orgUnitId) ?? 'Đơn vị đã xoá') : NO_UNIT,
      row.dealerId,
      row._count._all,
    );
  }
  const regionOrder = [...regions.map((region) => region.name), NO_REGION];
  return {
    byRegion: regionOrder.flatMap((name) => {
      const entry = byRegion.get(name);
      return entry ? [{ regionName: name, covered: entry.points.size, visits: entry.visits }] : [];
    }),
    byUnit: [...byUnit]
      .map(([name, entry]) => ({
        unitName: name,
        covered: entry.points.size,
        visits: entry.visits,
      }))
      .sort((a, b) => a.unitName.localeCompare(b.unitName, 'vi')),
  };
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/**
 * Số liệu dashboard check-in (K0). Mọi truy vấn qua client có phạm vi dữ liệu của người xem; bộ lọc đơn vị
 * gồm cả đơn vị con. Biểu đồ theo ngày đọc bảng gộp K1 (daily_visit_stats), các số khác đếm thẳng vì CSDL trả nhanh.
 * A11: điểm check-in không chia theo người, đơn vị phụ trách nên mọi số về điểm tính từ lượt check-in.
 */
export async function readDashboard(
  input: DashboardInput,
  showStaff: boolean,
  now = new Date(),
): Promise<DashboardResult> {
  const [scoped, unitIds, geo] = await Promise.all([
    getScopedDb(),
    input.orgUnitId ? getOrgUnitTreeIds(input.orgUnitId) : Promise.resolve(null),
    readProvinceFilter(input),
  ]);
  // K7: lọc vùng, tỉnh tính theo tỉnh của điểm, nên chỉ còn lượt ghé tại điểm check-in.
  const inProvinces = geo ? { provinceName: { in: geo.provinces } } : null;
  const from = vietnamDayStart(input.from);
  const to = vietnamNextDayStart(input.to);
  const today = vietnamToday(now);

  const checkInScope: Prisma.CheckInWhereInput = {
    ...(unitIds ? { orgUnitId: { in: unitIds } } : {}),
    ...(input.employeeCode ? { user: { employeeCode: input.employeeCode } } : {}),
    ...(inProvinces ? { dealer: inProvinces } : {}),
  };
  const inPeriod: Prisma.CheckInWhereInput = { ...checkInScope, capturedAt: { gte: from, lt: to } };
  // K1: bảng gộp theo ngày, cùng bộ lọc với check-in (đơn vị lúc check-in, nhân viên, tỉnh của điểm).
  const statsScope: Prisma.DailyVisitStatWhereInput = {
    ...(unitIds ? { orgUnitId: { in: unitIds } } : {}),
    ...(input.employeeCode ? { user: { employeeCode: input.employeeCode } } : {}),
    ...(inProvinces ?? {}),
  };
  const staffScope: Prisma.UserWhereInput = {
    isActive: true,
    roles: { some: { role: { code: FIELD_STAFF_ROLE } } },
    ...(input.employeeCode ? { employeeCode: input.employeeCode } : {}),
    AND: [
      ...(unitIds ? [{ orgUnitId: { in: unitIds } }] : []),
      // Lọc tỉnh: nhân viên của đơn vị phụ trách tỉnh đó và đơn vị con.
      ...(geo ? [{ orgUnitId: { in: geo.staffUnitIds } }] : []),
    ],
  };
  const statsTo = input.to < today ? input.to : shiftIso(today, -1);
  const tenAmToday = new Date(vietnamDayStart(today).getTime() + 10 * 3_600_000);
  const proposalScope: Prisma.DealerProposalWhereInput = {
    ...(unitIds ? { orgUnitId: { in: unitIds } } : {}),
    ...(input.employeeCode ? { proposedBy: { employeeCode: input.employeeCode } } : {}),
    ...(inProvinces ? { dealer: inProvinces } : {}),
  };

  const [
    visits,
    byKindRows,
    roadSum,
    gpsFallbackSum,
    gpsFallbackVisits,
    flagged,
    dailyVisits,
    visitPairs,
    todayUsers,
    staffTotal,
    previous,
    lastYear,
    target,
    newDealers,
    proposedDealers,
    pastStaffDays,
    earlyTodayUsers,
    withNoteVisits,
  ] = await Promise.all([
    scoped.checkIn.count({ where: inPeriod }),
    scoped.checkIn.groupBy({ by: ['placeKind'], where: inPeriod, _count: { _all: true } }),
    scoped.checkIn.aggregate({
      where: { AND: [inPeriod, { roadDistanceKm: { not: null } }] },
      _sum: { roadDistanceKm: true },
      _count: { _all: true },
    }),
    scoped.checkIn.aggregate({
      where: { AND: [inPeriod, { roadDistanceKm: null }] },
      _sum: { gpsDistanceKm: true },
    }),
    scoped.checkIn.count({
      where: { AND: [inPeriod, { roadDistanceKm: null }, { gpsDistanceKm: { gt: 0 } }] },
    }),
    scoped.checkIn.count({ where: { ...inPeriod, flags: { isEmpty: false } } }),
    readDailyVisits(scoped, statsScope, checkInScope, input, today),
    scoped.checkIn.groupBy({
      by: ['orgUnitId', 'dealerId'],
      where: { ...inPeriod, dealerId: { not: null } },
      _count: { _all: true },
    }),
    scoped.checkIn.groupBy({
      by: ['userId'],
      where: {
        ...checkInScope,
        capturedAt: { gte: vietnamDayStart(today), lt: vietnamNextDayStart(today) },
      },
    }),
    scoped.user.count({ where: staffScope }),
    periodFigures(scoped, checkInScope, previousRange(input.from, input.to)),
    periodFigures(scoped, checkInScope, lastYearRange(input.from, input.to)),
    // Chỉ tiêu giao theo đơn vị, nhân viên, không chia được theo tỉnh.
    coversWholeMonths(input.from, input.to, today) && !geo
      ? readTarget(scoped, input, unitIds, monthsInRange(input.from, input.to))
      : Promise.resolve(null),
    scoped.dealerProposal.count({
      where: { ...proposalScope, status: 'APPROVED', reviewedAt: { gte: from, lt: to } },
    }),
    scoped.dealerProposal.count({
      where: { ...proposalScope, createdAt: { gte: from, lt: to } },
    }),
    input.from <= statsTo
      ? scoped.dailyVisitStat.groupBy({
          by: ['userId', 'day'],
          where: { ...statsScope, day: { gte: utcDate(input.from), lte: utcDate(statsTo) } },
        })
      : Promise.resolve([]),
    scoped.checkIn.groupBy({
      by: ['userId'],
      where: {
        ...checkInScope,
        capturedAt: { gte: vietnamDayStart(today), lt: tenAmToday },
      },
    }),
    scoped.checkIn.count({ where: { ...inPeriod, note: { not: '' } } }),
  ]);
  const [byFlag, points] = await Promise.all([
    flagged > 0 ? readFlagBreakdown(scoped, inPeriod) : Promise.resolve([]),
    pointBreakdown(visitPairs),
  ]);

  // K4c: gộp lượt ghé theo ngày, tuần hoặc tháng tuỳ độ dài kỳ.
  const chart = bucketSeries(input.from, input.to, dailyVisits);
  // A11: Khách hàng đã gộp vào điểm check-in, lượt cũ ghi Khách hàng tính chung với điểm check-in.
  const byKind: Record<CheckInPlaceKind, number> = { DEALER: 0, CUSTOMER: 0, OTHER: 0 };
  for (const row of byKindRows) {
    byKind[row.placeKind === 'CUSTOMER' ? 'DEALER' : row.placeKind] += row._count._all;
  }
  // Km chính là km theo đường đi; lượt máy chủ chưa tính (hoặc chưa bật) lấy km theo GPS (V1b).
  const km = round3((roadSum._sum.roadDistanceKm ?? 0) + (gpsFallbackSum._sum.gpsDistanceKm ?? 0));
  const covered = new Set(visitPairs.map((row) => row.dealerId)).size;

  const activeStaffIds = new Set(pastStaffDays.map((row) => row.userId));
  const includeToday = input.to >= today;
  if (includeToday) {
    for (const row of todayUsers) activeStaffIds.add(row.userId);
  }
  const staffDays = pastStaffDays.length + (includeToday ? todayUsers.length : 0);
  const activeStaff = activeStaffIds.size;

  return {
    updatedAt: now.toISOString(),
    compare: { previous, lastYear },
    target,
    newDealers,
    proposedDealers,
    discipline: {
      staffDays,
      activeStaff,
      workdaysInPeriod: workdaysInRange(input.from, input.to, today),
      avgDaysPerStaff: activeStaff > 0 ? round1(staffDays / activeStaff) : null,
      visitsPerFieldDay: staffDays > 0 ? round1(visits / staffDays) : null,
      staffEarlyToday: earlyTodayUsers.length,
    },
    quality: {
      validVisits: Math.max(0, visits - flagged),
      withNoteVisits,
      byFlag,
    },
    kpi: {
      visits,
      coverage: covered,
      staffCheckedInToday: todayUsers.length,
      staffTotal,
      km,
      kmSource: { roadVisits: roadSum._count._all, gpsVisits: gpsFallbackVisits },
    },
    market: {
      bucket: chart.bucket,
      series: chart.series,
      byKind,
      kmPerVisit: visits > 0 ? round3(km / visits) : null,
      flagged,
    },
    points,
    staff: showStaff
      ? await readStaff(staffScope, inPeriod, checkInScope, today, input.rankBy)
      : null,
  };
}

function utcDate(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

/**
 * Số lượt theo ngày cho biểu đồ (K1): các ngày đã qua đọc bảng gộp daily_visit_stats, ngày hôm nay đếm thẳng từ
 * check-in để số luôn mới. Trước đây kéo từng lượt check-in của cả kỳ về máy chủ, kỳ Năm mất vài giây.
 */
async function readDailyVisits(
  scoped: ScopedDb,
  statsScope: Prisma.DailyVisitStatWhereInput,
  checkInScope: Prisma.CheckInWhereInput,
  input: DashboardInput,
  today: string,
): Promise<{ day: string; visits: number }[]> {
  const statsTo = input.to < today ? input.to : shiftIso(today, -1);
  const [stats, todayRows] = await Promise.all([
    input.from <= statsTo
      ? scoped.dailyVisitStat.groupBy({
          by: ['day'],
          where: { ...statsScope, day: { gte: utcDate(input.from), lte: utcDate(statsTo) } },
          _sum: { visits: true },
        })
      : Promise.resolve([]),
    input.to >= today
      ? scoped.checkIn.count({
          where: {
            ...checkInScope,
            capturedAt: { gte: vietnamDayStart(today), lt: vietnamNextDayStart(today) },
          },
        })
      : Promise.resolve(0),
  ]);
  return [
    ...stats.map((row) => ({
      day: row.day.toISOString().slice(0, 10),
      visits: row._sum.visits ?? 0,
    })),
    ...(input.to >= today ? [{ day: today, visits: todayRows }] : []),
  ];
}

async function readStaff(
  staffScope: Prisma.UserWhereInput,
  inPeriod: Prisma.CheckInWhereInput,
  checkInScope: Prisma.CheckInWhereInput,
  today: string,
  rankBy: DashboardRanking,
): Promise<DashboardResult['staff']> {
  const scoped = await getScopedDb();
  const [perUser, perUserRoad, perUserGps, perUserDealer, staff, todayUsers] = await Promise.all([
    scoped.checkIn.groupBy({
      by: ['userId'],
      where: inPeriod,
      _count: { _all: true },
    }),
    scoped.checkIn.groupBy({
      by: ['userId'],
      where: { AND: [inPeriod, { roadDistanceKm: { not: null } }] },
      _sum: { roadDistanceKm: true },
    }),
    scoped.checkIn.groupBy({
      by: ['userId'],
      where: { AND: [inPeriod, { roadDistanceKm: null }] },
      _sum: { gpsDistanceKm: true },
    }),
    scoped.checkIn.groupBy({
      by: ['userId', 'dealerId'],
      where: { ...inPeriod, dealerId: { not: null } },
    }),
    scoped.user.findMany({
      where: staffScope,
      orderBy: { employeeCode: 'asc' },
      select: {
        id: true,
        employeeCode: true,
        fullName: true,
        orgUnit: { select: { name: true } },
      },
    }),
    scoped.checkIn.groupBy({
      by: ['userId'],
      where: {
        ...checkInScope,
        capturedAt: { gte: vietnamDayStart(today), lt: vietnamNextDayStart(today) },
      },
    }),
  ]);
  const visits = new Map(perUser.map((row) => [row.userId, row]));
  const kmByUser = new Map<string, number>();
  for (const row of perUserRoad) kmByUser.set(row.userId, row._sum.roadDistanceKm ?? 0);
  for (const row of perUserGps) {
    kmByUser.set(row.userId, (kmByUser.get(row.userId) ?? 0) + (row._sum.gpsDistanceKm ?? 0));
  }
  const covered = new Map<string, number>();
  for (const row of perUserDealer) covered.set(row.userId, (covered.get(row.userId) ?? 0) + 1);
  const checkedIn = new Set(todayUsers.map((row) => row.userId));
  // Người ngoài danh sách NVKD nhưng có check-in (ví dụ tài khoản quản trị đi thử) vẫn vào xếp hạng.
  const people = new Map(staff.map((user) => [user.id, user]));
  const missing = perUser.filter((row) => !people.has(row.userId)).map((row) => row.userId);
  if (missing.length > 0) {
    const extra = await scoped.user.findMany({
      where: { id: { in: missing } },
      select: { id: true, employeeCode: true, fullName: true, orgUnit: { select: { name: true } } },
    });
    for (const user of extra) people.set(user.id, user);
  }

  const ranking = [...people.values()]
    .map((user) => ({
      code: user.employeeCode,
      name: user.fullName,
      orgUnitName: user.orgUnit?.name ?? null,
      visits: visits.get(user.id)?._count._all ?? 0,
      coveredDealers: covered.get(user.id) ?? 0,
      km: round3(kmByUser.get(user.id) ?? 0),
    }))
    .filter((row) => row.visits > 0)
    .sort(RANKING_ORDER[rankBy])
    .slice(0, RANKING_SIZE);
  const notCheckedIn = staff.filter((user) => !checkedIn.has(user.id));
  return {
    ranking,
    notCheckedInToday: notCheckedIn.slice(0, NOT_CHECKED_IN_LIST_SIZE).map((user) => ({
      code: user.employeeCode,
      name: user.fullName,
      orgUnitName: user.orgUnit?.name ?? null,
    })),
    notCheckedInTotal: notCheckedIn.length,
  };
}

type RankingRow = NonNullable<DashboardResult['staff']>['ranking'][number];

const RANKING_ORDER: Record<DashboardRanking, (a: RankingRow, b: RankingRow) => number> = {
  luot: (a, b) => b.visits - a.visits || b.km - a.km,
  'do-phu': (a, b) => b.coveredDealers - a.coveredDealers || b.visits - a.visits,
  km: (a, b) => b.km - a.km || b.visits - a.visits,
};

async function periodFigures(
  scoped: ScopedDb,
  checkInScope: Prisma.CheckInWhereInput,
  range: { from: string; to: string },
): Promise<PeriodFigures> {
  const capturedAt = { gte: vietnamDayStart(range.from), lt: vietnamNextDayStart(range.to) };
  const [visits, points] = await Promise.all([
    scoped.checkIn.count({ where: { ...checkInScope, capturedAt } }),
    scoped.checkIn.groupBy({
      by: ['dealerId'],
      where: { ...checkInScope, capturedAt, dealerId: { not: null } },
    }),
  ]);
  return { ...range, visits, covered: points.length };
}

/**
 * Chỉ tiêu của phạm vi đang xem, cộng các tháng trong kỳ (K3, K4). Chọn một nhân viên: chỉ tiêu của người đó.
 * Chọn đơn vị: chỉ tiêu giao cho đơn vị, tháng chưa giao thì cộng chỉ tiêu nhân viên trong đơn vị. Không lọc:
 * cộng chỉ tiêu nhân viên trong phạm vi người xem.
 */
async function readTarget(
  scoped: ScopedDb,
  input: DashboardInput,
  unitIds: string[] | null,
  months: string[],
): Promise<DashboardResult['target']> {
  const members = await scoped.user.findMany({
    where: {
      isActive: true,
      roles: { some: { role: { permissions: { some: { code: 'sales.check-in.create' } } } } },
      ...(unitIds ? { orgUnitId: { in: unitIds } } : {}),
      ...(input.employeeCode ? { employeeCode: input.employeeCode } : {}),
    },
    select: { id: true },
  });
  const ids = members.map((member) => member.id);
  if (ids.length === 0) return null;
  const [userAssigned, unitAssigned, selfTargets] = await Promise.all([
    db.assignedSalesTarget.findMany({
      where: { kind: 'USER', userId: { in: ids }, month: { in: months } },
      select: {
        userId: true,
        month: true,
        visitCountTarget: true,
        dealerCoverageTarget: true,
        fieldDaysTarget: true,
      },
    }),
    input.orgUnitId && !input.employeeCode
      ? db.assignedSalesTarget.findMany({
          where: { kind: 'UNIT', orgUnitId: input.orgUnitId, month: { in: months } },
          select: {
            month: true,
            visitCountTarget: true,
            dealerCoverageTarget: true,
            fieldDaysTarget: true,
          },
        })
      : Promise.resolve([]),
    db.monthlySalesTarget.findMany({
      where: { userId: { in: ids }, month: { in: months }, approvedAt: { not: null } },
      select: {
        userId: true,
        month: true,
        approvedVisitCount: true,
        approvedDealerCoverage: true,
        approvedFieldDays: true,
      },
    }),
  ]);
  const key = (userId: string | null, month: string) => `${userId ?? ''}|${month}`;
  const assignedMap = new Map(userAssigned.map((row) => [key(row.userId, row.month), row]));
  const selfMap = new Map(
    selfTargets.map((row) => [
      key(row.userId, row.month),
      {
        visitCountTarget: row.approvedVisitCount ?? 0,
        dealerCoverageTarget: row.approvedDealerCoverage ?? 0,
        fieldDaysTarget: row.approvedFieldDays ?? 0,
      },
    ]),
  );
  const unitMap = new Map(unitAssigned.map((row) => [row.month, row]));

  let visitCountTarget = 0;
  let dealerCoverageTarget = 0;
  let fieldDaysTarget = 0;
  const sources = new Set<TargetSource>();
  for (const month of months) {
    const perUser = ids.map((id) =>
      effectiveUserTarget(
        assignedMap.get(key(id, month)) ?? null,
        selfMap.get(key(id, month)) ?? null,
      ),
    );
    const unit: TargetValues | null = unitMap.get(month) ?? null;
    const value =
      ids.length === 1 && input.employeeCode
        ? (perUser[0] ?? null)
        : effectiveUnitTarget(unit, perUser);
    if (!value) continue;
    visitCountTarget += value.visitCountTarget;
    dealerCoverageTarget += value.dealerCoverageTarget;
    fieldDaysTarget += value.fieldDaysTarget;
    sources.add(value.source);
  }
  if (sources.size === 0) return null;
  const source: TargetSource = sources.size === 1 ? ([...sources][0] ?? 'SUM') : 'SUM';
  return {
    visitCountTarget,
    dealerCoverageTarget,
    fieldDaysTarget,
    source,
    months,
  };
}

function shiftIso(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Phân rã số lượt theo từng loại cờ nghi vấn, chỉ gọi khi trong kỳ có ít nhất 1 lượt bị gắn cờ. */
async function readFlagBreakdown(
  scoped: ScopedDb,
  inPeriod: Prisma.CheckInWhereInput,
): Promise<{ flag: CheckInFlag; count: number }[]> {
  const rows = await Promise.all(
    checkInFlag.options.map(async (flag) => ({
      flag,
      count: await scoped.checkIn.count({ where: { ...inPeriod, flags: { has: flag } } }),
    })),
  );
  return rows.filter((row) => row.count > 0).sort((a, b) => b.count - a.count);
}
