import Image from 'next/image';

const LOGO_SIZES = {
  s: { width: 120, height: 30 },
  m: { width: 160, height: 40 },
  l: { width: 200, height: 50 },
  xl: { width: 280, height: 70 },
} as const;

// Tỉ lệ gốc của logo SeedGW phương án D (969 x 203.55 = 4.76 : 1).
const SEEDGW_LOGO_SIZES = {
  s: { width: 132, height: 28 },
  m: { width: 156, height: 33 },
  l: { width: 204, height: 43 },
  xl: { width: 256, height: 54 },
} as const;

type LogoProps = {
  variant: 'color' | 'white' | 'bw-light';
  size: keyof typeof LOGO_SIZES;
};

export function Logo({ variant, size }: LogoProps) {
  const { width, height } = LOGO_SIZES[size];
  return (
    <Image
      src={`/brand/vinaseed-logo-${variant}.svg`}
      width={width}
      height={height}
      alt="Vinaseed - A member of the PAN Group"
      unoptimized
      loading="eager"
    />
  );
}

type SeedGwLogoProps = {
  variant: 'color' | 'white';
  size: keyof typeof SEEDGW_LOGO_SIZES;
  className?: string;
};

/** Logo SeedGW phương án D (Ghim chứa lá) dùng cho thanh tiêu đề và màn đăng nhập. */
export function SeedGwLogo({ variant, size, className }: SeedGwLogoProps) {
  const { width, height } = SEEDGW_LOGO_SIZES[size];
  return (
    <Image
      src={`/brand/seedgw-logo-${variant}.svg`}
      width={width}
      height={height}
      alt="SeedGW"
      className={className}
      unoptimized
      loading="eager"
    />
  );
}

type LogoSymbolProps = {
  variant: 'green' | 'white';
  width: 32 | 48;
};

export function LogoSymbol({ variant, width }: LogoSymbolProps) {
  return (
    <Image
      src={`/brand/vinaseed-symbol-${variant}.svg`}
      width={width}
      height={width}
      alt="Vinaseed"
      unoptimized
      loading="eager"
    />
  );
}

export function SeedGwIcon({ width = 36, className }: { width?: number; className?: string }) {
  return (
    <Image
      src="/brand/seedgw-icon.svg"
      width={width}
      height={width}
      alt="SeedGW"
      className={className}
      unoptimized
      loading="eager"
    />
  );
}
