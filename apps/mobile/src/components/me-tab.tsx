import { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { MobileProfile } from '@seedgw/contracts/check-ins';
import { FILTER } from '@seedgw/contracts/track-distance';
import { FOOTER } from '@seedgw/config/footer';
import { logout } from '../api/client';
import { TRACKING_CONFIG } from '../sync/background-tracking';
import { formatKm, formatVnTime, startOfVnDay } from '../sync/geo';
import {
  clearAllTestData,
  computeDayStats,
  countTaskErrorsSince,
  getTrackingSettings,
  getTesterProfile,
  saveTesterProfile,
  type TesterProfile,
} from '../sync/track-db';
import { COLORS, FONT, RADIUS, SHADOW, SPACE } from '../theme';
import { AppFooter } from './app-footer';
import { Button } from './button';
import { cardStyle, InfoRow } from './info-row';
import { FadeSlideIn } from './motion';
import { StatusPill } from './status-pill';
import { Text, TextInput } from './text';
import type { SyncControl } from './use-sync';
import type { TrackingControl } from './use-tracking';

const PERMISSION_LABEL = {
  ALWAYS: 'Luôn cho phép',
  WHEN_IN_USE: 'Chỉ khi dùng app (vết sẽ đứt khi tắt màn hình)',
  DENIED: 'Chưa cho phép',
} as const;

type Props = {
  control: TrackingControl;
  /** Có khi app nối máy chủ và đã đăng nhập. Null là bản thử, dữ liệu chỉ trên máy. */
  account: { user: MobileProfile; sync: SyncControl } | null;
  onWithdrawConsent: () => void;
  /** Sổ đồng ý, giấy xác nhận (25/11/2026); null ở bản thử chưa nối máy chủ. */
  onOpenConsents: (() => void) | null;
  /** Màn Hỗ trợ (T3, A12, A13); null ở bản thử chưa nối máy chủ. */
  support: { unreadCount: number; pendingCount: number; onOpen: () => void } | null;
  /** Mở lại hướng dẫn tương tác từng bước trên app. */
  onOpenGuide: () => void;
};

/** Tab Tôi (IA): thông tin, Hỗ trợ, quyền vị trí, rút lại đồng ý, đăng xuất, thông tin kỹ thuật, chân trang. */
export function MeTab({
  control,
  account,
  onWithdrawConsent,
  onOpenConsents,
  support,
  onOpenGuide,
}: Props) {
  const { state, actions } = control;
  const [showTech, setShowTech] = useState(false);

  function confirmLogout() {
    if (!account) return;
    const { pending } = account.sync.state;
    if (pending.checkIns > 0 || pending.points > 0) {
      Alert.alert(
        'Chưa đăng xuất được',
        'Còn dữ liệu chưa gửi lên máy chủ. Bật mạng và bấm Gửi ngay ở tab Hôm nay, gửi xong mới đăng xuất được.',
      );
      return;
    }
    const sync = account.sync;
    Alert.alert('Đăng xuất', 'Đăng xuất khỏi app trên máy này? App sẽ dừng ghi hành trình.', [
      { text: 'Không', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: () => {
          // Dừng ghi làm phiên ghi có giờ kết thúc mới: gửi lên trước khi đăng xuất. Mất mạng thì phiên được giữ
          // trên máy theo mã nhân viên này, không gửi bằng tài khoản người đăng nhập sau.
          void actions
            .stop()
            .then(() => sync.actions.syncNow())
            // Dừng ghi hoặc gửi bị lỗi vẫn phải đăng xuất được, phần chưa gửi giữ trên máy như khi mất mạng.
            .catch(() => undefined)
            .then(logout);
        },
      },
    ]);
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <FadeSlideIn>
        <View style={[styles.profileHero, SHADOW.hero]}>
          <View style={styles.heroOrbTop} pointerEvents="none" />
          <View style={styles.heroOrbBottom} pointerEvents="none" />
          {account ? (
            <View style={styles.heroRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {(
                    account.user.fullName.trim().split(/\s+/).at(-1)?.charAt(0) ?? ''
                  ).toUpperCase()}
                </Text>
              </View>
              <View style={styles.heroInfo}>
                <StatusPill tone="glass" dotTone="olive" label={account.user.employeeCode} />
                <Text style={styles.heroName}>{account.user.fullName}</Text>
                {account.user.orgUnitName ? (
                  <Text style={styles.heroMuted}>{account.user.orgUnitName}</Text>
                ) : null}
              </View>
            </View>
          ) : (
            <>
              <StatusPill tone="glass" dotTone="warning" label="Bản thử" />
              <Text style={styles.heroName}>Chưa đăng nhập</Text>
              <Text style={styles.heroMuted}>Dữ liệu chỉ nằm trên máy này.</Text>
            </>
          )}
        </View>
      </FadeSlideIn>

      <View style={[styles.card, SHADOW.card]}>
        <View style={styles.cardHead}>
          <Text style={styles.section}>Hỗ trợ</Text>
          {support && support.unreadCount > 0 ? (
            <StatusPill tone="danger" label={`${support.unreadCount} trả lời mới`} />
          ) : null}
        </View>
        {support ? (
          <>
            <Text style={styles.body}>
              {support.unreadCount > 0
                ? `${support.unreadCount} phiếu có trả lời mới`
                : 'Cần giúp đỡ, app chạy sai, không lưu được: gửi yêu cầu ở đây, xem trả lời ở Yêu cầu tôi đã gửi.'}
            </Text>
            {support.pendingCount > 0 ? (
              <Text style={styles.muted}>
                {support.pendingCount} mục đang chờ gửi, có mạng app tự gửi.
              </Text>
            ) : null}
            <View style={styles.actions}>
              <Button label="Hỗ trợ, Yêu cầu tôi đã gửi" onPress={support.onOpen} variant="ghost" />
            </View>
          </>
        ) : (
          <Text style={styles.body}>
            Bản thử chưa nối máy chủ: gặp vướng mắc thì liên hệ Phòng ĐMST&CĐS theo email hoặc số
            điện thoại ở cuối trang.
          </Text>
        )}
      </View>

      <View style={[styles.card, SHADOW.card]}>
        <View style={styles.cardHead}>
          <Text style={styles.section}>Quyền vị trí</Text>
          <StatusPill
            tone={state.permission === 'ALWAYS' ? 'brand' : 'warning'}
            label={
              state.permission === 'ALWAYS'
                ? 'Luôn cho phép'
                : state.permission === 'WHEN_IN_USE'
                  ? 'Khi dùng app'
                  : 'Chưa cấp'
            }
          />
        </View>
        <Text style={styles.body}>{PERMISSION_LABEL[state.permission]}</Text>
        {state.permission === 'ALWAYS' ? null : (
          <Text style={styles.muted}>
            Chọn Luôn luôn để app ghi được hành trình khi tắt màn hình.
          </Text>
        )}
        <View style={styles.actions}>
          <Button label="Mở Cài đặt" onPress={() => void Linking.openSettings()} variant="ghost" />
        </View>
      </View>

      {account ? (
        <View style={styles.actions}>
          <Button label="Đăng xuất" onPress={confirmLogout} variant="ghost" />
        </View>
      ) : (
        <ProfileForm />
      )}
      <Text style={[styles.muted, styles.deleteNote]}>
        {`Muốn xoá tài khoản SeedGW, gửi ở mục Hỗ trợ hoặc liên hệ ${FOOTER.department}: ${FOOTER.email}, SĐT ${FOOTER.phone}.`}
      </Text>
      {onOpenConsents ? (
        <Pressable accessibilityRole="button" onPress={onOpenConsents} style={styles.link}>
          <Text style={styles.linkText}>Đồng ý của tôi, giấy xác nhận</Text>
        </Pressable>
      ) : null}
      <Pressable accessibilityRole="button" onPress={onOpenGuide} style={styles.link}>
        <Text style={styles.linkText}>Hướng dẫn sử dụng (xem lại từng bước)</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={onWithdrawConsent} style={styles.link}>
        <Text style={styles.linkText}>Rút lại đồng ý chia sẻ vị trí</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: showTech }}
        onPress={() => setShowTech((value) => !value)}
        style={styles.link}
      >
        <Text style={styles.linkText}>
          {showTech ? 'Ẩn thông tin kỹ thuật' : 'Thông tin kỹ thuật (gửi kèm khi cần hỗ trợ)'}
        </Text>
      </Pressable>
      {showTech ? <TechInfo /> : null}
      {account ? null : <ClearTestData />}

      <AppFooter />
    </ScrollView>
  );
}

