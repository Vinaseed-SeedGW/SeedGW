import 'server-only';
import { randomUUID } from 'node:crypto';
import { Queue } from 'bullmq';
import {
  resolveSupportNotify,
  SUPPORT_EMAIL_QUEUE,
  SUPPORT_NOTIFY_SETTINGS_KEY,
  supportEmailKey,
  type SupportEmailJob,
  type SupportEmailKind,
} from '@seedgw/contracts/support-notify';
import { db } from '@seedgw/db/client';

// A12: ghi email vào nhật ký rồi đẩy vào hàng đợi, worker gửi qua SMTP. Lỗi chỉ ghi log, không bao giờ làm hỏng
// việc tạo phiếu hay chuyển lên.

let queue: Queue | null = null;

function emailQueue(): Queue | null {
  const url = process.env.REDIS_URL?.trim();
  if (!url) return null;
  queue ??= new Queue(SUPPORT_EMAIL_QUEUE, { connection: { url, maxRetriesPerRequest: null } });
  return queue;
}

export const SUPPORT_EMAIL_JOB_OPTIONS = {
  attempts: 5,
  backoff: { type: 'exponential' as const, delay: 60_000 },
  removeOnComplete: 1000,
  removeOnFail: 1000,
};

async function readRecipients(): Promise<string[]> {
  const row = await db.systemSetting.findUnique({
    where: { key: SUPPORT_NOTIFY_SETTINGS_KEY },
    select: { value: true },
  });
  return resolveSupportNotify(row?.value).emails;
}

/** Redis không trả lời thì BullMQ chờ mãi; quá chừng này thì bỏ, worker tự xếp lại dòng còn PENDING. */
const ENQUEUE_TIMEOUT_MS = 3_000;

/** Trả về false khi không xếp được trong thời hạn (dòng vẫn PENDING để worker gửi bù). */
async function enqueue(messageId: string): Promise<boolean> {
  const target = emailQueue();
  if (!target) return false;
  // jobId là id dòng nhật ký: xếp lại cùng một email không tạo việc thứ hai.
  const added = target
    .add('send', { messageId } satisfies SupportEmailJob, {
      ...SUPPORT_EMAIL_JOB_OPTIONS,
      jobId: messageId,
    })
    .then(() => true);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<boolean>((resolve) => {
    timer = setTimeout(() => resolve(false), ENQUEUE_TIMEOUT_MS);
  });
  try {
    const queued = await Promise.race([added, timeout]);
    if (!queued) console.error('Hàng đợi email không trả lời, để worker gửi bù', messageId);
    return queued;
  } finally {
    clearTimeout(timer);
    added.catch((error: unknown) => console.error('Không xếp được email báo lỗi', error));
  }
}

/** Xếp email cho phiếu mới hoặc phiếu chuyển lên. Mỗi phiếu, mỗi loại chỉ một email. */
export async function queueSupportEmail(
  kind: Exclude<SupportEmailKind, 'TEST'>,
  code: string,
): Promise<void> {
  try {
    const recipients = await readRecipients();
    const id = randomUUID();
    const created = await db.emailMessage.createMany({
      data: [
        {
          id,
          kind,
          refCode: code,
          recipients,
          idempotencyKey: supportEmailKey(kind, code),
          status: recipients.length > 0 ? 'PENDING' : 'NO_RECIPIENT',
        },
      ],
      skipDuplicates: true,
    });
    if (created.count === 0 || recipients.length === 0) return;
    await enqueue(id);
  } catch (error) {
    console.error('Không xếp được email báo lỗi', error);
  }
}

/** Email thử từ trang Tham số. Trả lỗi cho người bấm biết thay vì nuốt lỗi. */
export async function queueTestEmail(sentBy: string): Promise<{ id: string; queued: boolean }> {
  const recipients = await readRecipients();
  const id = randomUUID();
  await db.emailMessage.create({
    data: {
      id,
      kind: 'TEST',
      refCode: sentBy,
      recipients,
      idempotencyKey: `test-${id}`,
      status: recipients.length > 0 ? 'PENDING' : 'NO_RECIPIENT',
    },
  });
  if (recipients.length === 0) return { id, queued: false };
  return { id, queued: await enqueue(id) };
}
