import { Image, Pressable, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import tabHistory from '../../assets/images/tab-history.png';
import tabMe from '../../assets/images/tab-me.png';
import tabToday from '../../assets/images/tab-today.png';
import { COLORS, FONT, FONT_SCALE, SHADOW, SPACE } from '../theme';
import { Text } from './text';

// App tinh gọn (25/11/2026): 3 tab, tuyến hôm nay và Đại lý gần tôi nằm trong tab Hôm nay.
export type TabKey = 'today' | 'history' | 'me';

export const TABS: { key: TabKey; label: string; icon: ImageSourcePropType }[] = [
  { key: 'today', label: 'Hôm nay', icon: tabToday },
  { key: 'history', label: 'Lịch sử', icon: tabHistory },
  { key: 'me', label: 'Tôi', icon: tabMe },
];

/** Số đỏ trên tab, ví dụ tab Tôi khi có trả lời Hỗ trợ chưa đọc (T3). */
export type TabBadges = Partial<Record<TabKey, number>>;

export function TabBar({
  active,
  onChange,
  badges,
}: {
  active: TabKey;
  onChange: (tab: TabKey) => void;
  badges: TabBadges;
}) {
  const insets = useSafeAreaInsets();
  return (
    // Dải chữ nhật kéo hết bề ngang, chia đều 3 ô (17/12/2026): ô cao, chữ to để bấm dễ. Nền trắng kéo xuống phủ
    // khoảng trống vạch vuốt mà khung app đã chừa (App.tsx), nên chữ không nằm dưới vạch vuốt.
    <View
      style={[
        styles.bar,
        SHADOW.bar,
        { paddingBottom: insets.bottom, marginBottom: -insets.bottom },
      ]}
      accessibilityRole="tablist"
    >
      {TABS.map((tab, index) => {
        const selected = tab.key === active;
        const color = selected ? COLORS.brand : COLORS.textMuted;
        const badge = badges[tab.key] ?? 0;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={badge > 0 ? `${tab.label}, ${badge} mới` : tab.label}
            onPress={() => onChange(tab.key)}
            style={({ pressed }) => [
              styles.tab,
              index > 0 && styles.tabDivider,
              selected && styles.tabSelected,
              pressed && styles.tabPressed,
            ]}
          >
            <View style={[styles.indicator, selected && styles.indicatorSelected]} />
            <View style={styles.iconWrap}>
              <Image source={tab.icon} style={[styles.icon, { tintColor: color }]} />
              {badge > 0 ? (
                <Text style={styles.badge} maxFontSizeMultiplier={FONT_SCALE.badge}>
                  {badge > 9 ? '9+' : String(badge)}
                </Text>
              ) : null}
            </View>
            <Text
              style={[styles.label, { color }, selected && styles.labelSelected]}
              maxFontSizeMultiplier={FONT_SCALE.compact}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const INDICATOR_HEIGHT = 3;

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  tab: {
    flex: 1,
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.xs,
    paddingTop: SPACE.sm + INDICATOR_HEIGHT,
    paddingBottom: SPACE.sm,
    paddingHorizontal: SPACE.xs,
  },
  tabDivider: {
    borderLeftWidth: 1,
    borderLeftColor: COLORS.border,
  },
  tabSelected: {
    backgroundColor: COLORS.tint,
  },
  tabPressed: {
    backgroundColor: COLORS.brandSoft,
  },
  indicator: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: INDICATOR_HEIGHT,
  },
  indicatorSelected: {
    backgroundColor: COLORS.brand,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: 26, height: 26 },
  label: { fontSize: 14 },
  labelSelected: { fontWeight: FONT.bold },
  badge: {
    position: 'absolute',
    top: -6,
    right: -14,
    minWidth: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    overflow: 'hidden',
    backgroundColor: COLORS.danger,
    color: COLORS.onBrand,
    fontSize: 11,
    fontWeight: FONT.bold,
    textAlign: 'center',
  },
});
