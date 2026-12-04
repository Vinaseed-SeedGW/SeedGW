import 'server-only';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

// Gọi MinIO theo chuẩn S3 (chữ ký AWS Signature V4), tự viết để không thêm thư viện S3 nặng.
// Chỉ dùng 3 việc: tạo bucket kèm luật tự xoá, ghi tệp, đọc tệp. Trình duyệt xem tệp qua máy chủ web (fileLink).

const REGION = process.env.S3_REGION || 'us-east-1';
const ENDPOINT = (process.env.S3_ENDPOINT || 'http://localhost:9000').replace(/\/$/, '');
const BUCKET = process.env.S3_BUCKET || 'seedgw';
const ACCESS_KEY = process.env.S3_ACCESS_KEY || process.env.MINIO_ROOT_USER || '';
const SECRET_KEY = process.env.S3_SECRET_KEY || process.env.MINIO_ROOT_PASSWORD || '';

/** Ảnh check-in tự xoá sau 45 ngày (DESIGN_BRIEF quyết định 22). */
export const CHECK_IN_PHOTO_PREFIX = 'check-ins/';
export const CHECK_IN_PHOTO_RETENTION_DAYS = 45;
/** Tệp đính kèm yêu cầu hỗ trợ lưu 18 tháng (T5), worker xoá dòng dữ liệu cùng lúc. */
export const SUPPORT_FILE_PREFIX = 'support/';
export const SUPPORT_FILE_RETENTION_DAYS = 548;

const sha256Hex = (data: string | Buffer) => createHash('sha256').update(data).digest('hex');
const hmac = (key: Buffer | string, data: string) =>
  createHmac('sha256', key).update(data).digest();

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function objectPath(key?: string): string {
  const parts = [BUCKET, ...(key ? key.split('/') : [])];
  return `/${parts.map(encodeRfc3986).join('/')}`;
}

function amzDates(now: Date) {
  const amzDate = now
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
  return { amzDate, dateStamp: amzDate.slice(0, 8) };
}

function signingKey(dateStamp: string): Buffer {
  const kDate = hmac(`AWS4${SECRET_KEY}`, dateStamp);
  return hmac(hmac(hmac(kDate, REGION), 's3'), 'aws4_request');
}

