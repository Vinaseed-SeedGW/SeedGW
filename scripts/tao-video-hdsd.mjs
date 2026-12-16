// Tao video HDSD SeedGW (PA1) do phan giai 1280x720 tu Chrome headless + Canvas + WebAudio + MediaRecorder.
// Chay: node scripts/tao-video-hdsd.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT_DIR = join(ROOT, 'apps/web/public/hdsd');
const FONT_REG = join(ROOT, 'apps/web/src/app/fonts/UTMNeoSansIntel-Regular.woff2');
const FONT_BOLD = join(ROOT, 'apps/web/src/app/fonts/UTMNeoSansIntel-Bold.woff2');
const LOGO_WHITE = join(ROOT, 'apps/web/public/brand/seedgw-logo-white.svg');
const LOGO_COLOR = join(ROOT, 'apps/web/public/brand/seedgw-logo-color.svg');

function findBrowser() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error('Khong tim thay Chrome hoac Edge tren may.');
}

const CHAPTERS = [
  {
    id: 'intro',
    startSec: 0,
    durationSec: 10,
    label: '1. Giới thiệu & Đăng nhập',
    title: 'Đăng nhập SeedGW và xác nhận quyền vị trí',
    subtitle:
      'Đăng nhập bằng mã nhân viên và mật khẩu được cấp. Lần đầu truy cập: đổi mật khẩu và xác nhận Đồng ý chia sẻ vị trí để bắt đầu check-in.',
  },
  {
    id: 'mobile-checkin',
    startSec: 10,
    durationSec: 13,
    label: '2. App: Chụp ảnh Check-in',
    title: 'Chụp ảnh check-in tại điểm trên app điện thoại',
    subtitle:
      'Tại tab Hôm nay, bấm Chụp ảnh check-in hoặc Điểm gần tôi. Ảnh tự in ngày giờ, toạ độ và địa chỉ, đồng thời tự bật ghi hành trình GPS.',
  },
  {
    id: 'mobile-sync',
    startSec: 23,
    durationSec: 11,
    label: '3. App: Đồng bộ & Kết thúc ngày',
    title: 'Làm việc khi mất mạng, đồng bộ và Kết thúc ngày',
    subtitle:
      'Mất mạng vẫn check-in bình thường, dữ liệu tự gửi khi có mạng. Cuối ngày bấm Kết thúc ngày và kiểm tra mục Gửi lên máy chủ báo Đã gửi hết.',
  },
  {
    id: 'mobile-history-me',
    startSec: 34,
    durationSec: 11,
    label: '4. App: Lịch sử & Tab Tôi',
    title: 'Tra cứu Lịch sử 18 tháng và cài đặt ở tab Tôi',
    subtitle:
      'Tab Lịch sử lưu 18 tháng check-in kèm km và ảnh 45 ngày. Tại tab Tôi, giữ Quyền vị trí ở mức Luôn cho phép, gửi Hỗ trợ hoặc xem lại hướng dẫn.',
  },
  {
    id: 'web-checkin',
    startSec: 45,
    durationSec: 12,
    label: '5. Web: Danh sách Check-in',
    title: 'Theo dõi Check-in, lọc ngày, xem ảnh và Xuất Excel',
    subtitle:
      'Trên web, mở Check-in để xem 3 chỉ số nhanh, tìm nhân viên, lọc Từ ngày - Đến ngày, lọc dòng có cờ, bấm Xem ảnh, Xem hành trình hoặc Xuất Excel.',
  },
  {
    id: 'web-map',
    startSec: 57,
    durationSec: 11,
    label: '6. Web: Bản đồ hành trình',
    title: 'Kiểm tra tuyến di chuyển thực tế theo ngày trên Bản đồ',
    subtitle:
      'Mở Bản đồ, chọn Đơn vị, Nhân viên và Ngày. Xem tổng km, tuyến GPS và lộ trình đánh số 1, 2, 3. Bấm từng điểm để phóng tới vị trí và xem ảnh.',
  },
  {
    id: 'web-summary',
    startSec: 68,
    durationSec: 13,
    label: '7. Web: Trang Tổng hợp',
    title: 'Đọc KPI, tỷ lệ Hôm nay, biểu đồ và Xếp hạng ở Tổng hợp',
    subtitle:
      'Trang Tổng hợp hiển thị KPI so kỳ trước, ai đã đi hôm nay, xu hướng ngày, khung giờ check-in, cờ nghi vấn, bản đồ phủ và bảng Xếp hạng xuất Excel.',
  },
  {
    id: 'web-support-guide',
    startSec: 81,
    durationSec: 11,
    label: '8. Hỗ trợ, Quản trị & Hướng dẫn',
    title: 'Hỗ trợ nhanh, Hồ sơ, Quản trị và Hướng dẫn từng bước',
    subtitle:
      'Gặp sự cố hãy nhắn Zalo, gọi điện hoặc gửi phiếu tại trang Hỗ trợ. Bấm nút Hướng dẫn ở góc phải thanh xanh bất cứ lúc nào để mở lại tour từng trang.',
  },
];

const TOTAL_SEC = CHAPTERS.reduce((sum, ch) => sum + ch.durationSec, 0);

function buildHtml() {
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<title>SeedGW HDSD Renderer</title>
<style>
  html, body { margin: 0; padding: 0; background: #00311c; overflow: hidden; }
  canvas { display: block; width: 1280px; height: 720px; }
</style>
</head>
<body>
<canvas id="stage" width="1280" height="720"></canvas>
<script>
const CHAPTERS = ${JSON.stringify(CHAPTERS)};
const TOTAL_SEC = ${TOTAL_SEC};
const FONT = '"UTMNeoSans", sans-serif';

const C = {
  brand: '#005b36',
  brandDark: '#004327',
  brandDeep: '#00311c',
  emerald: '#0a8754',
  mint: '#10b981',
  mintBright: '#34d399',
  mintSoft: '#dcf7ec',
  olive: '#789a3d',
  warning: '#e8b909',
  warningSoft: '#fcf4d3',
  danger: '#b33131',
  dangerSoft: '#f7e6e6',
  canvas: '#f2f7f4',
  tint: '#ebf4ef',
  surface: '#ffffff',
  border: '#d6e2dc',
  text: '#0c1f17',
  muted: '#4c5e56',
};

function log(msg) {
  fetch('/log', { method: 'POST', body: msg }).catch(() => {});
}

function clamp(v, min = 0, max = 1) { return Math.max(min, Math.min(max, v)); }
function easeOut(t) { t = clamp(t); return 1 - Math.pow(1 - t, 3); }
function easeInOut(t) { t = clamp(t); return t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3)/2; }
function lerp(a, b, t) { return a + (b - a) * clamp(t); }

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function fillRoundRect(ctx, x, y, w, h, r, fill, stroke, lineWidth = 1) {
  roundRect(ctx, x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}

function drawText(ctx, text, x, y, { size = 16, bold = false, color = C.text, align = 'left', maxWidth } = {}) {
  ctx.font = (bold ? '700 ' : '400 ') + size + 'px ' + FONT;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  if (maxWidth) ctx.fillText(text, x, y, maxWidth);
  else ctx.fillText(text, x, y);
}

function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, opts) {
  ctx.font = (opts.bold ? '700 ' : '400 ') + (opts.size || 16) + 'px ' + FONT;
  ctx.fillStyle = opts.color || C.text;
  ctx.textAlign = opts.align || 'left';
  ctx.textBaseline = 'alphabetic';
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + ' ' + words[i] : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = words[i];
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
  return cy;
}

function drawPill(ctx, x, y, text, bg, fg, size = 13) {
  ctx.font = '700 ' + size + 'px ' + FONT;
  const w = ctx.measureText(text).width + 22;
  const h = size + 12;
  fillRoundRect(ctx, x, y, w, h, h / 2, bg);
  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.fillText(text, x + 11, y + h - 8);
  return w;
}

function drawSpotlight(ctx, x, y, w, h, pulse, label) {
  ctx.save();
  const glow = 6 + Math.sin(pulse * 6) * 3;
  ctx.shadowColor = 'rgba(16, 185, 129, 0.72)';
  ctx.shadowBlur = 18 + glow;
  roundRect(ctx, x - 4, y - 4, w + 8, h + 8, 16);
  ctx.strokeStyle = C.mintBright;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.restore();
  if (label) {
    ctx.font = '700 13px ' + FONT;
    const lw = ctx.measureText(label).width + 22;
    const lx = clamp(x, 24, 1256 - lw);
    const ly = y > 92 ? y - 36 : y + h + 12;
    fillRoundRect(ctx, lx, ly, lw, 28, 14, C.brandDeep, C.mintBright, 1.5);
    drawText(ctx, label, lx + 11, ly + 19, { size: 13, bold: true, color: '#ffffff' });
  }
}

function drawCursor(ctx, x, y, clickProgress = 0) {
  if (clickProgress > 0 && clickProgress < 1) {
    const r = 10 + easeOut(clickProgress) * 28;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(52, 211, 153, ' + (1 - clickProgress).toFixed(2) + ')';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 24);
  ctx.lineTo(6, 18);
  ctx.lineTo(12, 29);
  ctx.lineTo(16, 27);
  ctx.lineTo(10, 16);
  ctx.lineTo(18, 16);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = C.brandDeep;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawBackdrop(ctx, t) {
  const grad = ctx.createLinearGradient(0, 0, 1280, 720);
  grad.addColorStop(0, '#002a18');
  grad.addColorStop(0.55, '#00482b');
  grad.addColorStop(1, '#076d44');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);

  // Luoi sinh hoc nhe
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 1280; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 720); ctx.stroke();
  }
  for (let y = 0; y < 720; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke();
  }

  // Hai vong anh sang chuyen dong cham
  const orb1x = 180 + Math.sin(t * 0.4) * 35;
  const orb1y = 110 + Math.cos(t * 0.35) * 20;
  const r1 = ctx.createRadialGradient(orb1x, orb1y, 10, orb1x, orb1y, 260);
  r1.addColorStop(0, 'rgba(52, 211, 153, 0.22)');
  r1.addColorStop(1, 'rgba(52, 211, 153, 0)');
  ctx.fillStyle = r1;
  ctx.fillRect(0, 0, 1280, 720);

  const orb2x = 1080 + Math.cos(t * 0.3) * 30;
  const orb2y = 520 + Math.sin(t * 0.45) * 25;
  const r2 = ctx.createRadialGradient(orb2x, orb2y, 10, orb2x, orb2y, 240);
  r2.addColorStop(0, 'rgba(232, 185, 9, 0.16)');
  r2.addColorStop(1, 'rgba(232, 185, 9, 0)');
  ctx.fillStyle = r2;
  ctx.fillRect(0, 0, 1280, 720);
}

