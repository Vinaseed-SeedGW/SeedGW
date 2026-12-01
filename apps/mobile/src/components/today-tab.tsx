import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import * as Location from 'expo-location';
import type { MobileDealerOption } from '@seedgw/contracts/dealers';
import { searchDealers, type DealerChoice } from '../api/dealers';
import { formatKm, formatVnDate, formatVnTime, startOfVnDay } from '../sync/geo';
import { computeDayStats, getOpenSession, readLocalHistory } from '../sync/track-db';
import { COLORS, FONT, RADIUS, SHADOW, SPACE } from '../theme';
import { SUPPORT_FAB_CLEARANCE } from './support-fab';
import { Button } from './button';
import { distanceText, toChoice } from './dealer-picker';
import { StatusPill } from './status-pill';
import { TargetCard } from './target-card';
import { TodayRouteSection, useMyRoutes } from './today-route';
import { Text } from './text';
import type { SyncControl } from './use-sync';
import type { TrackingControl } from './use-tracking';

const REFRESH_MS = 5_000;
const DAY_MS = 86_400_000;

type Today = {
  checkIns: number;
  gpsMeters: number;
  sessionStartedAt: number | null;
  visitedDealerIds: ReadonlySet<string>;
};

function readToday(): Today {
  const dayStart = startOfVnDay(Date.now());
  const rows = readLocalHistory(dayStart, dayStart + DAY_MS);
  return {
    checkIns: rows.length,
    gpsMeters: computeDayStats(dayStart).gpsDistanceM,
    sessionStartedAt: getOpenSession()?.started_at ?? null,
    visitedDealerIds: new Set(rows.flatMap((row) => (row.dealerId ? [row.dealerId] : []))),
  };
}

/**
 * Đại lý gần nhất trong phạm vi của tôi mà hôm nay chưa ghé. Tạm thay "Điểm cần thăm" tới khi có tuyến
 * đã duyệt (S8). Chỉ tính đại lý đã có toạ độ; mất mạng hoặc chưa có vị trí thì không hiện.
 */
