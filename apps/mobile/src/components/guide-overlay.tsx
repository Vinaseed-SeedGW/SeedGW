import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MOBILE_GUIDE_STEPS, type MobileGuideTab } from '@seedgw/contracts/guide';
import { COLORS, FONT, FONT_SCALE, RADIUS, SHADOW, SPACE } from '../theme';
import { Button } from './button';
import { StatusPill } from './status-pill';
import { Text } from './text';

type Props = {
  visible: boolean;
  onSwitchTab: (tab: MobileGuideTab) => void;
  onClose: () => void;
};

/**
 * Hướng dẫn tương tác từng bước trên app điện thoại SeedGW: tự hiện lần đầu đăng nhập và có thể
 * mở lại bất cứ lúc nào từ thanh tiêu đề hoặc tab Tôi. Tự chuyển tab nền theo từng bước.
 */
export function GuideOverlay({ visible, onSwitchTab, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const step = MOBILE_GUIDE_STEPS[index] ?? MOBILE_GUIDE_STEPS[0];
  const isLast = index >= MOBILE_GUIDE_STEPS.length - 1;

  useEffect(() => {
    if (!visible) {
      setIndex(0);
      return;
    }
    const current = MOBILE_GUIDE_STEPS[index];
    if (current) onSwitchTab(current.tab);
  }, [index, onSwitchTab, visible]);

  if (!visible || !step) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.backdrop, { paddingBottom: SPACE.lg + insets.bottom }]}>
        <Pressable
          style={styles.dismissArea}
          onPress={onClose}
          accessibilityLabel="Đóng hướng dẫn"
        />
        <View style={[styles.sheet, SHADOW.hero]}>
          <View style={styles.header}>
            <StatusPill tone="brand" label={step.badge} />
            <Text style={styles.counter} maxFontSizeMultiplier={FONT_SCALE.compact}>
              Bước {index + 1}/{MOBILE_GUIDE_STEPS.length}
            </Text>
          </View>

          <ScrollView style={styles.bodyScroll} contentContainerStyle={styles.bodyContent}>
            <Text style={styles.title}>{step.title}</Text>
            <Text style={styles.description}>{step.description}</Text>
            <View style={styles.tipBox}>
              <Text style={styles.tipLabel}>Lưu ý</Text>
              <Text style={styles.tipText}>{step.tip}</Text>
            </View>
          </ScrollView>

          <View style={styles.dots} accessibilityRole="tablist">
            {MOBILE_GUIDE_STEPS.map((item, dotIndex) => {
              const active = dotIndex === index;
              const passed = dotIndex < index;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setIndex(dotIndex)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Bước ${dotIndex + 1}: ${item.title}`}
                  style={[
                    styles.dot,
                    active && styles.dotActive,
                    passed && !active && styles.dotPassed,
                  ]}
                />
              );
            })}
          </View>

          <View style={styles.actions}>
            <Pressable onPress={onClose} accessibilityRole="button" style={styles.skipButton}>
              <Text style={styles.skipText} maxFontSizeMultiplier={FONT_SCALE.compact}>
                Bỏ qua
              </Text>
            </Pressable>
            <View style={styles.navButtons}>
              {index > 0 ? (
                <Button
                  label="Quay lại"
                  variant="ghost"
                  onPress={() => setIndex((value) => Math.max(0, value - 1))}
                />
              ) : null}
              <Button
                label={isLast ? 'Bắt đầu dùng' : 'Tiếp theo'}
                variant="primary"
                onPress={() => {
                  if (isLast) onClose();
                  else setIndex((value) => Math.min(MOBILE_GUIDE_STEPS.length - 1, value + 1));
                }}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.loginScrim,
    justifyContent: 'flex-end',
    padding: SPACE.lg,
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACE.lg,
    gap: SPACE.md,
    maxHeight: '78%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACE.sm,
  },
  counter: {
    fontSize: 13,
    fontWeight: FONT.bold,
    color: COLORS.textMuted,
  },
  bodyScroll: {
    flexGrow: 0,
  },
  bodyContent: {
    gap: SPACE.sm,
  },
  title: {
    fontSize: 20,
    fontWeight: FONT.bold,
    color: COLORS.brand,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.text,
  },
  tipBox: {
    backgroundColor: COLORS.mintSoft,
    borderWidth: 1,
    borderColor: COLORS.borderGlow,
    borderRadius: RADIUS.md,
    padding: SPACE.md,
    gap: 2,
    marginTop: SPACE.xs,
  },
  tipLabel: {
    fontSize: 12,
    fontWeight: FONT.bold,
    color: COLORS.emerald,
    textTransform: 'uppercase',
  },
  tipText: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.brand,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 8,
    width: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.border,
  },
  dotPassed: {
    backgroundColor: COLORS.emerald,
  },
  dotActive: {
    width: 24,
    backgroundColor: COLORS.brand,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACE.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACE.md,
  },
  skipButton: {
    paddingVertical: SPACE.sm,
    paddingHorizontal: SPACE.xs,
  },
  skipText: {
    fontSize: 14,
    fontWeight: FONT.bold,
    color: COLORS.textMuted,
  },
  navButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACE.sm,
  },
});
