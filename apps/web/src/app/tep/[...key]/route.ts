import 'server-only';
import { NextResponse } from 'next/server';
import { auth } from '@/server/auth/auth';
import {
  CHECK_IN_PHOTO_PREFIX,
  getObject,
  SUPPORT_FILE_PREFIX,
  verifyFileLink,
} from '@/server/integrations/object-storage';

type Context = { params: Promise<{ key: string[] }> };

const KEY_PATTERN = /^[A-Za-z0-9._-]+$/;

// Ảnh check-in và tệp hỗ trợ cho trình duyệt. Link do máy chủ cấp sau khi đã kiểm quyền (fileLink), ở đây kiểm
// đăng nhập và chữ ký rồi đọc tệp từ kho, nên xem được ở mọi địa chỉ mở web, kể cả qua đường hầm.
export async function GET(request: Request, { params }: Context) {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse('Cần đăng nhập', { status: 401 });

  const segments = (await params).key;
  const key = segments.join('/');
  const validKey =
    segments.every((part) => KEY_PATTERN.test(part) && part !== '.' && part !== '..') &&
    (key.startsWith(CHECK_IN_PHOTO_PREFIX) || key.startsWith(SUPPORT_FILE_PREFIX));
  const search = new URL(request.url).searchParams;
  if (!validKey || !verifyFileLink(key, search.get('han'), search.get('ky'))) {
    return new NextResponse('Link xem tệp không hợp lệ hoặc đã hết hạn, hãy tải lại trang', {
      status: 404,
    });
  }

  const file = await getObject(key);
  if (!file) return new NextResponse('Tệp đã hết thời gian lưu', { status: 404 });
  // Ảnh JPEG, PNG, WebP hiện ngay; loại khác tải về để không chạy nội dung tệp trên trang của SeedGW.
  const inline = /^image\/(jpeg|png|webp|gif)$/.test(file.contentType);
  return new NextResponse(new Uint8Array(file.body), {
    headers: {
      'content-type': file.contentType,
      'content-disposition': inline ? 'inline' : 'attachment',
      'content-security-policy': "sandbox; default-src 'none'; img-src 'self'",
      'x-content-type-options': 'nosniff',
      'cache-control': 'private, max-age=3600',
    },
  });
}
