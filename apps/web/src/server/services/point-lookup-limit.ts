import 'server-only';
import { Redis } from 'ioredis';

// A11 (07/12/2026): giới hạn số lần app hỏi điểm gần, tìm điểm theo tên để không dò được cả danh sách điểm bằng
// cách đổi toạ độ gửi lên. Có Redis thì đếm chung mọi tiến trình web; không có (máy dev) thì đếm trong tiến trình.
export const POINT_LOOKUP_MAX = 120;
const WINDOW_SECONDS = 60 * 60;

const REDIS_URL = process.env.REDIS_URL?.trim();
let client: Redis | null = null;
const memory = new Map<string, { count: number; resetAt: number }>();

function redis(): Redis | null {
  if (!REDIS_URL) return null;
  if (!client) {
    client = new Redis(REDIS_URL, { maxRetriesPerRequest: 1, enableOfflineQueue: false });
    client.on('error', (error: Error) =>
      console.error('Redis giới hạn tìm điểm lỗi', error.message),
    );
  }
  return client;
}

function countInMemory(key: string, now: number): number {
  const entry = memory.get(key);
  if (!entry || entry.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + WINDOW_SECONDS * 1000 });
    return 1;
  }
  entry.count += 1;
  return entry.count;
}

/** Ghi một lần hỏi của tài khoản, trả false khi đã quá số lần trong giờ. Lỗi Redis thì đếm trong tiến trình. */
export async function allowPointLookup(userId: string, now = Date.now()): Promise<boolean> {
  const key = `point-lookup:${userId}`;
  const store = redis();
  if (store) {
    try {
      const count = await store.incr(key);
      if (count === 1) await store.expire(key, WINDOW_SECONDS);
      return count <= POINT_LOOKUP_MAX;
    } catch {
      // Rơi xuống đếm trong tiến trình.
    }
  }
  return countInMemory(key, now) <= POINT_LOOKUP_MAX;
}
