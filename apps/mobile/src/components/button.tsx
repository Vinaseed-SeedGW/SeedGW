import { StyleSheet } from 'react-native';
import { COLORS, FONT, RADIUS, SHADOW, SPACE } from '../theme';
import { ScalePressable } from './motion';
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
    <ScalePressable
      accessibilityRole="button"
      onPress={onPress}
      scaleTo={0.96}
      style={[
        styles.button,
        VARIANT_STYLES[variant],
        variant === 'primary' || variant === 'onBrand' ? SHADOW.card : null,
      ]}
    >
      <Text style={[styles.text, TEXT_STYLES[variant]]}>{label}</Text>
    </ScalePressable>
  );
}

const VARIANT_STYLES = StyleSheet.create({
  primary: {
    backgroundColor: COLORS.emerald,
    borderWidth: 1,
    borderColor: COLORS.brand,
  },
  ghost: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  danger: { backgroundColor: COLORS.danger },
  // Nút nổi bật trên nền Hero xanh Agri-Tech.
  onBrand: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.surface,
  },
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
    minHeight: 46,
    minWidth: 92,
    maxWidth: '100%',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { fontSize: 15, fontWeight: FONT.bold, textAlign: 'center' },
});
