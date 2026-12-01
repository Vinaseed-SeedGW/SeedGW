import { Pressable, StyleSheet, View } from 'react-native';
import { COLORS, FONT, RADIUS, SPACE } from '../theme';
import { Text } from './text';

const BUTTON_SIZE = 44;
const CHEVRON_SIZE = 12;
const CHEVRON_STROKE = 2.5;

/**
 * Dòng quay lại dưới thanh tiêu đề cho màn mở chồng lên tab. Mũi tên vẽ bằng nét viền xoay 45 độ vì
 * font thương hiệu không có ký tự mũi tên (BRAND.md §2).
 */
export function BackBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quay lại"
        hitSlop={8}
        onPress={onBack}
        style={({ pressed }) => [styles.back, pressed && styles.pressed]}
      >
        <View style={styles.chevron} />
      </Pressable>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.xs,
    backgroundColor: COLORS.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  back: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: COLORS.brandSoft },
  chevron: {
    width: CHEVRON_SIZE,
    height: CHEVRON_SIZE,
    // Lệch sang phải một chút để mũi tên nhìn cân giữa nút.
    marginLeft: CHEVRON_SIZE / 3,
    borderLeftWidth: CHEVRON_STROKE,
    borderBottomWidth: CHEVRON_STROKE,
    borderColor: COLORS.brand,
    transform: [{ rotate: '45deg' }],
  },
  title: { flex: 1, fontSize: 17, fontWeight: FONT.bold, color: COLORS.text },
});