function TechInfo() {
  const tracking = getTrackingSettings();
  const dayStart = startOfVnDay(Date.now());
  const stats = computeDayStats(dayStart);
  return (
    <View style={cardStyle}>
      <InfoRow
        label="Điểm GPS hôm nay"
        value={`${stats.pointCount}, trong đó ${stats.backgroundCount} điểm khi app ở nền`}
      />
      <InfoRow
        label="Điểm gần nhất"
        value={
          stats.lastPoint
            ? `${formatVnTime(stats.lastPoint.recordedAt)}, sai số ${Math.round(stats.lastPoint.accuracy ?? 0)} m`
            : 'Chưa có'
        }
      />
      <InfoRow label="Km theo GPS (đã lọc)" value={`${formatKm(stats.gpsDistanceM)} km`} />
      <InfoRow
        label={`Chỗ đứng yên đã gộp (từ ${tracking.stopMinSeconds} giây trong ${tracking.stopRadiusM} m)`}
        value={String(stats.stopCount)}
      />
      <InfoRow
        label={`Điểm sai số trên ${tracking.maxAccuracyM} m`}
        value={String(stats.poorAccuracyCount)}
      />
      <InfoRow label="Điểm từ ứng dụng giả lập vị trí" value={String(stats.mockedCount)} />
      <InfoRow
        label={`Đoạn đứt (quá ${FILTER.gapMinutes} phút và quá ${FILTER.gapMeters} m)`}
        value={
          stats.gapCount > 0
            ? `${stats.gapCount}, dài nhất ${Math.round(stats.longestGapMinutes)} phút`
            : 'Không có'
        }
      />
      <InfoRow label="Lỗi khi chạy nền" value={String(countTaskErrorsSince(dayStart))} />
      <InfoRow
        label="Cách ghi"
        value={`${tracking.intervalSeconds} giây một lần, khi đã đi thêm ${TRACKING_CONFIG.distanceIntervalM} m. Tự dừng lúc ${tracking.autoStopHourVn}:00.`}
      />
    </View>
  );
}

