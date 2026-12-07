import { NextResponse } from 'next/server';
import type { MobileCustomersResult } from '@seedgw/contracts/customers';
import { assertMobileCan, mobileRoute, requireMobileUser } from '@/server/auth/mobile';

// A11 (07/12/2026): khách hàng đã gộp vào điểm check-in. App cũ còn gọi thì trả danh sách trống, nhân viên chọn
// điểm ở mục Điểm check-in gần.
export const GET = mobileRoute(async (request: Request) => {
  const user = await requireMobileUser(request);
  assertMobileCan(user, 'sales.check-in.create');
  const body: MobileCustomersResult = { items: [] };
  return NextResponse.json(body);
});
