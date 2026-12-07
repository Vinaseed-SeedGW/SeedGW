import 'server-only';
import type { Prisma } from '@prisma/client';
import {
  MOBILE_POINT_SEARCH_LIMIT,
  MOBILE_POINT_SEARCH_MIN,
  type MobileDealerOption,
} from '@seedgw/contracts/dealers';
import type { SystemSettings } from '@seedgw/contracts/settings';
import { escapeLikePattern, normalizeSearchText } from '@seedgw/contracts/text';
import { distanceMeters } from '@seedgw/contracts/track-distance';
import { db } from '@seedgw/db/client';

// A11 (07/12/2026): Điểm check-in không chia theo người, đơn vị. Nhân viên chỉ thấy điểm gần vị trí đang đứng,
// hoặc tìm theo tên (ít nhất 3 ký tự, tối đa 10 điểm) trong tỉnh của điểm gần nhất. Nơi gọi kiểm quyền, giới
// hạn số lần hỏi.

const METERS_PER_DEGREE = 111_320;
// Tìm tỉnh đang đứng theo điểm có toạ độ gần nhất trong khoảng này.
const PROVINCE_LOOKUP_M = 30_000;

const OPTION_SELECT = {
  id: true,
  name: true,
  address: true,
  lat: true,
  lng: true,
  coordSource: true,
  provinceName: true,
} as const satisfies Prisma.DealerSelect;

type OptionRow = Prisma.DealerGetPayload<{ select: typeof OPTION_SELECT }>;
type LatLng = { lat: number; lng: number };

export type NearbySettings = Pick<
  SystemSettings,
  'nearbyPointRadiusM' | 'nearbyPointGeocodedRadiusM' | 'nearbyPointMaxResults'
>;

function boxAround(here: LatLng, radiusM: number): Prisma.DealerWhereInput {
  const dLat = radiusM / METERS_PER_DEGREE;
  const dLng = radiusM / (METERS_PER_DEGREE * Math.max(Math.cos((here.lat * Math.PI) / 180), 0.01));
  return {
    lat: { gte: here.lat - dLat, lte: here.lat + dLat },
    lng: { gte: here.lng - dLng, lte: here.lng + dLng },
  };
}

function distanceTo(here: LatLng, row: { lat: number | null; lng: number | null }): number | null {
  return row.lat !== null && row.lng !== null
    ? Math.round(distanceMeters(here, { lat: row.lat, lng: row.lng }))
    : null;
}

function toOption(row: OptionRow, distanceM: number | null): MobileDealerOption {
  return {
    id: row.id,
    name: row.name,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    coordSource: row.coordSource,
    distanceM,
  };
}

/** Điểm trong bán kính; điểm có toạ độ ước lượng dùng bán kính rộng hơn vì có thể lệch vài km. */
async function nearbyRows(
  here: LatLng,
  settings: NearbySettings,
): Promise<{ row: OptionRow; distanceM: number }[]> {
  const outer = Math.max(settings.nearbyPointRadiusM, settings.nearbyPointGeocodedRadiusM);
  const rows = await db.dealer.findMany({
    where: { status: 'ACTIVE', mergedIntoId: null, ...boxAround(here, outer) },
    take: 500,
    select: OPTION_SELECT,
  });
  return rows
    .map((row) => ({ row, distanceM: distanceTo(here, row) ?? Number.MAX_SAFE_INTEGER }))
    .filter(
      ({ row, distanceM }) =>
        distanceM <=
        (row.coordSource === 'GEOCODED'
          ? settings.nearbyPointGeocodedRadiusM
          : settings.nearbyPointRadiusM),
    )
    .sort((a, b) => a.distanceM - b.distanceM);
}

/** Tỉnh đang đứng: tỉnh của điểm có toạ độ gần nhất trong 30 km. */
async function provinceAt(here: LatLng): Promise<string | null> {
  const rows = await db.dealer.findMany({
    where: {
      mergedIntoId: null,
      provinceName: { not: null },
      ...boxAround(here, PROVINCE_LOOKUP_M),
    },
    take: 300,
    select: { provinceName: true, lat: true, lng: true },
  });
  let best: { province: string; distanceM: number } | null = null;
  for (const row of rows) {
    const distanceM = distanceTo(here, row);
    if (row.provinceName && distanceM !== null && (!best || distanceM < best.distanceM)) {
      best = { province: row.provinceName, distanceM };
    }
  }
  return best?.province ?? null;
}