function drawTopBarChrome(ctx, logoWhite, chIdx, ch) {
  // Thanh tren cung cua video
  fillRoundRect(ctx, 28, 18, 1224, 52, 16, 'rgba(0, 32, 19, 0.56)', 'rgba(255,255,255,0.16)', 1);
  if (logoWhite && logoWhite.complete) {
    ctx.drawImage(logoWhite, 46, 31, 122, 26);
  }
  drawPill(ctx, 184, 30, 'HDSD SEEDGW', 'rgba(16, 185, 129, 0.25)', C.mintBright, 12);
  drawText(ctx, ch.label, 310, 49, { size: 15, bold: true, color: '#ffffff' });
  drawText(ctx, 'Phần ' + (chIdx + 1) + ' / ' + CHAPTERS.length, 1230, 49, {
    size: 14,
    bold: true,
    color: C.mintBright,
    align: 'right',
  });
}

function drawSubtitleBar(ctx, ch, totalElapsed) {
  fillRoundRect(ctx, 28, 606, 1224, 96, 18, 'rgba(0, 26, 15, 0.88)', 'rgba(52, 211, 153, 0.35)', 1.5);
  // Thanh tien do 8 phan
  const barX = 48, barY = 620, barW = 1184, barH = 5;
  fillRoundRect(ctx, barX, barY, barW, barH, 3, 'rgba(255,255,255,0.16)');
  const pct = clamp(totalElapsed / TOTAL_SEC);
  fillRoundRect(ctx, barX, barY, Math.max(8, barW * pct), barH, 3, C.mintBright);

  drawText(ctx, ch.title, 48, 649, { size: 18, bold: true, color: C.mintBright });
  drawWrappedText(ctx, ch.subtitle, 48, 675, 1184, 21, { size: 15, bold: false, color: '#ffffff' });
}

// Khung dien thoai dung cho Phan 1-4
function drawPhoneShell(ctx, x, y, w, h, logoWhite, activeTab) {
  fillRoundRect(ctx, x - 8, y - 8, w + 16, h + 16, 36, '#0b1e16', 'rgba(255,255,255,0.28)', 2);
  fillRoundRect(ctx, x, y, w, h, 28, C.canvas);
  // Header xanh SeedGW
  ctx.save();
  roundRect(ctx, x, y, w, h, 28);
  ctx.clip();
  const hg = ctx.createLinearGradient(x, y, x + w, y + 58);
  hg.addColorStop(0, C.brandDeep);
  hg.addColorStop(0.55, C.brand);
  hg.addColorStop(1, C.emerald);
  ctx.fillStyle = hg;
  ctx.fillRect(x, y, w, 56);
  if (logoWhite && logoWhite.complete) {
    ctx.drawImage(logoWhite, x + 16, y + 17, 106, 22);
  }
  drawPill(ctx, x + w - 98, y + 15, 'Hướng dẫn', 'rgba(255,255,255,0.16)', '#ffffff', 11);

  // Tab bar duoi day
  if (activeTab) {
    const ty = y + h - 56;
    fillRoundRect(ctx, x + 10, ty, w - 20, 48, 16, C.surface, C.border, 1);
    const tabs = [
      { key: 'today', label: 'Hôm nay' },
      { key: 'history', label: 'Lịch sử' },
      { key: 'me', label: 'Tôi' },
    ];
    const tw = (w - 28) / 3;
    tabs.forEach((tb, idx) => {
      const tx = x + 14 + idx * tw;
      const sel = tb.key === activeTab;
      if (sel) fillRoundRect(ctx, tx + 2, ty + 5, tw - 4, 38, 12, C.mintSoft);
      drawText(ctx, tb.label, tx + tw / 2, ty + 29, {
        size: 13,
        bold: sel,
        color: sel ? C.brand : C.muted,
        align: 'center',
      });
    });
  }
  ctx.restore();
}

