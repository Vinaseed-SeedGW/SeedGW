import { describe, expect, it } from 'vitest';
import {
  checkInSummaryInput,
  checkInSummaryUrlParams,
  heatmapGrid,
  percentChange,
  previousSummaryRange,
  summarySeries,
} from './check-in-summary';

const NOW = new Date('2026-12-09T03:00:00Z');

describe('checkInSummaryUrlParams', () => {
  it('mặc định từ đầu tháng tới hôm nay', () => {
    expect(checkInSummaryUrlParams(NOW).parse({})).toEqual({
      from: '2026-12-01',
      to: '2026-12-09',
      orgUnitId: null,
      employeeCode: null,
    });
  });

  it('Nhân viên mở lần đầu xem hôm nay', () => {
    const today = checkInSummaryUrlParams(NOW, 'today').parse({});
    expect([today.from, today.to]).toEqual(['2026-12-09', '2026-12-09']);
    const custom = checkInSummaryUrlParams(NOW, 'today').parse({ 'tu-ngay': '02/12/2026' });
    expect([custom.from, custom.to]).toEqual(['2026-12-02', '2026-12-09']);
  });

  it('đổi chỗ ngày ngược, không quá hôm nay, giới hạn 366 ngày', () => {
    const swapped = checkInSummaryUrlParams(NOW).parse({
      'tu-ngay': '05/12/2026',
      'den-ngay': '01/12/2026',
    });
    expect([swapped.from, swapped.to]).toEqual(['2026-12-01', '2026-12-05']);
    const future = checkInSummaryUrlParams(NOW).parse({ 'den-ngay': '31/12/2026' });
    expect(future.to).toBe('2026-12-09');
    const long = checkInSummaryUrlParams(NOW).parse({ 'tu-ngay': '01/01/2025' });
    expect(long.from >= '2025-12-09').toBe(true);
  });

  it('bỏ mã đơn vị sai', () => {
    expect(checkInSummaryUrlParams(NOW).parse({ 'don-vi': 'abc' }).orgUnitId).toBeNull();
  });
});

describe('checkInSummaryInput', () => {
  it('chặn kỳ quá 366 ngày', () => {
    const base = { orgUnitId: null, employeeCode: null };
    expect(
      checkInSummaryInput.safeParse({ ...base, from: '2025-01-01', to: '2026-12-09' }).success,
    ).toBe(false);
    expect(
      checkInSummaryInput.safeParse({ ...base, from: '2026-12-01', to: '2026-12-09' }).success,
    ).toBe(true);
  });
});

describe('previousSummaryRange', () => {
  it('lùi đúng số ngày của kỳ', () => {
    expect(previousSummaryRange('2026-12-01', '2026-12-09')).toEqual({
      from: '2026-11-22',
      to: '2026-11-30',
    });
  });
});

describe('percentChange', () => {
  it('làm tròn, kỳ trước bằng 0 thì không so', () => {
    expect(percentChange(15, 10)).toBe(50);
    expect(percentChange(5, 10)).toBe(-50);
    expect(percentChange(3, 0)).toBeNull();
  });
});

describe('summarySeries', () => {
  it('đủ cột theo ngày, cộng km', () => {
    const result = summarySeries('2026-12-01', '2026-12-03', [
      { day: '2026-12-02', dealer: 3, other: 1, km: 12.34 },
    ]);
    expect(result.bucket).toBe('day');
    expect(result.series.map((row) => [row.label, row.dealer, row.other, row.km])).toEqual([
      ['01/12', 0, 0, 0],
      ['02/12', 3, 1, 12.3],
      ['03/12', 0, 0, 0],
    ]);
  });

  it('gộp theo tuần khi kỳ dài', () => {
    const result = summarySeries('2026-10-01', '2026-12-09', [
      { day: '2026-12-07', dealer: 2, other: 0, km: 1 },
      { day: '2026-12-09', dealer: 1, other: 1, km: 2 },
    ]);
    expect(result.bucket).toBe('week');
    const last = result.series.at(-1);
    expect(last).toMatchObject({ start: '2026-12-07', dealer: 3, other: 1, km: 3 });
  });
});

describe('heatmapGrid', () => {
  it('đủ 90 ô, bỏ Chủ nhật và giờ ngoài khung', () => {
    const grid = heatmapGrid([
      { weekday: 1, hour: 8, visits: 4 },
      { weekday: 7, hour: 8, visits: 9 },
      { weekday: 2, hour: 22, visits: 9 },
    ]);
    expect(grid).toHaveLength(90);
    expect(grid.reduce((sum, cell) => sum + cell.visits, 0)).toBe(4);
    expect(grid[2]).toEqual({ weekday: 1, hour: 8, visits: 4 });
  });
});
