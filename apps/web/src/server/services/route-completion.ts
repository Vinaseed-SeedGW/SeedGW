import 'server-only';
import type { RouteKind } from '@seedgw/contracts/route-plans';
import {
  carryOverRouteDays,
  routeCompletionOf,
  routePeriodDays,
  type RouteCompletion,
} from '@seedgw/contracts/route-plans';

type ApprovedPlan = {
  userId: string;
  kind: RouteKind;
  periodStart: string;
  approvedRevision: number | null;
  stops: ReadonlyArray<{ revision: number; day: string; dealerId: string }>;
};

/**
 * Hoàn thành tuyến đã duyệt theo từng nhân viên, cùng quy tắc với trang tuyến: điểm xếp từ `from` tới
 * `upTo`, đại lý chưa ghé dồn sang ngày sau trong kỳ nên ghé bù vẫn tính. `visited` có khoá
 * `userId|dealerId|ngày`.
 */
export function routeCompletionByUser(
  plans: readonly ApprovedPlan[],
  visited: ReadonlySet<string>,
  from: string,
  upTo: string,
): Map<string, RouteCompletion> {
  const result = new Map<string, RouteCompletion>();
  for (const plan of plans) {
    const own = plan.stops.filter((stop) => stop.revision === plan.approvedRevision);
    if (own.length === 0) continue;
    const days = carryOverRouteDays(
      routePeriodDays(plan.kind, plan.periodStart),
      (day) => own.filter((stop) => stop.day === day),
      (dealerId, day) => visited.has(`${plan.userId}|${dealerId}|${day}`),
    );
    const completion = routeCompletionOf(days, upTo, from);
    const total = result.get(plan.userId) ?? { planned: 0, visited: 0 };
    result.set(plan.userId, {
      planned: total.planned + completion.planned,
      visited: total.visited + completion.visited,
    });
  }
  return result;
}
