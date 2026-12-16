import { describe, expect, it } from 'vitest';
import {
  GUIDE_VERSION,
  MOBILE_GUIDE_STEPS,
  WEB_GUIDE_TOURS,
  getWebTourSteps,
  guideStorageKey,
  listAvailableWebTours,
  parseSeenTours,
  resolveWebTourForPath,
  serializeSeenTours,
  type WebGuideTourId,
} from './guide';

const FORBIDDEN_GLYPHS = /[₫–—•·×→≤≥°«»\u00A0|]/u;

describe('huong dan tuong tac SeedGW', () => {
  it('anh xa dung duong dan sang ma tour', () => {
    expect(resolveWebTourForPath('/kinh-doanh/check-in')).toBe('web-check-in');
    expect(resolveWebTourForPath('/kinh-doanh/tong-hop')).toBe('web-summary');
    expect(resolveWebTourForPath('/kinh-doanh/ban-do')).toBe('web-map');
    expect(resolveWebTourForPath('/kinh-doanh/ho-tro')).toBe('web-support');
    expect(resolveWebTourForPath('/kinh-doanh/ho-so')).toBe('web-profile');
    expect(resolveWebTourForPath('/quan-tri/tai-khoan')).toBe('web-admin');
    expect(resolveWebTourForPath('/quan-tri/diem-check-in/diem-moi')).toBe('web-admin');
    expect(resolveWebTourForPath('/kinh-doanh/huong-dan')).toBeNull();
  });

  it('loc dung cac buoc trang Tong hop theo vai tro Quan ly va Nhan vien', () => {
    const teamSteps = getWebTourSteps('web-summary', {
      isTeamViewer: true,
      hasAdminAccess: false,
    });
    const personalSteps = getWebTourSteps('web-summary', {
      isTeamViewer: false,
      hasAdminAccess: false,
    });

    const teamIds = teamSteps.map((step) => step.id);
    const personalIds = personalSteps.map((step) => step.id);

    expect(teamIds).toContain('summary-filters-team');
    expect(teamIds).toContain('summary-today');
    expect(teamIds).toContain('summary-ranking');
    expect(teamIds).not.toContain('summary-filters-personal');

    expect(personalIds).toContain('summary-filters-personal');
    expect(personalIds).toContain('summary-kpis-personal');
    expect(personalIds).not.toContain('summary-today');
    expect(personalIds).not.toContain('summary-ranking');
  });

  it('chi hien tour Quan tri cho vai tro co quyen quan tri', () => {
    const staffTours = listAvailableWebTours({ isTeamViewer: false, hasAdminAccess: false }).map(
      (tour) => tour.id,
    );
    const adminTours = listAvailableWebTours({ isTeamViewer: true, hasAdminAccess: true }).map(
      (tour) => tour.id,
    );

    expect(staffTours).not.toContain('web-admin');
    expect(adminTours).toContain('web-admin');
  });

  it('luu va doc danh sach tour da xem an toan theo tai khoan', () => {
    expect(guideStorageKey('NV001')).toBe(`seedgw:guide:v${GUIDE_VERSION}:nv001`);
    const encoded = serializeSeenTours(new Set(['web-summary', 'web-check-in']));
    const decoded = parseSeenTours(encoded);
    expect(decoded.has('web-check-in')).toBe(true);
    expect(decoded.has('web-summary')).toBe(true);
    expect(decoded.has('web-map')).toBe(false);

    expect(parseSeenTours(null).size).toBe(0);
    expect(parseSeenTours('khong-phai-json').size).toBe(0);
    expect(parseSeenTours(JSON.stringify({ version: 999, seen: ['web-check-in'] })).size).toBe(0);
  });

  it('khong dung ky tu cam cua font UTM Neo Sans Intel trong noi dung huong dan', () => {
    const tourIds = Object.keys(WEB_GUIDE_TOURS) as WebGuideTourId[];
    for (const id of tourIds) {
      const tour = WEB_GUIDE_TOURS[id];
      expect(tour.title).not.toMatch(FORBIDDEN_GLYPHS);
      expect(tour.description).not.toMatch(FORBIDDEN_GLYPHS);
      for (const step of tour.steps) {
        expect(step.title).not.toMatch(FORBIDDEN_GLYPHS);
        expect(step.description).not.toMatch(FORBIDDEN_GLYPHS);
        if (step.tip) expect(step.tip).not.toMatch(FORBIDDEN_GLYPHS);
      }
    }
    for (const step of MOBILE_GUIDE_STEPS) {
      expect(step.badge).not.toMatch(FORBIDDEN_GLYPHS);
      expect(step.title).not.toMatch(FORBIDDEN_GLYPHS);
      expect(step.description).not.toMatch(FORBIDDEN_GLYPHS);
      expect(step.tip).not.toMatch(FORBIDDEN_GLYPHS);
    }
  });
});
