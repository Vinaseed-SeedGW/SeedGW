import { StyleSheet, View } from 'react-native';
import { COLORS, FONT, RADIUS, SPACE } from '../theme';
import { ScalePressable } from './motion';
import { Text } from './text';

const BUTTON_SIZE = 40;
const CHEVRON_SIZE = 11;
const CHEVRON_STROKE = 2.5;

/**
 * Dòng quay lại dưới thanh tiêu đề cho màn mở chồng lên tab. Mũi tên vẽ bằng nét viền xoay 45 độ vì
 * font thương hiệu không có ký tự mũi tên (BRAND.md §2).
 */
export function BackBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={styles.bar}>
      <ScalePressable
        accessibilityRole="button"
        accessibilityLabel="Quay lại"
        hitSlop={8}
        onPress={onBack}
        scaleTo={0.92}
        style={styles.back}
      >
        <View style={styles.chevron} />
      </ScalePressable>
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
    gap: SPACE.md,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  back: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevron: {
    width: CHEVRON_SIZE,
    height: CHEVRON_SIZE,
    marginLeft: CHEVRON_SIZE / 3,
    borderLeftWidth: CHEVRON_STROKE,
    borderBottomWidth: CHEVRON_STROKE,
    borderColor: COLORS.brand,
    transform: [{ rotate: '45deg' }],
  },
  title: { flex: 1, fontSize: 17, fontWeight: FONT.bold, color: COLORS.brand },
});
