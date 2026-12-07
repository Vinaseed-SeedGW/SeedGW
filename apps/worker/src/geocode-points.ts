import { db } from '@seedgw/db/client';

// A11 P4 (07/12/2026): lấy toạ độ ước lượng cho điểm check-in chưa có toạ độ, từ cột tỉnh, huyện, xã cũ và địa chỉ
// ghi tay, qua Vietmap bản v3 (hiểu địa giới cũ). Bản v4 đặt toạ độ giữa xã mới sau sáp nhập, lệch tới 9 km nên
// không dùng (kết quả thử P0 ở docs/KE_HOACH_DIEM_CHECK_IN.md).
// Mỗi điểm chỉ thử một lần (geocode_attempted_at), chạy lại không gọi trùng; không ghi đè toạ độ đã có.

const VIETMAP_BASE = 'https://maps.vietmap.vn/api';
// Vietmap chặn theo số lượt mỗi phút (HTTP 429): chạy thật 07/12 cách 120 ms bị chặn sau khoảng 200 lượt. Giãn ra
// để không ảnh hưởng việc lấy địa chỉ check-in dùng chung khoá.
const CALL_GAP_MS = 400;
const CALL_TIMEOUT_MS = 10_000;
const CALL_RETRIES = 3;
const RATE_LIMIT_WAIT_MS = 20_000;
const BATCH_SIZE = 50;

export type VietmapPlace = {
  lat: number;
  lng: number;
  ward: string;
  district: string;
  city: string;
  street: string;
  houseNumber: string;
};

export type PlaceLookup = (text: string) => Promise<VietmapPlace | null>;

/** Lỗi không nên thử tiếp trong lần chạy này: sai khoá, hết lượt, Vietmap lỗi liên tục. */
export class GeocodeStopError extends Error {}

