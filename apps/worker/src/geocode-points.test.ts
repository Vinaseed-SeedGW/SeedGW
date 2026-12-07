import { describe, expect, it } from 'vitest';
import {
  expectedArea,
  geocodePoint,
  GeocodeStopError,
  normalizeAreaName,
  type PlaceLookup,
  type VietmapPlace,
} from './geocode-points';

const WARD_CENTER: VietmapPlace = {
  lat: 9.6,
  lng: 106.1,
  ward: 'Thị Trấn Long Phú',
  district: 'Huyện Long Phú',
  city: 'Tỉnh Sóc Trăng',
  street: '',
  houseNumber: '',
};
const STREET: VietmapPlace = { ...WARD_CENTER, lat: 9.61, lng: 106.12, street: 'Đường Tỉnh 933C' };

function lookupFrom(
  answers: Record<string, VietmapPlace | null>,
): PlaceLookup & { calls: string[] } {
  const calls: string[] = [];
  const lookup = async (text: string) => {
    calls.push(text);
    return answers[text] ?? null;
  };
  return Object.assign(lookup, { calls });
}

const LEGACY = 'Thị trấn Long Phú, Huyện Long Phú, Tỉnh Sóc Trăng';
const ADDRESS = 'Đường Tỉnh 933C, TT. Long Phú, H. Long Phú, Sóc Trăng';

describe('so tên đơn vị hành chính', () => {
  it('bỏ dấu, bỏ tiền tố xã, phường, huyện', () => {
    expect(normalizeAreaName('Thị Trấn Long Phú')).toBe('long phu');
    expect(normalizeAreaName('TT. Long Phú')).toBe('long phu');
    expect(normalizeAreaName('Xã Điện Thắng Bắc')).toBe('dien thang bac');
    expect(normalizeAreaName('Huyện Long Phú')).toBe('long phu');
  });

  it('xã cần khớp lấy từ địa giới cũ, không có thì từ địa chỉ', () => {
    expect(expectedArea(ADDRESS, LEGACY)).toEqual({
      ward: 'Thị trấn Long Phú',
      district: 'Huyện Long Phú',
      province: 'Tỉnh Sóc Trăng',
    });
    expect(expectedArea('12 Lê Lợi, P. Hải Châu 1, Đà Nẵng', null)).toEqual({
      ward: 'P. Hải Châu 1',
      district: null,
      province: null,
    });
    expect(expectedArea('Hương Sơn, Hà Tĩnh', null)).toBeNull();
  });
});

describe('geocodePoint', () => {
  it('địa chỉ ra tới đường cùng xã thì lấy toạ độ đường', async () => {
    const lookup = lookupFrom({ [LEGACY]: WARD_CENTER, [ADDRESS]: STREET });
    expect(await geocodePoint({ address: ADDRESS, legacyAdminArea: LEGACY }, lookup)).toEqual({
      lat: 9.61,
      lng: 106.12,
    });
  });

  it('địa chỉ khác xã thì giữ tâm xã cũ', async () => {
    const lookup = lookupFrom({
      [LEGACY]: WARD_CENTER,
      [ADDRESS]: { ...STREET, ward: 'Xã Khác' },
    });
    expect(await geocodePoint({ address: ADDRESS, legacyAdminArea: LEGACY }, lookup)).toEqual({
      lat: 9.6,
      lng: 106.1,
    });
  });

  it('huyện đã đổi tên nhưng cùng tỉnh thì vẫn nhận', async () => {
    const lookup = lookupFrom({ [LEGACY]: { ...WARD_CENTER, district: 'Thị xã Long Phú' } });
    expect(await geocodePoint({ address: ADDRESS, legacyAdminArea: LEGACY }, lookup)).toEqual({
      lat: 9.6,
      lng: 106.1,
    });
  });

  it('xã trùng tên nhưng khác huyện, khác tỉnh thì không nhận', async () => {
    const lookup = lookupFrom({
      [LEGACY]: { ...WARD_CENTER, district: 'Huyện Khác', city: 'Tỉnh Khác' },
      [ADDRESS]: null,
    });
    expect(await geocodePoint({ address: ADDRESS, legacyAdminArea: LEGACY }, lookup)).toBeNull();
  });

  it('địa chỉ quá chung chung thì không gọi Vietmap', async () => {
    const lookup = lookupFrom({});
    expect(
      await geocodePoint({ address: 'Hương Sơn, Hà Tĩnh', legacyAdminArea: null }, lookup),
    ).toBeNull();
    expect(lookup.calls).toEqual([]);
  });

  it('Vietmap lỗi liên tục thì báo dừng để điểm chưa bị đánh dấu', async () => {
    const lookup: PlaceLookup = async () => {
      throw new GeocodeStopError('Vietmap không trả lời');
    };
    await expect(
      geocodePoint({ address: ADDRESS, legacyAdminArea: LEGACY }, lookup),
    ).rejects.toBeInstanceOf(GeocodeStopError);
  });
});
