import { z } from 'zod';
import { MAX_PAGE_SIZE, pageResult } from './common';
import { PROVINCES } from './provinces';
import { provinceFromSlug, provinceSlug } from './regions';

// Danh mục đại lý (A7), từ A11 (07/12/2026) là Điểm check-in. Mã đại lý là mã khách hàng trên FAST.

export const dealerLevel = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type DealerLevel = z.infer<typeof dealerLevel>;
export const DEALER_LEVELS = [1, 2, 3] as const satisfies readonly DealerLevel[];

export const DEALER_LEVEL_LABEL: Record<DealerLevel, string> = {
  1: 'Cấp 1',
  2: 'Cấp 2',
  3: 'Cấp 3',
};

export const dealerStatus = z.enum(['ACTIVE', 'INACTIVE']);
export type DealerStatus = z.infer<typeof dealerStatus>;

export const DEALER_STATUS_LABEL: Record<DealerStatus, string> = {
  ACTIVE: 'Đang hoạt động',
  INACTIVE: 'Ngừng hoạt động',
};

/** Mã hệ thống cũ dạng VR02.C2.0083418: tiền tố đơn vị, cấp đại lý, số thứ tự. */
export function parseLegacyDealerCode(
  code: string,
): { unitPrefix: string; level: DealerLevel } | null {
  const match = /^([^.\s]+)\.C([123])\.\d+$/i.exec(code.trim());
  if (!match?.[1] || !match[2]) return null;
  return { unitPrefix: match[1].toUpperCase(), level: Number(match[2]) as DealerLevel };
}

/** Đưa số điện thoại Việt Nam về dạng 0xxxxxxxxx. Số sai trả null để giữ bản gốc và gắn cờ cần sửa. */
export function normalizeVnPhone(raw: string): string | null {
  let digits = raw.replace(/[\s.\-()]/g, '');
  if (digits.startsWith('+84')) digits = `0${digits.slice(3)}`;
  else if (/^84\d{9}$/.test(digits)) digits = `0${digits.slice(2)}`;
  return /^0\d{9}$/.test(digits) ? digits : null;
}

/** Toạ độ gõ tay trên form, nhận cả dấu phẩy thập phân. Ô trống là chưa có toạ độ. */
export const coordinate = (limit: number, message: string) =>
  z
    .union([z.number(), z.string(), z.null()])
    .transform((value) =>
      value === null || value === '' ? null : Number(String(value).trim().replace(',', '.')),
    )
    .pipe(z.number(message).min(-limit, message).max(limit, message).nullable());

// ---------- A11 (07/12/2026): Điểm check-in ----------
// Đại lý, khách hàng gộp thành Điểm check-in, chỉ hiện tên, địa chỉ, toạ độ; không chia theo người, đơn vị phụ trách.
// Model vẫn là Dealer (bảng dealers). Số điện thoại, chủ, mã số thuế, cấp, người phụ trách giữ trong CSDL, không đọc ra.

/** Nguồn toạ độ: từ check-in đã duyệt, ước lượng từ địa chỉ (Vietmap), hoặc Quản trị nhập tay. */
export const dealerCoordSource = z.enum(['CHECK_IN', 'GEOCODED', 'MANUAL']);
export type DealerCoordSource = z.infer<typeof dealerCoordSource>;

export const DEALER_COORD_SOURCE_LABEL: Record<DealerCoordSource, string> = {
  CHECK_IN: 'Từ check-in',
  GEOCODED: 'Ước lượng từ địa chỉ',
  MANUAL: 'Nhập tay',
};

// ---------- Danh sách ----------

export const dealerSummary = z.object({
  id: z.uuid(),
  name: z.string(),
  status: dealerStatus,
  address: z.string(),
  provinceName: z.string().nullable(),
  hasLocation: z.boolean(),
  coordSource: dealerCoordSource.nullable(),
  lastVisitedAt: z.iso.datetime().nullable(),
});
export type DealerSummary = z.infer<typeof dealerSummary>;

// Lọc theo lần ghé: chưa ghé lần nào.
export const dealerVisitFilter = z.enum(['NEVER']);
export type DealerVisitFilter = z.infer<typeof dealerVisitFilter>;

