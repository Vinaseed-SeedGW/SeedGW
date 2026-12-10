// Dựng 2 phương án logo SEEDGW từ hình lá và chữ của logo Vinaseed.
const fs = require('fs');
const path = require('path');
const ROOT = process.argv[2];
const OUT = path.join(ROOT, '.design/seedgw/brand/logo-seedgw');
fs.mkdirSync(OUT, { recursive: true });

const GREEN = '#005b36';
const BROWN = '#351800';
const LIGHT = '#b3cec3';

// Lá gốc, góc trên trái tại (0,0), cạnh 67.864.
const LEAF = 'M5.142 0L0 0L0 5.149C0 39.791 28.079 67.869 62.717 67.869L67.864 67.869L67.864 62.727C67.864 28.086 39.783 0 5.142 0Z';
const CELL = 67.864;

// Chữ lấy từ logo Vinaseed, gốc toạ độ cũ; dịch về x=0, y=0 (đỉnh chữ y=235.19).
const S = 'M880.499 329.087C848.223 311.377 841.649 308.963 841.649 293.071L841.649 279.263C841.649 270.43 848.963 263.272 857.989 263.272L861.689 263.272C870.717 263.272 878.036 270.43 878.036 279.263L878.036 309.125L910.718 297.063L910.718 273.833C910.718 252.496 893.044 235.192 871.236 235.192L848.444 235.192C826.636 235.192 808.959 252.496 808.959 273.833L808.959 298.502C808.959 298.502 805.874 326.267 833.423 339.949C860.971 353.631 878.036 362.885 878.036 373.754L878.036 394.663C878.036 403.496 870.717 410.661 861.689 410.661L857.989 410.661C848.963 410.661 841.649 403.496 841.649 394.663L841.649 364.78L808.959 376.863L808.959 400.095C808.959 421.438 826.636 438.741 848.444 438.741L871.236 438.741C893.044 438.741 910.718 421.438 910.718 400.095L910.718 367.515C910.718 367.515 912.775 346.79 880.499 329.087';
const E = 'M1023.007 264.164L1023.007 235.199L932.119 235.199L932.119 415.846C932.119 428.491 942.372 438.741 955.022 438.741L1023.007 438.741L1023.007 409.779L971.295 409.779C968.218 409.779 965.722 407.28 965.722 404.208L965.722 350.818L1013.099 350.818L1013.099 321.853L965.722 321.853L965.722 264.164Z';
const D = 'M1216.835 392.902C1216.835 402.08 1209.307 409.517 1200.027 409.517L1178.795 409.517L1178.795 264.422L1200.027 264.422C1209.307 264.422 1216.835 271.862 1216.835 281.029ZM1199.623 235.2L1145.192 235.2L1145.192 438.742L1199.623 438.742C1221.12 438.742 1249.348 433.171 1249.348 395.974L1249.348 277.965C1249.348 240.763 1221.12 235.2 1199.623 235.2';
// G dựng theo đầu chữ S: cùng bo góc, cùng nét cắt chéo ở đầu phải, thêm thanh ngang.
const G = 'M808.959 273.833C808.959 252.496 826.636 235.192 848.444 235.192L871.236 235.192C893.044 235.192 910.718 252.496 910.718 273.833L910.718 297.063L878.036 309.125L878.036 279.263C878.036 270.43 870.717 263.272 861.689 263.272L857.989 263.272C848.963 263.272 841.649 270.43 841.649 279.263L841.649 394.663C841.649 403.496 848.963 410.661 857.989 410.661L861.689 410.661C870.717 410.661 878.036 403.496 878.036 394.663L878.036 361.5L860.5 361.5L860.5 332.5L910.718 332.5L910.718 400.095C910.718 421.438 893.044 438.741 871.236 438.741L848.444 438.741C826.636 438.741 808.959 421.438 808.959 400.095Z';
// W ghép hai chữ V của Vinaseed, dùng chung nét giữa.
const V = 'M418.29 438.769C443.095 402.439 455.692 362.352 455.692 319.608L455.692 235.194L420.485 235.194L420.485 326.891C420.485 363.335 410.184 389.001 404.04 401.063L398.397 411.622L392.747 401.063C386.607 389.001 376.304 363.335 376.304 326.891L376.304 235.194L341.097 235.194L341.097 319.608C341.097 362.352 353.686 402.439 378.497 438.769Z';

