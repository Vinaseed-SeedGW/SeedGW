import { StyleSheet, View } from 'react-native';
import { COLORS, FONT, FONT_SCALE, RADIUS, SPACE } from '../theme';
import { Text } from './text';

export type PillTone = 'neutral' | 'brand' | 'brand-solid' | 'warning' | 'danger' | 'glass';

type Props = {
  tone: PillTone;
  label: string;
  /** Chấm tròn nhỏ đầu nhãn (ví dụ trạng thái trực tuyến, đang ghi hành trình). */
  dotTone?: 'olive' | 'warning' | 'brand';
};

const BG: Record<
  PillTone,
  { backgroundColor: string; borderColor?: string; borderWidth?: number }
> = {
  neutral: { backgroundColor: COLORS.surfaceSubtle },
  brand: { backgroundColor: COLORS.brandSoft },
  'brand-solid': { backgroundColor: COLORS.brand },
  warning: { backgroundColor: COLORS.warningSoft },
  danger: { backgroundColor: COLORS.dangerSoft },
  glass: { backgroundColor: COLORS.glassBg, borderColor: COLORS.glassBorder, borderWidth: 1 },
};

const FG: Record<PillTone, string> = {
  neutral: COLORS.textMuted,
  brand: COLORS.brand,
  'brand-solid': COLORS.onBrand,
  warning: COLORS.text,
  danger: COLORS.danger,
  glass: COLORS.onBrand,
};

const DOT: Record<'olive' | 'warning' | 'brand', string> = {
  olive: COLORS.olive,
  warning: COLORS.warning,
  brand: COLORS.brand,
};

/** Nhãn trạng thái dùng chung trên app, đồng nhất 5 tông màu với StatusBadge của web. */
export function StatusPill({ tone, label, dotTone }: Props) {
  return (
    <View style={[styles.pill, BG[tone]]}>
      {dotTone ? <View style={[styles.dot, { backgroundColor: DOT[dotTone] }]} /> : null}
      <Text style={[styles.text, { color: FG[tone] }]} maxFontSizeMultiplier={FONT_SCALE.compact}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACE.sm,
    paddingVertical: 3,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  text: {
    fontSize: 12,
    fontWeight: FONT.bold,
  },
});
