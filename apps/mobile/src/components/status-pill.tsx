import { StyleSheet, View } from 'react-native';
import { COLORS, FONT, FONT_SCALE, RADIUS, SPACE } from '../theme';
import { PulseDot } from './motion';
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
  neutral: {
    backgroundColor: COLORS.surfaceSubtle,
    borderColor: COLORS.border,
    borderWidth: 1,
  },
  brand: {
    backgroundColor: COLORS.mintSoft,
    borderColor: COLORS.borderGlow,
    borderWidth: 1,
  },
  'brand-solid': { backgroundColor: COLORS.emerald },
  warning: {
    backgroundColor: COLORS.warningSoft,
    borderColor: COLORS.warning,
    borderWidth: 1,
  },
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
  olive: COLORS.mintBright,
  warning: COLORS.warning,
  brand: COLORS.mint,
};

/** Nhãn trạng thái dạng viên thuốc Agri-Tech đồng nhất với StatusBadge trên web. */
export function StatusPill({ tone, label, dotTone }: Props) {
  return (
    <View style={[styles.pill, BG[tone]]}>
      {dotTone ? <PulseDot color={DOT[dotTone]} size={7} /> : null}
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
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.md,
    paddingVertical: 4,
  },
  text: {
    fontSize: 12,
    fontWeight: FONT.bold,
  },
});
