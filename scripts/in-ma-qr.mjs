#!/usr/bin/env node
/**
 * Bộ tạo mã QR chuẩn ISO/IEC 18004 (Model 2, Byte Mode, EC Level L, Version 1..12) bằng JS thuần,
 * không thêm thư viện ngoài. Hỗ trợ in trực tiếp ra Terminal/PowerShell hoặc xuất trang HTML chứa QR SVG.
 *
 * Ví dụ:
 *   node scripts/in-ma-qr.mjs "https://expo.dev/accounts/..."
 *   node scripts/in-ma-qr.mjs --html=qr.html --item="Android APK::https://..." --item="iPhone (Che do nha phat trien)::https://..."
 */

import { writeFileSync } from 'node:fs';

// Bảng thông số EC Level L cho Version 1..12: [totalCodewords, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data]
const VERSION_SPECS = [
  null,
  [26, 7, 1, 19, 0, 0],
  [44, 10, 1, 34, 0, 0],
  [70, 15, 1, 55, 0, 0],
  [100, 20, 1, 80, 0, 0],
  [134, 26, 1, 108, 0, 0],
  [172, 18, 2, 68, 0, 0],
  [196, 20, 2, 78, 0, 0],
  [242, 24, 2, 97, 0, 0],
  [292, 30, 2, 116, 0, 0],
  [346, 18, 2, 68, 2, 69],
  [404, 20, 4, 81, 0, 0],
  [466, 24, 2, 92, 2, 93],
];

// Vị trí alignment pattern cho Version 2..12.
const ALIGNMENT_POS = [
  [],
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58],
];

// Bảng GF(256) đa thức nguyên thủy 0x11d cho Reed-Solomon.
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) GF_EXP[i] = GF_EXP[i - 255];
}

function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGenerator(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i += 1) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], GF_EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, ecCount) {
  const gen = rsGenerator(ecCount);
  const rem = new Uint8Array(ecCount);
  for (const byte of data) {
    const factor = byte ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecCount - 1] = 0;
    if (factor !== 0) {
      for (let i = 0; i < ecCount; i += 1) {
        rem[i] ^= gfMul(gen[i + 1], factor);
      }
    }
  }
  return rem;
}

function chooseVersion(byteLen) {
  for (let v = 1; v < VERSION_SPECS.length; v += 1) {
    const spec = VERSION_SPECS[v];
    const dataCap = spec[2] * spec[3] + spec[4] * spec[5];
    const headerBits = 4 + (v < 10 ? 8 : 16);
    if (headerBits + byteLen * 8 <= dataCap * 8) return v;
  }
  throw new Error(`Chuoi qua dai (${byteLen} bytes), toi da 367 bytes.`);
}

function buildCodewords(bytes, version) {
  const spec = VERSION_SPECS[version];
  const [, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data] = spec;
  const totalData = g1Blocks * g1Data + g2Blocks * g2Data;

  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i -= 1) bits.push((val >>> i) & 1);
  };
  // Mode 0100 (Byte), độ dài, nội dung.
  pushBits(0b0100, 4);
  pushBits(bytes.length, version < 10 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);
  // Terminator tối đa 4 bit 0.
  const termLen = Math.min(4, totalData * 8 - bits.length);
  pushBits(0, termLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j += 1) val = (val << 1) | bits[i + j];
    dataBytes.push(val);
  }
  let padToggle = 0;
  while (dataBytes.length < totalData) {
    dataBytes.push(padToggle % 2 === 0 ? 0xec : 0x11);
    padToggle += 1;
  }

  // Chia block và tính Reed-Solomon EC.
  const blocks = [];
  let offset = 0;
  for (let i = 0; i < g1Blocks; i += 1) {
    const chunk = dataBytes.slice(offset, offset + g1Data);
    offset += g1Data;
    blocks.push({ data: chunk, ec: rsRemainder(chunk, ecPerBlock) });
  }
  for (let i = 0; i < g2Blocks; i += 1) {
    const chunk = dataBytes.slice(offset, offset + g2Data);
    offset += g2Data;
    blocks.push({ data: chunk, ec: rsRemainder(chunk, ecPerBlock) });
  }

  // Interleave dữ liệu rồi interleave mã sửa lỗi.
  const out = [];
  const maxData = Math.max(g1Data, g2Data);
  for (let i = 0; i < maxData; i += 1) {
    for (const blk of blocks) {
      if (i < blk.data.length) out.push(blk.data[i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i += 1) {
    for (const blk of blocks) out.push(blk.ec[i]);
  }
  return out;
}

function formatBits(mask) {
  // EC Level L = 01 (2 bit), mask = 3 bit.
  const data = (0b01 << 3) | mask;
  let rem = data << 10;
  const poly = 0b10100110111;
  for (let i = 14; i >= 10; i -= 1) {
    if ((rem >>> i) & 1) rem ^= poly << (i - 10);
  }
  return ((data << 10) | rem) ^ 0b101010000010010;
}

function versionBits(version) {
  let rem = version << 12;
  const poly = 0b1111100100101;
  for (let i = 17; i >= 12; i -= 1) {
    if ((rem >>> i) & 1) rem ^= poly << (i - 12);
  }
  return (version << 12) | rem;
}

function createMatrix(version) {
  const size = version * 4 + 17;
  const grid = Array.from({ length: size }, () => new Uint8Array(size));
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));
  const set = (r, c, v) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    grid[r][c] = v ? 1 : 0;
    reserved[r][c] = 1;
  };

  // 3 góc Finder + viền trắng phân tách.
  const placeFinder = (row, col) => {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark =
          inside &&
          (dr === 0 ||
            dr === 6 ||
            dc === 0 ||
            dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        set(row + dr, col + dc, dark);
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns.
  for (let i = 8; i < size - 8; i += 1) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }

  // Alignment patterns.
  const centers = ALIGNMENT_POS[version];
  for (const r of centers) {
    for (const c of centers) {
      if (reserved[r][c]) continue;
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          set(r + dr, c + dc, dark);
        }
      }
    }
  }

  // Dark module & dành chỗ cho format info.
  set(size - 8, 8, 1);
  for (let i = 0; i < 9; i += 1) {
    if (i !== 6) {
      reserved[8][i] = 1;
      reserved[i][8] = 1;
    }
  }
  for (let i = 0; i < 8; i += 1) {
    reserved[8][size - 1 - i] = 1;
    reserved[size - 1 - i][8] = 1;
  }

  // Version info (Version >= 7).
  if (version >= 7) {
    const bits = versionBits(version);
    for (let i = 0; i < 18; i += 1) {
      const bit = (bits >>> i) & 1;
      const r = Math.floor(i / 3);
      const c = size - 11 + (i % 3);
      set(r, c, bit);
      set(c, r, bit);
    }
  }

  return { size, grid, reserved };
}

