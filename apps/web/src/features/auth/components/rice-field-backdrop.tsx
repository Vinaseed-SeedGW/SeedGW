/**
 * Nền cánh đồng lúa tràn toàn màn hình 16:9 kết hợp lớp gió thổi thực tế:
 * - Ảnh nền đồng lúa có nhịp thở nhẹ của không gian.
 * - Hai lớp mặt nạ tách vùng lúa trung cảnh và tiền cảnh của chính bức ảnh để bông lúa thật đung đưa theo gió.
 * - Luồng sóng nắng lướt ngang đồng (sóng lúa), hạt sương nắng sớm và vài bông lúa mép dưới lệch pha.
 */

type StalkSpec = {
  x: number;
  scale: number;
  tilt: number;
  swayClass: 'rice-sway-a' | 'rice-sway-b' | 'rice-sway-c';
  golden?: boolean;
};

const FOREGROUND_STALKS: readonly StalkSpec[] = [
  { x: 44, scale: 1.04, tilt: -6, swayClass: 'rice-sway-a', golden: true },
  { x: 118, scale: 0.88, tilt: 4, swayClass: 'rice-sway-b' },
  { x: 196, scale: 1.08, tilt: -3, swayClass: 'rice-sway-c', golden: true },
  { x: 282, scale: 0.82, tilt: 6, swayClass: 'rice-sway-a' },
  { x: 374, scale: 0.76, tilt: -4, swayClass: 'rice-sway-b', golden: true },
  { x: 1068, scale: 0.78, tilt: 4, swayClass: 'rice-sway-c' },
  { x: 1152, scale: 0.94, tilt: -5, swayClass: 'rice-sway-a', golden: true },
  { x: 1236, scale: 0.86, tilt: 5, swayClass: 'rice-sway-b' },
  { x: 1318, scale: 1.1, tilt: -4, swayClass: 'rice-sway-c', golden: true },
  { x: 1394, scale: 0.92, tilt: 4, swayClass: 'rice-sway-a' },
];

function RiceStalk({ stalk }: { stalk: StalkSpec }) {
  const grainFill = stalk.golden ? 'var(--vs-yellow)' : 'var(--vs-olive)';
  const bladeStroke = stalk.golden ? 'var(--vs-olive)' : 'var(--vs-green)';

  return (
    <g transform={`translate(${stalk.x} 240) scale(${stalk.scale}) rotate(${stalk.tilt})`}>
      <g className={stalk.swayClass}>
        <path
          d="M0 0 C -4 -58, -10 -112, 16 -164"
          stroke={bladeStroke}
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M0 -34 C -26 -62, -46 -86, -64 -92"
          stroke="var(--vs-green)"
          strokeWidth="4.2"
          strokeLinecap="round"
          fill="none"
          opacity="0.82"
        />
        <path
          d="M-3 -52 C 24 -78, 44 -100, 62 -106"
          stroke="var(--vs-olive)"
          strokeWidth="3.6"
          strokeLinecap="round"
          fill="none"
          opacity="0.86"
        />
        <path
          d="M16 -164 C 34 -168, 52 -156, 66 -134"
          stroke={grainFill}
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
        <ellipse
          cx="26"
          cy="-164"
          rx="6.5"
          ry="2.8"
          transform="rotate(-12 26 -164)"
          fill={grainFill}
        />
        <ellipse
          cx="38"
          cy="-161"
          rx="6.5"
          ry="2.8"
          transform="rotate(14 38 -161)"
          fill={grainFill}
        />
        <ellipse
          cx="49"
          cy="-154"
          rx="6.5"
          ry="2.8"
          transform="rotate(32 49 -154)"
          fill={grainFill}
        />
        <ellipse
          cx="58"
          cy="-144"
          rx="6.2"
          ry="2.7"
          transform="rotate(48 58 -144)"
          fill={grainFill}
        />
        <ellipse
          cx="64"
          cy="-133"
          rx="5.8"
          ry="2.5"
          transform="rotate(62 64 -133)"
          fill={grainFill}
        />
        <ellipse
          cx="32"
          cy="-156"
          rx="5.5"
          ry="2.3"
          transform="rotate(24 32 -156)"
          fill="var(--vs-yellow-soft)"
          opacity="0.88"
        />
        <ellipse
          cx="44"
          cy="-148"
          rx="5.2"
          ry="2.2"
          transform="rotate(40 44 -148)"
          fill="var(--vs-yellow-soft)"
          opacity="0.82"
        />
      </g>
    </g>
  );
}

export function RiceFieldBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* Lớp ảnh đồng lúa 16:9 gốc tràn toàn màn hình */}
      <img
        src="/brand/seedgw-rice-field-bg.jpg"
        alt=""
        className="rice-bg-breath absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Lớp tách ruộng lúa trung cảnh gợn sóng nhẹ theo chiều gió */}
      <img
        src="/brand/seedgw-rice-field-bg.jpg"
        alt=""
        className="rice-photo-mid-sway absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Lớp tách khóm lúa tiền cảnh của chính bức ảnh đung đưa nhịp nhàng theo gió */}
      <img
        src="/brand/seedgw-rice-field-bg.jpg"
        alt=""
        className="rice-photo-foreground-sway absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Lớp phủ sáng dịu giữ tương phản trong trẻo cho khung đăng nhập */}
      <div className="rice-field-scrim absolute inset-0" />

      {/* Sóng lúa (luồng gió ánh nắng lướt ngang giữa cánh đồng) */}
      <div className="rice-wind-wave absolute top-[34%] bottom-[16%] left-0 w-[44%]" />
      <div className="rice-wind-wave rice-wind-wave-delayed absolute top-[42%] bottom-[12%] left-0 w-[38%]" />

      {/* Hạt sương nắng bay nhẹ theo gió sớm */}
      <span className="rice-mote absolute top-[46%] left-[14%] size-2 rounded-full" />
      <span
        className="rice-mote absolute top-[58%] left-[28%] size-1.5 rounded-full"
        style={{ animationDelay: '2.4s' }}
      />
      <span
        className="rice-mote absolute top-[52%] left-[64%] size-2 rounded-full"
        style={{ animationDelay: '4.1s' }}
      />
      <span
        className="rice-mote absolute top-[62%] left-[78%] size-1.5 rounded-full"
        style={{ animationDelay: '6.3s' }}
      />

      {/* Bông lúa tiền cảnh hai bên mép dưới đung đưa lệch pha hoà cùng bức ảnh */}
      <svg
        viewBox="0 0 1440 240"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 bottom-0 h-36 w-full opacity-75 sm:h-44 lg:h-52"
      >
        {FOREGROUND_STALKS.map((stalk) => (
          <RiceStalk key={stalk.x} stalk={stalk} />
        ))}
      </svg>
    </div>
  );
}
