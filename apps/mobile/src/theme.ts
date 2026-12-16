import { Platform } from 'react-native';

// Giá trị đồng bộ với packages/ui/src/styles/tokens.css (Agri-Tech 2.0, 11/12/2026).
// Component chỉ dùng các hằng này, không viết mã màu trực tiếp.
export const COLORS = {
  brand: '#005b36',
  brandDark: '#004327',
  brandDeep: '#00311c',
  brandLight: '#1a6b4a',
  brandTint: '#ccded7',
  brandSoft: '#e6efeb',
  emerald: '#0a8754',
  mint: '#10b981',
  mintBright: '#34d399',
  mintSoft: '#dcf7ec',
  olive: '#789a3d',
  onBrand: '#ffffff',
  onBrandMuted: 'rgba(255, 255, 255, 0.86)',
  surface: '#ffffff',
  surfaceSubtle: '#f3f7f5',
  tint: '#ebf4ef',
  canvas: '#f2f7f4',
  border: '#d6e2dc',
  borderGlow: 'rgba(16, 185, 129, 0.34)',
  text: '#0c1f17',
  textMuted: '#4c5e56',
  warning: '#e8b909',
  warningSoft: '#fcf4d3',
  danger: '#b33131',
  dangerSoft: '#f7e6e6',
  // Lớp kính mờ trên nền xanh hero và thẻ nổi trên nền ảnh đăng nhập.
  glassBg: 'rgba(255, 255, 255, 0.14)',
  glassBgStrong: 'rgba(255, 255, 255, 0.22)',
  glassBorder: 'rgba(255, 255, 255, 0.26)',
  orbMint: 'rgba(52, 211, 153, 0.22)',
  orbGold: 'rgba(232, 185, 9, 0.18)',
  cardTranslucent: 'rgba(255, 255, 255, 0.94)',
  loginScrim: 'rgba(0, 49, 28, 0.62)',
  shadowBrand: '#00311c',
  // Nền đen mờ dưới dải thông tin trên ảnh, để chữ trắng đọc được cả ngoài nắng.
  scrim: 'rgba(0, 0, 0, 0.6)',
} as const;

export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

export const RADIUS = { sm: 8, md: 12, lg: 16, xl: 22, pill: 9999 } as const;

export const FONT = { regular: '400', bold: '700' } as const;

// Chữ phóng theo cỡ chữ của máy tới tối đa 1,6 lần: đủ to cho người lớn tuổi, bố cục vẫn giữ được mọi nút.
// Nhãn trên thanh tab, nút nổi, số đỏ phóng ít hơn vì nằm trong khung cố định.
export const FONT_SCALE = { max: 1.6, compact: 1.3, badge: 1.2 } as const;

// Tên nạp font bằng expo-font ở App.tsx; component chữ trong ./components/text tự chọn theo độ đậm.
export const FONT_FAMILY = {
  regular: 'UTMNeoSansIntel-Regular',
  bold: 'UTMNeoSansIntel-Bold',
} as const;

// Đổ bóng mềm chuẩn iOS và Android, đồng bộ --shadow-card và --shadow-hero trên web.
export const SHADOW = {
  card: Platform.select({
    ios: {
      shadowColor: COLORS.shadowBrand,
      shadowOpacity: 0.08,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 5 },
    },
    default: { elevation: 3 },
  }),
  hero: Platform.select({
    ios: {
      shadowColor: COLORS.shadowBrand,
      shadowOpacity: 0.26,
      shadowRadius: 20,
      shadowOffset: { width: 0, height: 10 },
    },
    default: { elevation: 7 },
  }),
  bar: Platform.select({
    ios: {
      shadowColor: COLORS.shadowBrand,
      shadowOpacity: 0.12,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: -4 },
    },
    default: { elevation: 8 },
  }),
} as const;
