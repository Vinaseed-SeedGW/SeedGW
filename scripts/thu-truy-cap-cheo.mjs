#!/usr/bin/env node
/**
 * D6: Thử truy cập chéo phạm vi bằng tài khoản thật qua HTTP (trang web có đăng nhập Auth.js và API app có JWT).
 * Chỉ chạy trên bản web riêng nối CSDL tạm (không chạy trên dữ liệu thật vì bước tạo dữ liệu có ghi).
 *
 * Bước 1, tạo dữ liệu thử qua API app cho nhân viên đơn vị A và B (đồng ý vị trí, check-in, đề xuất đại lý mới,
 * hỗ trợ, chỉ tiêu, tuyến):
 *   node scripts/thu-truy-cap-cheo.mjs tao-du-lieu --base-url=http://127.0.0.1:3099 --password=...
 * Bước 2, lấy mã các bản ghi vừa tạo ra tệp JSON (xem mẫu ở cuối tệp), rồi thử:
 *   node scripts/thu-truy-cap-cheo.mjs kiem-tra --base-url=http://127.0.0.1:3099 --password=... --fixtures=d6.json
 *
 * Quy ước tài khoản (đổi bằng tham số cùng tên):
 *   --a-staff=NSC00172   nhân viên đơn vị A (phạm vi OWN)
 *   --b-staff=NSC00171   nhân viên đơn vị B (phạm vi OWN)
 *   --a-manager=D6QLA    Quản lý nhóm có nhân viên A (TEAM)
 *   --a-leader=D6LDA     Lãnh đạo đơn vị A (ORG_UNIT_TREE)
 *   --a-ops=D6QTA        Quản trị đơn vị A (ORG_UNIT_TREE)
 *   --admin=ADMIN        Quản trị hệ thống (ALL), dùng làm đối chứng
 *
 * Kết quả: mọi lượt tài khoản phía A mở dữ liệu phía B (và ngược lại) phải bị từ chối (3xx về /403 hoặc /login,
 * 401, 403, 404). Có lượt nào trả 2xx thì ghi LO và thoát mã 1. Lượt đúng chủ, Quản trị hệ thống phải mở được.
 */

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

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

const mode = process.argv[2];
const args = parseArgs(process.argv.slice(3));
const BASE = (args.get('base-url') || 'http://127.0.0.1:3099').replace(/\/$/, '');
const PASSWORD = args.get('password') || process.env.D6_PASSWORD;
if (!PASSWORD) {
  console.error('Thieu --password hoac bien D6_PASSWORD');
  process.exit(2);
}
if (/seedgw\.vinaseed\.com\.vn/.test(BASE)) {
  console.error('Khong chay tren may chu that. Dung ban web rieng noi CSDL tam.');
  process.exit(2);
}

const ACCOUNTS = {
  aStaff: { code: args.get('a-staff') || 'NSC00172', side: 'A', label: 'NV A' },
  bStaff: { code: args.get('b-staff') || 'NSC00171', side: 'B', label: 'NV B' },
  aManager: { code: args.get('a-manager') || 'D6QLA', side: 'A', label: 'QL A' },
  aLeader: { code: args.get('a-leader') || 'D6LDA', side: 'A', label: 'LD A' },
  aOps: { code: args.get('a-ops') || 'D6QTA', side: 'A', label: 'QT don vi A' },
  admin: { code: args.get('admin') || 'ADMIN', side: 'ALL', label: 'QT he thong' },
};

// ---------- HTTP ----------

async function call(path, { method = 'GET', token, cookies, json, form } = {}) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (cookies) headers.cookie = cookies.header();
  let body;
  if (json !== undefined) {
    headers['content-type'] = 'application/json';
    body = JSON.stringify(json);
  } else if (form) {
    headers['content-type'] = 'application/x-www-form-urlencoded';
    body = new URLSearchParams(form).toString();
  }
  const res = await fetch(`${BASE}${path}`, { method, headers, body, redirect: 'manual' });
  if (cookies) cookies.take(res);
  const text = await res.text();
  return { status: res.status, location: res.headers.get('location') ?? '', text };
}

function cookieJar() {
  const jar = new Map();
  return {
    take(res) {
      for (const line of res.headers.getSetCookie?.() ?? []) {
        const [pair] = line.split(';');
        const eq = pair.indexOf('=');
        const name = pair.slice(0, eq).trim();
        const value = pair.slice(eq + 1).trim();
        if (value === '' || /max-age=0/i.test(line)) jar.delete(name);
        else jar.set(name, value);
      }
    },
    header() {
      return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
    },
  };
}