/** Bỏ dấu, bỏ tiền tố xã, phường, huyện để so tên đơn vị hành chính. */
export function normalizeAreaName(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(
      /^(xa|phuong|thi tran|tt\.|x\.|p\.|huyen|h\.|quan|q\.|thi xa|tx\.|thanh pho|tp\.)\s*/,
      '',
    )
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const WARD_PREFIX = /^(Xã|Phường|Thị trấn)\s/i;
const WARD_IN_ADDRESS = /^(X\.|Xã|P\.|Phường|TT\.|Thị trấn)\s*/i;

type Area = { ward: string; district: string | null; province: string | null };

/** Xã, huyện, tỉnh cũ cần khớp: lấy từ cột địa giới cũ, không có thì tìm phần xã trong địa chỉ ghi tay. */
export function expectedArea(address: string, legacyAdminArea: string | null): Area | null {
  const legacy = (legacyAdminArea ?? '').split(',').map((part) => part.trim());
  if (legacy[0] && WARD_PREFIX.test(legacy[0])) {
    return { ward: legacy[0], district: legacy[1] || null, province: legacy[2] || null };
  }
  const ward = address
    .split(',')
    .map((part) => part.trim())
    .find((part) => WARD_IN_ADDRESS.test(part));
  return ward ? { ward, district: null, province: null } : null;
}

function sameArea(place: VietmapPlace, area: Area): boolean {
  if (normalizeAreaName(place.ward) !== normalizeAreaName(area.ward)) return false;
  if (!area.district || !place.district) return true;
  // Nhiều xã trùng tên ở các huyện khác nhau nên cần khớp thêm huyện; huyện cũ đã đổi tên, sáp nhập (Quận 9 vào
  // Thủ Đức) hoặc dữ liệu cũ ghi sai huyện thì nhận khi khớp tỉnh.
  if (normalizeAreaName(place.district) === normalizeAreaName(area.district)) return true;
  return (
    area.province !== null &&
    place.city !== '' &&
    normalizeAreaName(place.city) === normalizeAreaName(area.province)
  );
}

/**
 * Toạ độ ước lượng của một điểm. Tâm xã cũ khi tìm theo địa giới cũ khớp xã; địa chỉ ghi tay ra tới đường, số
 * nhà cùng xã thì lấy toạ độ đó vì gần điểm thật hơn. Không khớp xã thì trả null, để trống cho app tìm theo tên.
 */
export async function geocodePoint(
  point: { address: string; legacyAdminArea: string | null },
  lookup: PlaceLookup,
): Promise<{ lat: number; lng: number } | null> {
  const area = expectedArea(point.address, point.legacyAdminArea);
  if (!area) return null;
  const legacyText = point.legacyAdminArea?.trim() ?? '';
  const byLegacy = legacyText && WARD_PREFIX.test(legacyText) ? await lookup(legacyText) : null;
  const wardCenter = byLegacy && sameArea(byLegacy, area) ? byLegacy : null;
  const byAddress = point.address.trim() ? await lookup(point.address.trim()) : null;
  if (byAddress && sameArea(byAddress, area)) {
    const detailed = Boolean(byAddress.street || byAddress.houseNumber);
    if (detailed || !wardCenter) return { lat: byAddress.lat, lng: byAddress.lng };
  }
  return wardCenter ? { lat: wardCenter.lat, lng: wardCenter.lng } : null;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type SearchHit = { ref_id?: unknown };
type PlaceBody = {
  lat?: unknown;
  lng?: unknown;
  ward?: unknown;
  district?: unknown;
  city?: unknown;
  street?: unknown;
  hs_num?: unknown;
};

const text = (value: unknown) => (typeof value === 'string' ? value : '');

/** Gọi Vietmap v3: tìm rồi lấy toạ độ theo ref_id. Giãn cách mỗi lượt, 429 thì chờ, lỗi mạng thử lại. */
export function vietmapLookup(apiKey: string): PlaceLookup {
  const key = encodeURIComponent(apiKey);
  async function get(path: string): Promise<unknown> {
    let lastStatus = 0;
    for (let attempt = 0; attempt < CALL_RETRIES; attempt += 1) {
      await sleep(CALL_GAP_MS);
      try {
        const response = await fetch(`${VIETMAP_BASE}/${path}&apikey=${key}`, {
          signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
        });
        if (response.ok) return (await response.json()) as unknown;
        lastStatus = response.status;
        if (response.status === 401 || response.status === 403) {
          throw new GeocodeStopError(`Vietmap từ chối khoá (HTTP ${response.status})`);
        }
        if (response.status === 429) await sleep(RATE_LIMIT_WAIT_MS * (attempt + 1));
        else if (response.status < 500) return null;
      } catch (error) {
        if (error instanceof GeocodeStopError) throw error;
        await sleep(1_000 * (attempt + 1));
      }
    }
    throw new GeocodeStopError(
      `Vietmap không trả lời sau ${CALL_RETRIES} lần${lastStatus ? ` (HTTP ${lastStatus})` : ''}`,
    );
  }
  return async (query) => {
    const hits = await get(`search/v3?text=${encodeURIComponent(query)}`);
    const refId = Array.isArray(hits) ? (hits[0] as SearchHit | undefined)?.ref_id : undefined;
    if (typeof refId !== 'string' || !refId) return null;
    const place = (await get(`place/v3?refid=${encodeURIComponent(refId)}`)) as PlaceBody | null;
    if (!place || typeof place.lat !== 'number' || typeof place.lng !== 'number') return null;
    return {
      lat: place.lat,
      lng: place.lng,
      ward: text(place.ward),
      district: text(place.district),
      city: text(place.city),
      street: text(place.street),
      houseNumber: text(place.hs_num),
    };
  };
}

export type GeocodeRunResult = {
  checked: number;
  found: number;
  notFound: number;
  remaining: number;
  stoppedBy: string | null;
};

/**
 * Một lần chạy: lấy toạ độ cho các điểm đang hoạt động chưa có toạ độ và chưa thử, tới khi hết điểm hoặc hết
 * thời gian cho phép. Vietmap lỗi liên tục thì dừng, điểm đang dở chưa đánh dấu nên lần sau thử lại.
 */
export async function geocodePendingPoints(
  lookup: PlaceLookup,
  budgetMs: number,
  now: () => Date = () => new Date(),
): Promise<GeocodeRunResult> {
  const deadline = Date.now() + budgetMs;
  const pending = { status: 'ACTIVE' as const, lat: null, geocodeAttemptedAt: null };
  let checked = 0;
  let found = 0;
  let stoppedBy: string | null = null;
  outer: while (Date.now() < deadline) {
    const batch = await db.dealer.findMany({
      where: pending,
      orderBy: { id: 'asc' },
      take: BATCH_SIZE,
      select: { id: true, address: true, legacyAdminArea: true },
    });
    if (batch.length === 0) break;
    for (const point of batch) {
      if (Date.now() >= deadline) break outer;
      let result: { lat: number; lng: number } | null;
      try {
        result = await geocodePoint(point, lookup);
      } catch (error) {
        if (error instanceof GeocodeStopError) {
          stoppedBy = error.message;
          break outer;
        }
        throw error;
      }
      // Chỉ ghi khi điểm vẫn chưa có toạ độ, để không đè toạ độ vừa duyệt từ check-in.
      await db.dealer.updateMany({
        where: { id: point.id, lat: null },
        data: result
          ? { lat: result.lat, lng: result.lng, coordSource: 'GEOCODED', geocodeAttemptedAt: now() }
          : { geocodeAttemptedAt: now() },
      });
      checked += 1;
      if (result) found += 1;
    }
  }
  const remaining = await db.dealer.count({ where: pending });
  return { checked, found, notFound: checked - found, remaining, stoppedBy };
}