function applyFormat(grid, size, mask) {
  const bits = formatBits(mask);
  const bit = (i) => (bits >>> i) & 1;
  // Hàng 8 trái và phải.
  const colsTop = [0, 1, 2, 3, 4, 5, 7, 8];
  for (let i = 0; i < 8; i += 1) grid[8][colsTop[i]] = bit(14 - i);
  for (let i = 0; i < 8; i += 1) grid[8][size - 8 + i] = bit(7 - i);
  // Cột 8 dưới và trên.
  for (let i = 0; i < 7; i += 1) grid[size - 1 - i][8] = bit(14 - i);
  const rowsTop = [7, 5, 4, 3, 2, 1, 0];
  for (let i = 0; i < 7; i += 1) grid[rowsTop[i]][8] = bit(6 - i);
}

const MASK_FN = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function penalty(grid, size) {
  let score = 0;
  // Quy tắc 1: 5+ ô liên tiếp cùng màu.
  for (let r = 0; r < size; r += 1) {
    let run = 1;
    for (let c = 1; c < size; c += 1) {
      if (grid[r][c] === grid[r][c - 1]) run += 1;
      else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  }
  for (let c = 0; c < size; c += 1) {
    let run = 1;
    for (let r = 1; r < size; r += 1) {
      if (grid[r][c] === grid[r - 1][c]) run += 1;
      else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  }
  // Quy tắc 2: khối 2x2 cùng màu.
  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
    }
  }
  return score;
}

export function encodeQr(text) {
  const bytes = Buffer.from(text, 'utf8');
  const version = chooseVersion(bytes.length);
  const codewords = buildCodewords(bytes, version);
  const { size, grid: baseGrid, reserved } = createMatrix(version);

  // Đổ bit dữ liệu theo đường zic-zac từ góc phải dưới lên.
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let upward = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col -= 1;
    for (let step = 0; step < size; step += 1) {
      const row = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc += 1) {
        const c = col - dc;
        if (reserved[row][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (codewords[bitIdx >> 3] >>> (7 - (bitIdx & 7))) & 1;
          bitIdx += 1;
        }
        baseGrid[row][c] = bit;
      }
    }
    upward = !upward;
  }

  let bestMask = 0;
  let bestScore = Infinity;
  let bestGrid = null;
  for (let mask = 0; mask < 8; mask += 1) {
    const candidate = baseGrid.map((row) => new Uint8Array(row));
    const fn = MASK_FN[mask];
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (!reserved[r][c] && fn(r, c)) candidate[r][c] ^= 1;
      }
    }
    applyFormat(candidate, size, mask);
    const sc = penalty(candidate, size);
    if (sc < bestScore) {
      bestScore = sc;
      bestMask = mask;
      bestGrid = candidate;
    }
  }
  return { size, grid: bestGrid, version, mask: bestMask };
}