async function mobileLogin(account) {
  const res = await call('/api/mobile/auth/login', {
    method: 'POST',
    json: {
      employeeCode: account.code,
      password: PASSWORD,
      device: {
        key: `d6-thu-truy-cap-${account.code.toLowerCase()}-0001`,
        name: `D6 ${account.code}`,
        platform: 'android',
      },
    },
  });
  if (res.status !== 200)
    throw new Error(`Dang nhap app ${account.code}: HTTP ${res.status} ${res.text}`);
  return JSON.parse(res.text).accessToken;
}

async function webLogin(account) {
  const cookies = cookieJar();
  const csrf = await call('/api/auth/csrf', { cookies });
  const { csrfToken } = JSON.parse(csrf.text);
  const res = await call('/api/auth/callback/credentials', {
    method: 'POST',
    cookies,
    form: {
      csrfToken,
      employeeCode: account.code,
      password: PASSWORD,
      callbackUrl: `${BASE}/hub`,
    },
  });
  if (res.status >= 400 || /error=/.test(res.location)) {
    throw new Error(`Dang nhap web ${account.code}: HTTP ${res.status} ${res.location}`);
  }
  const hub = await call('/hub', { cookies });
  if (hub.status !== 200) {
    throw new Error(`Dang nhap web ${account.code}: /hub HTTP ${hub.status} ${hub.location}`);
  }
  return cookies;
}

// ---------- Bước 1: tạo dữ liệu ----------

function nextMonday() {
  const now = new Date(Date.now() + 7 * 3_600_000);
  const day = now.getUTCDay();
  const delta = (8 - day) % 7 || 7;
  return new Date(now.getTime() + delta * 86_400_000).toISOString().slice(0, 10);
}

function nextMonth() {
  const now = new Date(Date.now() + 7 * 3_600_000);
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return next.toISOString().slice(0, 7);
}

function report(label, res) {
  const ok = res.status >= 200 && res.status < 300;
  console.log(
    `  ${ok ? 'OK ' : 'LOI'} ${label}: HTTP ${res.status}${ok ? '' : ` ${res.text.slice(0, 200)}`}`,
  );
  return ok;
}

