import { describe, expect, it } from 'vitest';
import { ROUTE_RULES, isActionPath, permissionForPath } from '@seedgw/contracts/access';
import { isHiddenPath } from '@seedgw/contracts/features';
import { ADMIN_NAV, LEGACY_REDIRECT_PATHS, allNavPages } from './navigation';

const NAV_HREFS = allNavPages().map((page) => page.href);

describe('menu va quy tac quyen', () => {
  it('moi muc menu deu co quy tac quyen, tru trang dang tam an (features.ts)', () => {
    for (const href of NAV_HREFS) {
      if (isHiddenPath(href)) expect(permissionForPath(href), href).toBeNull();
      else expect(permissionForPath(href), href).not.toBeNull();
    }
  });

  it('khu Quan tri chi gom trang /quan-tri', () => {
    for (const item of ADMIN_NAV.flatMap((group) => group.items)) {
      expect(item.href.startsWith('/quan-tri/'), item.href).toBe(true);
    }
  });

  it('moi trang dang bat trong bo phan deu co tren menu, tru trang tao moi va link cu', () => {
    const pages = ROUTE_RULES.filter(
      (rule) =>
        rule.department !== null &&
        !isActionPath(rule.path) &&
        !isHiddenPath(rule.path) &&
        !LEGACY_REDIRECT_PATHS.includes(rule.path),
    ).map((rule) => rule.path);
    const shown = NAV_HREFS.filter((href) => !isHiddenPath(href));
    expect([...shown].sort()).toEqual([...pages].sort());
  });
});
