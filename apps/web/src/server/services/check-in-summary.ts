import 'server-only';
import { Prisma } from '@prisma/client';
import type { ScopeContext } from '@seedgw/contracts/access';
import {
  heatmapGrid,
  MAP_GRID_DEGREES,
  MAP_MAX_CELLS,
  previousSummaryRange,
  RECENT_MINUTES,
  SUMMARY_NOT_CHECKED_IN_SIZE,
  SUMMARY_RANKING_SIZE,
  summarySeries,
  type CheckInSummary,
  type CheckInSummaryInput,
  type SummaryFigures,
  type SummaryRankingRow,
} from '@seedgw/contracts/check-in-summary';
import { checkInFlag, type CheckInFlag } from '@seedgw/contracts/check-ins';
import { vietnamDayStart, vietnamNextDayStart, vietnamToday } from '@seedgw/contracts/format';
import { db } from '@seedgw/db/client';
import { getOrgUnitTreeIds } from '@seedgw/db/org-units';
import { utcTimestamp } from '@seedgw/db/sql-time';
import { getScopeContext, getScopedDb } from '@/server/auth/scoped-db';

// Nhân viên đi thị trường là tài khoản vai trò Nhân viên, như dashboard cũ (K0).
const FIELD_STAFF_ROLE = 'staff';
// Km chính là km theo đường đi; lượt máy chủ chưa tính thì lấy km theo GPS (V1b).
const KM = Prisma.sql`coalesce(c."road_distance_km", c."gps_distance_km", 0)`;
const LOCAL_TIME = Prisma.sql`(c."captured_at" + interval '7 hours')`;

/**
 * Điều kiện phạm vi dữ liệu cho bảng check_ins (bí danh c), cùng quy tắc với scopeWhere của client Prisma:
 * truy vấn SQL gộp không đi qua client có phạm vi nên phải tự áp ở đây.
 */
function checkInScopeSql(context: ScopeContext): Prisma.Sql {
  const own = Prisma.sql`c."user_id" = ${context.userId}::uuid`;
  switch (context.dataScope) {
    case 'ALL':
      return Prisma.sql`TRUE`;
    case 'ORG_UNIT':
      return context.orgUnitId ? Prisma.sql`c."org_unit_id" = ${context.orgUnitId}::uuid` : own;
    case 'ORG_UNIT_TREE':
      return context.orgUnitTreeIds.length > 0
        ? Prisma.sql`c."org_unit_id" = ANY(${[...context.orgUnitTreeIds]}::uuid[])`
        : own;
    case 'TEAM':
      return context.teamUserIds.length > 0
        ? Prisma.sql`c."user_id" = ANY(${[...context.teamUserIds]}::uuid[])`
        : own;
    case 'OWN':
      return own;
  }
}

type Filter = { where: Prisma.Sql; staffWhere: Prisma.UserWhereInput };

/** Phạm vi người xem cộng bộ lọc đơn vị (gồm đơn vị con) và nhân viên trên URL. */
async function buildFilter(input: CheckInSummaryInput): Promise<Filter> {
  const [context, scoped, unitIds] = await Promise.all([
    getScopeContext(),
    getScopedDb(),
    input.orgUnitId ? getOrgUnitTreeIds(input.orgUnitId) : Promise.resolve(null),
  ]);
  const parts = [checkInScopeSql(context)];
  if (unitIds) parts.push(Prisma.sql`c."org_unit_id" = ANY(${unitIds}::uuid[])`);
  if (input.employeeCode) {
    const employee = await scoped.user.findFirst({
      where: { employeeCode: input.employeeCode },
      select: { id: true },
    });
    parts.push(employee ? Prisma.sql`c."user_id" = ${employee.id}::uuid` : Prisma.sql`FALSE`);
  }
  return {
    where: Prisma.join(parts, ' AND '),
    staffWhere: {
      isActive: true,
      roles: { some: { role: { code: FIELD_STAFF_ROLE } } },
      ...(unitIds ? { orgUnitId: { in: unitIds } } : {}),
      ...(input.employeeCode ? { employeeCode: input.employeeCode } : {}),
    },
  };
}

type PerUser = { userId: string; visits: number; days: number; km: number; flagged: number };

