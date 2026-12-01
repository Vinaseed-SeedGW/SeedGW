import { Pressable, StyleSheet } from 'react-native';
import { COLORS, FONT, RADIUS, SHADOW, SPACE } from '../theme';
import { Text } from './text';

type Variant = 'primary' | 'ghost' | 'danger' | 'onBrand' | 'onBrandGhost';

export function Button({
  label,
  onPress,
  variant = 'primary',
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        VARIANT_STYLES[variant],
        variant === 'primary' || variant === 'onBrand' ? SHADOW.card : null,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.text, TEXT_STYLES[variant]]}>{label}</Text>
    </Pressable>
  );
}

const VARIANT_STYLES = StyleSheet.create({
  primary: { backgroundColor: COLORS.brand },
  ghost: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.brand },
  danger: { backgroundColor: COLORS.danger },
  // Nút nổi bật trên nền Hero xanh (giống nút "Mở Dashboard" trên Hub web).
  onBrand: { backgroundColor: COLORS.surface },
  onBrandGhost: {
    backgroundColor: COLORS.glassBg,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
});

const TEXT_STYLES = StyleSheet.create({
  primary: { color: COLORS.onBrand },
  ghost: { color: COLORS.brand },
  danger: { color: COLORS.onBrand },
  onBrand: { color: COLORS.brand },
  onBrandGhost: { color: COLORS.onBrand },
});

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    minWidth: 88,
    maxWidth: '100%',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.78 },
  text: { fontSize: 15, fontWeight: FONT.bold, textAlign: 'center' },
});