// Khung trinh duyet Web dung cho Phan 5-8
function drawWebShell(ctx, x, y, w, h, logoWhite, activeMenu, urlText) {
  fillRoundRect(ctx, x, y, w, h, 18, C.canvas, 'rgba(255,255,255,0.28)', 1.5);
  ctx.save();
  roundRect(ctx, x, y, w, h, 18);
  ctx.clip();
  // Browser top strip
  ctx.fillStyle = '#e7efeb';
  ctx.fillRect(x, y, w, 30);
  ['#ef4444', '#f59e0b', '#10b981'].forEach((col, i) => {
    ctx.beginPath(); ctx.arc(x + 18 + i * 16, y + 15, 4.5, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
  });
  fillRoundRect(ctx, x + 78, y + 6, 440, 18, 9, '#ffffff');
  drawText(ctx, urlText, x + 90, y + 19, { size: 11, color: C.muted });

  // AppShell green topbar
  const by = y + 30;
  const g = ctx.createLinearGradient(x, by, x + w, by + 50);
  g.addColorStop(0, C.brandDeep);
  g.addColorStop(0.5, C.brand);
  g.addColorStop(1, C.emerald);
  ctx.fillStyle = g;
  ctx.fillRect(x, by, w, 50);
  if (logoWhite && logoWhite.complete) {
    ctx.drawImage(logoWhite, x + 18, by + 13, 110, 23);
  }
  const items = ['Check-in', 'Bản đồ', 'Tổng hợp', 'Hỗ trợ'];
  let mx = x + 152;
  items.forEach((label) => {
    const active = label === activeMenu;
    ctx.font = '700 13px ' + FONT;
    const iw = ctx.measureText(label).width + 26;
    if (active) fillRoundRect(ctx, mx, by + 10, iw, 30, 15, '#ffffff');
    drawText(ctx, label, mx + 13, by + 30, {
      size: 13,
      bold: true,
      color: active ? C.brand : 'rgba(255,255,255,0.9)',
    });
    mx += iw + 8;
  });

  // Nut Huong dan + UserMenu
  fillRoundRect(ctx, x + w - 256, by + 10, 96, 30, 15, 'rgba(255,255,255,0.16)', 'rgba(255,255,255,0.28)', 1);
  drawText(ctx, 'Hướng dẫn', x + w - 208, by + 30, { size: 12, bold: true, color: '#ffffff', align: 'center' });
  fillRoundRect(ctx, x + w - 150, by + 10, 134, 30, 15, 'rgba(255,255,255,0.16)');
  ctx.beginPath(); ctx.arc(x + w - 135, by + 25, 10, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
  drawText(ctx, 'A', x + w - 135, by + 29, { size: 11, bold: true, color: C.brand, align: 'center' });
  drawText(ctx, 'Nguyễn Văn An', x + w - 118, by + 29, { size: 12, bold: true, color: '#ffffff' });

  ctx.restore();
}

function drawBulletList(ctx, x, y, w, title, items, activeIdx) {
  fillRoundRect(ctx, x, y, w, 46 + items.length * 74, 20, 'rgba(255,255,255,0.94)', C.border, 1);
  drawText(ctx, title, x + 22, y + 32, { size: 18, bold: true, color: C.brand });
  items.forEach((item, idx) => {
    const iy = y + 48 + idx * 72;
    const active = idx === activeIdx;
    fillRoundRect(
      ctx,
      x + 14,
      iy,
      w - 28,
      62,
      14,
      active ? C.mintSoft : C.tint,
      active ? C.emerald : 'transparent',
      active ? 1.5 : 0,
    );
    ctx.beginPath();
    ctx.arc(x + 36, iy + 31, 13, 0, Math.PI * 2);
    ctx.fillStyle = active ? C.brand : C.border;
    ctx.fill();
    drawText(ctx, String(idx + 1), x + 36, iy + 36, {
      size: 13,
      bold: true,
      color: active ? '#ffffff' : C.text,
      align: 'center',
    });
    drawText(ctx, item.head, x + 58, iy + 26, { size: 14, bold: true, color: C.brand });
    drawText(ctx, item.desc, x + 58, iy + 47, { size: 13, color: C.muted, maxWidth: w - 92 });
  });
}

// ===== CAC CANH (8 PHAN) =====

function renderSceneIntro(ctx, t, logoWhite, logoColor) {
  const step = t < 3.5 ? 0 : t < 7 ? 1 : 2;
  // Ben trai: The chao mung & 3 buoc dau tien
  fillRoundRect(ctx, 48, 96, 610, 136, 22, 'rgba(255,255,255,0.12)', 'rgba(255,255,255,0.22)', 1);
  if (logoWhite && logoWhite.complete) ctx.drawImage(logoWhite, 74, 120, 210, 44);
  drawText(ctx, 'Hướng dẫn sử dụng toàn diện cho CBNV Vinaseed', 74, 192, {
    size: 20,
    bold: true,
    color: '#ffffff',
  });
  drawText(ctx, 'Gồm thao tác trên App điện thoại (Check-in thực địa) và Website (Theo dõi, Tổng hợp).', 74, 216, {
    size: 13,
    color: 'rgba(255,255,255,0.88)',
  });

  drawBulletList(
    ctx,
    48,
    252,
    610,
    'Chuẩn bị trước khi đi thị trường',
    [
      { head: 'Đăng nhập bằng Mã nhân viên', desc: 'Dùng chung 1 tài khoản cho cả App điện thoại và Website.' },
      { head: 'Đổi mật khẩu lần đầu', desc: 'Hệ thống yêu cầu đặt mật khẩu riêng để bảo vệ tài khoản.' },
      { head: 'Xác nhận Đồng ý chia sẻ vị trí', desc: 'Cấp quyền GPS Luôn cho phép để ghi hành trình không bị đứt.' },
    ],
    step,
  );

  // Ben phai: Man hinh dang nhap & dong y vi tri
  const px = 735, py = 96, pw = 490, ph = 486;
  fillRoundRect(ctx, px, py, pw, ph, 22, C.surface, C.border, 1.5);
  if (step < 2) {
    // Login form mockup
    if (logoColor && logoColor.complete) ctx.drawImage(logoColor, px + 145, py + 32, 200, 42);
    drawText(ctx, 'Đăng nhập SeedGW', px + pw / 2, py + 108, { size: 22, bold: true, color: C.brand, align: 'center' });
    drawText(ctx, 'Mã nhân viên', px + 48, py + 150, { size: 13, bold: true, color: C.muted });
    fillRoundRect(ctx, px + 48, py + 160, pw - 96, 44, 12, C.surface, step === 0 ? C.emerald : C.border, 1.8);
    drawText(ctx, 'VS0128', px + 62, py + 188, { size: 15, bold: true, color: C.text });

    drawText(ctx, 'Mật khẩu', px + 48, py + 230, { size: 13, bold: true, color: C.muted });
    fillRoundRect(ctx, px + 48, py + 240, pw - 96, 44, 12, C.surface, step === 1 ? C.emerald : C.border, 1.8);
    drawText(ctx, '********', px + 62, py + 269, { size: 15, bold: true, color: C.text });

    fillRoundRect(ctx, px + 48, py + 314, pw - 96, 48, 14, C.brand);
    drawText(ctx, 'Đăng nhập', px + pw / 2, py + 344, { size: 16, bold: true, color: '#ffffff', align: 'center' });

    fillRoundRect(ctx, px + 48, py + 388, pw - 96, 66, 14, C.mintSoft);
    drawText(ctx, 'Mẹo đăng nhập lần đầu', px + 64, py + 412, { size: 13, bold: true, color: C.brand });
    drawText(ctx, 'Quên mật khẩu? Liên hệ Quản trị đơn vị hoặc Phòng ĐMST&CĐS.', px + 64, py + 436, { size: 12, color: C.brand });

    if (step === 1) {
      drawSpotlight(ctx, px + 48, py + 314, pw - 96, 48, t, 'Bấm Đăng nhập');
      drawCursor(ctx, lerp(px + 340, px + 245, easeInOut((t - 3.5) / 1.5)), lerp(py + 420, py + 338, easeInOut((t - 3.5) / 1.5)), (t - 5.2) * 1.5);
    }
  } else {
    // Man Dong y chia se vi tri
    drawPill(ctx, px + 44, py + 36, 'XÁC NHẬN LẦN ĐẦU', C.mintSoft, C.brand, 12);
    drawText(ctx, 'Đồng ý chia sẻ vị trí khi check-in', px + 44, py + 94, { size: 20, bold: true, color: C.brand });
    drawWrappedText(
      ctx,
      'SeedGW chỉ ghi nhận vị trí khi bạn check-in hoặc bật ghi hành trình trong giờ làm việc, tự động dừng lúc cuối ngày. Bạn có thể xem lại biên bản hoặc rút lại bất cứ lúc nào.',
      px + 44,
      128 + py,
      pw - 88,
      22,
      { size: 14, color: C.text },
    );
    fillRoundRect(ctx, px + 44, py + 236, pw - 88, 94, 14, C.tint, C.border, 1);
    drawText(ctx, 'Vị trí GPS dùng cho:', px + 60, py + 262, { size: 13, bold: true, color: C.brand });
    drawText(ctx, '- In địa chỉ và toạ độ lên ảnh check-in thực tế', px + 60, py + 286, { size: 13, color: C.text });
    drawText(ctx, '- Tính km di chuyển và vẽ hành trình trong ngày', px + 60, py + 310, { size: 13, color: C.text });

    fillRoundRect(ctx, px + 44, py + 360, pw - 88, 48, 14, C.brand);
    drawText(ctx, 'Tôi đồng ý chia sẻ vị trí', px + pw / 2, py + 390, { size: 15, bold: true, color: '#ffffff', align: 'center' });
    drawSpotlight(ctx, px + 44, py + 360, pw - 88, 48, t, 'Bấm Đồng ý để vào app');
    drawCursor(ctx, px + 250, py + 384, (t - 7.8) * 1.4);
  }
}

function renderSceneMobileCheckIn(ctx, t, logoWhite) {
  const phase = t < 4.5 ? 0 : t < 9 ? 1 : 2;
  // Dien thoai 1: Tab Hom nay
  const p1x = 58, py = 94, pw = 310, ph = 492;
  drawPhoneShell(ctx, p1x, py, pw, ph, logoWhite, 'today');
  // Hero card
  const hy = py + 68;
  fillRoundRect(ctx, p1x + 14, hy, pw - 28, 224, 18, C.brand);
  drawPill(ctx, p1x + 26, hy + 14, 'Đang ghi hành trình', 'rgba(255,255,255,0.18)', '#ffffff', 11);
  drawText(ctx, 'Hành trình hôm nay', p1x + 26, hy + 66, { size: 18, bold: true, color: '#ffffff' });
  drawText(ctx, 'Lượt check-in đầu tự bật ghi GPS.', p1x + 26, hy + 86, { size: 12, color: 'rgba(255,255,255,0.85)' });
  fillRoundRect(ctx, p1x + 26, hy + 100, 122, 54, 12, 'rgba(255,255,255,0.14)');
  drawText(ctx, phase === 2 ? '3' : '2', p1x + 38, hy + 128, { size: 20, bold: true, color: '#ffffff' });
  drawText(ctx, 'Lượt check-in', p1x + 38, hy + 146, { size: 11, color: 'rgba(255,255,255,0.85)' });
  fillRoundRect(ctx, p1x + 158, hy + 100, 126, 54, 12, 'rgba(255,255,255,0.14)');
  drawText(ctx, phase === 2 ? '24,6' : '18,2', p1x + 170, hy + 128, { size: 20, bold: true, color: '#ffffff' });
  drawText(ctx, 'Km theo GPS', p1x + 170, hy + 146, { size: 11, color: 'rgba(255,255,255,0.85)' });
  fillRoundRect(ctx, p1x + 26, hy + 168, 154, 38, 12, '#ffffff');
  drawText(ctx, 'Chụp ảnh check-in', p1x + 103, hy + 192, { size: 13, bold: true, color: C.brand, align: 'center' });
  fillRoundRect(ctx, p1x + 188, hy + 168, 96, 38, 12, 'rgba(255,255,255,0.18)');
  drawText(ctx, 'Điểm gần tôi', p1x + 236, hy + 192, { size: 12, bold: true, color: '#ffffff', align: 'center' });

  // The Diem gan nhat chua ghe
  fillRoundRect(ctx, p1x + 14, hy + 236, pw - 28, 114, 16, C.surface, C.border, 1);
  drawText(ctx, 'Điểm gần nhất chưa ghé', p1x + 26, hy + 260, { size: 12, bold: true, color: C.brand });
  drawPill(ctx, p1x + 224, hy + 245, '120 m', C.mintSoft, C.brand, 11);
  drawText(ctx, 'Đại lý VTNN Minh Phát', p1x + 26, hy + 286, { size: 14, bold: true, color: C.text });
  drawText(ctx, 'QL1A, Huyện Yên Mô, Ninh Bình', p1x + 26, hy + 306, { size: 12, color: C.muted });
  fillRoundRect(ctx, p1x + 26, hy + 316, 140, 26, 8, C.brand);
  drawText(ctx, 'Check-in điểm này', p1x + 96, hy + 334, { size: 11, bold: true, color: '#ffffff', align: 'center' });

  // Dien thoai 2: Camera watermark -> chon diem
  const p2x = 414;
  drawPhoneShell(ctx, p2x, py, pw, ph, logoWhite, null);
  // Khung anh chup thuc te (minh hoa cua hang VTNN)
  fillRoundRect(ctx, p2x + 10, py + 66, pw - 20, 224, 16, '#1f4d3a');
  // Mai hien cua hang minh hoa
  fillRoundRect(ctx, p2x + 26, py + 94, pw - 52, 46, 8, C.brand, C.mintBright, 1.5);
  drawText(ctx, 'ĐẠI LÝ VTNN MINH PHÁT', p2x + pw / 2, py + 123, { size: 14, bold: true, color: '#ffffff', align: 'center' });
  fillRoundRect(ctx, p2x + 42, py + 148, 80, 68, 6, '#e6efeb');
  fillRoundRect(ctx, p2x + 134, py + 148, 134, 68, 6, '#ccded7');
  // Dai thong tin in truc tiep len anh (WatermarkStrip)
  fillRoundRect(ctx, p2x + 10, py + 222, pw - 20, 68, 10, 'rgba(0,0,0,0.68)');
  drawText(ctx, 'SeedGW - 11/12/2026 09:15', p2x + 20, py + 242, { size: 12, bold: true, color: C.mintBright });
  drawText(ctx, '20.1452, 105.9731 (sai số 8 m)', p2x + 20, py + 260, { size: 11, color: '#ffffff' });
  drawText(ctx, 'QL1A, Huyện Yên Mô, Ninh Bình', p2x + 20, py + 278, { size: 11, color: '#ffffff' });

  // Form chon diem & ghi chu ben duoi
  fillRoundRect(ctx, p2x + 12, py + 300, pw - 24, 180, 14, C.surface, C.border, 1);
  drawText(ctx, 'Nơi check-in', p2x + 24, py + 322, { size: 12, bold: true, color: C.brand });
  fillRoundRect(ctx, p2x + 24, py + 330, pw - 48, 34, 10, C.mintSoft, C.emerald, 1.2);
  drawText(ctx, 'Đại lý VTNN Minh Phát (120 m)', p2x + 34, py + 352, { size: 12, bold: true, color: C.brand });
  drawText(ctx, 'Ghi chú (không bắt buộc)', p2x + 24, py + 382, { size: 12, bold: true, color: C.muted });
  fillRoundRect(ctx, p2x + 24, py + 390, pw - 48, 32, 10, C.tint);
  drawText(ctx, 'Trao đổi vụ Đông Xuân, kiểm tồn giống', p2x + 34, py + 410, { size: 11, color: C.text });
  fillRoundRect(ctx, p2x + 24, py + 432, pw - 48, 38, 12, C.brand);
  drawText(ctx, phase === 2 ? 'Đã lưu check-in' : 'Lưu check-in', p2x + pw / 2, py + 456, { size: 14, bold: true, color: '#ffffff', align: 'center' });

  // Cot phai: 3 buoc thao tac chi tiet
  drawBulletList(
    ctx,
    766,
    132,
    466,
    '3 bước check-in chuẩn ngoài thị trường',
    [
      { head: 'Bước 1: Mở máy ảnh hoặc Điểm gần tôi', desc: 'Chạm Chụp ảnh check-in, hoặc chọn sẵn điểm từ Điểm gần tôi.' },
      { head: 'Bước 2: Chụp ảnh có in giờ và địa chỉ', desc: 'Đợi địa chỉ hiện rõ trên khung ngắm rồi bấm chụp, không sửa được.' },
      { head: 'Bước 3: Chọn điểm, ghi chú và Lưu', desc: 'Chưa có trong danh mục? Chọn Điểm khác và bật đề xuất điểm mới.' },
    ],
    phase,
  );

  if (phase === 0) {
    drawSpotlight(ctx, p1x + 26, hy + 168, 154, 38, t, 'Bấm Chụp ảnh check-in');
    drawCursor(ctx, p1x + 104, hy + 188, (t - 2) * 1.4);
  } else if (phase === 1) {
    drawSpotlight(ctx, p2x + 10, py + 222, pw - 20, 68, t, 'Ảnh tự in giờ, GPS, địa chỉ');
  } else {
    drawSpotlight(ctx, p2x + 24, py + 432, pw - 48, 38, t, 'Bấm Lưu check-in');
    drawCursor(ctx, p2x + 155, py + 451, (t - 10.2) * 1.5);
  }
}

function renderSceneMobileSync(ctx, t, logoWhite) {
  const synced = t >= 5.5;
  const p1x = 92, py = 94, pw = 324, ph = 492;
  drawPhoneShell(ctx, p1x, py, pw, ph, logoWhite, 'today');

  const hy = py + 68;
  fillRoundRect(ctx, p1x + 14, hy, pw - 28, 178, 18, C.brand);
  drawPill(
    ctx,
    p1x + 26,
    hy + 14,
    synced ? 'Chưa ghi hành trình' : 'Đang ghi hành trình',
    'rgba(255,255,255,0.18)',
    '#ffffff',
    11,
  );
  drawText(ctx, 'Hành trình hôm nay', p1x + 26, hy + 62, { size: 18, bold: true, color: '#ffffff' });
  drawText(ctx, '6 lượt check-in, 42,8 km theo GPS', p1x + 26, hy + 88, { size: 13, color: C.mintBright });
  fillRoundRect(ctx, p1x + 26, hy + 114, pw - 52, 42, 12, synced ? 'rgba(255,255,255,0.22)' : '#ffffff');
  drawText(ctx, synced ? 'Đã kết thúc ngày' : 'Kết thúc ngày', p1x + pw / 2, hy + 140, {
    size: 14,
    bold: true,
    color: synced ? '#ffffff' : C.brand,
    align: 'center',
  });

  // The Gui len may chu
  const cy = hy + 194;
  fillRoundRect(ctx, p1x + 14, cy, pw - 28, 152, 16, C.surface, synced ? C.emerald : C.warning, 1.5);
  drawText(ctx, 'Gửi lên máy chủ', p1x + 26, cy + 28, { size: 14, bold: true, color: C.brand });
  drawPill(
    ctx,
    p1x + pw - 126,
    cy + 12,
    synced ? 'Đã gửi hết' : 'Chờ gửi (2)',
    synced ? C.mintSoft : C.warningSoft,
    synced ? C.brand : C.text,
    11,
  );
  drawWrappedText(
    ctx,
    synced
      ? 'Mọi lượt check-in và điểm GPS hôm nay đã đồng bộ an toàn lên máy chủ.'
      : 'Đang mất mạng: 2 lượt check-in và 34 điểm GPS được lưu an toàn trên máy.',
    p1x + 26,
    cy + 62,
    pw - 52,
    20,
    { size: 13, color: C.text },
  );
  fillRoundRect(ctx, p1x + 26, cy + 106, 118, 34, 10, synced ? C.tint : C.brand);
  drawText(ctx, 'Gửi ngay', p1x + 85, cy + 128, { size: 13, bold: true, color: synced ? C.brand : '#ffffff', align: 'center' });

  drawBulletList(
    ctx,
    476,
    116,
    744,
    'Quy trình đồng bộ và kết thúc ngày đi thị trường',
    [
      { head: 'Đi vùng sóng yếu vẫn check-in bình thường', desc: 'Ảnh và toạ độ được lưu tạm trong máy, không mất dữ liệu khi mất 4G.' },
      { head: 'Không vuốt tắt app khi đang ghi hành trình', desc: 'Giữ app chạy nền để ghi đủ tuyến GPS giữa các điểm ghé thăm.' },
      { head: 'Bấm Kết thúc ngày khi hoàn thành công việc', desc: 'App dừng ghi GPS (hoặc tự dừng vào giờ quy định cuối ngày).' },
      { head: 'Kiểm tra mục Gửi lên máy chủ báo Đã gửi hết', desc: 'Nếu còn mục Chờ gửi, bật 4G/Wi-Fi và bấm Gửi ngay trước khi đăng xuất.' },
    ],
    synced ? 3 : t < 3 ? 0 : 2,
  );

  if (!synced) {
    drawSpotlight(ctx, p1x + 26, hy + 114, pw - 52, 42, t, 'Cuối ngày bấm Kết thúc ngày');
    drawCursor(ctx, p1x + 162, hy + 135, (t - 3.6) * 1.4);
  } else {
    drawSpotlight(ctx, p1x + 14, cy, pw - 28, 152, t, 'Kiểm tra báo Đã gửi hết');
  }
}

function renderSceneMobileHistoryMe(ctx, t, logoWhite) {
  const focusMe = t >= 5.5;
  // Phone 1: Tab Lich su
  const p1x = 56, py = 94, pw = 310, ph = 492;
  drawPhoneShell(ctx, p1x, py, pw, ph, logoWhite, 'history');
  fillRoundRect(ctx, p1x + 12, py + 66, pw - 24, 38, 10, C.surface, C.border, 1);
  drawText(ctx, '< Tháng trước', p1x + 22, py + 90, { size: 11, bold: true, color: C.brand });
  drawText(ctx, 'Tháng 12/2026', p1x + pw / 2, py + 90, { size: 13, bold: true, color: C.brand, align: 'center' });

  drawText(ctx, 'Thứ Sáu, 11/12/2026', p1x + 18, py + 128, { size: 13, bold: true, color: C.brand });
  drawText(ctx, '3 lượt, 24,6 km theo GPS', p1x + 18, py + 146, { size: 11, color: C.muted });

  const entries = [
    { time: '08:15', place: 'Đại lý Hùng Cường', leg: 'Lượt đầu ngày' },
    { time: '09:42', place: 'Đại lý Minh Phát', leg: '11,4 km theo đường từ lượt trước' },
    { time: '14:10', place: 'HTX Nông nghiệp Tân Thành', leg: '13,2 km theo đường từ lượt trước' },
  ];
  entries.forEach((e, i) => {
    const ey = py + 158 + i * 86;
    fillRoundRect(ctx, p1x + 12, ey, pw - 24, 78, 14, C.surface, C.border, 1);
    fillRoundRect(ctx, p1x + 22, ey + 14, 52, 26, 8, C.mintSoft);
    drawText(ctx, e.time, p1x + 48, ey + 31, { size: 12, bold: true, color: C.brand, align: 'center' });
    drawText(ctx, e.place, p1x + 84, ey + 28, { size: 13, bold: true, color: C.text, maxWidth: 196 });
    drawText(ctx, e.leg, p1x + 84, ey + 48, { size: 11, color: C.muted, maxWidth: 196 });
    drawText(ctx, 'Xem ảnh', p1x + pw - 24, ey + 66, { size: 11, bold: true, color: C.emerald, align: 'right' });
  });

  // Phone 2: Tab Toi
  const p2x = 408;
  drawPhoneShell(ctx, p2x, py, pw, ph, logoWhite, 'me');
  fillRoundRect(ctx, p2x + 14, py + 68, pw - 28, 76, 16, C.brand);
  drawText(ctx, 'Nguyễn Văn An', p2x + 28, py + 100, { size: 16, bold: true, color: '#ffffff' });
  drawText(ctx, 'VS0128 - Chi nhánh Đồng bằng Sông Hồng', p2x + 28, py + 122, { size: 11, color: 'rgba(255,255,255,0.85)' });

  // Quyen vi tri
  fillRoundRect(ctx, p2x + 14, py + 156, pw - 28, 92, 14, C.surface, C.emerald, 1.4);
  drawText(ctx, 'Quyền vị trí', p2x + 26, py + 180, { size: 14, bold: true, color: C.brand });
  drawPill(ctx, p2x + pw - 134, py + 164, 'Luôn cho phép', C.mintSoft, C.brand, 11);
  drawText(ctx, 'App ghi được hành trình cả khi tắt màn hình.', p2x + 26, py + 206, { size: 12, color: C.muted });
  drawText(ctx, 'Mở Cài đặt', p2x + 26, py + 232, { size: 12, bold: true, color: C.emerald });

  // Ho tro & Huong dan
  fillRoundRect(ctx, p2x + 14, py + 260, pw - 28, 74, 14, C.surface, C.border, 1);
  drawText(ctx, 'Hỗ trợ', p2x + 26, py + 284, { size: 14, bold: true, color: C.brand });
  drawText(ctx, 'Gửi yêu cầu khi app lỗi, xem trả lời ngay trên app.', p2x + 26, py + 306, { size: 11, color: C.muted });

  fillRoundRect(ctx, p2x + 14, py + 344, pw - 28, 42, 12, C.mintSoft, C.emerald, 1);
  drawText(ctx, 'Hướng dẫn sử dụng (xem lại từng bước)', p2x + 26, py + 370, { size: 12, bold: true, color: C.brand });

  fillRoundRect(ctx, p2x + 14, py + 394, pw - 28, 34, 12, C.surface, C.border, 1);
  drawText(ctx, 'Đồng ý của tôi, giấy xác nhận', p2x + 26, py + 416, { size: 12, bold: true, color: C.brand });

  drawBulletList(
    ctx,
    760,
    132,
    472,
    'Tra cứu Lịch sử và kiểm tra Tab Tôi',
    [
      { head: 'Tab Lịch sử: lưu 18 tháng', desc: 'Xem theo từng tháng, từng ngày, km chặng và mở lại ảnh trong 45 ngày.' },
      { head: 'Tab Tôi: giữ Quyền vị trí Luôn cho phép', desc: 'Nếu báo Khi dùng app, bấm Mở Cài đặt để chọn Luôn luôn.' },
      { head: 'Gửi Hỗ trợ và xem lại Hướng dẫn', desc: 'Mất mạng vẫn soạn được yêu cầu hỗ trợ; mở lại tour app bất cứ lúc nào.' },
    ],
    focusMe ? (t > 8.5 ? 2 : 1) : 0,
  );

  if (!focusMe) {
    drawSpotlight(ctx, p1x + 12, py + 158, pw - 24, 250, t, 'Lịch sử theo ngày và km');
  } else if (t < 8.5) {
    drawSpotlight(ctx, p2x + 14, py + 156, pw - 28, 92, t, 'Luôn cho phép GPS');
  } else {
    drawSpotlight(ctx, p2x + 14, py + 344, pw - 28, 42, t, 'Mở lại hướng dẫn app');
  }
}

function renderSceneWebCheckIn(ctx, t, logoWhite) {
  const wx = 44, wy = 88, ww = 1192, wh = 502;
  drawWebShell(ctx, wx, wy, ww, wh, logoWhite, 'Check-in', 'seedgw.vinaseed.com.vn/kinh-doanh/check-in');

  const cy = wy + 96;
  drawText(ctx, 'Check-in', wx + 28, cy + 16, { size: 22, bold: true, color: C.brand });
  drawText(ctx, 'Các lượt check-in nhân viên gửi từ app, kèm địa chỉ, ảnh và km.', wx + 28, cy + 36, { size: 12, color: C.muted });

  // 3 KPI cards
  const kpis = [
    { label: 'TỔNG LƯỢT CHECK-IN', val: '1.248', color: C.brand },
    { label: 'KM THEO ĐƯỜNG ĐI', val: '8.420,5 km', color: C.emerald },
    { label: 'KM THEO GPS', val: '8.195,2 km', color: C.olive },
  ];
  kpis.forEach((k, i) => {
    const kx = wx + 28 + i * 384;
    fillRoundRect(ctx, kx, cy + 50, 366, 72, 16, C.surface, C.border, 1);
    drawText(ctx, k.label, kx + 20, cy + 76, { size: 11, bold: true, color: C.muted });
    drawText(ctx, k.val, kx + 20, cy + 108, { size: 24, bold: true, color: k.color });
  });

  // Toolbar
  const ty = cy + 134;
  fillRoundRect(ctx, wx + 28, ty, ww - 56, 52, 14, C.surface, C.border, 1);
  fillRoundRect(ctx, wx + 40, ty + 10, 270, 32, 10, C.tint, C.border, 1);
  drawText(ctx, 'Tìm nhân viên theo tên hoặc mã...', wx + 54, ty + 31, { size: 12, color: C.muted });
  fillRoundRect(ctx, wx + 324, ty + 10, 150, 32, 10, C.surface, C.border, 1);
  drawText(ctx, 'Từ: 01/12/2026', wx + 338, ty + 31, { size: 12, color: C.text });
  fillRoundRect(ctx, wx + 486, ty + 10, 150, 32, 10, C.surface, C.border, 1);
  drawText(ctx, 'Đến: 11/12/2026', wx + 500, ty + 31, { size: 12, color: C.text });
  fillRoundRect(ctx, wx + 648, ty + 10, 180, 32, 10, C.surface, C.border, 1);
  drawText(ctx, 'Lọc dòng có cờ', wx + 662, ty + 31, { size: 12, color: C.text });
  fillRoundRect(ctx, wx + ww - 166, ty + 10, 124, 32, 10, C.brand);
  drawText(ctx, 'Xuất Excel', wx + ww - 104, ty + 31, { size: 12, bold: true, color: '#ffffff', align: 'center' });

  // Table rows
  const tableY = ty + 62;
  fillRoundRect(ctx, wx + 28, tableY, ww - 56, 198, 14, C.surface, C.border, 1);
  fillRoundRect(ctx, wx + 28, tableY, ww - 56, 36, 14, C.tint);
  const cols = ['NHÂN VIÊN', 'THỜI GIAN', 'NƠI CHECK-IN', 'ĐỊA CHỈ', 'KM ĐƯỜNG', 'ẢNH'];
  const colX = [44, 250, 440, 680, 960, 1068];
  cols.forEach((c, idx) => drawText(ctx, c, wx + colX[idx], tableY + 23, { size: 11, bold: true, color: C.brand }));

  const rows = [
    { emp: 'Nguyễn Văn An', code: 'VS0128', time: '11/12 09:15', place: 'Đại lý Minh Phát', addr: 'QL1A, Yên Mô, Ninh Bình', km: '11,4' },
    { emp: 'Trần Thị Bình', code: 'VS0204', time: '11/12 09:02', place: 'Cửa hàng VTNN Hòa Bình', addr: 'TP Nam Định, Nam Định', km: '8,7' },
    { emp: 'Lê Minh Cường', code: 'VS0311', time: '11/12 08:40', place: 'HTX Nông nghiệp Tân Thành', addr: 'Đông Hưng, Thái Bình', km: '15,2' },
  ];
  rows.forEach((r, idx) => {
    const ry = tableY + 46 + idx * 50;
    drawText(ctx, r.emp, wx + 44, ry + 16, { size: 13, bold: true, color: C.text });
    drawText(ctx, r.code, wx + 44, ry + 34, { size: 11, color: C.muted });
    drawText(ctx, r.time, wx + 250, ry + 16, { size: 12, bold: true, color: C.text });
    drawPill(ctx, wx + 250, ry + 22, 'Xem hành trình', C.mintSoft, C.brand, 10);
    drawText(ctx, r.place, wx + 440, ry + 24, { size: 13, bold: true, color: C.text });
    drawText(ctx, r.addr, wx + 680, ry + 24, { size: 12, color: C.muted });
    drawText(ctx, r.km, wx + 976, ry + 24, { size: 13, bold: true, color: C.brand });
    fillRoundRect(ctx, wx + 1068, ry + 6, 74, 28, 14, C.surface, C.emerald, 1.2);
    drawText(ctx, 'Xem ảnh', wx + 1105, ry + 24, { size: 11, bold: true, color: C.brand, align: 'center' });
  });

  // Spotlight sequence
  if (t < 3.5) {
    drawSpotlight(ctx, wx + 28, cy + 50, ww - 56, 72, t, 'Chỉ số cộng dồn theo bộ lọc');
  } else if (t < 7.5) {
    drawSpotlight(ctx, wx + 28, ty, ww - 56, 52, t, 'Tìm kiếm, lọc ngày, lọc cờ và Xuất Excel');
    drawCursor(ctx, wx + ww - 104, ty + 26, (t - 5.5) * 1.4);
  } else {
    drawSpotlight(ctx, wx + 246, tableY + 46, 120, 48, t, 'Bấm Xem hành trình hoặc Xem ảnh');
    // Pop-up xem anh minh hoa
    fillRoundRect(ctx, wx + 700, tableY - 40, 420, 232, 18, C.surface, C.emerald, 2);
    drawText(ctx, 'Ảnh check-in - Đại lý Minh Phát', wx + 720, tableY - 12, { size: 14, bold: true, color: C.brand });
    fillRoundRect(ctx, wx + 720, tableY + 2, 380, 170, 12, '#1f4d3a');
    fillRoundRect(ctx, wx + 720, tableY + 124, 380, 48, 8, 'rgba(0,0,0,0.68)');
    drawText(ctx, 'SeedGW - 11/12/2026 09:15 - QL1A, Yên Mô, Ninh Bình', wx + 734, tableY + 152, { size: 12, bold: true, color: C.mintBright });
  }
}

function renderSceneWebMap(ctx, t, logoWhite) {
  const wx = 44, wy = 88, ww = 1192, wh = 502;
  drawWebShell(ctx, wx, wy, ww, wh, logoWhite, 'Bản đồ', 'seedgw.vinaseed.com.vn/kinh-doanh/ban-do');

  const cy = wy + 96;
  // Filter bar
  fillRoundRect(ctx, wx + 28, cy, ww - 56, 56, 14, C.surface, C.border, 1);
  drawText(ctx, 'Đơn vị: Chi nhánh ĐBSH', wx + 46, cy + 34, { size: 13, bold: true, color: C.text });
  drawText(ctx, 'Nhân viên: VS0128, Nguyễn Văn An', wx + 290, cy + 34, { size: 13, bold: true, color: C.brand });
  drawText(ctx, 'Ngày: 11/12/2026', wx + 610, cy + 34, { size: 13, bold: true, color: C.text });
  fillRoundRect(ctx, wx + ww - 208, cy + 12, 164, 32, 10, C.surface, C.emerald, 1.3);
  drawText(ctx, 'Xuất Excel ngày này', wx + ww - 126, cy + 33, { size: 12, bold: true, color: C.brand, align: 'center' });

  // Summary strip
  const sy = cy + 68;
  const stats = [
    { l: 'Lượt check-in', v: '3' },
    { l: 'Km theo đường', v: '24,6 km' },
    { l: 'Km theo GPS', v: '23,8 km' },
    { l: 'Ghi hành trình', v: '08:05 tới 16:40' },
    { l: 'Đoạn đứt', v: '0' },
  ];
  stats.forEach((s, i) => {
    const sx = wx + 28 + i * 229;
    fillRoundRect(ctx, sx, sy, 218, 56, 12, C.surface, C.border, 1);
    drawText(ctx, s.l, sx + 14, sy + 22, { size: 11, bold: true, color: C.muted });
    drawText(ctx, s.v, sx + 14, sy + 44, { size: 15, bold: true, color: C.brand });
  });

  // Map canvas (left 2/3) + Timeline (right 1/3)
  const my = sy + 68, mh = 264;
  fillRoundRect(ctx, wx + 28, my, 744, mh, 16, '#dff0e6', C.border, 1.5);
  // Ve duong pho nen nhe
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(wx + 48, my + 220); ctx.lineTo(wx + 750, my + 70); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wx + 220, my + 20); ctx.lineTo(wx + 460, my + 250); ctx.stroke();

  // Tuyen GPS dong (animate theo t)
  const pts = [
    { x: wx + 130, y: my + 196, n: 1, name: 'Đại lý Hùng Cường', time: '08:15' },
    { x: wx + 382, y: my + 138, n: 2, name: 'Đại lý Minh Phát', time: '09:42' },
    { x: wx + 628, y: my + 78, n: 3, name: 'HTX Tân Thành', time: '14:10' },
  ];
  const prog = easeInOut(clamp((t - 1) / 5));
  ctx.strokeStyle = C.brand;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  if (prog > 0) {
    const p1 = clamp(prog * 2);
    ctx.lineTo(lerp(pts[0].x, pts[1].x, p1), lerp(pts[0].y, pts[1].y, p1));
  }
  if (prog > 0.5) {
    const p2 = clamp((prog - 0.5) * 2);
    ctx.lineTo(lerp(pts[1].x, pts[2].x, p2), lerp(pts[1].y, pts[2].y, p2));
  }
  ctx.stroke();

  const selectedIdx = t > 7 ? 1 : t > 4 ? 2 : 0;
  pts.forEach((p, idx) => {
    const sel = idx === selectedIdx;
    ctx.beginPath();
    ctx.arc(p.x, p.y, sel ? 18 : 14, 0, Math.PI * 2);
    ctx.fillStyle = sel ? C.emerald : C.brand;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    drawText(ctx, String(p.n), p.x, p.y + 5, { size: 13, bold: true, color: '#ffffff', align: 'center' });
    fillRoundRect(ctx, p.x - 56, p.y - 44, 134, 24, 8, 'rgba(255,255,255,0.95)', C.border, 1);
    drawText(ctx, p.time + ' - ' + p.name.slice(0, 14), p.x - 48, p.y - 28, { size: 10, bold: true, color: C.text });
  });

  // Timeline right panel
  const tx = wx + 786, tw = 378;
  fillRoundRect(ctx, tx, my, tw, mh, 16, C.surface, C.border, 1);
  drawText(ctx, 'Lộ trình check-in', tx + 18, my + 28, { size: 15, bold: true, color: C.brand });
  drawPill(ctx, tx + tw - 82, my + 12, '3 điểm', C.mintSoft, C.brand, 11);
  pts.forEach((p, idx) => {
    const iy = my + 48 + idx * 68;
    const sel = idx === selectedIdx;
    fillRoundRect(ctx, tx + 14, iy, tw - 28, 58, 12, sel ? C.mintSoft : C.surface, sel ? C.emerald : C.border, sel ? 1.5 : 1);
    ctx.beginPath(); ctx.arc(tx + 36, iy + 29, 13, 0, Math.PI * 2); ctx.fillStyle = sel ? C.brand : C.tint; ctx.fill();
    drawText(ctx, String(p.n), tx + 36, iy + 34, { size: 12, bold: true, color: sel ? '#ffffff' : C.brand, align: 'center' });
    drawText(ctx, p.time + '  ' + p.name, tx + 58, iy + 25, { size: 13, bold: true, color: C.text });
    drawText(ctx, idx === 0 ? 'Lượt đầu ngày' : idx === 1 ? '11,4 km theo đường' : '13,2 km theo đường', tx + 58, iy + 45, { size: 11, color: C.muted });
  });

  if (t < 3.2) {
    drawSpotlight(ctx, wx + 28, cy, ww - 56, 56, t, 'Chọn nhân viên, ngày và Xuất Excel');
  } else if (t < 7) {
    drawSpotlight(ctx, wx + 28, my, 744, mh, t, 'Tuyến GPS và thứ tự check-in 1, 2, 3');
  } else {
    drawSpotlight(ctx, tx, my, tw, mh, t, 'Bấm từng điểm trong lộ trình để phóng tới');
    drawCursor(ctx, tx + 190, my + 145, (t - 7.6) * 1.5);
  }
}

function renderSceneWebSummary(ctx, t, logoWhite) {
  const wx = 44, wy = 88, ww = 1192, wh = 502;
  drawWebShell(ctx, wx, wy, ww, wh, logoWhite, 'Tổng hợp', 'seedgw.vinaseed.com.vn/kinh-doanh/tong-hop');

  const cy = wy + 92;
  // Filter bar
  fillRoundRect(ctx, wx + 28, cy, ww - 56, 48, 14, C.surface, C.border, 1);
  drawText(ctx, 'Từ 01/12/2026 tới 11/12/2026   |   Đơn vị: Tất cả   |   Nhân viên: Tất cả', wx + 46, cy + 29, {
    size: 13,
    bold: true,
    color: C.text,
  });
  drawPill(ctx, wx + ww - 208, cy + 12, 'Cập nhật tự động', C.mintSoft, C.brand, 11);

  // 4 KPI cards
  const ky = cy + 58;
  const kpis = [
    { l: 'LƯỢT CHECK-IN', v: '1.248', ch: 'Tăng 18% so kỳ trước', good: true },
    { l: 'NHÂN VIÊN ĐÃ CHECK-IN', v: '286/320', ch: 'Tăng 6% so kỳ trước', good: true },
    { l: 'KM THEO ĐƯỜNG', v: '8.420,5', ch: 'Tăng 12% so kỳ trước', good: true },
    { l: 'LƯỢT CÓ CỜ NGHI VẤN', v: '14', ch: 'Giảm 22% so kỳ trước', good: true },
  ];
  kpis.forEach((k, i) => {
    const kx = wx + 28 + i * 288;
    fillRoundRect(ctx, kx, ky, 274, 86, 16, C.surface, C.border, 1);
    drawText(ctx, k.l, kx + 16, ky + 24, { size: 10, bold: true, color: C.muted });
    drawText(ctx, k.v, kx + 16, ky + 56, { size: 24, bold: true, color: C.brand });
    drawPill(ctx, kx + 16, ky + 62, k.ch, C.mintSoft, C.brand, 10);
  });

  // Row 2: Hom nay Donut (left) + Daily Bar Chart (mid) + Ranking (right)
  const ry = ky + 98, rh = 242;
  // Block 1: Hom nay
  fillRoundRect(ctx, wx + 28, ry, 280, rh, 16, C.surface, C.border, 1);
  drawText(ctx, 'Hôm nay', wx + 46, ry + 28, { size: 15, bold: true, color: C.brand });
  drawText(ctx, 'Hôm nay ai đã đi thị trường?', wx + 46, ry + 46, { size: 11, color: C.muted });
  const cx = wx + 168, cyD = ry + 132;
  ctx.beginPath(); ctx.arc(cx, cyD, 54, 0, Math.PI * 2); ctx.strokeStyle = C.tint; ctx.lineWidth = 18; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cyD, 54, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.84 * easeOut(clamp(t / 2)));
  ctx.strokeStyle = C.brand; ctx.lineWidth = 18; ctx.stroke();
  drawText(ctx, '84%', cx, cyD + 8, { size: 22, bold: true, color: C.brand, align: 'center' });
  drawText(ctx, '268/320 người đã check-in', cx, ry + 218, { size: 12, bold: true, color: C.muted, align: 'center' });

  // Block 2: Bieu do theo ngay + Gio check-in
  fillRoundRect(ctx, wx + 322, ry, 444, rh, 16, C.surface, C.border, 1);
  drawText(ctx, 'Lượt check-in theo thời gian', wx + 340, ry + 28, { size: 15, bold: true, color: C.brand });
  drawText(ctx, 'Ngày nào đi nhiều, ngày nào đi ít?', wx + 340, ry + 46, { size: 11, color: C.muted });
  const vals = [78, 112, 136, 94, 148, 126, 164, 152, 118, 140];
  vals.forEach((v, idx) => {
    const bh = (v / 170) * 140 * easeOut(clamp((t - 0.4) / 1.8));
    const bx = wx + 350 + idx * 40;
    const by = ry + 206 - bh;
    const bg = ctx.createLinearGradient(bx, by, bx, ry + 206);
    bg.addColorStop(0, C.mint);
    bg.addColorStop(1, C.brand);
    fillRoundRect(ctx, bx, by, 26, Math.max(4, bh), 6, bg);
    drawText(ctx, String(idx + 2) + '/12', bx + 13, ry + 224, { size: 10, color: C.muted, align: 'center' });
  });

  // Block 3: Xep hang nhan vien
  fillRoundRect(ctx, wx + 780, ry, 384, rh, 16, C.surface, C.border, 1);
  drawText(ctx, 'Xếp hạng nhân viên', wx + 798, ry + 28, { size: 15, bold: true, color: C.brand });
  fillRoundRect(ctx, wx + 1066, ry + 10, 86, 26, 8, C.surface, C.emerald, 1.2);
  drawText(ctx, 'Xuất Excel', wx + 1109, ry + 27, { size: 11, bold: true, color: C.brand, align: 'center' });

  const ranks = [
    { name: 'Nguyễn Văn An', v: 46, pct: 1.0 },
    { name: 'Trần Thị Bình', v: 42, pct: 0.91 },
    { name: 'Lê Minh Cường', v: 39, pct: 0.85 },
    { name: 'Phạm Quốc Dũng', v: 35, pct: 0.76 },
    { name: 'Hoàng Thu Hà', v: 31, pct: 0.67 },
  ];
  ranks.forEach((r, idx) => {
    const riy = ry + 52 + idx * 36;
    drawText(ctx, (idx + 1) + '. ' + r.name, wx + 798, riy + 14, { size: 12, bold: true, color: C.text });
    fillRoundRect(ctx, wx + 936, riy + 4, 168, 12, 6, C.tint);
    fillRoundRect(ctx, wx + 936, riy + 4, 168 * r.pct * easeOut(clamp((t - 1) / 2)), 12, 6, C.emerald);
    drawText(ctx, String(r.v), wx + 1146, riy + 14, { size: 12, bold: true, color: C.brand, align: 'right' });
  });

  if (t < 3.2) {
    drawSpotlight(ctx, wx + 28, cy, ww - 56, 48, t, 'Lọc kỳ tối đa 366 ngày, Đơn vị và Nhân viên');
  } else if (t < 6.4) {
    drawSpotlight(ctx, wx + 28, ky, ww - 56, 86, t, '4 thẻ KPI tự động so sánh kỳ liền trước');
  } else if (t < 9.6) {
    drawSpotlight(ctx, wx + 28, ry, 738, rh, t, 'Tỷ lệ đi thị trường Hôm nay và Biểu đồ xu hướng');
  } else {
    drawSpotlight(ctx, wx + 780, ry, 384, rh, t, 'Bảng Xếp hạng nhân viên và Xuất Excel đầy đủ');
    drawCursor(ctx, wx + 1109, ry + 23, (t - 10.6) * 1.5);
  }
}

