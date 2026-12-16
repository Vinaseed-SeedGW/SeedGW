import { MOBILE_GUIDE_ID } from '@seedgw/contracts/guide';
import { apiCall } from './client';

/** Ghi lên máy chủ là tài khoản đã được tự hiện hướng dẫn app. Lỗi thì lần mở app sau gửi lại. */
export async function markMobileGuideSeenOnServer(): Promise<boolean> {
  const result = await apiCall<{ ok: true }>('/api/mobile/guide', {
    method: 'POST',
    json: { guideId: MOBILE_GUIDE_ID },
  });
  return result.ok;
}
