import { describe, expect, it } from 'vitest';
import { createCheckInInput } from './check-ins';
import {
  addressWithWard,
  approveDealerProposalInput,
  createDealerWebInput,
  newDealerInput,
  normalizeTaxCode,
  rejectDealerProposalInput,
} from './dealer-proposals';

const CHECK_IN = {
  clientId: '7f1e7f0a-3c55-4f2a-9a43-5c1a8d2f3b10',
  capturedAt: '2026-11-20T03:00:00.000Z',
  lat: 21.0,
  lng: 105.8,
  accuracyM: 8,
  isMocked: false,
  placeKind: 'OTHER',
  placeName: 'Cửa hàng mới',
  note: 'Đề xuất đại lý mới',
};

const NEW_DEALER = { name: 'Cửa hàng mới', address: '12 Phố Huế' };

describe('normalizeTaxCode', () => {
  it('nhận 10 số và 10 số kèm chi nhánh', () => {
    expect(normalizeTaxCode('0101234567')).toBe('0101234567');
    expect(normalizeTaxCode('0101234567-001')).toBe('0101234567-001');
    expect(normalizeTaxCode('0101234567001')).toBe('0101234567-001');
    expect(normalizeTaxCode('0101 234 567')).toBe('0101234567');
  });

  it('từ chối số sai độ dài', () => {
    expect(normalizeTaxCode('12345')).toBeNull();
    expect(normalizeTaxCode('0101234567-01')).toBeNull();
  });
});

describe('newDealerInput', () => {
  it('chỉ nhận tên và địa chỉ, dữ liệu cũ gửi kèm bị bỏ qua', () => {
    const parsed = newDealerInput.parse({ ...NEW_DEALER, phone: '0912345678', taxCode: '' });
    expect(parsed).toEqual({ name: 'Cửa hàng mới', address: '12 Phố Huế' });
  });

  it('bắt buộc tên và địa chỉ', () => {
    expect(newDealerInput.safeParse({ ...NEW_DEALER, name: ' ' }).success).toBe(false);
    expect(newDealerInput.safeParse({ ...NEW_DEALER, address: '' }).success).toBe(false);
  });
});

describe('createCheckInInput với đề xuất điểm mới', () => {
  it('nhận đề xuất kèm check-in Điểm khác', () => {
    const parsed = createCheckInInput.parse({ ...CHECK_IN, newDealer: NEW_DEALER });
    expect(parsed.newDealer?.name).toBe('Cửa hàng mới');
  });

  it('đề xuất sai vẫn lưu check-in, bỏ phần đề xuất', () => {
    const parsed = createCheckInInput.parse({
      ...CHECK_IN,
      newDealer: { ...NEW_DEALER, name: ' ' },
    });
    expect(parsed.clientId).toBe(CHECK_IN.clientId);
    expect(parsed.newDealer).toBeNull();
  });

  it('bỏ đề xuất khi check-in không phải Điểm khác', () => {
    const parsed = createCheckInInput.parse({
      ...CHECK_IN,
      placeKind: 'DEALER',
      newDealer: NEW_DEALER,
    });
    expect(parsed.newDealer).toBeNull();
  });

  it('app cũ không gửi đề xuất', () => {
    expect(createCheckInInput.parse(CHECK_IN).newDealer).toBeNull();
  });
});

describe('duyệt và từ chối', () => {
  it('duyệt nhận tên, địa chỉ, tỉnh; không cần đơn vị, cấp', () => {
    const parsed = approveDealerProposalInput.parse({
      id: '7f1e7f0a-3c55-4f2a-9a43-5c1a8d2f3b10',
      ...NEW_DEALER,
      provinceName: null,
      level: '2',
    });
    expect(parsed).toEqual({
      id: '7f1e7f0a-3c55-4f2a-9a43-5c1a8d2f3b10',
      name: 'Cửa hàng mới',
      address: '12 Phố Huế',
      provinceName: null,
    });
  });

  it('lý do từ chối từ 5 tới 500 ký tự', () => {
    const id = '7f1e7f0a-3c55-4f2a-9a43-5c1a8d2f3b10';
    expect(rejectDealerProposalInput.safeParse({ id, note: 'trùng' }).success).toBe(true);
    expect(rejectDealerProposalInput.safeParse({ id, note: 'sai' }).success).toBe(false);
    expect(rejectDealerProposalInput.safeParse({ id, note: 'x'.repeat(501) }).success).toBe(false);
  });
});

describe('createDealerWebInput (thêm điểm check-in trên web)', () => {
  const BASE = {
    name: ' Cửa hàng Minh Phát ',
    address: 'Thôn 3, xã Tân Lập',
    provinceName: 'Thành phố Hà Nội',
    lat: '',
    lng: '',
  };

  it('không bắt buộc toạ độ; ô trống thành null; dữ liệu cũ gửi kèm bị bỏ qua', () => {
    const parsed = createDealerWebInput.parse({ ...BASE, phone: '0912345678' });
    expect(parsed).toMatchObject({ name: 'Cửa hàng Minh Phát', lat: null, lng: null });
    expect('phone' in parsed).toBe(false);
  });

  it('nhận toạ độ dấu phẩy, bắt nhập đủ cả hai', () => {
    expect(createDealerWebInput.parse({ ...BASE, lat: '21,0285', lng: '105,8542' })).toMatchObject({
      lat: 21.0285,
      lng: 105.8542,
    });
    const half = createDealerWebInput.safeParse({ ...BASE, lat: '21.0285' });
    expect(half.success).toBe(false);
    expect(half.error?.issues[0]?.path).toEqual(['lat']);
  });

  it('bắt buộc tên, địa chỉ', () => {
    expect(createDealerWebInput.safeParse({ ...BASE, name: ' ' }).success).toBe(false);
    expect(createDealerWebInput.safeParse({ ...BASE, address: '' }).success).toBe(false);
  });

  it('bắt buộc chọn tỉnh; xã, phường không bắt buộc, ô trống thành null', () => {
    const noProvince = createDealerWebInput.safeParse({ ...BASE, provinceName: null });
    expect(noProvince.success).toBe(false);
    expect(noProvince.error?.issues[0]).toMatchObject({
      path: ['provinceName'],
      message: 'Chọn tỉnh, thành phố',
    });
    expect(createDealerWebInput.parse({ ...BASE, wardName: '' }).wardName).toBeNull();
    expect(createDealerWebInput.parse({ ...BASE, wardName: ' Phường Ba Đình ' }).wardName).toBe(
      'Phường Ba Đình',
    );
  });
});

describe('addressWithWard', () => {
  it('ghép xã, phường sau số nhà, thôn; không ghép lặp', () => {
    expect(addressWithWard('Số 5 Kim Mã', 'Phường Ba Đình')).toBe('Số 5 Kim Mã, Phường Ba Đình');
    expect(addressWithWard('Số 5 Kim Mã, phường Ba Đình', 'Phường Ba Đình')).toBe(
      'Số 5 Kim Mã, phường Ba Đình',
    );
    expect(addressWithWard('Thôn 3', null)).toBe('Thôn 3');
  });
});
