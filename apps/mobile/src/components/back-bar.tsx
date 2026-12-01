import { Pressable, StyleSheet, View } from 'react-native';
import { COLORS, FONT, RADIUS, SPACE } from '../theme';
import { Text } from './text';

/** Dòng Quay lại dưới thanh tiêu đề cho màn mở chồng lên tab, nút dạng viên thuốc dễ chạm. */
export function BackBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quay lại"
        onPress={onBack}
        style={({ pressed }) => [styles.back, pressed && styles.pressed]}
      >
        <Text style={styles.backText}>Quay lại</Text>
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
    gap: SPACE.md,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm,
    backgroundColor: COLORS.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  back: {
    minHeight: 40,
    paddingHorizontal: SPACE.md,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.brandSoft,
    justifyContent: 'center',
  },
  pressed: { opacity: 0.75 },
  backText: { fontSize: 14, color: COLORS.brand, fontWeight: FONT.bold },
  title: { flex: 1, fontSize: 16, fontWeight: FONT.bold, color: COLORS.text },
});
