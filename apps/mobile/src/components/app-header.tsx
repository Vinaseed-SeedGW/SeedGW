import { Image, StyleSheet, View } from 'react-native';
import logoWhite from '../../assets/images/logo-white-m.png';
import { COLORS, FONT, FONT_SCALE, RADIUS, SPACE } from '../theme';
import { Text } from './text';

// Logo cỡ M rộng 160 px; ảnh gốc 480 px nên chiều cao giữ đúng tỉ lệ của logo.
const LOGO_WIDTH = 148;
const LOGO_HEIGHT = Math.round((LOGO_WIDTH * 307.09) / 1222.02);
// Vùng an toàn bằng 1/18 chiều rộng logo (BRAND.md §1).
const SAFE_AREA = Math.ceil(LOGO_WIDTH / 18);

/** Thanh tiêu đề xanh với logo trắng chuẩn (BRAND.md §4), tên màn hình nằm trong viên thuốc kính mờ giống Web app. */
export function AppHeader({ title }: { title: string }) {
  return (
    <View style={styles.bar}>
      <View style={styles.logoBox}>
        <Image
          source={logoWhite}
          style={{ width: LOGO_WIDTH, height: LOGO_HEIGHT }}
          accessibilityLabel="Vinaseed"
          resizeMode="contain"
        />
      </View>
      <View style={styles.pill}>
        <View style={styles.dot} />
        <Text style={styles.title} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE.compact}>
          {title}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.xs,
    gap: SPACE.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.brandDark,
  },
  logoBox: { padding: SAFE_AREA },
  pill: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.glassBg,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.md,
    paddingVertical: 5,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.warning,
  },
  title: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: FONT.bold,
    color: COLORS.onBrand,
  },
});