const LETTERS = {
  S: { d: S, x0: 805.9, w: 107 },
  E: { d: E, x0: 932.119, w: 90.9 },
  D: { d: D, x0: 1145.192, w: 104.2 },
  G: { d: G, x0: 808.959, w: 101.8 },
  W: { d: V, x0: 341.097, w: 194, double: 79.388 },
};
const GAP = 17;
const TOP = 235.19;
const CAP = 203.55;

function word(text, colors, x, y = 0) {
  let out = '';
  let cx = x;
  [...text].forEach((ch, i) => {
    const L = LETTERS[ch];
    const fill = colors[i];
    const tx = (cx - L.x0).toFixed(3);
    const ty = (y - TOP).toFixed(3);
    out += `<path fill="${fill}" transform="translate(${tx} ${ty})" d="${L.d}"/>`;
    if (L.double) {
      out += `<path fill="${fill}" transform="translate(${(cx - L.x0 + L.double).toFixed(3)} ${ty})" d="${L.d}"/>`;
    }
    cx += L.w + GAP;
  });
  return { svg: out, end: cx - GAP };
}

// Phương án A: lưới 3x3 lá như Vinaseed, 4 lá đậm xếp thành dấu tích (check-in).
const CHECK = new Set(['1,0', '2,1', '1,2', '0,2']);
function symbolA(x, y, on, off) {
  let out = '';
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) {
      const fill = CHECK.has(`${r},${c}`) ? on : off;
      out += `<path fill="${fill}" transform="translate(${(x + c * CELL).toFixed(3)} ${(y + r * CELL).toFixed(3)})" d="${LEAF}"/>`;
    }
  return out;
}

// Phương án B: mầm hai lá mọc từ hạt, hình chung giống ghim vị trí.
function symbolB(x, y, fill) {
  // Khung 203.6 x 203.6. Hai lá to gấp 1.35 lá gốc, gốc lá gặp nhau ở giữa.
  const k = 1.35;
  const size = CELL * k; // 91.6
  const cx = x + 101.8;
  const base = y + 118;
  const left = `<path fill="${fill}" transform="translate(${(cx - size).toFixed(3)} ${(base - size).toFixed(3)}) scale(${k})" d="${LEAF}"/>`;
  const right = `<path fill="${fill}" transform="translate(${(cx + size).toFixed(3)} ${(base - size).toFixed(3)}) scale(${-k} ${k})" d="${LEAF}"/>`;
  const stem = `<rect fill="${fill}" x="${(cx - 9).toFixed(3)}" y="${(base - 6).toFixed(3)}" width="18" height="40" rx="3"/>`;
  const seed = `<ellipse fill="${fill}" cx="${cx.toFixed(3)}" cy="${(y + 174).toFixed(3)}" rx="34" ry="29.6"/>`;
  return left + right + stem + seed;
}