function renderSceneSupportGuide(ctx, t, logoWhite) {
  const wx = 44, wy = 88, ww = 1192, wh = 502;
  drawWebShell(ctx, wx, wy, ww, wh, logoWhite, 'Hỗ trợ', 'seedgw.vinaseed.com.vn/kinh-doanh/ho-tro');

  const cy = wy + 96;
  // 3 the kenh lien he nhanh
  drawText(ctx, 'Hỗ trợ và Hướng dẫn sử dụng', wx + 28, cy + 16, { size: 20, bold: true, color: C.brand });
  const cards = [
    { title: 'Liên hệ nhanh', sub: 'Zalo, Điện thoại, Email', body: 'Xử lý khẩn cấp khi đang ở thị trường: 0982 109 295, dmst-cds@vinaseed.com.vn' },
    { title: 'Gửi phiếu Hỗ trợ', sub: 'Theo dõi mã phiếu', body: 'Mô tả sự cố kèm ảnh chụp màn hình để nhận mã phiếu và trao đổi trực tiếp.' },
    { title: 'Hướng dẫn tương tác', sub: 'Nút Hướng dẫn góc phải', body: 'Tự bật khi vào lần đầu. Bấm nút Hướng dẫn để xem lại tour từng trang hoặc Video HDSD.' },
  ];
  cards.forEach((c, idx) => {
    const cx = wx + 28 + idx * 384;
    fillRoundRect(ctx, cx, cy + 36, 366, 152, 16, C.surface, idx === 2 ? C.emerald : C.border, idx === 2 ? 2 : 1);
    drawPill(ctx, cx + 18, cy + 52, c.sub, C.mintSoft, C.brand, 11);
    drawText(ctx, c.title, cx + 18, cy + 104, { size: 17, bold: true, color: C.brand });
    drawWrappedText(ctx, c.body, cx + 18, cy + 130, 330, 20, { size: 13, color: C.text });
  });

  // Panel ket: Khu Quan tri & Ho so + Chan trang
  const by = cy + 206;
  fillRoundRect(ctx, wx + 28, by, ww - 56, 174, 18, C.brand);
  drawText(ctx, 'Chúc Anh/Chị sử dụng SeedGW hiệu quả mỗi ngày', wx + 56, by + 48, {
    size: 22,
    bold: true,
    color: '#ffffff',
  });
  drawText(ctx, 'Mọi vướng mắc vui lòng vào mục Hỗ trợ trên App/Web hoặc liên hệ Phòng ĐMST&CĐS:', wx + 56, by + 82, {
    size: 14,
    color: 'rgba(255,255,255,0.9)',
  });
  drawPill(ctx, wx + 56, by + 104, 'Email: dmst-cds@vinaseed.com.vn', 'rgba(255,255,255,0.16)', '#ffffff', 13);
  drawPill(ctx, wx + 340, by + 104, 'SĐT: 0982 109 295', 'rgba(255,255,255,0.16)', '#ffffff', 13);
  drawPill(ctx, wx + 530, by + 104, 'Bản quyền 2026 thuộc Phòng ĐMST&CĐS', 'rgba(52, 211, 153, 0.25)', C.mintBright, 13);

  if (t < 4.5) {
    drawSpotlight(ctx, wx + 28, cy + 36, 750, 152, t, 'Zalo, điện thoại hoặc gửi phiếu Hỗ trợ');
  } else {
    drawSpotlight(ctx, wx + ww - 256, wy + 40, 96, 30, t, 'Bấm Hướng dẫn để xem lại bất cứ lúc nào');
    drawCursor(ctx, wx + ww - 208, wy + 55, (t - 6) * 1.4);
  }
}