/** Lọc theo toạ độ: chưa có, mới ước lượng từ địa chỉ, đã xác nhận (check-in hoặc nhập tay). */
export const dealerLocationFilter = z.enum(['NONE', 'GEOCODED', 'CONFIRMED']);
export type DealerLocationFilter = z.infer<typeof dealerLocationFilter>;

/** Mốc ngày cho từng cấp: đại lý đã ghé, lần gần nhất trước mốc này là quá mốc chưa ghé lại. */
export type VisitCutoffs = Record<DealerLevel, Date>;

export function visitCutoffs(
  days: { level1: number; level2: number; level3: number },
  now: Date = new Date(),
): VisitCutoffs {
  const before = (count: number) => new Date(now.getTime() - count * 86_400_000);
  return { 1: before(days.level1), 2: before(days.level2), 3: before(days.level3) };
}

export const dealerSort = z.enum(['name', '-name', '-lastVisitedAt', '-updatedAt']);
const DEFAULT_DEALER_SORT = 'name';

/** K7b: lọc tỉnh trên danh sách, gồm cả "chưa có tỉnh" để bổ sung tỉnh còn thiếu. */
export const DEALER_PROVINCE_NONE = 'NONE';
export const DEALER_PROVINCE_NONE_SLUG = 'chua-co';

export const listDealersInput = z.object({
  q: z.string().trim().max(100).optional(),
  status: dealerStatus.optional(),
  regionId: z.uuid().optional(),
  province: z.union([z.enum(PROVINCES), z.literal(DEALER_PROVINCE_NONE)]).optional(),
  location: dealerLocationFilter.optional(),
  visit: dealerVisitFilter.optional(),
  sort: dealerSort.default(DEFAULT_DEALER_SORT),
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().positive().max(MAX_PAGE_SIZE).default(20),
});
export type ListDealersInput = z.infer<typeof listDealersInput>;

export const dealerFilter = listDealersInput.omit({ sort: true, page: true, pageSize: true });
export type DealerFilter = z.infer<typeof dealerFilter>;

export const listDealersResult = pageResult(dealerSummary);
export type ListDealersResult = z.infer<typeof listDealersResult>;

const DEALER_PAGE_SIZE = 20;

const LOCATION_SLUG = {
  'chua-co': 'NONE',
  'uoc-luong': 'GEOCODED',
  'da-xac-nhan': 'CONFIRMED',
} as const;

export const dealersUrlParams = z
  .object({
    q: z.string().trim().max(100).optional().catch(undefined),
    'trang-thai': z.enum(['dang-hoat-dong', 'ngung-hoat-dong']).optional().catch(undefined),
    vung: z.uuid().optional().catch(undefined),
    tinh: z
      .string()
      .transform((value) =>
        value === DEALER_PROVINCE_NONE_SLUG
          ? DEALER_PROVINCE_NONE
          : (provinceFromSlug(value) ?? undefined),
      )
      .optional()
      .catch(undefined),
    'toa-do': z.enum(['chua-co', 'uoc-luong', 'da-xac-nhan']).optional().catch(undefined),
    'ghe-tham': z.enum(['chua-ghe']).optional().catch(undefined),
    'sap-xep': dealerSort.catch(DEFAULT_DEALER_SORT),
    trang: z.coerce.number().int().positive().max(1_000_000).catch(1),
  })
  .transform((url): ListDealersInput => ({
    q: url.q || undefined,
    status:
      url['trang-thai'] === 'dang-hoat-dong'
        ? 'ACTIVE'
        : url['trang-thai'] === 'ngung-hoat-dong'
          ? 'INACTIVE'
          : undefined,
    regionId: url.vung,
    province: url.tinh,
    location: url['toa-do'] ? LOCATION_SLUG[url['toa-do']] : undefined,
    visit: url['ghe-tham'] === 'chua-ghe' ? 'NEVER' : undefined,
    sort: url['sap-xep'],
    page: url.trang,
    pageSize: DEALER_PAGE_SIZE,
  }));

// ---------- Hồ sơ ----------

