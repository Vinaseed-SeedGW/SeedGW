import { Prisma } from '@prisma/client';

/**
 * Mốc thời gian làm tham số SQL thô, so được với cột timestamp không múi giờ (lưu giờ UTC). Prisma gửi Date ở
 * dạng timestamptz; PostgreSQL đổi cột về múi giờ của phiên (máy chủ đặt Asia/Bangkok) trước khi so, nên lệch
 * 7 giờ nếu không đổi tham số về giờ UTC như ở đây.
 */
export function utcTimestamp(date: Date): Prisma.Sql {
  return Prisma.sql`(${date}::timestamptz AT TIME ZONE 'UTC')`;
}
