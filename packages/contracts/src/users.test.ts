import { describe, expect, it } from 'vitest';
import {
  updateDirectReportsInput,
  USER_ORG_UNIT_NONE,
  USER_ORG_UNIT_NONE_SLUG,
  usersUrlParams,
} from './users';

describe('usersUrlParams', () => {
  it('doc dung trang thai tu URL', () => {
    expect(
      usersUrlParams.parse({
        q: 'nguyen',
        trang: '3',
        'trang-thai': 'LOCKED',
        'sap-xep': '-fullName',
      }),
    ).toEqual({ q: 'nguyen', status: 'LOCKED', sort: '-fullName', page: 3, pageSize: 20 });
  });

  it('dung mac dinh khi thieu tham so', () => {
    expect(usersUrlParams.parse({})).toEqual({
      q: undefined,
      status: undefined,
      sort: 'employeeCode',
      page: 1,
      pageSize: 20,
    });
  });

  it('bo qua gia tri sai thay vi bao loi', () => {
    expect(
      usersUrlParams.parse({
        q: ['a', 'b'],
        trang: '-1',
        'trang-thai': 'X',
        'sap-xep': 'password',
      }),
    ).toEqual({ q: undefined, status: undefined, sort: 'employeeCode', page: 1, pageSize: 20 });
  });

  it('khong nhan so trang qua lon', () => {
    expect(usersUrlParams.parse({ trang: '99999999999' }).page).toBe(1);
  });
});

describe('usersUrlParams, đơn vị', () => {
  const UNIT = '00000000-0000-4000-8000-0000000000aa';

  it('đọc đơn vị và nhóm chưa có đơn vị', () => {
    expect(usersUrlParams.parse({ 'don-vi': UNIT }).orgUnitId).toBe(UNIT);
    expect(usersUrlParams.parse({ 'don-vi': USER_ORG_UNIT_NONE_SLUG }).orgUnitId).toBe(
      USER_ORG_UNIT_NONE,
    );
  });

  it('giá trị sai thì bỏ lọc', () => {
    expect(usersUrlParams.parse({ 'don-vi': 'abc' }).orgUnitId).toBeUndefined();
  });
});

describe('updateDirectReportsInput', () => {
  const MANAGER = '00000000-0000-4000-8000-000000000001';
  const STAFF = '00000000-0000-4000-8000-000000000002';

  it('nhận thêm hoặc bỏ người', () => {
    const parsed = updateDirectReportsInput.parse({
      managerId: MANAGER,
      addIds: [STAFF],
      removeIds: [],
    });
    expect(parsed.addIds).toEqual([STAFF]);
  });

  it('từ chối khi không chọn ai', () => {
    expect(
      updateDirectReportsInput.safeParse({ managerId: MANAGER, addIds: [], removeIds: [] }).success,
    ).toBe(false);
  });

  it('từ chối tự thêm mình vào nhóm của mình', () => {
    expect(
      updateDirectReportsInput.safeParse({ managerId: MANAGER, addIds: [MANAGER], removeIds: [] })
        .success,
    ).toBe(false);
  });
});