/** Vẽ mã QR nhỏ gọn sắc nét bằng ký tự nửa khối Unicode (phù hợp nền tối lẫn nền sáng của Terminal). */
export function renderTerminalQr(text) {
  const { size, grid } = encodeQr(text);
  const quiet = 2;
  const total = size + quiet * 2;
  // Trên nền PowerShell tối, ta đảo khối (ô trắng là full block để camera quét dễ nhận diện).
  const isWhite = (r, c) => {
    const gr = r - quiet;
    const gc = c - quiet;
    if (gr < 0 || gc < 0 || gr >= size || gc >= size) return true;
    return grid[gr][gc] === 0;
  };
  const lines = [];
  for (let r = 0; r < total; r += 2) {
    let line = '';
    for (let c = 0; c < total; c += 1) {
      const top = isWhite(r, c);
      const bottom = r + 1 < total ? isWhite(r + 1, c) : true;
      if (top && bottom) line += '\u2588';
      else if (top && !bottom) line += '\u2580';
      else if (!top && bottom) line += '\u2584';
      else line += ' ';
    }
    lines.push(line);
  }
  return lines.join('\n');
}

export function renderSvgQr(text, pixelSize = 240) {
  const { size, grid } = encodeQr(text);
  const quiet = 3;
  const total = size + quiet * 2;
  const rects = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (grid[r][c] === 1) {
        rects.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1"/>`);
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#ffffff"/><g fill="#000000">${rects.join('')}</g></svg>`;
}

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function writeHtmlPage(filePath, items) {
  const cards = items
    .map(
      ({ label, url, note }) => `
      <section class="card">
        <h2>${escapeHtml(label)}</h2>
        ${note ? `<p class="note">${escapeHtml(note)}</p>` : ''}
        <div class="qr">${renderSvgQr(url, 260)}</div>
        <a class="btn" href="${escapeHtml(url)}" target="_blank" rel="noreferrer">Mo link tai truc tiep</a>
        <p class="url">${escapeHtml(url)}</p>
      </section>`,
    )
    .join('\n');

  const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Tai app SeedGW (iPhone &amp; Android)</title>
  <style>
    body{margin:0;font-family:system-ui,-apple-system,sans-serif;background:#f1f2f2;color:#000;padding:24px}
    .wrap{max-width:920px;margin:0 auto}
    header{background:#005b36;color:#fff;padding:20px 24px;border-radius:16px;margin-bottom:20px}
    header h1{margin:0;font-size:22px}
    header p{margin:6px 0 0;opacity:.88;font-size:14px}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:18px}
    .card{background:#fff;border:1px solid #d1d3d4;border-radius:16px;padding:20px;display:flex;flex-direction:column;align-items:center;text-align:center;box-shadow:0 6px 18px rgba(0,45,27,.08)}
    .card h2{margin:0 0 6px;color:#005b36;font-size:18px}
    .note{margin:0 0 14px;color:#58595b;font-size:13px;line-height:1.45}
    .qr{padding:12px;border:1px solid #e6efeb;border-radius:12px;background:#fff;margin-bottom:14px}
    .btn{display:inline-block;background:#005b36;color:#fff;text-decoration:none;font-weight:700;padding:10px 18px;border-radius:10px;font-size:14px}
    .url{margin:10px 0 0;font-size:11px;color:#58595b;word-break:break-all}
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <h1>Quet ma QR de tai app SeedGW</h1>
      <p>Android: quet bang Camera hoac Zalo de tai APK. iPhone: quet bang Camera, mo bang Safari (can bat Che do nha phat trien trong Cai dat &gt; Quyen rieng tu &amp; Bao mat).</p>
    </header>
    <div class="grid">${cards}</div>
  </div>
</body>
</html>`;
  writeFileSync(filePath, html, 'utf8');
}

// Chạy trực tiếp từ CLI.
if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const args = process.argv.slice(2);
  let htmlOut = null;
  const items = [];
  const bare = [];

  for (const arg of args) {
    if (arg.startsWith('--html=')) htmlOut = arg.slice(7);
    else if (arg.startsWith('--item=')) {
      const parts = arg.slice(7).split('::');
      if (parts.length >= 2) {
        items.push({ label: parts[0], url: parts[1], note: parts[2] || '' });
      }
    } else {
      bare.push(arg);
    }
  }

  if (bare.length > 0 && items.length === 0) {
    for (const url of bare) {
      console.log(renderTerminalQr(url));
      console.log(url);
    }
  } else if (items.length > 0) {
    for (const item of items) {
      console.log(`\n=== ${item.label} ===`);
      if (item.note) console.log(item.note);
      console.log(renderTerminalQr(item.url));
      console.log(`Link: ${item.url}`);
    }
    if (htmlOut) {
      writeHtmlPage(htmlOut, items);
      console.log(`\nDa luu trang QR HTML: ${htmlOut}`);
    }
  } else {
    console.error('Cach dung: node scripts/in-ma-qr.mjs <url>');
    process.exit(1);
  }
}