function useNextDealer(visited: ReadonlySet<string>, enabled: boolean) {
  const [dealer, setDealer] = useState<MobileDealerOption | null>(null);
  const visitedKey = [...visited].sort().join(',');

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void (async () => {
      try {
        const last = await Location.getLastKnownPositionAsync();
        if (!last) return;
        const result = await searchDealers('', {
          lat: last.coords.latitude,
          lng: last.coords.longitude,
        });
        if (cancelled || !result.ok) return;
        const skip = new Set(visitedKey.split(','));
        setDealer(
          result.items.find((item) => item.distanceM !== null && !skip.has(item.id)) ?? null,
        );
      } catch {
        // Không lấy được vị trí: bỏ qua mục này, không ảnh hưởng check-in.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visitedKey, enabled]);

  return dealer;
}

type Props = {
  control: TrackingControl;
  sync: SyncControl | null;
  onOpenCamera: () => void;
  onPickDealer: (dealer: DealerChoice) => void;
  onOpenRoute: (() => void) | null;
  /** Có khi đã đăng nhập máy chủ: mở màn Chỉ tiêu của tôi (K3a). */
  showTarget: boolean;
  /** Mở Hỗ trợ điền sẵn báo lỗi gửi dữ liệu (T3). */
  onReportProblem: ((detail: string) => void) | null;
  /** Quản lý và Lãnh đạo đơn vị có mục Cần duyệt (A10b), đặt ở trang chủ cho dễ thấy. */
  approvals: { pendingCount: number; onOpen: () => void } | null;
  refreshKey: number;
};

/** Tab Hôm nay (IA): việc chính khi đi thị trường, trạng thái ghi hành trình và dữ liệu chờ gửi. */
export function TodayTab({
  control,
  sync,
  onOpenCamera,
  onPickDealer,
  onOpenRoute,
  showTarget,
  onReportProblem,
  approvals,
  refreshKey,
}: Props) {
  const { state, actions } = control;
  const [today, setToday] = useState<Today>(readToday);
  const reload = useCallback(() => setToday(readToday()), []);
  // Có tuyến đã duyệt hôm nay thì Điểm cần thăm là điểm kế tiếp chưa ghé trong tuyến (S8).
  const routes = useMyRoutes(refreshKey, sync !== null);
  const routeStops = routes?.today?.stops ?? [];
  const next = useNextDealer(today.visitedDealerIds, sync !== null && routeStops.length === 0);

  useEffect(() => {
    const timer = setInterval(reload, REFRESH_MS);
    return () => clearInterval(timer);
  }, [reload]);
  useEffect(reload, [state.tracking, reload]);

  const pending = sync?.state.pending;

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      {/* Khối Hero xanh thương hiệu đồng nhất với Hub trên Web app. */}
      <View style={[styles.hero, SHADOW.hero]}>
        <View style={styles.heroTop}>
          <StatusPill
            tone="glass"
            dotTone={state.tracking ? 'olive' : 'warning'}
            label={state.tracking ? 'Đang ghi hành trình' : 'Chưa ghi hành trình'}
          />
          <Text style={styles.heroDate}>{formatVnDate(Date.now())}</Text>
        </View>

        <View style={styles.statusHead}>
          <View style={styles.statusText}>
            <Text style={styles.heroTitle}>Hành trình hôm nay</Text>
            <Text style={styles.heroSub}>
              {state.tracking && today.sessionStartedAt !== null
                ? `Bắt đầu lúc ${formatVnTime(today.sessionStartedAt).slice(0, 5)}. Đừng vuốt tắt app khi đang ghi.`
                : 'Lượt check-in đầu tiên trong ngày tự bật ghi hành trình.'}
            </Text>
          </View>
        </View>

        <View style={styles.figures}>
          <Figure value={String(today.checkIns)} label="Lượt check-in" />
          <Figure value={formatKm(today.gpsMeters)} label="Km theo GPS" />
        </View>

        <View style={styles.actions}>
          <Button label="Chụp ảnh check-in" onPress={onOpenCamera} variant="onBrand" />
          {onOpenRoute ? (
            <Button label="Đại lý gần tôi" onPress={onOpenRoute} variant="onBrandGhost" />
          ) : null}
          {state.tracking ? (
            <Button
              label="Kết thúc ngày"
              onPress={() => void actions.stop()}
              variant="onBrandGhost"
            />
          ) : (
            <Button
              label="Bắt đầu ghi"
              onPress={() => void actions.start()}
              variant="onBrandGhost"
            />
          )}
        </View>
      </View>

      {state.message ? (
        <View style={styles.errorBox}>
          <Text style={styles.error}>{state.message}</Text>
        </View>
      ) : null}

      {approvals ? (
        <View style={[styles.card, SHADOW.card]}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>Cần duyệt</Text>
            <StatusPill
              tone={approvals.pendingCount > 0 ? 'warning' : 'brand'}
              label={
                approvals.pendingCount > 0 ? `${approvals.pendingCount} chờ duyệt` : 'Đã xử lý hết'
              }
            />
          </View>
          <Text style={styles.body}>
            {approvals.pendingCount > 0
              ? `${approvals.pendingCount} phiếu đang chờ bạn duyệt`
              : 'Không có phiếu nào chờ bạn duyệt'}
          </Text>
          <View style={styles.actions}>
            <Button
              label="Mở Cần duyệt"
              onPress={approvals.onOpen}
              variant={approvals.pendingCount > 0 ? 'primary' : 'ghost'}
            />
          </View>
        </View>
      ) : null}

      {showTarget ? <TargetCard refreshKey={refreshKey} /> : null}

      {routeStops.length > 0 ? (
        <TodayRouteSection routes={routes} visited={today.visitedDealerIds} onPick={onPickDealer} />
      ) : next ? (
        <View style={[styles.card, SHADOW.card]}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>Đại lý gần nhất chưa ghé hôm nay</Text>
            <StatusPill tone="brand" label={distanceText(next.distanceM)} />
          </View>
          <Text style={styles.dealerName}>{next.name}</Text>
          <Text style={styles.muted} numberOfLines={2}>
            {next.address}
          </Text>
          <View style={styles.actions}>
            <Button label="Check-in đại lý này" onPress={() => onPickDealer(toChoice(next))} />
          </View>
        </View>
      ) : null}

      {sync && pending ? (
        <View style={[styles.card, SHADOW.card]}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>Gửi lên máy chủ</Text>
            <StatusPill
              tone={
                pending.failedCheckIns > 0
                  ? 'danger'
                  : pending.checkIns === 0 && pending.points === 0
                    ? 'brand'
                    : 'warning'
              }
              label={
                sync.state.syncing
                  ? 'Đang gửi'
                  : pending.failedCheckIns > 0
                    ? `${pending.failedCheckIns} lỗi`
                    : pending.checkIns === 0 && pending.points === 0
                      ? 'Đã gửi hết'
                      : `Chờ gửi (${pending.checkIns})`
              }
            />
          </View>
          <Text style={styles.body}>
            {sync.state.syncing
              ? 'Đang gửi dữ liệu lên máy chủ...'
              : pending.checkIns === 0 && pending.points === 0
                ? 'Mọi lượt check-in và điểm GPS đã đồng bộ.'
                : `Chờ gửi: ${pending.checkIns} check-in, ${pending.points} điểm GPS`}
          </Text>
          {pending.failedCheckIns > 0 ? (
            <Text style={styles.error}>{pending.failedCheckIns} check-in máy chủ không nhận.</Text>
          ) : null}
          {sync.state.lastError ? (
            <Text style={styles.muted}>Lần gửi gần nhất: {sync.state.lastError}</Text>
          ) : null}
          <View style={styles.actions}>
            <Button label="Gửi ngay" onPress={() => void sync.actions.syncNow()} variant="ghost" />
            {onReportProblem && (pending.failedCheckIns > 0 || sync.state.lastError) ? (
              <Button
                label="Báo lỗi này"
                variant="ghost"
                onPress={() =>
                  onReportProblem(
                    [
                      pending.failedCheckIns > 0
                        ? `${pending.failedCheckIns} check-in máy chủ không nhận.`
                        : '',
                      sync.state.lastError ? `Lần gửi gần nhất: ${sync.state.lastError}` : '',
                      `Chờ gửi: ${pending.checkIns} check-in, ${pending.points} điểm GPS.`,
                    ]
                      .filter(Boolean)
                      .join(' '),
                  )
                }
              />
            ) : null}
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.figure}>
      <Text style={styles.figureValue}>{value}</Text>
      <Text style={styles.figureLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: COLORS.canvas },
  content: { padding: SPACE.lg, gap: SPACE.md, paddingBottom: SUPPORT_FAB_CLEARANCE },
  hero: {
    backgroundColor: COLORS.brand,
    borderRadius: RADIUS.xl,
    padding: SPACE.lg,
    gap: SPACE.md,
  },
  heroTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACE.sm,
  },
  heroDate: { fontSize: 13, fontWeight: FONT.bold, color: COLORS.onBrandMuted },
  heroTitle: { fontSize: 22, fontWeight: FONT.bold, color: COLORS.onBrand },
  heroSub: { fontSize: 14, lineHeight: 20, color: COLORS.onBrandMuted },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm },
  statusHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: SPACE.sm },
  statusText: { flex: 1, minWidth: 160, gap: 4 },
  figures: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm },
  figure: {
    flex: 1,
    minWidth: 128,
    backgroundColor: COLORS.glassBg,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm,
    gap: 2,
  },
  figureValue: { fontSize: 24, fontWeight: FONT.bold, color: COLORS.onBrand },
  figureLabel: { fontSize: 13, color: COLORS.onBrandMuted },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACE.lg,
    gap: SPACE.sm,
  },
  cardHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACE.sm,
  },
  cardTitle: { fontSize: 14, fontWeight: FONT.bold, color: COLORS.brand },
  dealerName: { fontSize: 17, fontWeight: FONT.bold, color: COLORS.text },
  body: { fontSize: 15, lineHeight: 21, color: COLORS.text },
  muted: { fontSize: 14, lineHeight: 20, color: COLORS.textMuted },
  errorBox: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: RADIUS.md,
    padding: SPACE.md,
  },
  error: { fontSize: 14, fontWeight: FONT.bold, color: COLORS.danger },
});
