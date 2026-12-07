import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from './text';
import * as Location from 'expo-location';
import type { DealerChoice } from '../api/dealers';
import { startOfVnDay } from '../sync/geo';
import { readLocalHistory } from '../sync/track-db';
import { COLORS, FONT, RADIUS, SPACE } from '../theme';
import { SUPPORT_FAB_CLEARANCE } from './support-fab';
import { Button } from './button';
import { DealerResults, toChoice, useDealerSearch } from './dealer-picker';
import { BackBar } from './back-bar';
import { APP_NAME } from '@seedgw/config/brand';

const VISIBLE_RESULTS = 30;
const DAY_MS = 86_400_000;

type Point = { lat: number; lng: number; accuracy: number | null };

/** Lấy vị trí hiện tại một lần: dùng ngay vị trí gần nhất máy có, rồi thay bằng vị trí chính xác. */
function useCurrentPoint() {
  const [point, setPoint] = useState<Point | null>(null);
  const [denied, setDenied] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!permission.granted) {
          if (!cancelled) setDenied(true);
          return;
        }
        const last = await Location.getLastKnownPositionAsync();
        if (last && !cancelled) {
          setPoint({
            lat: last.coords.latitude,
            lng: last.coords.longitude,
            accuracy: last.coords.accuracy,
          });
        }
        const fresh = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        if (!cancelled) {
          setPoint({
            lat: fresh.coords.latitude,
            lng: fresh.coords.longitude,
            accuracy: fresh.coords.accuracy,
          });
        }
      } catch {
        // Không lấy được vị trí chính xác: giữ vị trí gần nhất nếu có, người dùng bấm Lấy lại vị trí.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [round]);

  return { point, denied, refresh: () => setRound((value) => value + 1) };
}

type Props = {
  onPick: (dealer: DealerChoice) => void;
  onClose: () => void;
};

/**
 * Màn Điểm gần tôi (A11, 07/12/2026): điểm check-in quanh vị trí hiện tại, gần nhất lên đầu, đánh dấu điểm đã ghé
 * hôm nay. Bấm một điểm thì mở máy ảnh với điểm đó đã chọn sẵn (M4). Không có danh sách toàn bộ điểm: tìm theo
 * tên cần ít nhất 3 ký tự và chỉ trong tỉnh đang đứng.
 */
export function NearbyScreen({ onPick, onClose }: Props) {
  const { point, denied, refresh } = useCurrentPoint();
  const visited = useMemo(() => {
    const dayStart = startOfVnDay(Date.now());
    return new Set(
      readLocalHistory(dayStart, dayStart + DAY_MS).flatMap((row) =>
        row.dealerId ? [row.dealerId] : [],
      ),
    );
  }, []);
  const [query, setQuery] = useState('');
  // Làm tròn khoảng 10 m để vị trí nhích nhẹ không gọi lại máy chủ liên tục.
  const rounded = point
    ? { lat: Math.round(point.lat * 10_000) / 10_000, lng: Math.round(point.lng * 10_000) / 10_000 }
    : null;
  const search = useDealerSearch(query, rounded, point !== null);

  return (
    <View style={styles.fill}>
      <BackBar title="Điểm gần tôi" onBack={onClose} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Điểm check-in quanh tôi</Text>
        <Text style={styles.muted}>
          Gần nhất lên đầu. Bấm vào điểm để mở máy ảnh với điểm đó đã chọn sẵn. Tìm theo tên thì gõ
          ít nhất 3 ký tự.
        </Text>
        {denied ? (
          <Text style={styles.danger}>
            {`Chưa có quyền vị trí. Mở Cài đặt và cho phép ${APP_NAME} dùng vị trí.`}
          </Text>
        ) : null}
        {!denied && !point ? <Text style={styles.muted}>Đang lấy vị trí</Text> : null}
        <View style={styles.locationRow}>
          <Text style={[styles.muted, styles.flex]}>
            {point?.accuracy ? `Sai số vị trí khoảng ${Math.round(point.accuracy)} m` : ''}
          </Text>
          <Button label="Lấy lại vị trí" onPress={refresh} variant="ghost" />
        </View>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Tìm theo tên điểm"
          accessibilityLabel="Tìm điểm check-in"
          style={styles.input}
          autoCorrect={false}
        />
        <DealerResults
          search={search}
          limit={VISIBLE_RESULTS}
          onPick={(dealer) => onPick(toChoice(dealer))}
          visitedIds={visited}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: COLORS.canvas },
  content: { padding: SPACE.lg, gap: SPACE.sm, paddingBottom: SUPPORT_FAB_CLEARANCE },
  title: { fontSize: 20, fontWeight: FONT.bold, color: COLORS.brand },
  muted: { fontSize: 14, color: COLORS.textMuted },
  danger: { fontSize: 14, color: COLORS.danger },
  input: {
    minHeight: 48,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.md,
    fontSize: 16,
    color: COLORS.text,
  },
  locationRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: SPACE.sm },
  flex: { flex: 1, minWidth: 160 },
});
