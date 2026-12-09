import { describe, expect, it } from 'vitest';
import {
  getHiddenRuntimeInfo,
  getSystemFeatures,
  summarizeSystemFeatures,
} from './feature-catalog';
import { FEATURES } from './features';

describe('danh muc tinh nang he thong', () => {
  it('id khong trung va tong khop tung nhom trang thai', () => {
    const items = getSystemFeatures();
    const ids = items.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);

    const summary = summarizeSystemFeatures(items);
    expect(summary.active + summary.hidden + summary.inProgress).toBe(summary.total);
    expect(summary.active).toBeGreaterThan(0);
    expect(summary.hidden).toBeGreaterThan(0);
  });

  it('phan anh dung co tinh nang trong features.ts', () => {
    const items = getSystemFeatures();
    const debt = items.find((item) => item.flagKey === 'debt');
    const sales = items.find((item) => item.flagKey === 'sales');
    const targets = items.find((item) => item.flagKey === 'salesTargets');

    expect(debt?.status).toBe(FEATURES.debt ? 'ACTIVE' : 'HIDDEN');
    expect(sales?.status).toBe(FEATURES.sales ? 'ACTIVE' : 'HIDDEN');
    expect(targets?.status).toBe(FEATURES.salesTargets ? 'ACTIVE' : 'HIDDEN');
    const seasons = items.find((item) => item.flagKey === 'seasons');
    expect(seasons?.status).toBe(FEATURES.seasons ? 'ACTIVE' : 'HIDDEN');
  });

  it('liet ke dung co va tham so dang an o runtime', () => {
    const info = getHiddenRuntimeInfo();
    expect(info.flags.map((flag) => flag.key).sort()).toEqual([
      'advancedAdmin',
      'approvals',
      'customers',
      'debt',
      'hub',
      'notifications',
      'routePlans',
      'sales',
      'salesTargets',
      'seasons',
      'supportSla',
    ]);
    if (!FEATURES.routePlans) expect(info.hiddenPaths).toContain('/kinh-doanh/tuyen-vieng-tham');
    if (!FEATURES.seasons) expect(info.hiddenPaths).toContain('/quan-tri/lich-vu');
    if (!FEATURES.debt) {
      expect(info.hiddenSettings.map((setting) => setting.key)).toContain('debtWarningPercent');
    }
    if (!FEATURES.sales) {
      expect(info.hiddenSettings.map((setting) => setting.key)).toContain('fastInvoiceSyncMinutes');
    }
  });
});
