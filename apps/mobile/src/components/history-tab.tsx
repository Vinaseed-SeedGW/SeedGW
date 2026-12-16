import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { CHECK_IN_FLAG_LABEL, CHECK_IN_PLACE_KIND_LABEL } from '@seedgw/contracts/check-ins';
import { formatVnDate, formatVnTime, startOfVnDay } from '../sync/geo';
import {
  currentMonth,
  loadHistoryMonth,
  shiftMonth,
  type HistoryEntry,
  type HistoryMonth,
} from '../sync/history';
import { COLORS, FONT, RADIUS, SHADOW, SPACE } from '../theme';
import { Button } from './button';
import { PhotoViewer, type PhotoTarget } from './photo-viewer';
import { StatusPill } from './status-pill';
import { Text } from './text';

const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const VN_OFFSET_MS = 7 * 3_600_000;

const STATUS_LABEL: Record<Exclude<HistoryEntry['status'], 'SERVER'>, string> = {
  PENDING: 'Chờ gửi',
  FAILED: 'Máy chủ không nhận',
  DEVICE_ONLY: 'Chỉ có trên máy',
};

function kmText(km: number): string {
  return km.toFixed(3).replace('.', ',');
}

function monthTitle(month: string): string {
  const [year, value] = month.split('-');
  return `Tháng ${Number(value)}/${year}`;
}

function dayTitle(dayStart: number): string {
  const weekday = WEEKDAYS[new Date(dayStart + VN_OFFSET_MS).getUTCDay()] ?? '';
  return `${weekday}, ${formatVnDate(dayStart)}`;
}

type Day = { dayStart: number; entries: HistoryEntry[]; km: number; hasLocal: boolean };

function groupByDay(entries: readonly HistoryEntry[]): Day[] {
  const days = new Map<number, HistoryEntry[]>();
  for (const entry of entries) {
    const day = startOfVnDay(entry.capturedAt);
    days.set(day, [...(days.get(day) ?? []), entry]);
  }
  return [...days.entries()]
    .sort(([a], [b]) => b - a)
    .map(([dayStart, list]) => ({
      dayStart,
      entries: list,
      km: list.reduce((sum, entry) => sum + (entry.legKm ?? 0), 0),
      hasLocal: list.some((entry) => entry.localPhotoId !== null),
    }));
}

/**
 * Tab Lịch sử (M6): toàn bộ check-in của tôi trong 18 tháng, theo tháng và theo ngày. Có mạng lấy máy chủ,
 * mất mạng lấy trên máy; lượt chưa gửi gắn Chờ gửi. Km từng chặng và tổng km theo ngày.
 */
export function HistoryTab() {
  const [month, setMonth] = useState(currentMonth);
  const [data, setData] = useState<HistoryMonth | null>(null);
  const [loading, setLoading] = useState(true);
  const [photo, setPhoto] = useState<PhotoTarget>(null);

  const load = useCallback(async (target: string) => {
    setLoading(true);
    const result = await loadHistoryMonth(target);
    setData(result);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load(month);
  }, [month, load]);

  const thisMonth = currentMonth();
  const days = data && data.month === month ? groupByDay(data.entries) : [];
  const canGoBack = data ? month > data.earliestMonth : false;

  return (
    <View style={styles.fill}>
      <View style={styles.monthBar}>
        {canGoBack ? (
          <Button
            label="Tháng trước"
            onPress={() => setMonth(shiftMonth(month, -1))}
            variant="ghost"
          />
        ) : (
          <View style={styles.navSpacer} />
        )}
        <Text style={styles.monthTitle}>{monthTitle(month)}</Text>
        {month < thisMonth ? (
          <Button
            label="Tháng sau"
            onPress={() => setMonth(shiftMonth(month, 1))}
            variant="ghost"
          />
        ) : (
          <View style={styles.navSpacer} />
        )}
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load(month)} />}
      >
        {data?.notice ? <Text style={styles.notice}>{data.notice}</Text> : null}
        {!loading && days.length === 0 ? (
          <View style={[styles.emptyCard, SHADOW.card]}>
            <Text style={styles.dayTitle}>Chưa có lượt check-in nào</Text>
            <Text style={styles.muted}>
              Các lượt check-in trong tháng này sẽ hiện tại đây kèm km và ảnh chụp.
            </Text>
          </View>
        ) : null}
        {days.map((day) => (
          <View key={day.dayStart} style={styles.day}>
            <View style={styles.dayHead}>
              <View style={styles.flex}>
                <Text style={styles.dayTitle}>{dayTitle(day.dayStart)}</Text>
                <Text style={styles.muted}>
                  {day.entries.length} lượt, {kmText(day.km)} km theo GPS
                </Text>
              </View>
            </View>
            {day.entries.map((entry, index) => (
              <Entry
                key={entry.key}
                entry={entry}
                first={index === 0}
                onViewPhoto={() =>
                  setPhoto({ localPhotoId: entry.localPhotoId, clientId: entry.clientId })
                }
              />
            ))}
          </View>
        ))}
        {data && !canGoBack ? (
          <Text style={styles.muted}>Lượt check-in giữ 18 tháng, ảnh giữ 45 ngày rồi tự xoá.</Text>
        ) : null}
      </ScrollView>
      <PhotoViewer target={photo} onClose={() => setPhoto(null)} />
    </View>
  );
}

