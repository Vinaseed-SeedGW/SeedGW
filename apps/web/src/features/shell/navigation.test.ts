import { describe, expect, it } from 'vitest';
import { ROUTE_RULES, isActionPath, permissionForPath } from '@seedgw/contracts/access';
import { isHiddenPath } from '@seedgw/contracts/features';
import { DEPARTMENT_NAV, navItemPages } from './navigation';

// Gồm cả trang hiện thành tab trong một mục menu.
const NAV_HREFS = Object.values(DEPARTMENT_NAV).flatMap((groups) =>
  groups.flatMap((group) => group.items.flatMap(navItemPages).map((page) => page.href)),
);

describe('menu va quy tac quyen', () => {
  it('moi muc menu deu co quy tac quyen, tru trang dang tam an (features.ts)', () => {
    for (const href of NAV_HREFS) {
      if (isHiddenPath(href)) expect(permissionForPath(href), href).toBeNull();
      else expect(permissionForPath(href), href).not.toBeNull();
    }
  });

  it('tab dau tien cua muc co tab la chinh trang cua muc', () => {
    for (const item of Object.values(DEPARTMENT_NAV).flatMap((groups) =>
      groups.flatMap((group) => group.items),
    )) {
      if (item.tabs) expect(item.tabs[0]?.href, item.label).toBe(item.href);
    }
  });

  it('moi trang trong bo phan deu co tren menu, tru trang tao moi', () => {
    const pages = ROUTE_RULES.filter(
      (rule) => rule.department !== null && !isActionPath(rule.path),
    ).map((rule) => rule.path);
    expect([...NAV_HREFS].sort()).toEqual([...pages].sort());
  });
});
