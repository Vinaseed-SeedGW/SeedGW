import { NextResponse } from 'next/server';
import { mobileDealersQuery, type MobileDealersResult } from '@seedgw/contracts/dealers';
import { assertMobileCan, mobileError, mobileRoute, requireMobileUser } from '@/server/auth/mobile';
import { listMobileDealers } from '@/server/services/mobile-dealers';
import { allowPointLookup } from '@/server/services/point-lookup-limit';
import { readSystemSettings } from '@/server/services/settings';

// A11 (07/12/2026): điểm check-in gần vị trí gửi lên, hoặc tìm theo tên trong tỉnh đang đứng. Giới hạn số lần
// hỏi mỗi giờ để không dò được cả danh sách điểm.
export const GET = mobileRoute(async (request: Request) => {
  const user = await requireMobileUser(request);
  assertMobileCan(user, 'sales.check-in.create');
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = mobileDealersQuery.safeParse(params);
  if (!parsed.success) return mobileError('VALIDATION', 'Tham số tìm điểm không hợp lệ');
  if (!(await allowPointLookup(user.id))) {
    return mobileError('CONFLICT', 'Bạn đã tìm điểm quá nhiều lần, vui lòng thử lại sau ít phút');
  }
  const { values } = await readSystemSettings();
  const items = await listMobileDealers(parsed.data, values);
  const body: MobileDealersResult = { items, radiusM: values.checkInRadiusM };
  return NextResponse.json(body);
});