function Entry({
  entry,
  first,
  onViewPhoto,
}: {
  entry: HistoryEntry;
  first: boolean;
  onViewPhoto: () => void;
}) {
  const hasPhoto = entry.localPhotoId !== null || entry.remotePhoto;
  return (
    <View style={[styles.entry, SHADOW.card]}>
      <View style={styles.entryHead}>
        <View style={styles.timeBadge}>
          <Text style={styles.time}>{formatVnTime(entry.capturedAt).slice(0, 5)}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={styles.place}>
            {entry.placeName || 'Chưa đặt tên'}
            {entry.placeKind === 'OTHER' ? `, ${CHECK_IN_PLACE_KIND_LABEL.OTHER}` : ''}
          </Text>
          {entry.address ? <Text style={styles.muted}>{entry.address}</Text> : null}
          <Text style={styles.muted}>
            {first
              ? 'Lượt đầu ngày'
              : entry.legKm === null
                ? 'Km đang tính'
                : `${kmText(entry.legKm)} km ${entry.legSource === 'ROAD' ? 'theo đường' : 'theo GPS'} từ lượt trước${entry.estimated ? ', ước tính' : ''}`}
          </Text>
          {entry.note ? <Text style={styles.body}>Ghi chú: {entry.note}</Text> : null}
          {entry.farReason ? <Text style={styles.body}>Lý do xa: {entry.farReason}</Text> : null}
          {entry.status !== 'SERVER' || entry.flags.length > 0 ? (
            <View style={styles.tags}>
              {entry.status === 'SERVER' ? null : (
                <StatusPill tone="warning" label={STATUS_LABEL[entry.status]} />
              )}
              {entry.flags.map((flag) => (
                <StatusPill key={flag} tone="warning" label={CHECK_IN_FLAG_LABEL[flag]} />
              ))}
            </View>
          ) : null}
        </View>
      </View>
      {hasPhoto ? (
        <View style={styles.photoAction}>
          <Button label="Xem ảnh" onPress={onViewPhoto} variant="ghost" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: COLORS.canvas },
  flex: { flex: 1, minWidth: 160 },
  monthBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACE.sm,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  monthTitle: { fontSize: 17, fontWeight: FONT.bold, color: COLORS.brand },
  navSpacer: { width: 88 },
  content: { padding: SPACE.lg, gap: SPACE.lg, paddingBottom: SPACE.xl },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xl,
    padding: SPACE.xl,
    gap: SPACE.xs,
    alignItems: 'center',
  },
  notice: {
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.warningSoft,
    padding: SPACE.md,
    borderRadius: RADIUS.md,
  },
  day: { gap: SPACE.sm },
  dayHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: SPACE.sm,
    paddingLeft: SPACE.sm,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.emerald,
  },
  dayTitle: { fontSize: 16, fontWeight: FONT.bold, color: COLORS.brand },
  entry: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xl,
    padding: SPACE.lg,
    gap: SPACE.sm,
  },
  entryHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: SPACE.md },
  timeBadge: {
    backgroundColor: COLORS.mintSoft,
    borderWidth: 1,
    borderColor: COLORS.borderGlow,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.sm,
    paddingVertical: 5,
    minWidth: 58,
    alignItems: 'center',
  },
  time: { fontSize: 15, fontWeight: FONT.bold, color: COLORS.brand },
  place: { fontSize: 16, fontWeight: FONT.bold, color: COLORS.text },
  body: { fontSize: 14, lineHeight: 20, color: COLORS.text },
  muted: { fontSize: 14, lineHeight: 20, color: COLORS.textMuted },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.xs, marginTop: 4 },
  photoAction: { flexDirection: 'row', justifyContent: 'flex-end' },
});
