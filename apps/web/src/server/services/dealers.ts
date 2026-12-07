import 'server-only';
import type { Prisma } from '@prisma/client';
import { auditChanges, type AuditChanges } from '@seedgw/contracts/audit';
import {
  DEALER_STATUS_LABEL,
  type DealerFilter,
  type UpdateDealerInput,
  type VisitCutoffs,
  visitCutoffs,
} from '@seedgw/contracts/dealers';
import { escapeLikePattern, normalizeSearchText } from '@seedgw/contracts/text';
import { db } from '@seedgw/db/client';
import { DomainError } from './domain-error';
import { listProvinceRegions } from './regions';
import { readSystemSettings } from './settings';

// A11 (07/12/2026): Điểm check-in (model Dealer) không chia theo người, đơn vị phụ trách; danh sách chỉ mở cho
// quyền admin.dealer.read nên đọc bằng db, nơi gọi tự kiểm quyền.

/** Mốc quá hạn chưa ghé lại theo cấp đại lý, đọc từ Tham số (K0). */
export async function loadVisitCutoffs(now = new Date()): Promise<VisitCutoffs> {
  const { values } = await readSystemSettings();
  return visitCutoffs(
    {
      level1: values.dealerUnvisitedDaysLevel1,
      level2: values.dealerUnvisitedDaysLevel2,
      level3: values.dealerUnvisitedDaysLevel3,
    },
    now,
  );
}

function locationWhere(location: DealerFilter['location']): Prisma.DealerWhereInput {
  if (location === 'NONE') return { lat: null };
  if (location === 'GEOCODED') return { lat: { not: null }, coordSource: 'GEOCODED' };
  if (location === 'CONFIRMED') {
    return { lat: { not: null }, coordSource: { in: ['CHECK_IN', 'MANUAL'] } };
  }
  return {};
}

export function dealerWhere(filter: DealerFilter): Prisma.DealerWhereInput {
  const search = filter.q ? normalizeSearchText(filter.q) : '';
  return {
    ...(filter.visit === 'NEVER' ? { lastVisitedAt: null } : {}),
    ...(search ? { searchText: { contains: escapeLikePattern(search) } } : {}),
    ...(filter.status ? { status: filter.status } : {}),
    ...locationWhere(filter.location),
  };
}

/** K7b: lọc vùng, tỉnh (cần đọc danh mục nên tách khỏi dealerWhere). */
async function dealerAreaWhere(filter: DealerFilter): Promise<Prisma.DealerWhereInput[]> {
  const parts: Prisma.DealerWhereInput[] = [];
  if (filter.province === 'NONE') parts.push({ provinceName: null });
  else if (filter.province) parts.push({ provinceName: filter.province });
  if (filter.regionId) {
    const provinces = (await listProvinceRegions())
      .filter((row) => row.regionId === filter.regionId)
      .map((row) => row.name);
    parts.push({ provinceName: { in: provinces } });
  }
  return parts;
}

/** Điều kiện đầy đủ của bộ lọc danh sách điểm, dùng cho danh sách và xuất Excel. */
export async function buildDealerWhere(filter: DealerFilter): Promise<Prisma.DealerWhereInput> {
  const base = dealerWhere(filter);
  const area = await dealerAreaWhere(filter);
  return area.length > 0 ? { AND: [base, ...area] } : base;
}

type UpdateOutcome = { id: string; label: string; changes: AuditChanges };

const locationText = (lat: number | null, lng: number | null) =>
  lat === null || lng === null ? null : `${lat.toFixed(6)}, ${lng.toFixed(6)}`;

/** Quản trị sửa tên, địa chỉ, tỉnh, toạ độ, trạng thái. Toạ độ gõ hoặc chọn trên bản đồ ghi nguồn Nhập tay. */
export async function updateDealer(input: UpdateDealerInput): Promise<UpdateOutcome> {
  const current = await db.dealer.findUnique({
    where: { id: input.id },
    select: {
      name: true,
      status: true,
      address: true,
      provinceName: true,
      lat: true,
      lng: true,
    },
  });
  if (!current) throw new DomainError('NOT_FOUND', 'Không tìm thấy điểm check-in');

  const changes = auditChanges(
    {
      name: current.name,
      status: DEALER_STATUS_LABEL[current.status],
      address: current.address,
      province: current.provinceName,
      location: locationText(current.lat, current.lng),
    },
    {
      name: input.name,
      status: DEALER_STATUS_LABEL[input.status],
      address: input.address,
      province: input.provinceName,
      location: locationText(input.lat, input.lng),
    },
  );

  if (Object.keys(changes).length > 0) {
    const locationChanged = input.lat !== current.lat || input.lng !== current.lng;
    await db.dealer.update({
      where: { id: input.id },
      data: {
        name: input.name,
        status: input.status,
        address: input.address,
        provinceName: input.provinceName,
        ...(locationChanged
          ? {
              lat: input.lat,
              lng: input.lng,
              locatedAt: input.lat === null ? null : new Date(),
              coordSource: input.lat === null ? null : 'MANUAL',
            }
          : {}),
      },
    });
  }
  return { id: input.id, label: input.name, changes };
}
