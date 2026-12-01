#!/usr/bin/env node
/**
 * D5: Thử tải API app (/api/mobile/*) qua HTTP có đăng nhập JWT thật.
 * Không thêm thư viện ngoài, dùng fetch và node:crypto có sẵn của Node LTS.
 *
 * Ví dụ chạy (trên môi trường thử hoặc CSDL tạm riêng):
 *   node scripts/load-test-mobile.mjs \
 *     --base-url=http://127.0.0.1:3099 \
 *     --prefix=LOAD \
 *     --count=30 \
 *     --password=LoadTest123 \
 *     --duration=30 \
 *     --batch-size=20
 *
 * Hoặc truyền danh sách mã tài khoản:
 *   node scripts/load-test-mobile.mjs --base-url=http://127.0.0.1:3099 --users=KD001,KD002 --password=...
 */

import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

function parseArgs(argv) {
  const map = new Map();
  for (const raw of argv) {
    if (!raw.startsWith('--')) continue;
    const eq = raw.indexOf('=');
    if (eq === -1) map.set(raw.slice(2), 'true');
    else map.set(raw.slice(2, eq), raw.slice(eq + 1));
  }
  return map;
}

const args = parseArgs(process.argv.slice(2));
const BASE_URL = (
  args.get('base-url') ||
  process.env.LOAD_BASE_URL ||
  'http://127.0.0.1:3099'
).replace(/\/$/, '');
const PASSWORD = args.get('password') || process.env.LOAD_PASSWORD || 'LoadTest123';
const DURATION_S = Number(args.get('duration') || process.env.LOAD_DURATION || 30);
const BATCH_SIZE = Number(args.get('batch-size') || process.env.LOAD_BATCH_SIZE || 20);
const THINK_MS = Number(args.get('think-ms') || process.env.LOAD_THINK_MS || 50);

const usersArg = args.get('users') || process.env.LOAD_USERS;
const prefix = args.get('prefix') || 'LOAD';
const count = Number(args.get('count') || 30);
const EMPLOYEE_CODES = usersArg
  ? usersArg
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  : Array.from({ length: count }, (_, i) => `${prefix}${String(i + 1).padStart(3, '0')}`);

const MONTH = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 7);

/** Lưu thời gian phản hồi và đếm lỗi cho từng endpoint. */
function createStats() {
  const buckets = new Map();
  const get = (name) => {
    let entry = buckets.get(name);
    if (!entry) {
      entry = { latencies: [], ok: 0, errors: 0, statusCounts: new Map(), sampleError: null };
      buckets.set(name, entry);
    }
    return entry;
  };
  return {
    record(name, ms, status, errorText) {
      const entry = get(name);
      entry.latencies.push(ms);
      entry.statusCounts.set(status, (entry.statusCounts.get(status) ?? 0) + 1);
      if (status >= 200 && status < 300) {
        entry.ok += 1;
      } else {
        entry.errors += 1;
        if (!entry.sampleError) entry.sampleError = `HTTP ${status}: ${errorText || ''}`.trim();
      }
    },
    entries() {
      return [...buckets.entries()];
    },
  };
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[idx] ?? 0;
}

async function timedFetch(url, options) {
  const start = performance.now();
  try {
    const res = await fetch(url, options);
    const text = await res.text();
    return { status: res.status, ms: performance.now() - start, text };
  } catch (error) {
    return {
      status: 0,
      ms: performance.now() - start,
      text: error instanceof Error ? error.message : String(error),
    };
  }
}

