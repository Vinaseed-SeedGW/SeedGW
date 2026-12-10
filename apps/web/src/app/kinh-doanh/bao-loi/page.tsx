import { redirect } from 'next/navigation';
import { SUPPORT_PATH } from '@seedgw/contracts/landing';

// 10/12/2026: Báo lỗi đổi thành Hỗ trợ; link cũ trong email và lịch sử trình duyệt chuyển sang trang mới.
export default function OldBugReportPage() {
  redirect(SUPPORT_PATH);
}
