import { Image, StyleSheet, View } from 'react-native';
import logoWhite from '../../assets/images/logo-white-m.png';
import { COLORS, SPACE } from '../theme';

// Logo cỡ M rộng 160 px; ảnh gốc 480 px nên chiều cao giữ đúng tỉ lệ của logo.
const LOGO_WIDTH = 148;
const LOGO_HEIGHT = Math.round((LOGO_WIDTH * 307.09) / 1222.02);
// Vùng an toàn bằng 1/18 chiều rộng logo (BRAND.md §1).
const SAFE_AREA = Math.ceil(LOGO_WIDTH / 18);

/**
 * Thanh tiêu đề xanh chỉ có logo trắng chuẩn (BRAND.md §4). Không ghi tên tab hay tên màn ở đây vì
 * thanh tab và dòng mũi tên quay lại đã ghi, ghi thêm thì bị lặp.
 */
export function AppHeader() {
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
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.brandDark,
  },
  logoBox: { padding: SAFE_AREA },
});
