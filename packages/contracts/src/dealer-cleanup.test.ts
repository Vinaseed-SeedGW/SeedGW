import { describe, expect, it } from 'vitest';
import { fillFromMerged, mergeBlockReason, mergeDealersInput } from './dealer-cleanup';

const ID = '11111111-1111-4111-8111-111111111111';

describe('merge rules', () => {
  it('blocks merging two points that both have a FAST code', () => {
    expect(mergeBlockReason({ hasFastCode: true }, [{ hasFastCode: true }])).toMatch(/FAST/);
  });

  it('requires keeping the point that has the FAST code', () => {
    expect(mergeBlockReason({ hasFastCode: false }, [{ hasFastCode: true }])).toMatch(
      /bản giữ lại/,
    );
    expect(mergeBlockReason({ hasFastCode: true }, [{ hasFastCode: false }])).toBeNull();
    expect(mergeBlockReason({ hasFastCode: false }, [{ hasFastCode: false }])).toBeNull();
  });

  it('rejects merging a point into itself', () => {
    expect(mergeDealersInput.safeParse({ keptId: ID, mergedIds: [ID] }).success).toBe(false);
  });

  it('fills only empty fields and takes coordinates as a pair', () => {
    const kept = {
      phone: '0912000000',
      ownerName: null,
      ownerPhone: null,
      taxCode: null,
      provinceName: 'Thành phố Hà Nội',
      lat: null,
      lng: null,
    };
    const fill = fillFromMerged(kept, [
      { ...kept, phone: '0988000000', ownerName: 'Bác Dung', lat: 21.01, lng: 105.8 },
      { ...kept, taxCode: '0101234567' },
    ]);
    expect(fill).toEqual({ ownerName: 'Bác Dung', taxCode: '0101234567', lat: 21.01, lng: 105.8 });
  });
});