function perUser(where: Prisma.Sql, from: Date, to: Date): Promise<PerUser[]> {
  return db.$queryRaw<PerUser[]>`
    SELECT c."user_id"::text AS "userId", count(*)::int AS "visits",
      count(DISTINCT ${LOCAL_TIME}::date)::int AS "days",
      coalesce(sum(${KM}), 0)::float8 AS "km",
      (count(*) FILTER (WHERE cardinality(c."flags") > 0))::int AS "flagged"
    FROM "check_ins" c
    WHERE ${where} AND c."captured_at" >= ${utcTimestamp(from)} AND c."captured_at" < ${utcTimestamp(to)}
    GROUP BY 1`;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function figures(rows: readonly PerUser[], staffIds: ReadonlySet<string>): SummaryFigures {
  let visits = 0;
  let km = 0;
  let flagged = 0;
  let activeStaff = 0;
  for (const row of rows) {
    visits += row.visits;
    km += row.km;
    flagged += row.flagged;
    if (staffIds.has(row.userId)) activeStaff += 1;
  }
  return { visits, activeStaff, km: round1(km), flagged };
}

async function toRanking(rows: readonly PerUser[]): Promise<SummaryRankingRow[]> {
  // Lượt check-in đã qua phạm vi; tên người đọc thẳng vì người chuyển đơn vị vẫn phải hiện tên.
  const people = await db.user.findMany({
    where: { id: { in: rows.map((row) => row.userId) } },
    select: { id: true, employeeCode: true, fullName: true, orgUnit: { select: { name: true } } },
  });
  const byId = new Map(people.map((person) => [person.id, person]));
  return rows
    .flatMap((row) => {
      const person = byId.get(row.userId);
      if (!person) return [];
      return [
        {
          code: person.employeeCode,
          name: person.fullName,
          orgUnitName: person.orgUnit?.name ?? null,
          visits: row.visits,
          days: row.days,
          km: round1(row.km),
          flagged: row.flagged,
        },
      ];
    })
    .sort((a, b) => b.visits - a.visits || b.km - a.km || a.code.localeCompare(b.code));
}

/** Toàn bộ bảng xếp hạng của kỳ, cho nút Xuất Excel. */
export async function readSummaryRanking(input: CheckInSummaryInput): Promise<SummaryRankingRow[]> {
  const filter = await buildFilter(input);
  return toRanking(
    await perUser(filter.where, vietnamDayStart(input.from), vietnamNextDayStart(input.to)),
  );
}

/**
 * Số liệu tab Tổng hợp (A12). Các truy vấn gộp chạy song song, mỗi truy vấn áp phạm vi dữ liệu của người xem
 * (checkInScopeSql) và bộ lọc trên URL.
 */
export async function readCheckInSummary(
  input: CheckInSummaryInput,
  now = new Date(),
): Promise<CheckInSummary> {
  const filter = await buildFilter(input);
  const { where } = filter;
  const today = vietnamToday(now);
  const from = vietnamDayStart(input.from);
  const to = vietnamNextDayStart(input.to);
  const previousRange = previousSummaryRange(input.from, input.to);
  const recentSince = new Date(now.getTime() - RECENT_MINUTES * 60_000);
  const scoped = await getScopedDb();

  const [staff, current, previous, todayUsers, dailyRows, heatRows, flagRows, cells] =
    await Promise.all([
      scoped.user.findMany({
        where: filter.staffWhere,
        orderBy: { employeeCode: 'asc' },
        select: {
          id: true,
          employeeCode: true,
          fullName: true,
          orgUnit: { select: { name: true } },
        },
      }),
      perUser(where, from, to),
      perUser(where, vietnamDayStart(previousRange.from), from),
      db.$queryRaw<{ userId: string }[]>`
        SELECT DISTINCT c."user_id"::text AS "userId" FROM "check_ins" c
        WHERE ${where} AND c."captured_at" >= ${utcTimestamp(vietnamDayStart(today))}
          AND c."captured_at" < ${utcTimestamp(vietnamNextDayStart(today))}`,
      db.$queryRaw<{ day: string; dealer: number; other: number; km: number }[]>`
        SELECT to_char(${LOCAL_TIME}::date, 'YYYY-MM-DD') AS "day",
          (count(*) FILTER (WHERE c."place_kind"::text <> 'OTHER'))::int AS "dealer",
          (count(*) FILTER (WHERE c."place_kind"::text = 'OTHER'))::int AS "other",
          coalesce(sum(${KM}), 0)::float8 AS "km"
        FROM "check_ins" c
        WHERE ${where} AND c."captured_at" >= ${utcTimestamp(from)} AND c."captured_at" < ${utcTimestamp(to)}
        GROUP BY 1`,
      db.$queryRaw<{ weekday: number; hour: number; visits: number }[]>`
        SELECT extract(isodow FROM ${LOCAL_TIME})::int AS "weekday",
          extract(hour FROM ${LOCAL_TIME})::int AS "hour", count(*)::int AS "visits"
        FROM "check_ins" c
        WHERE ${where} AND c."captured_at" >= ${utcTimestamp(from)} AND c."captured_at" < ${utcTimestamp(to)}
        GROUP BY 1, 2`,
      db.$queryRaw<{ flag: string; count: number }[]>`
        SELECT f AS "flag", count(*)::int AS "count"
        FROM "check_ins" c CROSS JOIN LATERAL unnest(c."flags") AS f
        WHERE ${where} AND c."captured_at" >= ${utcTimestamp(from)} AND c."captured_at" < ${utcTimestamp(to)}
        GROUP BY 1 ORDER BY 2 DESC`,
      db.$queryRaw<{ lat: number; lng: number; visits: number; recent: boolean }[]>`
        SELECT avg(c."lat")::float8 AS "lat", avg(c."lng")::float8 AS "lng",
          count(*)::int AS "visits", (max(c."captured_at") >= ${utcTimestamp(recentSince)}) AS "recent"
        FROM "check_ins" c
        WHERE ${where} AND c."captured_at" >= ${utcTimestamp(from)} AND c."captured_at" < ${utcTimestamp(to)}
        GROUP BY floor(c."lat" / ${MAP_GRID_DEGREES}), floor(c."lng" / ${MAP_GRID_DEGREES})
        ORDER BY 3 DESC
        LIMIT ${MAP_MAX_CELLS + 1}`,
    ]);

  const staffIds = new Set(staff.map((person) => person.id));
  const activeIds = new Set(current.map((row) => row.userId));
  const checkedInToday = new Set(todayUsers.map((row) => row.userId));
  const notCheckedIn = staff.filter((person) => !checkedInToday.has(person.id));

  const unitTotals = new Map<string, { active: number; total: number }>();
  for (const person of staff) {
    const name = person.orgUnit?.name ?? 'Chưa có đơn vị';
    const entry = unitTotals.get(name) ?? { active: 0, total: 0 };
    entry.total += 1;
    if (activeIds.has(person.id)) entry.active += 1;
    unitTotals.set(name, entry);
  }
  const units =
    unitTotals.size > 1
      ? [...unitTotals]
          .map(([unitName, entry]) => ({ unitName, ...entry }))
          .sort(
            (a, b) =>
              b.active / b.total - a.active / a.total || a.unitName.localeCompare(b.unitName, 'vi'),
          )
      : null;

  const flags = flagRows.flatMap((row) => {
    const parsed = checkInFlag.safeParse(row.flag);
    return parsed.success ? [{ flag: parsed.data as CheckInFlag, count: row.count }] : [];
  });
  const ranking = await toRanking(current);

  return {
    updatedAt: now.toISOString(),
    live: input.to === today,
    current: figures(current, staffIds),
    previous: { ...figures(previous, staffIds), ...previousRange },
    staffTotal: staff.length,
    today: {
      checkedIn: staff.length - notCheckedIn.length,
      staffTotal: staff.length,
      notCheckedIn: notCheckedIn.slice(0, SUMMARY_NOT_CHECKED_IN_SIZE).map((person) => ({
        code: person.employeeCode,
        name: person.fullName,
        orgUnitName: person.orgUnit?.name ?? null,
      })),
      notCheckedInTotal: notCheckedIn.length,
    },
    daily: summarySeries(
      input.from,
      input.to,
      dailyRows.map((row) => ({ ...row, km: round1(row.km) })),
    ),
    units,
    heatmap: heatmapGrid(heatRows),
    flags,
    map: { points: cells.slice(0, MAP_MAX_CELLS), truncated: cells.length > MAP_MAX_CELLS },
    ranking: ranking.slice(0, SUMMARY_RANKING_SIZE),
    rankingTotal: ranking.length,
  };
}