/**
 * Điểm để chọn khi check-in. Không gửi vị trí thì không trả điểm nào. Có từ khoá thì tìm theo tên, địa chỉ
 * trong tỉnh đang đứng (kể cả điểm chưa có toạ độ); không có thì trả các điểm gần, gần nhất lên đầu.
 */
export async function listMobileDealers(
  query: { q?: string; lat?: number; lng?: number },
  settings: NearbySettings,
): Promise<MobileDealerOption[]> {
  if (query.lat === undefined || query.lng === undefined) return [];
  const here = { lat: query.lat, lng: query.lng };
  const search = query.q ? normalizeSearchText(query.q) : '';

  if (search) {
    if (search.length < MOBILE_POINT_SEARCH_MIN) return [];
    const province = await provinceAt(here);
    if (!province) return [];
    const rows = await db.dealer.findMany({
      where: {
        status: 'ACTIVE',
        mergedIntoId: null,
        provinceName: province,
        searchText: { contains: escapeLikePattern(search) },
      },
      take: 50,
      select: OPTION_SELECT,
    });
    return rows
      .map((row) => ({ row, distanceM: distanceTo(here, row) }))
      .sort(
        (a, b) =>
          (a.distanceM ?? Number.MAX_SAFE_INTEGER) - (b.distanceM ?? Number.MAX_SAFE_INTEGER) ||
          a.row.name.localeCompare(b.row.name, 'vi'),
      )
      .slice(0, MOBILE_POINT_SEARCH_LIMIT)
      .map(({ row, distanceM }) => toOption(row, distanceM));
  }

  const nearby = await nearbyRows(here, settings);
  return nearby
    .slice(0, settings.nearbyPointMaxResults)
    .map(({ row, distanceM }) => toOption(row, distanceM));
}

const CHECK_IN_DEALER_SELECT = {
  id: true,
  address: true,
  lat: true,
  lng: true,
  coordSource: true,
} as const satisfies Prisma.DealerSelect;

export type CheckInDealer = Prisma.DealerGetPayload<{ select: typeof CHECK_IN_DEALER_SELECT }>;

// Gõ tay tên điểm thì chỉ tự gắn với điểm cách vị trí chụp trong khoảng này, hoặc điểm chưa có toạ độ.
const NAME_MATCH_RADIUS_M = 30_000;

/**
 * Điểm của lượt check-in. Không chọn từ danh sách (mất mạng lúc tìm) mà gõ đúng tên một điểm gần đó thì tự
 * gắn; trùng tên nhiều điểm thì không đoán. Không tìm được thì bỏ, không chặn check-in.
 */
export async function resolveCheckInDealer(input: {
  dealerId: string | null;
  placeKind: string;
  placeName: string;
  lat: number;
  lng: number;
}): Promise<CheckInDealer | null> {
  if (input.placeKind !== 'DEALER') return null;
  if (input.dealerId) {
    return db.dealer.findUnique({ where: { id: input.dealerId }, select: CHECK_IN_DEALER_SELECT });
  }
  const name = normalizeSearchText(input.placeName);
  if (name.length < MOBILE_POINT_SEARCH_MIN) return null;
  const candidates = await db.dealer.findMany({
    where: {
      status: 'ACTIVE',
      mergedIntoId: null,
      searchText: { contains: escapeLikePattern(name) },
      OR: [{ lat: null }, boxAround(input, NAME_MATCH_RADIUS_M)],
    },
    take: 10,
    select: { ...CHECK_IN_DEALER_SELECT, name: true },
  });
  const exact = candidates.filter((dealer) => normalizeSearchText(dealer.name) === name);
  const [only] = exact;
  if (exact.length !== 1 || !only) return null;
  return {
    id: only.id,
    address: only.address,
    lat: only.lat,
    lng: only.lng,
    coordSource: only.coordSource,
  };
}