export const dealerDetail = dealerSummary.extend({
  wardName: z.string().nullable(),
  legacyAdminArea: z.string().nullable(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  locatedAt: z.iso.datetime().nullable(),
  // A7b: lần check-in gần nhất tại điểm, để mở bản đồ chọn toạ độ đúng chỗ khi điểm chưa có toạ độ.
  lastCheckInPoint: z.object({ lat: z.number(), lng: z.number() }).nullable(),
  // Điểm đã gộp vào điểm khác (A7b).
  mergedInto: z.object({ id: z.uuid(), name: z.string() }).nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type DealerDetail = z.infer<typeof dealerDetail>;

export const updateDealerInput = z
  .object({
    id: z.uuid(),
    name: z.string().trim().min(2, 'Nhập tên điểm, ít nhất 2 ký tự').max(200),
    status: dealerStatus,
    address: z.string().trim().min(1, 'Nhập địa chỉ').max(300),
    provinceName: z.enum(PROVINCES).nullable(),
    lat: coordinate(90, 'Vĩ độ từ -90 đến 90, ví dụ 21.0285'),
    lng: coordinate(180, 'Kinh độ từ -180 đến 180, ví dụ 105.8542'),
  })
  .refine((value) => (value.lat === null) === (value.lng === null), {
    path: ['lat'],
    message: 'Nhập đủ cả vĩ độ và kinh độ',
  });
export type UpdateDealerInput = z.infer<typeof updateDealerInput>;

// ---------- Nhập Excel (A11): tên, địa chỉ, tỉnh, toạ độ ----------

export const MAX_POINT_IMPORT_BYTES = 5 * 1024 * 1024;
export const MAX_POINT_IMPORT_ROWS = 5_000;

/** Cột của file mẫu, theo đúng thứ tự. */
export const POINT_IMPORT_HEADERS = [
  'Tên điểm',
  'Địa chỉ',
  'Tỉnh, thành phố',
  'Vĩ độ',
  'Kinh độ',
] as const;

export type PointImportPreviewRow = {
  rowNumber: number;
  name: string;
  address: string;
  provinceName: string | null;
  lat: number | null;
  lng: number | null;
  errors: string[];
  /** Đã có điểm cùng tên và địa chỉ (hoặc trùng dòng trước trong file): bỏ qua khi nhập. */
  duplicate: boolean;
};

export type PointImportPreview = {
  rows: PointImportPreviewRow[];
  newCount: number;
  duplicateCount: number;
  errorCount: number;
};

export type PointImportResult = { created: number; skipped: number };

// ---------- App: chọn điểm khi check-in ----------

/** A11: tìm theo tên cần ít nhất 3 ký tự, tối đa 10 kết quả, để không dò được cả danh sách. */
export const MOBILE_POINT_SEARCH_MIN = 3;
export const MOBILE_POINT_SEARCH_LIMIT = 10;

export const mobileDealersQuery = z.object({
  q: z.string().trim().max(100).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
});

export const mobileDealerOption = z.object({
  id: z.uuid(),
  name: z.string(),
  address: z.string(),
  // Toạ độ của điểm, app dùng để tính khoảng cách lúc check-in và hỏi lý do khi xa.
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  // Toạ độ ước lượng từ địa chỉ thì app không hỏi lý do khi xa (có thể lệch vài km).
  coordSource: dealerCoordSource.nullable(),
  distanceM: z.number().nullable(),
});
export type MobileDealerOption = z.infer<typeof mobileDealerOption>;

export const mobileDealersResult = z.object({
  items: z.array(mobileDealerOption),
  // Bán kính check-in hợp lệ trong Tham số, app hỏi lý do khi chụp xa điểm hơn mức này.
  radiusM: z.number().int().positive(),
});
export type MobileDealersResult = z.infer<typeof mobileDealersResult>;

export type DealerOption = { value: string; label: string };

/** Giá trị tham số tỉnh trên URL danh sách điểm. */
export function dealerProvinceParam(province: (typeof PROVINCES)[number] | 'NONE'): string {
  return province === DEALER_PROVINCE_NONE ? DEALER_PROVINCE_NONE_SLUG : provinceSlug(province);
}

/** Form sửa điểm: quyền sửa và bản đồ nền cho ô chọn toạ độ (A7b). */
export type DealerFormOptions = {
  canEdit: boolean;
  mapTiles: { url: string; attribution: string; maxZoom: number };
};
