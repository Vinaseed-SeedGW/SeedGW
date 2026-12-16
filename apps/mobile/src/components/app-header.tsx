import { Image, Pressable, StyleSheet, View } from 'react-native';
import seedGwLogoWhite from '../../assets/images/seedgw-logo-white.png';
import { COLORS, FONT, FONT_SCALE, RADIUS, SPACE } from '../theme';
import { PulseDot } from './motion';
import { Text } from './text';

// Logo SeedGW phương án D (969 x 203.55 = 4.76 : 1), hiển thị sắc nét trên thanh tiêu đề Agri-Tech.
const LOGO_WIDTH = 142;
const LOGO_HEIGHT = Math.round((LOGO_WIDTH * 203.55) / 969);

/**
 * Thanh tiêu đề xanh công nghệ sinh học với logo SeedGW phương án D trắng và hiệu ứng ánh sáng nhẹ.
 */
export function AppHeader({ onOpenGuide }: { onOpenGuide?: () => void }) {
  return (
    <View style={styles.bar}>
      <View style={styles.orbLeft} pointerEvents="none" />
      <View style={styles.orbRight} pointerEvents="none" />
      <View style={styles.row}>
        <View style={styles.logoBox}>
          <Image
            source={seedGwLogoWhite}
            style={{ width: LOGO_WIDTH, height: LOGO_HEIGHT }}
            accessibilityLabel="SeedGW"
            resizeMode="contain"
          />
        </View>
        {onOpenGuide ? (
          <Pressable
            onPress={onOpenGuide}
            accessibilityRole="button"
            accessibilityLabel="Mở hướng dẫn sử dụng"
            style={styles.guideChip}
          >
            <PulseDot color={COLORS.mintBright} size={7} />
            <Text style={styles.guideChipText} maxFontSizeMultiplier={FONT_SCALE.compact}>
              Hướng dẫn
            </Text>
          </Pressable>
        ) : (
          <View style={styles.liveChip} accessibilityElementsHidden>
            <PulseDot color={COLORS.mintBright} size={7} />
          </View>
        )}
      </View>
      <View style={styles.accentLine} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: COLORS.brand,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm,
  },
  logoBox: {
    paddingVertical: SPACE.xs,
  },
  liveChip: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.glassBg,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: SPACE.md,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.glassBg,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  guideChipText: {
    fontSize: 13,
    fontWeight: FONT.bold,
    color: COLORS.onBrand,
  },
  orbLeft: {
    position: 'absolute',
    top: -36,
    left: -24,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: COLORS.orbMint,
  },
  orbRight: {
    position: 'absolute',
    right: -18,
    bottom: -44,
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: COLORS.orbGold,
  },
  accentLine: {
    height: 2,
    backgroundColor: COLORS.emerald,
  },
});