const PROFILE_FIELDS: { key: keyof TesterProfile; label: string }[] = [
  { key: 'employeeName', label: 'Tên nhân viên' },
  { key: 'employeeCode', label: 'Mã nhân viên' },
  { key: 'orgUnitName', label: 'Tên đơn vị' },
];

/** Bản thử chưa đăng nhập, người thử tự điền một lần để file Excel có đủ cột nhân viên. */
function ProfileForm() {
  const [profile, setProfile] = useState<TesterProfile>(getTesterProfile);
  return (
    <View style={cardStyle}>
      {PROFILE_FIELDS.map((field) => (
        <View key={field.key} style={styles.field}>
          <Text style={styles.muted}>{field.label}</Text>
          <TextInput
            value={profile[field.key]}
            onChangeText={(value) => setProfile((current) => ({ ...current, [field.key]: value }))}
            onEndEditing={() => saveTesterProfile(profile)}
            accessibilityLabel={field.label}
            autoCapitalize={field.key === 'employeeCode' ? 'none' : 'words'}
            style={styles.input}
          />
        </View>
      ))}
    </View>
  );
}

/** Chỉ bản thử mới xoá tay được; đã nối máy chủ thì không, tránh mất check-in chưa gửi. */
function ClearTestData() {
  return (
    <View style={styles.actions}>
      <Button
        label="Xoá dữ liệu thử"
        variant="danger"
        onPress={() =>
          Alert.alert(
            'Xoá dữ liệu thử',
            'Xoá toàn bộ điểm GPS và ảnh thử trên máy này? Không khôi phục được.',
            [
              { text: 'Không', style: 'cancel' },
              { text: 'Xoá', style: 'destructive', onPress: clearAllTestData },
            ],
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: COLORS.canvas },
  content: { padding: SPACE.lg, gap: SPACE.md, paddingBottom: SPACE.xl },
  profileHero: {
    backgroundColor: COLORS.brand,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.emerald,
    padding: SPACE.lg,
    gap: SPACE.xs,
    overflow: 'hidden',
  },
  heroOrbTop: {
    position: 'absolute',
    top: -40,
    right: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: COLORS.orbMint,
  },
  heroOrbBottom: {
    position: 'absolute',
    bottom: -54,
    left: -20,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.orbGold,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.mintBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: FONT.bold,
    color: COLORS.brand,
  },
  heroInfo: {
    flex: 1,
    gap: 4,
  },
  heroName: { fontSize: 20, fontWeight: FONT.bold, color: COLORS.onBrand, marginTop: 2 },
  heroMuted: { fontSize: 14, color: COLORS.onBrandMuted },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xl,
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
  name: { fontSize: 18, fontWeight: FONT.bold, color: COLORS.text },
  section: { fontSize: 16, fontWeight: FONT.bold, color: COLORS.brand },
  body: { fontSize: 15, lineHeight: 21, color: COLORS.text },
  muted: { fontSize: 14, lineHeight: 20, color: COLORS.textMuted },
  deleteNote: { marginTop: SPACE.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm },
  link: {
    minHeight: 50,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACE.lg,
    justifyContent: 'center',
  },
  linkText: { fontSize: 15, color: COLORS.brand, fontWeight: FONT.bold },
  field: { paddingVertical: SPACE.sm, gap: SPACE.xs },
  input: {
    minHeight: 44,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.md,
    fontSize: 16,
    color: COLORS.text,
  },
});
