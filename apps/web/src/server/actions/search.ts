'use server';

import type { ActionResult } from '@seedgw/contracts/common';
import {
  globalSearchInput,
  SEARCH_LIMIT_PER_GROUP,
  SEARCH_MIN_LENGTH,
  type SearchHit,
} from '@seedgw/contracts/search';
import { escapeLikePattern, normalizeSearchText } from '@seedgw/contracts/text';
import { toActionError, validationError } from '@/server/auth/action-error';
import { can } from '@/server/auth/can';
import { requireUser } from '@/server/auth/current-user';
import { getScopedDb } from '@/server/auth/scoped-db';

const SUPPORT_CODE = /^HT-\d{4}-\d{1,5}$/i;

const DEALER_HIT_SELECT = {
  id: true,
  name: true,
  code: true,
  legacyCode: true,
  provinceName: true,
} as const;
const CUSTOMER_HIT_SELECT = { id: true, name: true, code: true, provinceName: true } as const;
const USER_HIT_SELECT = {
  id: true,
  employeeCode: true,
  fullName: true,
  orgUnit: { select: { name: true } },
} as const;

/**
 * 30/11/2026: lấy trước kết quả khớp đúng chữ gõ (giữ dấu), rồi mới bù bằng kết quả khớp khi bỏ dấu. Chỉ tìm bỏ dấu
 * thì "THỬ" khớp cả "Thương", "Thu" và kết quả đúng bị đẩy khỏi 5 dòng đầu khi có hàng chục nghìn đại lý.
 */
async function findRanked<T extends { id: string }>(
  exact: (take: number) => Promise<T[]>,
  loose: (take: number, excludeIds: string[]) => Promise<T[]>,
): Promise<T[]> {
  const first = await exact(SEARCH_LIMIT_PER_GROUP);
  if (first.length >= SEARCH_LIMIT_PER_GROUP) return first;
  const rest = await loose(
    SEARCH_LIMIT_PER_GROUP - first.length,
    first.map((row) => row.id),
  );
  return [...first, ...rest];
}

/** D3: tìm đại lý, khách hàng, tài khoản, mã yêu cầu hỗ trợ trong phạm vi của người tìm. */
export async function globalSearchAction(raw: unknown): Promise<ActionResult<SearchHit[]>> {
  try {
    const user = await requireUser();
    const parsed = globalSearchInput.safeParse(raw);
    if (!parsed.success) return validationError(parsed.error);
    const search = normalizeSearchText(parsed.data);
    if (search.length < SEARCH_MIN_LENGTH) return { ok: true, data: [] };
    const contains = { contains: escapeLikePattern(search) };
    const typed = { contains: escapeLikePattern(parsed.data.trim()), mode: 'insensitive' as const };
    const scoped = await getScopedDb();

    const dealerBase = can(user, 'sales.dealer.read')
      ? '/kinh-doanh/dai-ly'
      : can(user, 'admin.dealer.read')
        ? '/quan-tri/dai-ly'
        : null;
    const supportCode = SUPPORT_CODE.test(parsed.data) ? parsed.data.toUpperCase() : null;

    const [dealers, customers, users, supports] = await Promise.all([
      dealerBase
        ? findRanked(
            (take) =>
              scoped.dealer.findMany({
                where: { OR: [{ name: typed }, { code: typed }, { legacyCode: typed }] },
                orderBy: [{ status: 'asc' }, { name: 'asc' }],
                take,
                select: DEALER_HIT_SELECT,
              }),
            (take, excludeIds) =>
              scoped.dealer.findMany({
                where: { searchText: contains, id: { notIn: excludeIds } },
                orderBy: [{ status: 'asc' }, { name: 'asc' }],
                take,
                select: DEALER_HIT_SELECT,
              }),
          )
        : [],
      can(user, 'sales.customer.read')
        ? findRanked(
            (take) =>
              scoped.customer.findMany({
                where: { OR: [{ name: typed }, { code: typed }] },
                orderBy: { name: 'asc' },
                take,
                select: CUSTOMER_HIT_SELECT,
              }),
            (take, excludeIds) =>
              scoped.customer.findMany({
                where: { searchText: contains, id: { notIn: excludeIds } },
                orderBy: { name: 'asc' },
                take,
                select: CUSTOMER_HIT_SELECT,
              }),
          )
        : [],
      can(user, 'admin.user.read')
        ? findRanked(
            (take) =>
              scoped.user.findMany({
                where: { OR: [{ fullName: typed }, { employeeCode: typed }] },
                orderBy: { employeeCode: 'asc' },
                take,
                select: USER_HIT_SELECT,
              }),
            (take, excludeIds) =>
              scoped.user.findMany({
                where: { searchText: contains, id: { notIn: excludeIds } },
                orderBy: { employeeCode: 'asc' },
                take,
                select: USER_HIT_SELECT,
              }),
          )
        : [],
      supportCode && can(user, 'support.request.manage')
        ? scoped.supportRequest.findMany({
            where: { code: supportCode },
            take: 1,
            select: { id: true, code: true, title: true },
          })
        : [],
    ]);

    const hits: SearchHit[] = [
      ...dealers.map((row) => ({
        group: 'dealer' as const,
        id: row.id,
        title: row.name,
        detail: [row.code ?? row.legacyCode, row.provinceName].filter(Boolean).join(', '),
        href: `${dealerBase}/${row.id}`,
      })),
      ...customers.map((row) => ({
        group: 'customer' as const,
        id: row.id,
        title: row.name,
        detail: [row.code, row.provinceName].filter(Boolean).join(', '),
        href: `/kinh-doanh/khach-hang/${row.id}`,
      })),
      ...users.map((row) => ({
        group: 'user' as const,
        id: row.id,
        title: row.fullName,
        detail: [row.employeeCode, row.orgUnit?.name].filter(Boolean).join(', '),
        href: `/quan-tri/tai-khoan/${row.id}`,
      })),
      ...supports.map((row) => ({
        group: 'support' as const,
        id: row.id,
        title: row.code,
        detail: row.title,
        href: `/quan-tri/ho-tro/${row.code}`,
      })),
    ];
    return { ok: true, data: hits };
  } catch (error) {
    return toActionError(error);
  }
}