function createAudioBed() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audioCtx = new AudioCtx();
  const dest = audioCtx.createMediaStreamDestination();
  const master = audioCtx.createGain();
  master.gain.value = 0.22;
  master.connect(dest);

  function chime(freq, delaySec = 0, dur = 0.22) {
    const now = audioCtx.currentTime + delaySec;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.32, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    stream: dest.stream,
    chapterCue() {
      chime(523.25, 0, 0.24);
      chime(659.25, 0.11, 0.28);
    },
    clickCue() {
      chime(880, 0, 0.08);
    },
    finishCue() {
      chime(523.25, 0, 0.22);
      chime(659.25, 0.12, 0.22);
      chime(783.99, 0.24, 0.35);
    },
  };
}

async function run() {
  const regFont = new FontFace('UTMNeoSans', 'url(/fonts/regular.woff2)', { weight: '400' });
  const boldFont = new FontFace('UTMNeoSans', 'url(/fonts/bold.woff2)', { weight: '700' });
  await Promise.all([regFont.load(), boldFont.load()]);
  document.fonts.add(regFont);
  document.fonts.add(boldFont);

  const loadImg = (src) => new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
  const [logoWhite, logoColor] = await Promise.all([loadImg('/logo-white.svg'), loadImg('/logo-color.svg')]);

  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  const audio = createAudioBed();

  const videoStream = canvas.captureStream(30);
  const combined = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...audio.stream.getAudioTracks(),
  ]);

  const candidates = [
    { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  const chosen = candidates.find((c) => MediaRecorder.isTypeSupported(c.mime));
  if (!chosen) throw new Error('Khong ho tro MediaRecorder');
  log('Using codec: ' + chosen.mime + ' -> .' + chosen.ext);

  const chunks = [];
  const recorder = new MediaRecorder(combined, {
    mimeType: chosen.mime,
    videoBitsPerSecond: 3_200_000,
    audioBitsPerSecond: 128_000,
  });
  recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };

  const done = new Promise((resolve) => {
    recorder.onstop = resolve;
  });

  recorder.start(500);
  const startMs = performance.now();
  let lastChIdx = -1;

  function drawFrame() {
    const elapsed = (performance.now() - startMs) / 1000;
    const clamped = Math.min(elapsed, TOTAL_SEC);
    let chIdx = CHAPTERS.length - 1;
    for (let i = 0; i < CHAPTERS.length; i++) {
      if (clamped < CHAPTERS[i].startSec + CHAPTERS[i].durationSec) {
        chIdx = i;
        break;
      }
    }
    const ch = CHAPTERS[chIdx];
    const localT = clamped - ch.startSec;

    if (chIdx !== lastChIdx) {
      lastChIdx = chIdx;
      audio.chapterCue();
      log('Recording chapter ' + (chIdx + 1) + '/' + CHAPTERS.length + ': ' + ch.label);
    }

    drawBackdrop(ctx, clamped);
    drawTopBarChrome(ctx, logoWhite, chIdx, ch);

    if (ch.id === 'intro') renderSceneIntro(ctx, localT, logoWhite, logoColor);
    else if (ch.id === 'mobile-checkin') renderSceneMobileCheckIn(ctx, localT, logoWhite);
    else if (ch.id === 'mobile-sync') renderSceneMobileSync(ctx, localT, logoWhite);
    else if (ch.id === 'mobile-history-me') renderSceneMobileHistoryMe(ctx, localT, logoWhite);
    else if (ch.id === 'web-checkin') renderSceneWebCheckIn(ctx, localT, logoWhite);
    else if (ch.id === 'web-map') renderSceneWebMap(ctx, localT, logoWhite);
    else if (ch.id === 'web-summary') renderSceneWebSummary(ctx, localT, logoWhite);
    else renderSceneSupportGuide(ctx, localT, logoWhite);

    drawSubtitleBar(ctx, ch, clamped);

    if (elapsed < TOTAL_SEC) {
      requestAnimationFrame(drawFrame);
    } else {
      audio.finishCue();
      setTimeout(() => recorder.stop(), 350);
    }
  }

  requestAnimationFrame(drawFrame);
  await done;

  const blob = new Blob(chunks, { type: chosen.mime });
  log('Uploading video: ' + Math.round(blob.size / 1024) + ' KB');
  await fetch('/upload?ext=' + chosen.ext, {
    method: 'POST',
    headers: { 'Content-Type': chosen.mime },
    body: blob,
  });
  log('DONE');
}