async function loginWorker(employeeCode, index, stats) {
  const deviceKey = `load-test-device-${employeeCode.toLowerCase()}-${String(index).padStart(3, '0')}`;
  const res = await timedFetch(`${BASE_URL}/api/mobile/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      employeeCode,
      password: PASSWORD,
      device: { key: deviceKey, name: `LoadBot ${employeeCode}`, platform: 'android' },
    }),
  });
  stats.record('POST /api/mobile/auth/login', res.ms, res.status, res.text);
  if (res.status !== 200) {
    throw new Error(`Dang nhap that bai cho ${employeeCode}: HTTP ${res.status} ${res.text}`);
  }
  const parsed = JSON.parse(res.text);
  return { employeeCode, token: parsed.accessToken, index };
}

function randomCoord(seed) {
  // Quanh khu vực Hà Nội, đủ phân bố để kiểm tra ô 20 km.
  const lat = 20.9 + ((seed * 17) % 300) / 1000;
  const lng = 105.7 + ((seed * 31) % 300) / 1000;
  return { lat, lng };
}

async function runWorker(session, deadlineMs, stats) {
  const headers = {
    authorization: `Bearer ${session.token}`,
    'content-type': 'application/json',
  };
  let seq = 0;
  let lastCheckInPayload = null;
  const baseTime = Date.now() - 3_600_000;

  while (Date.now() < deadlineMs) {
    seq += 1;
    const roll = (seq * 13 + session.index * 7) % 100;
    const coord = randomCoord(session.index * 1000 + seq);

    if (roll < 55) {
      // 55%: gửi lô điểm GPS (mô phỏng 300 người gửi 60s/lần).
      const points = Array.from({ length: BATCH_SIZE }, (_, i) => ({
        recordedAt: new Date(baseTime + (seq * BATCH_SIZE + i) * 5_000).toISOString(),
        lat: coord.lat + i * 0.0001,
        lng: coord.lng + i * 0.0001,
        accuracyM: 12,
        speedMps: 8.5,
        isMocked: false,
        isBackground: true,
      }));
      const res = await timedFetch(`${BASE_URL}/api/mobile/track-points`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ points }),
      });
      stats.record('POST /api/mobile/track-points', res.ms, res.status, res.text);
    } else if (roll < 70) {
      // 15%: tạo check-in (trong đó ~20% gửi lại cùng clientId để kiểm tra chống trùng).
      const replay = lastCheckInPayload && seq % 5 === 0;
      const payload = replay
        ? lastCheckInPayload
        : {
            clientId: randomUUID(),
            capturedAt: new Date().toISOString(),
            lat: coord.lat,
            lng: coord.lng,
            accuracyM: 15,
            isMocked: false,
            placeKind: 'OTHER',
            placeName: `Diem thu tai ${session.employeeCode}-${seq}`,
            note: 'Thu tai D5',
            addressOnPhoto: 'Ha Noi',
            dealerId: null,
            customerId: null,
            farReason: null,
            deviceIntegrity: 'OK',
            newDealer: null,
          };
      lastCheckInPayload = payload;
      const res = await timedFetch(`${BASE_URL}/api/mobile/check-ins`, {
        method: 'POST',
        headers: { ...headers, 'x-device-time': new Date().toISOString() },
        body: JSON.stringify(payload),
      });
      stats.record('POST /api/mobile/check-ins', res.ms, res.status, res.text);
    } else if (roll < 85) {
      // 15%: tìm đại lý gần tôi trên danh mục 15.800+ đại lý.
      const res = await timedFetch(
        `${BASE_URL}/api/mobile/dealers?lat=${coord.lat.toFixed(5)}&lng=${coord.lng.toFixed(5)}`,
        { method: 'GET', headers: { authorization: headers.authorization } },
      );
      stats.record('GET /api/mobile/dealers', res.ms, res.status, res.text);
    } else if (roll < 95) {
      // 10%: xem lịch sử check-in tháng hiện tại.
      const res = await timedFetch(`${BASE_URL}/api/mobile/check-ins?month=${MONTH}`, {
        method: 'GET',
        headers: { authorization: headers.authorization },
      });
      stats.record('GET /api/mobile/check-ins', res.ms, res.status, res.text);
    } else {
      // 5%: đọc tuyến đã duyệt.
      const res = await timedFetch(`${BASE_URL}/api/mobile/routes`, {
        method: 'GET',
        headers: { authorization: headers.authorization },
      });
      stats.record('GET /api/mobile/routes', res.ms, res.status, res.text);
    }

    if (THINK_MS > 0) {
      await new Promise((resolve) => setTimeout(resolve, THINK_MS));
    }
  }
}

async function main() {
  console.log(
    `Thu tai API app: ${BASE_URL}, ${EMPLOYEE_CODES.length} luong dong thoi, ${DURATION_S}s, lo ${BATCH_SIZE} diem GPS`,
  );
  const stats = createStats();

  // Đăng nhập lần lượt theo nhóm 10 để tránh đụng giới hạn tốc độ đăng nhập (D6: 30 lần / 15 phút / IP).
  // Lưu ý: máy thử tải nên đặt số tài khoản <= 25 hoặc dùng CSDL thử riêng để không chạm ngưỡng khoá IP của D6.
  const sessions = [];
  for (let i = 0; i < EMPLOYEE_CODES.length; i += 1) {
    const session = await loginWorker(EMPLOYEE_CODES[i], i, stats);
    sessions.push(session);
  }
  console.log(`Da dang nhap thanh cong ${sessions.length} tai khoan. Bat dau bom tai...`);

  const startedAt = performance.now();
  const deadlineMs = Date.now() + DURATION_S * 1000;
  await Promise.all(sessions.map((session) => runWorker(session, deadlineMs, stats)));
  const elapsedS = (performance.now() - startedAt) / 1000;

  let totalOk = 0;
  let totalErrors = 0;
  console.log('\nKet qua theo endpoint:');
  console.log(
    'Endpoint'.padEnd(34) +
      'OK'.padStart(7) +
      'Loi'.padStart(6) +
      'req/s'.padStart(8) +
      'p50ms'.padStart(8) +
      'p95ms'.padStart(8) +
      'p99ms'.padStart(8) +
      'maxms'.padStart(8),
  );
  console.log('-'.repeat(87));

  for (const [name, entry] of stats.entries()) {
    const sorted = [...entry.latencies].sort((a, b) => a - b);
    const total = entry.ok + entry.errors;
    totalOk += entry.ok;
    totalErrors += entry.errors;
    const rps = name.includes('/auth/login') ? 0 : total / elapsedS;
    console.log(
      name.padEnd(34) +
        String(entry.ok).padStart(7) +
        String(entry.errors).padStart(6) +
        rps.toFixed(1).padStart(8) +
        percentile(sorted, 50).toFixed(0).padStart(8) +
        percentile(sorted, 95).toFixed(0).padStart(8) +
        percentile(sorted, 99).toFixed(0).padStart(8) +
        (sorted[sorted.length - 1] ?? 0).toFixed(0).padStart(8),
    );
    if (entry.sampleError) console.log(`  Mau loi: ${entry.sampleError}`);
  }

  const workloadReqs =
    totalOk + totalErrors - (stats.entries().find(([n]) => n.includes('/auth/login'))?.[1].ok ?? 0);
  console.log('-'.repeat(87));
  console.log(
    `Tong: ${totalOk} thanh cong, ${totalErrors} loi, toc do trung binh ${(workloadReqs / elapsedS).toFixed(1)} req/s trong ${elapsedS.toFixed(1)}s`,
  );

  if (totalErrors > 0) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