function sign(
  method: string,
  url: URL,
  headers: Record<string, string>,
  payloadHash: string,
  now: Date,
): string {
  const { amzDate, dateStamp } = amzDates(now);
  const scope = `${dateStamp}/${REGION}/s3/aws4_request`;
  const names = Object.keys(headers)
    .map((name) => name.toLowerCase())
    .sort();
  const lower = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  const canonicalHeaders = names.map((name) => `${name}:${String(lower[name]).trim()}\n`).join('');
  const query = [...url.searchParams.entries()]
    .map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`)
    .sort()
    .join('&');
  const canonicalRequest = [
    method,
    url.pathname,
    query,
    canonicalHeaders,
    names.join(';'),
    payloadHash,
  ].join('\n');
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalRequest)].join('\n');
  const signature = createHmac('sha256', signingKey(dateStamp)).update(stringToSign).digest('hex');
  return `AWS4-HMAC-SHA256 Credential=${ACCESS_KEY}/${scope}, SignedHeaders=${names.join(';')}, Signature=${signature}`;
}

async function s3Request(
  method: 'PUT' | 'GET' | 'HEAD',
  path: string,
  options: {
    query?: Record<string, string>;
    body?: Buffer;
    contentType?: string;
    extraHeaders?: Record<string, string>;
  } = {},
): Promise<Response> {
  const url = new URL(`${ENDPOINT}${path}`);
  for (const [k, v] of Object.entries(options.query ?? {})) url.searchParams.set(k, v);
  const now = new Date();
  const body = options.body ?? Buffer.alloc(0);
  const payloadHash = sha256Hex(body);
  const headers: Record<string, string> = {
    host: url.host,
    'x-amz-date': amzDates(now).amzDate,
    'x-amz-content-sha256': payloadHash,
    ...(options.contentType ? { 'content-type': options.contentType } : {}),
    ...options.extraHeaders,
  };
  const authorization = sign(method, url, headers, payloadHash, now);
  // fetch tự đặt header host, chỉ cần host khi ký.
  const sendHeaders = Object.fromEntries(
    Object.entries(headers).filter(([name]) => name !== 'host'),
  );
  return fetch(url, {
    method,
    headers: { ...sendHeaders, authorization },
    body: method === 'PUT' ? new Uint8Array(body) : undefined,
    signal: AbortSignal.timeout(20_000),
  });
}

let bucketReady: Promise<void> | null = null;

/** Tạo bucket nếu chưa có, đặt luật tự xoá ảnh check-in sau 45 ngày và tệp hỗ trợ sau 18 tháng. Chạy một lần mỗi tiến trình. */
export function ensureBucket(): Promise<void> {
  bucketReady ??= (async () => {
    const created = await s3Request('PUT', objectPath());
    if (!created.ok && created.status !== 409) {
      throw new Error(`Không tạo được bucket ảnh (${created.status})`);
    }
    const lifecycle =
      '<LifecycleConfiguration><Rule><ID>check-in-photos</ID><Status>Enabled</Status>' +
      `<Filter><Prefix>${CHECK_IN_PHOTO_PREFIX}</Prefix></Filter>` +
      `<Expiration><Days>${CHECK_IN_PHOTO_RETENTION_DAYS}</Days></Expiration></Rule>` +
      '<Rule><ID>support-files</ID><Status>Enabled</Status>' +
      `<Filter><Prefix>${SUPPORT_FILE_PREFIX}</Prefix></Filter>` +
      `<Expiration><Days>${SUPPORT_FILE_RETENTION_DAYS}</Days></Expiration></Rule></LifecycleConfiguration>`;
    const body = Buffer.from(lifecycle);
    const response = await s3Request('PUT', objectPath(), {
      query: { lifecycle: '' },
      body,
      contentType: 'application/xml',
      extraHeaders: { 'content-md5': createHash('md5').update(body).digest('base64') },
    });
    if (!response.ok) throw new Error(`Không đặt được thời gian lưu ảnh (${response.status})`);
  })().catch((error: unknown) => {
    bucketReady = null;
    throw error;
  });
  return bucketReady;
}

export async function putObject(key: string, body: Buffer, contentType: string): Promise<void> {
  await ensureBucket();
  let response = await s3Request('PUT', objectPath(key), { body, contentType });
  // Bucket bị xoá trong lúc web đang chạy (ví dụ sau khi khôi phục sao lưu): tạo lại rồi gửi lại một lần.
  if (response.status === 404) {
    bucketReady = null;
    await ensureBucket();
    response = await s3Request('PUT', objectPath(key), { body, contentType });
  }
  if (!response.ok) throw new Error(`Không lưu được ảnh (${response.status})`);
}

/** Đọc tệp để máy chủ web trả cho trình duyệt hoặc app (MinIO chỉ nghe trong máy). Không có thì null. */
export async function getObject(
  key: string,
): Promise<{ body: Buffer; contentType: string } | null> {
  const response = await s3Request('GET', objectPath(key));
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Không đọc được tệp (${response.status})`);
  return {
    body: Buffer.from(await response.arrayBuffer()),
    contentType: response.headers.get('content-type') || 'application/octet-stream',
  };
}

// Link xem tệp trên web trỏ về chính máy chủ web (/tep/...), nên mở được ở mọi địa chỉ (tên miền, IP, đường hầm).
// Chữ ký chứng tỏ máy chủ đã kiểm quyền lúc cấp link, route còn đòi đăng nhập. Hạn 12 giờ để trang mở lâu vẫn
// xem được ảnh (link ký của MinIO chỉ 15 phút, trang mở quá 15 phút là ảnh lỗi).
export const FILE_LINK_PATH = '/tep/';
const FILE_LINK_TTL_SECONDS = 12 * 60 * 60;

function fileLinkSignature(key: string, expiresAt: number): Buffer {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error('Thiếu AUTH_SECRET');
  return createHmac('sha256', `seedgw-file-link:${secret}`).update(`${key}\n${expiresAt}`).digest();
}

export function fileLink(key: string, now = Date.now()): string {
  const expiresAt = Math.floor(now / 1000) + FILE_LINK_TTL_SECONDS;
  const signature = fileLinkSignature(key, expiresAt).toString('base64url');
  const path = key.split('/').map(encodeURIComponent).join('/');
  return `${FILE_LINK_PATH}${path}?han=${expiresAt}&ky=${signature}`;
}

/** Link còn hạn và đúng chữ ký do máy chủ này cấp. */
export function verifyFileLink(
  key: string,
  expiresAt: string | null,
  signature: string | null,
  now = Date.now(),
): boolean {
  if (!expiresAt || !signature || !/^\d{1,12}$/.test(expiresAt)) return false;
  const expires = Number(expiresAt);
  if (expires * 1000 < now) return false;
  const expected = fileLinkSignature(key, expires);
  const given = Buffer.from(signature, 'base64url');
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Kiểm tra kho ảnh còn trả lời, dùng cho trang kiểm tra sức khoẻ. */
export async function pingStorage(): Promise<boolean> {
  try {
    const response = await s3Request('HEAD', objectPath());
    // 404 là bucket chưa tạo (tạo khi có ảnh đầu tiên), MinIO vẫn đang chạy.
    return response.ok || response.status === 404;
  } catch {
    return false;
  }
}