run().catch((err) => log('ERROR: ' + err.message));
</script>
</body>
</html>`;
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const browserPath = findBrowser();
  const profileDir = mkdtempSync(join(tmpdir(), 'seedgw-video-'));
  let savedFile = null;
  let resolveDone;
  let rejectDone;
  const finished = new Promise((res, rej) => {
    resolveDone = res;
    rejectDone = rej;
  });

  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    if (url.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(buildHtml());
      return;
    }
    if (url.pathname === '/fonts/regular.woff2') {
      res.writeHead(200, { 'Content-Type': 'font/woff2' });
      res.end(readFileSync(FONT_REG));
      return;
    }
    if (url.pathname === '/fonts/bold.woff2') {
      res.writeHead(200, { 'Content-Type': 'font/woff2' });
      res.end(readFileSync(FONT_BOLD));
      return;
    }
    if (url.pathname === '/logo-white.svg') {
      res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
      res.end(readFileSync(LOGO_WHITE));
      return;
    }
    if (url.pathname === '/logo-color.svg') {
      res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
      res.end(readFileSync(LOGO_COLOR));
      return;
    }
    if (url.pathname === '/log' && req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => (body += chunk));
      req.on('end', () => {
        console.log('[video]', body);
        if (body.startsWith('ERROR:')) rejectDone(new Error(body));
        res.writeHead(200);
        res.end('ok');
      });
      return;
    }
    if (url.pathname === '/upload' && req.method === 'POST') {
      const ext = url.searchParams.get('ext') === 'mp4' ? 'mp4' : 'webm';
      const chunks = [];
      req.on('data', (chunk) => chunks.push(chunk));
      req.on('end', () => {
        const buffer = Buffer.concat(chunks);
        savedFile = join(OUT_DIR, `seedgw-hdsd.${ext}`);
        writeFileSync(savedFile, buffer);
        res.writeHead(200);
        res.end('saved');
        resolveDone(savedFile);
      });
      return;
    }
    res.writeHead(404);
    res.end('not found');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  console.log(`Dang khoi chay trinh duyet ghi video (${TOTAL_SEC} giay)...`);

  const child = spawn(
    browserPath,
    [
      '--headless=new',
      '--disable-gpu-sandbox',
      '--autoplay-policy=no-user-gesture-required',
      '--no-first-run',
      '--no-default-browser-check',
      '--window-size=1280,720',
      `--user-data-dir=${profileDir}`,
      `http://127.0.0.1:${port}/`,
    ],
    { stdio: 'ignore' },
  );

  const timeout = setTimeout(
    () => rejectDone(new Error('Qua thoi gian ghi video')),
    (TOTAL_SEC + 45) * 1000,
  );

  try {
    const file = await finished;
    console.log('Da tao thanh cong video HDSD:', file);
  } finally {
    clearTimeout(timeout);
    child.kill();
    server.close();
    setTimeout(() => {
      try {
        rmSync(profileDir, { recursive: true, force: true });
      } catch {
        // Bo qua neu Chrome chua nha khoa thu muc tam.
      }
    }, 1000);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
