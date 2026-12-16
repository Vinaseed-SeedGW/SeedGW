import {
  NextResponse,
  type NextFetchEvent,
  type NextMiddleware,
  type NextRequest,
} from 'next/server';
import NextAuth from 'next-auth';
import { asBrowserSessionCookie, REMEMBER_LOGIN_COOKIE } from '@seedgw/contracts/auth';
import { authConfig } from '@/server/auth/auth.config';

// Gọi thẳng như middleware (không dùng dạng bọc auth(fn)): dạng bọc bỏ qua bước tự chuyển về /login khi chưa đăng
// nhập. Kiểu của auth không có dạng nhận NextRequest nên khai báo lại đúng chữ ký middleware.
const authMiddleware = NextAuth(authConfig).auth as unknown as NextMiddleware;

/**
 * Auth.js gia hạn cookie phiên ở mỗi yêu cầu. Người không chọn Ghi nhớ đăng nhập thì bỏ hạn cookie để trình duyệt
 * xoá khi đóng; giới hạn 12 giờ không dùng vẫn nằm trong JWT đã ký (auth.config.ts).
 */
export default async function middleware(request: NextRequest, event: NextFetchEvent) {
  const response = await authMiddleware(request, event);
  if (!(response instanceof Response)) return response;
  if (request.cookies.get(REMEMBER_LOGIN_COOKIE)?.value === '1') return response;
  const setCookies = response.headers.getSetCookie();
  if (setCookies.length === 0) return response;
  // Response.redirect có header không sửa được, nên chép sang phản hồi mới rồi mới sửa.
  const headers = new Headers(response.headers);
  headers.delete('set-cookie');
  for (const cookie of setCookies) headers.append('set-cookie', asBrowserSessionCookie(cookie));
  return new NextResponse(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export const config = {
  // Video HDSD (/hdsd/) vẫn đi qua middleware: chỉ người đã đăng nhập mới xem được.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|icon.svg|brand/).*)'],
};
