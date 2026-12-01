import { Platform } from 'react-native';

// Giá trị lấy đúng từ .design/seedgw/brand/tokens.css và tech-theme.css để đồng nhất với Web app.
// Component chỉ dùng các hằng này, không viết mã màu trực tiếp.
export const COLORS = {
  brand: '#005b36',
  brandDark: '#00512d',
  brandLight: '#1a6b4a',
  brandTint: '#ccded7',
  brandSoft: '#e6efeb',
  olive: '#789a3d',
  onBrand: '#ffffff',
  onBrandMuted: 'rgba(255, 255, 255, 0.86)',
  surface: '#ffffff',
  surfaceSubtle: '#f1f2f2',
  // Nền trang giống .tech-grid-canvas trên web để thẻ trắng nổi bật gọn gàng.
  canvas: '#f1f2f2',
  border: '#d1d3d4',
  text: '#000000',
  textMuted: '#58595b',
  warning: '#e8b909',
  warningSoft: '#fcf4d3',
  danger: '#b33131',
  dangerSoft: '#f7e6e6',
  // Lớp kính mờ trên nền xanh hero và thẻ nổi trên nền ảnh đăng nhập, giống tech-theme.css.
  glassBg: 'rgba(255, 255, 255, 0.14)',
  glassBorder: 'rgba(255, 255, 255, 0.24)',
  cardTranslucent: 'rgba(255, 255, 255, 0.94)',
  loginScrim: 'rgba(0, 45, 27, 0.24)',
  shadowBrand: '#002d1b',
  // Nền đen mờ dưới dải thông tin trên ảnh, để chữ trắng đọc được cả ngoài nắng.
  scrim: 'rgba(0, 0, 0, 0.6)',
} as const;

export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

export const RADIUS = { sm: 6, md: 10, lg: 14, xl: 18, pill: 9999 } as const;

export const FONT = { regular: '400', bold: '700' } as const;

// Chữ phóng theo cỡ chữ của máy tới tối đa 1,6 lần: đủ to cho người lớn tuổi, bố cục vẫn giữ được mọi nút.
// Nhãn trên thanh tab, nút nổi, số đỏ phóng ít hơn vì nằm trong khung cố định.
export const FONT_SCALE = { max: 1.6, compact: 1.3, badge: 1.2 } as const;

// Tên nạp font bằng expo-font ở App.tsx; component chữ trong ./components/text tự chọn theo độ đậm.
export const FONT_FAMILY = {
  regular: 'UTMNeoSansIntel-Regular',
  bold: 'UTMNeoSansIntel-Bold',
} as const;

// Đổ bóng nhẹ chuẩn iOS và Android, tương ứng --shadow-card và --shadow-hero trên web.
export const SHADOW = {
  card: Platform.select({
    ios: {
      shadowColor: COLORS.shadowBrand,
      shadowOpacity: 0.08,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 3 },
    },
    default: { elevation: 2 },
  }),
  hero: Platform.select({
    ios: {
      shadowColor: COLORS.shadowBrand,
      shadowOpacity: 0.22,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
    },
    default: { elevation: 5 },
  }),
  bar: Platform.select({
    ios: {
      shadowColor: COLORS.shadowBrand,
      shadowOpacity: 0.1,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: -2 },
    },
    default: { elevation: 6 },
  }),
} as const;