function svg(w, h, body, label, bg) {
  const rect = bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${rect}${body}</svg>\n`;
}

const files = {};
const PAD = 0;
const SYM = CAP; // biểu tượng cao bằng chữ
const SYM_GAP = 48;
const textX = PAD + SYM + SYM_GAP;

// A: SEED nâu, GW xanh như cách Vinaseed tách biểu tượng xanh và chữ nâu.
{
  const wd = word('SEEDGW', [BROWN, BROWN, BROWN, BROWN, GREEN, GREEN], textX);
  const W = Math.ceil(wd.end + PAD);
  files['seedgw-a-ngang.svg'] = svg(W, CAP, symbolA(PAD, 0, GREEN, LIGHT) + wd.svg, 'SeedGW');
  const wdw = word('SEEDGW', Array(6).fill('#ffffff'), textX);
  files['seedgw-a-ngang-trang.svg'] = svg(W, CAP, symbolA(PAD, 0, '#ffffff', 'rgba(255,255,255,0.4)') + wdw.svg, 'SeedGW');
  // Biểu tượng app: nền xanh bo góc, lưới lá trắng.
  const S1 = 1024;
  const g = 600;
  const off = (S1 - g) / 2;
  const scale = g / (CELL * 3);
  files['seedgw-a-icon.svg'] = svg(
    S1,
    S1,
    `<rect width="${S1}" height="${S1}" rx="224" fill="${GREEN}"/><g transform="translate(${off} ${off}) scale(${scale.toFixed(4)})">${symbolA(0, 0, '#ffffff', 'rgba(255,255,255,0.38)')}</g>`,
    'SeedGW',
  );
}

// B: chữ một màu xanh, biểu tượng mầm hạt.
{
  const wd = word('SEEDGW', Array(6).fill(GREEN), textX);
  const W = Math.ceil(wd.end + PAD);
  files['seedgw-b-ngang.svg'] = svg(W, CAP, symbolB(PAD, 0, GREEN) + wd.svg, 'SeedGW');
  const wdw = word('SEEDGW', Array(6).fill('#ffffff'), textX);
  files['seedgw-b-ngang-trang.svg'] = svg(W, CAP, symbolB(PAD, 0, '#ffffff') + wdw.svg, 'SeedGW');
  const S1 = 1024;
  const g = 620;
  const off = (S1 - g) / 2;
  const scale = g / CAP;
  files['seedgw-b-icon.svg'] = svg(
    S1,
    S1,
    `<rect width="${S1}" height="${S1}" rx="224" fill="${GREEN}"/><g transform="translate(${off} ${off + 10}) scale(${scale.toFixed(4)})">${symbolB(0, 0, '#ffffff')}</g>`,
    'SeedGW',
  );
}

// Phương án C: lưới lá Vinaseed bỏ 2 lá góc dưới, còn 7 lá thành hình ghim vị trí.
const PIN = new Set(['2,0', '2,2']);
function symbolC(x, y, fill) {
  let out = '';
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) {
      if (PIN.has(`${r},${c}`)) continue;
      out += `<path fill="${fill}" transform="translate(${(x + c * CELL).toFixed(3)} ${(y + r * CELL).toFixed(3)})" d="${LEAF}"/>`;
    }
  return out;
}

// Phương án D: ghim vị trí, trong đầu ghim là lưới 3x3 lá Vinaseed.
function symbolD(x, y, pinFill, leafFill) {
  // Ghim gốc cao 250, rộng 180; thu về cao bằng chữ.
  const k = CAP / 250;
  const pin = 'M90 250L15.6 140.6A90 90 0 1 1 164.4 140.6Z';
  const g = 114;
  const ls = g / (CELL * 3);
  let leaves = '';
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      leaves += `<path fill="${leafFill}" transform="translate(${(c * CELL).toFixed(3)} ${(r * CELL).toFixed(3)})" d="${LEAF}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${k.toFixed(4)})"><path fill="${pinFill}" d="${pin}"/><g transform="translate(${90 - g / 2} ${90 - g / 2}) scale(${ls.toFixed(4)})">${leaves}</g></g>`;
}

{
  const wd = word('SEEDGW', Array(6).fill(GREEN), textX);
  const W = Math.ceil(wd.end + PAD);
  files['seedgw-c-ngang.svg'] = svg(W, CAP, symbolC(PAD, 0, GREEN) + wd.svg, 'SeedGW');
  const wdw = word('SEEDGW', Array(6).fill('#ffffff'), textX);
  files['seedgw-c-ngang-trang.svg'] = svg(W, CAP, symbolC(PAD, 0, '#ffffff') + wdw.svg, 'SeedGW');
  const S1 = 1024;
  const g = 580;
  const off = (S1 - g) / 2;
  const scale = g / (CELL * 3);
  files['seedgw-c-icon.svg'] = svg(S1, S1, `<rect width="${S1}" height="${S1}" rx="224" fill="${GREEN}"/><g transform="translate(${off} ${off}) scale(${scale.toFixed(4)})">${symbolC(0, 0, '#ffffff')}</g>`, 'SeedGW');
}

{
  const dW = 180 * (CAP / 250);
  const tx = PAD + dW + SYM_GAP;
  const wd = word('SEEDGW', [BROWN, BROWN, BROWN, BROWN, GREEN, GREEN], tx);
  const W = Math.ceil(wd.end + PAD);
  files['seedgw-d-ngang.svg'] = svg(W, CAP, symbolD(PAD, 0, GREEN, '#ffffff') + wd.svg, 'SeedGW');
  const wdw = word('SEEDGW', Array(6).fill('#ffffff'), tx);
  files['seedgw-d-ngang-trang.svg'] = svg(W, CAP, symbolD(PAD, 0, '#ffffff', GREEN) + wdw.svg, 'SeedGW');
  const S1 = 1024;
  const h = 660;
  const k = h / CAP;
  const w = dW * k;
  files['seedgw-d-icon.svg'] = svg(S1, S1, `<rect width="${S1}" height="${S1}" rx="224" fill="${GREEN}"/><g transform="translate(${((S1 - w) / 2).toFixed(2)} ${((S1 - h) / 2).toFixed(2)}) scale(${k.toFixed(4)})">${symbolD(0, 0, '#ffffff', GREEN)}</g>`, 'SeedGW');
}

for (const [name, body] of Object.entries(files)) fs.writeFileSync(path.join(OUT, name), body);
console.log(Object.keys(files).join('\n'));
