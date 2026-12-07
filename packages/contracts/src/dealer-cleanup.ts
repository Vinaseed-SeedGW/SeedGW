import { z } from 'zod';
import { pageResult } from './common';
import { dealerCoordSource } from './dealers';

// ---------- Điểm trùng (A7b, A11 07/12/2026) ----------
// A11: điểm check-in chỉ còn tên, địa chỉ, toạ độ nên trùng theo cùng tên và địa chỉ, hoặc hai điểm có toạ độ đã
// xác nhận (từ check-in, nhập tay) cách nhau dưới 100 m. Toạ độ ước lượng từ địa chỉ thường là tâm xã nên không
// dùng để so gần nhau.

export const duplicateKind = z.enum(['NAME_ADDRESS', 'NEARBY']);
export type DuplicateKind = z.infer<typeof duplicateKind>;

/** Hai điểm có toạ độ đã xác nhận cách nhau dưới mức này thì nghi trùng. */
export const NEARBY_DUPLICATE_M = 100;

export const DUPLICATE_TABS = ['cung-ten-dia-chi', 'gan-nhau'] as const;
export type DuplicateTab = (typeof DUPLICATE_TABS)[number];

export const DUPLICATE_TAB_LABEL: Record<DuplicateTab, string> = {
  'cung-ten-dia-chi': 'Cùng tên và địa chỉ',
  'gan-nhau': 'Cách nhau dưới 100 m',
};

export const DUPLICATE_TAB_KIND: Record<DuplicateTab, DuplicateKind> = {
  'cung-ten-dia-chi': 'NAME_ADDRESS',
  'gan-nhau': 'NEARBY',
};

export const DUPLICATE_PAGE_SIZE = 20;

export const duplicatesUrlParams = z
  .object({
    tab: z.enum(DUPLICATE_TABS).catch('cung-ten-dia-chi'),
    q: z.string().trim().max(100).optional().catch(undefined),
    trang: z.coerce.number().int().positive().max(1_000_000).catch(1),
  })
  .transform((url) => ({
    tab: url.tab,
    q: url.q || undefined,
    page: url.trang,
    pageSize: DUPLICATE_PAGE_SIZE,
  }));
export type ListDuplicatesInput = z.infer<typeof duplicatesUrlParams>;

export const duplicateMember = z.object({
  id: z.uuid(),
  // Mã FAST chỉ dùng để chặn gộp hai điểm cùng có mã (FAST là nguồn gốc), không hiện ra giao diện.
  hasFastCode: z.boolean(),
  name: z.string(),
  address: z.string(),
  provinceName: z.string().nullable(),
  checkInCount: z.number().int().nonnegative(),
  hasLocation: z.boolean(),
  coordSource: dealerCoordSource.nullable(),
});
export type DuplicateMember = z.infer<typeof duplicateMember>;

export const duplicateGroup = z.object({
  kind: duplicateKind,
  // Khoá nhóm để đánh dấu Không phải trùng: mã băm tên, địa chỉ hoặc mã điểm đầu tiên của cụm gần nhau.
  value: z.string(),
  members: z.array(duplicateMember),
});
export type DuplicateGroup = z.infer<typeof duplicateGroup>;

export const listDuplicatesResult = pageResult(duplicateGroup).extend({
  counts: z.record(z.enum(DUPLICATE_TABS), z.number().int().nonnegative()),
});
export type ListDuplicatesResult = z.infer<typeof listDuplicatesResult>;

export const mergeDealersInput = z
  .object({
    keptId: z.uuid(),
    mergedIds: z.array(z.uuid()).min(1, 'Chọn ít nhất một điểm để gộp').max(60),
  })
  .refine((input) => !input.mergedIds.includes(input.keptId), {
    path: ['mergedIds'],
    message: 'Điểm giữ lại không gộp vào chính nó',
  });
export type MergeDealersInput = z.infer<typeof mergeDealersInput>;

export const dismissDuplicateInput = z.object({
  kind: duplicateKind,
  value: z.string().trim().min(1).max(64),
});
export type DismissDuplicateInput = z.infer<typeof dismissDuplicateInput>;

type MergeCandidate = { hasFastCode: boolean };

/**
 * FAST là nguồn gốc danh mục (duyệt 18/11/2026): không gộp hai điểm cùng có mã FAST, và có mã FAST thì bản giữ
 * lại phải là bản có mã. Trả câu báo lỗi hoặc null khi được gộp.
 */
export function mergeBlockReason(
  kept: MergeCandidate,
  merged: readonly MergeCandidate[],
): string | null {
  const withCode = [kept, ...merged].filter((dealer) => dealer.hasFastCode);
  if (withCode.length > 1) {
    return 'Có từ hai điểm cùng có mã FAST. Cần gộp trên FAST trước, rồi đồng bộ về SeedGW';
  }
  if (withCode.length === 1 && !kept.hasFastCode) {
    return 'Chọn điểm có mã FAST làm bản giữ lại';
  }
  return null;
}

export type FillableDealer = {
  phone: string | null;
  ownerName: string | null;
  ownerPhone: string | null;
  taxCode: string | null;
  provinceName: string | null;
  lat: number | null;
  lng: number | null;
};

// Số điện thoại, chủ, mã số thuế vẫn lấy từ bản gộp để không mất dữ liệu cũ trong CSDL, nhưng không hiện ra.
export const FILL_FIELD_LABEL: Record<keyof FillableDealer, string> = {
  phone: 'Dữ liệu cũ',
  ownerName: 'Dữ liệu cũ',
  ownerPhone: 'Dữ liệu cũ',
  taxCode: 'Dữ liệu cũ',
  provinceName: 'Tỉnh, thành phố',
  lat: 'Toạ độ',
  lng: 'Toạ độ',
};

/** Ô bản giữ lại còn trống thì lấy từ bản gộp đầu tiên có giá trị; toạ độ lấy cả cặp. */
export function fillFromMerged(
  kept: FillableDealer,
  merged: readonly FillableDealer[],
): Partial<FillableDealer> {
  const fill: Partial<FillableDealer> = {};
  for (const key of ['phone', 'ownerName', 'ownerPhone', 'taxCode', 'provinceName'] as const) {
    if (kept[key]) continue;
    const source = merged.find((dealer) => dealer[key]);
    if (source?.[key]) fill[key] = source[key];
  }
  if (kept.lat === null || kept.lng === null) {
    const source = merged.find((dealer) => dealer.lat !== null && dealer.lng !== null);
    if (source) {
      fill.lat = source.lat;
      fill.lng = source.lng;
    }
  }
  return fill;
}
