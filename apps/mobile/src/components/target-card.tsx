import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FEATURES } from '@seedgw/contracts/features';
import { currentVnMonth, targetPercent, type MyTargetMonth } from '@seedgw/contracts/sales-targets';
import { loadMyTargets } from '../api/targets';
import { COLORS, FONT, RADIUS, SHADOW, SPACE } from '../theme';
import { StatusPill } from './status-pill';
import { Text } from './text';

function ProgressBar({ percent }: { percent: number | null }) {
  const clamped = Math.max(0, Math.min(100, percent ?? 0));
  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${clamped}%` }]} />
    </View>
  );
}

/**
 * Thẻ chỉ tiêu tháng gọn ở tab Hôm nay (app tinh gọn), đồng bộ thẩm mỹ với thẻ KPI trên Web Dashboard.
 * Đăng ký, sửa chỉ tiêu làm trên web. Mất mạng thì ẩn, không ảnh hưởng check-in.
 */
export function TargetCard({ refreshKey }: { refreshKey: number }) {
  const [month, setMonth] = useState<MyTargetMonth | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadMyTargets().then((result) => {
      if (cancelled || !result.ok) return;
      const current = currentVnMonth();
      setMonth(result.data.months.find((item) => item.month === current) ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  if (!month) return null;
  // Chỉ tiêu được giao là chính; chưa giao thì lấy chỉ tiêu tự đăng ký đã duyệt.
  const goal = month.assigned ?? month.target?.approved ?? null;
  const visits = month.progress.visitCount;
  const dealers = month.progress.dealerCoverage;
  const fieldDays = month.progress.fieldDays;
  const routePct = month.progress.routeCompletionPercent;
  const visitPercent = targetPercent(visits, goal?.visitCountTarget);
  const dealerPercent = targetPercent(dealers, goal?.dealerCoverageTarget);
  const extraParts: string[] = [];
  if (goal && goal.fieldDaysTarget > 0) {
    extraParts.push(`${fieldDays}/${goal.fieldDaysTarget} ngày đi thị trường`);
  }
  if (FEATURES.routePlans && goal && goal.routeCompletionTarget > 0) {
    extraParts.push(
      `${routePct === null ? 'chưa có' : `${routePct}%`} / ${goal.routeCompletionTarget}% tuyến`,
    );
  }

  return (
    <View style={[styles.card, SHADOW.card]} accessibilityRole="summary">
      <View style={styles.head}>
        <Text style={styles.title}>Chỉ tiêu {month.monthLabel.toLowerCase()}</Text>
        <StatusPill
          tone={goal ? 'brand' : 'neutral'}
          label={month.assigned ? 'Chỉ tiêu được giao' : goal ? 'Đã duyệt' : 'Chưa giao'}
        />
      </View>

      {goal ? (
        <View style={styles.metrics}>
          <View style={styles.metric}>
            <View style={styles.metricHead}>
              <Text style={styles.metricLabel}>Lượt ghé thăm</Text>
              <Text style={styles.metricValue}>
                {`${visits} / ${goal.visitCountTarget}${visitPercent !== null ? ` (${visitPercent}%)` : ''}`}
              </Text>
            </View>
            <ProgressBar percent={visitPercent} />
          </View>
          <View style={styles.metric}>
            <View style={styles.metricHead}>
              <Text style={styles.metricLabel}>Điểm được ghé</Text>
              <Text style={styles.metricValue}>
                {`${dealers} / ${goal.dealerCoverageTarget}${dealerPercent !== null ? ` (${dealerPercent}%)` : ''}`}
              </Text>
            </View>
            <ProgressBar percent={dealerPercent} />
          </View>
          {extraParts.length > 0 ? <Text style={styles.extra}>{extraParts.join(', ')}</Text> : null}
        </View>
      ) : (
        <Text style={styles.body}>
          {`Chưa có chỉ tiêu tháng này. Đã ghé ${visits} lượt, ${dealers} điểm.`}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.brand,
    borderRadius: RADIUS.lg,
    padding: SPACE.lg,
    gap: SPACE.sm,
  },
  head: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACE.sm,
  },
  title: { fontSize: 15, fontWeight: FONT.bold, color: COLORS.brand },
  metrics: { gap: SPACE.sm },
  metric: { gap: 4 },
  metricHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: SPACE.xs,
  },
  metricLabel: { fontSize: 13, color: COLORS.textMuted },
  metricValue: { fontSize: 14, fontWeight: FONT.bold, color: COLORS.text },
  track: {
    height: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceSubtle,
    overflow: 'hidden',
  },
  fill: {
    height: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.brand,
  },
  extra: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  body: { fontSize: 14, color: COLORS.text },
});