async function createData() {
  const tokens = {};
  for (const [key, account] of Object.entries(ACCOUNTS)) {
    tokens[key] = await mobileLogin(account);
    const consent = await call('/api/mobile/consent', { token: tokens[key] });
    const version = JSON.parse(consent.text).version ?? JSON.parse(consent.text).currentVersion;
    report(
      `${account.code} dong y vi tri`,
      await call('/api/mobile/consent', {
        method: 'POST',
        token: tokens[key],
        json: { version: version ?? '2026-11-19', action: 'ACCEPT' },
      }),
    );
  }

  for (const key of ['aStaff', 'bStaff']) {
    const account = ACCOUNTS[key];
    const token = tokens[key];
    console.log(`Du lieu cua ${account.code}:`);
    // Chọn đại lý có Đơn vị phụ trách trùng đơn vị nhân viên (--dealer-a, --dealer-b). Đại lý gán cũ từ hệ thống
    // cũ có thể thuộc đơn vị khác, khi đó Lãnh đạo đơn vị đó xem được là đúng quy tắc K7b, không phải lỗ.
    const dealers = JSON.parse((await call('/api/mobile/dealers', { token })).text);
    const wanted = args.get(key === 'aStaff' ? 'dealer-a' : 'dealer-b');
    const dealer = (dealers.items ?? dealers).find((d) => !wanted || d.id === wanted);
    const customers = JSON.parse((await call('/api/mobile/customers', { token })).text);
    const customer = (customers.items ?? customers)[0];
    if (!dealer) throw new Error(`${account.code} khong co dai ly phu trach`);
    const base = {
      capturedAt: new Date().toISOString(),
      lat: dealer.lat ?? 21.0,
      lng: dealer.lng ?? 105.8,
      accuracyM: 10,
      isMocked: false,
      note: 'D6 thu truy cap cheo',
    };
    report(
      'check-in dai ly',
      await call('/api/mobile/check-ins', {
        method: 'POST',
        token,
        json: {
          ...base,
          clientId: randomUUID(),
          placeKind: 'DEALER',
          placeName: dealer.name,
          dealerId: dealer.id,
        },
      }),
    );
    if (customer) {
      report(
        'check-in khach hang',
        await call('/api/mobile/check-ins', {
          method: 'POST',
          token,
          json: {
            ...base,
            clientId: randomUUID(),
            placeKind: 'CUSTOMER',
            placeName: customer.name,
            customerId: customer.id,
          },
        }),
      );
    }
    const phone = `09${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;
    report(
      'check-in kem de xuat dai ly moi',
      await call('/api/mobile/check-ins', {
        method: 'POST',
        token,
        json: {
          ...base,
          clientId: randomUUID(),
          placeKind: 'OTHER',
          placeName: `D6 Dai ly moi ${account.code}`,
          newDealer: { name: `D6 Dai ly moi ${account.code}`, phone, address: 'D6 dia chi thu' },
        },
      }),
    );
    report(
      'yeu cau ho tro',
      await call('/api/mobile/support', {
        method: 'POST',
        token,
        json: {
          clientId: randomUUID(),
          type: 'QUESTION',
          title: `D6 thu ${account.code}`,
          body: 'D6 thu truy cap cheo',
        },
      }),
    );
    report(
      'dang ky chi tieu',
      await call('/api/mobile/targets', {
        method: 'POST',
        token,
        json: {
          month: nextMonth(),
          visitCountTarget: 40,
          dealerCoverageTarget: 20,
          fieldDaysTarget: 20,
          routeCompletionTarget: 80,
          salesKgTarget: 0,
          note: 'D6 thu',
        },
      }),
    );
    const monday = nextMonday();
    report(
      'dang ky tuyen',
      await call('/api/mobile/routes', {
        method: 'POST',
        token,
        json: {
          kind: 'WEEKLY',
          periodStart: monday,
          days: [{ day: monday, dealerIds: [dealer.id] }],
          note: 'D6 thu',
        },
      }),
    );
  }
}

// ---------- Bước 2: thử truy cập chéo ----------

function isRefused(res) {
  if ([401, 403, 404].includes(res.status)) return true;
  if (res.status >= 300 && res.status < 400) return /\/(403|login)\b/.test(res.location);
  return false;
}

function isAllowed(res) {
  return res.status === 200;
}

function checksFor(f) {
  // Mỗi mục: tên, cách gọi, quyền cần (để đoán lượt đúng phạm vi có mở được không).
  const pages = [
    ['Trang dai ly (Kinh doanh)', `/kinh-doanh/dai-ly/${f.dealerId}`],
    ['Trang dai ly (Quan tri)', `/quan-tri/dai-ly/${f.dealerId}`],
    ['Trang khach hang', `/kinh-doanh/khach-hang/${f.customerId}`],
    ['Trang tuyen', `/kinh-doanh/tuyen-vieng-tham/${f.routePlanId}`],
    ['Trang phieu tuyen', `/kinh-doanh/can-duyet/${f.routeApprovalCode}`],
    ['Trang phieu chi tieu', `/kinh-doanh/can-duyet/${f.targetApprovalCode}`],
    ['Trang ho tro (xu ly)', `/quan-tri/ho-tro/${f.supportCode}`],
    ['Giay xac nhan dong y', `/giay-xac-nhan-dong-y/${f.consentRecordId}`],
    ['Trang tai khoan', `/quan-tri/tai-khoan/${f.userId}`],
  ].map(([name, path]) => ({ name, kind: 'web', path }));
  const reads = [
    ['API phieu duyet (tuyen)', `/api/mobile/approvals/${f.routeApprovalCode}`],
    ['API phieu duyet (chi tieu)', `/api/mobile/approvals/${f.targetApprovalCode}`],
    ['API ho tro', `/api/mobile/support/${f.supportCode}`],
    ['API anh check-in', `/api/mobile/check-ins/${f.checkInClientId}/photo`],
  ].map(([name, path]) => ({ name, kind: 'app', path }));
  // Lượt ghi chỉ thử chéo phía, không thử với chủ để giữ nguyên dữ liệu.
  const writes = [
    {
      name: 'API tra loi ho tro',
      path: `/api/mobile/support/${f.supportCode}/messages`,
      json: { code: f.supportCode, clientId: randomUUID(), body: 'D6 tra loi cheo' },
    },
    { name: 'API mo lai ho tro', path: `/api/mobile/support/${f.supportCode}/reopen`, json: {} },
    {
      name: 'API duyet phieu tuyen',
      path: `/api/mobile/approvals/${f.routeApprovalCode}`,
      json: { decision: 'APPROVE', note: 'D6 duyet cheo' },
    },
    {
      name: 'API rut phieu chi tieu',
      path: `/api/mobile/approvals/${f.targetApprovalCode}/withdraw`,
      json: {},
    },
    {
      name: 'API duyet de xuat dai ly',
      path: `/api/mobile/dealer-proposals/review/${f.proposalId}`,
      json: { decision: 'REJECT', note: 'D6 tu choi cheo' },
    },
  ].map((w) => ({ ...w, kind: 'app-write', method: 'POST' }));
  return [...pages, ...reads, ...writes];
}

async function runChecks() {
  const fixtures = JSON.parse(readFileSync(args.get('fixtures'), 'utf8'));
  const sessions = {};
  for (const [key, account] of Object.entries(ACCOUNTS)) {
    sessions[key] = { token: await mobileLogin(account), cookies: await webLogin(account) };
  }

  const rows = [];
  for (const side of ['A', 'B']) {
    const f = fixtures[side];
    for (const check of checksFor(f)) {
      for (const [key, account] of Object.entries(ACCOUNTS)) {
        const cross = account.side !== 'ALL' && account.side !== side;
        if (check.kind === 'app-write' && !cross) continue;
        const s = sessions[key];
        const res =
          check.kind === 'web'
            ? await call(check.path, { cookies: s.cookies })
            : await call(check.path, { method: check.method, token: s.token, json: check.json });
        const owner = (side === 'A' && key === 'aStaff') || (side === 'B' && key === 'bStaff');
        let verdict;
        if (cross) verdict = isRefused(res) ? 'DUNG (chan)' : 'LO';
        else if (key === 'admin' || owner) {
          // Ảnh check-in thử không có tệp nên chủ cũng nhận 404; nhân viên không có quyền trang quản trị thì về /403.
          if (isAllowed(res) || (check.name === 'API anh check-in' && res.status === 404))
            verdict = 'DUNG (mo)';
          else if (owner && res.location.includes('/403')) verdict = 'khong co quyen trang';
          else verdict = 'CAN XEM';
        } else verdict = isAllowed(res) ? 'mo' : 'chan';
        rows.push({
          dulieu: side,
          muc: check.name,
          taikhoan: `${account.label} ${account.code}`,
          ketqua: `${res.status}${res.location ? ` ${res.location.replace(BASE, '')}` : ''}`,
          danhgia: verdict,
        });
      }
    }
  }

  const width = (k) => Math.max(k.length, ...rows.map((r) => String(r[k]).length));
  const keys = ['dulieu', 'muc', 'taikhoan', 'ketqua', 'danhgia'];
  console.log(keys.map((k) => k.padEnd(width(k))).join('  '));
  for (const r of rows) console.log(keys.map((k) => String(r[k]).padEnd(width(k))).join('  '));
  const leaks = rows.filter((r) => r.danhgia === 'LO');
  const review = rows.filter((r) => r.danhgia === 'CAN XEM');
  const crossCount = rows.filter((r) => r.danhgia === 'LO' || r.danhgia === 'DUNG (chan)').length;
  console.log(
    `\nLuot cheo pham vi: ${crossCount}, bi chan dung: ${crossCount - leaks.length}, LO: ${leaks.length}.`,
  );
  console.log(`Luot dung chu hoac Quan tri he thong khong mo duoc (CAN XEM): ${review.length}.`);
  if (leaks.length > 0) process.exit(1);
}

if (mode === 'tao-du-lieu') await createData();
else if (mode === 'kiem-tra') await runChecks();
else {
  console.error(
    'Dung: node scripts/thu-truy-cap-cheo.mjs tao-du-lieu|kiem-tra --base-url=... --password=...',
  );
  process.exit(2);
}

/*
Mẫu tệp --fixtures (mỗi phía là dữ liệu của nhân viên đơn vị đó):
{
  "A": {
    "userId": "...", "dealerId": "...", "customerId": "...", "routePlanId": "...",
    "routeApprovalCode": "...", "targetApprovalCode": "...", "supportCode": "HT-2026-00002",
    "consentRecordId": "...", "checkInClientId": "...", "proposalId": "..."
  },
  "B": { ... }
}
*/
