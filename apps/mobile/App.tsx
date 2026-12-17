import { useCallback, useEffect, useRef, useState } from 'react';
import type { PushTarget } from '@seedgw/contracts/push';
import { useFonts } from 'expo-font';
import brandBold from './assets/fonts/UTMNeoSansIntel-Bold.ttf';
import brandRegular from './assets/fonts/UTMNeoSansIntel-Regular.ttf';
import { ActivityIndicator, Alert, Linking, StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { FEATURES } from '@seedgw/contracts/features';
import { logout } from './src/api/client';
import { loadConsentState, recordConsent, type ConsentState } from './src/api/consent';
import { loadCapabilities, type Capabilities } from './src/api/targets';
import { refreshTrackingSettings } from './src/api/tracking-settings';
import type { DealerChoice } from './src/api/dealers';
import { ConsentScreen } from './src/components/consent-screen';
import { stopTracking } from './src/sync/background-tracking';
import { API_URL, serverEnabled } from './src/api/session';
import { AppHeader } from './src/components/app-header';
import { ApprovalsScreen } from './src/components/approvals-screen';
import { ConsentRecordsScreen } from './src/components/consent-records-screen';
import { SupportScreen, type SupportPrefill } from './src/components/support-screen';
import { readSupportBadge } from './src/api/support';
import { countPendingSupport } from './src/sync/support-outbox';
import { rememberScreen } from './src/sync/support-screenshot';
import { installErrorReporter } from './src/sync/error-report';
import { onPushOpened, registerForPush } from './src/sync/push';
import { hasSeenMobileGuide, markMobileGuideSeen } from './src/sync/track-db';
import { GuideOverlay } from './src/components/guide-overlay';
import { markMobileGuideSeenOnServer } from './src/api/guide';
import { HistoryTab } from './src/components/history-tab';
import { LoginScreen } from './src/components/login-screen';
import { MeTab } from './src/components/me-tab';
import { NearbyScreen } from './src/components/nearby-screen';
import { TabBar, type TabKey } from './src/components/tab-bar';
import { TodayTab } from './src/components/today-tab';
import { useTracking } from './src/components/use-tracking';
import { useAutoSync, useSession } from './src/components/use-sync';
import { WatermarkCamera, type CameraIntent } from './src/components/watermark-camera';
import { COLORS, FONT_FAMILY } from './src/theme';

// F9: lỗi JS chưa bắt được gửi về máy chủ.
installErrorReporter();

// Có địa chỉ máy chủ thì phải đăng nhập (M1) và dữ liệu được gửi lên (M3, M12).
// Chưa có máy chủ thì chạy như bản thử R3, dữ liệu chỉ nằm trên máy.
// Font thương hiệu nằm trong gói cập nhật của app, nạp một lần lúc mở app (M2).
const BRAND_FONTS = {
  [FONT_FAMILY.regular]: brandRegular,
  [FONT_FAMILY.bold]: brandBold,
};

export function App() {
  return (
    <SafeAreaProvider>
      <AppShell />
    </SafeAreaProvider>
  );
}

function AppShell() {
  const insets = useSafeAreaInsets();
  const { ready: sessionReady, session } = useSession();
  // Nạp font lỗi thì vẫn chạy bằng font hệ thống, không chặn check-in.
  const [fontsLoaded, fontError] = useFonts(BRAND_FONTS);
  const ready = sessionReady && (fontsLoaded || fontError !== null);
  const needsLogin = serverEnabled() && !session;

  return (
    // Khoảng trống tai thỏ và thanh trạng thái lấy màu xanh của đầu trang; khoảng trống vạch vuốt (iPhone) và nút
    // điều hướng (Android, app vẽ tràn màn hình) lấy màu nền của thanh tab, để thanh tab không bị đè hay hở dải xanh.
    <View
      style={[
        styles.root,
        !needsLogin && ready && styles.rootBrand,
        { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right },
      ]}
    >
      <StatusBar barStyle={ready ? 'light-content' : 'dark-content'} />
      <View
        style={[
          styles.body,
          !needsLogin && ready && styles.bodyCanvas,
          { paddingBottom: insets.bottom },
        ]}
      >
        {!ready ? (
          <ActivityIndicator style={styles.loading} color={COLORS.brand} />
        ) : needsLogin ? (
          <LoginScreen />
        ) : (
          <Main signedIn={session !== null} />
        )}
      </View>
    </View>
  );
}

function Main({ signedIn }: { signedIn: boolean }) {
  const control = useTracking();
  const sync = useAutoSync(signedIn);
  const { session } = useSession();
  const [tab, setTab] = useState<TabKey>('today');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [presetDealer, setPresetDealer] = useState<DealerChoice | null>(null);
  const [cameraIntent, setCameraIntent] = useState<CameraIntent>('check-in');
  const [consent, setConsent] = useState<ConsentState | 'checking'>('checking');
  // Màn mở chồng lên tab (app tinh gọn 25/11): Điểm gần tôi, Cần duyệt (A10b), Hỗ trợ.
  const [overlay, setOverlay] = useState<'nearby' | 'approvals' | 'support' | 'consents' | null>(
    null,
  );
  const [supportPrefill, setSupportPrefill] = useState<SupportPrefill | null>(null);
  const [supportUnread, setSupportUnread] = useState(0);
  const [supportCode, setSupportCode] = useState<string | null>(null);
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [guideOpen, setGuideOpen] = useState(false);

  const employeeCode = session?.user.employeeCode ?? null;

  // Hướng dẫn chỉ tự hiện một lần cho mỗi tài khoản (16/12/2026): máy chủ phải xác nhận chưa từng hiện, và ghi
  // đã xem ngay lúc mở, nên đóng app giữa chừng, cài lại hay đổi máy cũng không hiện lại. Sau đó chỉ mở được
  // bằng nút Hướng dẫn ở thanh tiêu đề hoặc tab Tôi.
  const guideDecidedFor = useRef<string | null>(null);
  useEffect(() => {
    if (consent !== 'accepted' || !capabilities || !employeeCode) return;
    if (guideDecidedFor.current === employeeCode) return;
    guideDecidedFor.current = employeeCode;
    const seenHere = hasSeenMobileGuide(employeeCode);
    if (seenHere || capabilities.guideSeen !== false) {
      if (capabilities.guideSeen === true) markMobileGuideSeen(employeeCode);
      // Đã xem trên máy này từ bản trước nhưng máy chủ chưa biết: ghi bù.
      if (seenHere && capabilities.guideSeen === false) void markMobileGuideSeenOnServer();
      return;
    }
    markMobileGuideSeen(employeeCode);
    void markMobileGuideSeenOnServer();
    setGuideOpen(true);
  }, [capabilities, consent, employeeCode]);

  const closeGuide = useCallback(() => {
    setGuideOpen(false);
  }, []);

  useEffect(() => {
    if (!session || overlay !== null) return;
    let cancelled = false;
    void refreshTrackingSettings();
    void loadCapabilities().then((value) => {
      if (!cancelled && value) setCapabilities(value);
    });
    return () => {
      cancelled = true;
    };
  }, [session, overlay, tab]);

  // Thông báo đẩy (M7): đã đồng ý chia sẻ vị trí và đăng nhập thì xin quyền, gửi mã lên máy chủ.
  useEffect(() => {
    if (!session || consent !== 'accepted') return;
    void registerForPush();
  }, [session, consent]);

  // Mở màn tương ứng một thông báo: bấm thông báo đẩy hoặc bấm trong màn Thông báo (D4).
  const openTarget = useCallback((target: PushTarget) => {
    setSupportPrefill(null);
    setSupportCode(null);
    if (target.screen === 'support') {
      setSupportCode(target.code);
      setOverlay('support');
    } else if (target.screen === 'approvals') setOverlay('approvals');
    else if (target.screen === 'nearby') setOverlay('nearby');
    else {
      // Điểm mới được duyệt và các thông báo khác: về tab Hôm nay, tải lại số liệu.
      setRefreshKey((value) => value + 1);
      setOverlay(null);
      setTab('today');
    }
  }, []);

  // Bấm thông báo thì mở đúng màn.
  useEffect(() => {
    if (!session) return;
    return onPushOpened(openTarget);
  }, [session, openTarget]);

  // Số đỏ Hỗ trợ: hỏi khi mở app và mỗi 60 giây khi app đang mở.
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    const load = () =>
      void readSupportBadge().then((count) => {
        if (!cancelled && count !== null) setSupportUnread(count);
      });
    load();
    const timer = setInterval(load, 60_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [session, overlay]);

  useEffect(() => {
    let cancelled = false;
    void loadConsentState().then((state) => {
      if (!cancelled) setConsent(state);
    });
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  if (consent === 'checking') {
    return <ActivityIndicator style={styles.loading} color={COLORS.brand} />;
  }
  if (consent === 'needed') {
    return (
      <ConsentScreen
        onAccept={() => {
          setConsent('accepted');
          void recordConsent('ACCEPT');
        }}
        onLogout={
          session
            ? () =>
                // Dừng ghi bị lỗi vẫn phải đăng xuất được.
                void stopTracking('USER')
                  .catch(() => undefined)
                  .then(logout)
            : null
        }
      />
    );
  }

  function withdrawConsent() {
    Alert.alert(
      'Rút lại đồng ý chia sẻ vị trí',
      'App sẽ dừng ghi vị trí và bạn không check-in trên app được nữa cho tới khi đồng ý lại.',
      [
        { text: 'Không', style: 'cancel' },
        {
          text: 'Rút lại',
          style: 'destructive',
          onPress: () => {
            void stopTracking('USER')
              .then(() => recordConsent('WITHDRAW'))
              .then(() => setConsent('needed'));
          },
        },
      ],
    );
  }

  function openCamera(dealer: DealerChoice | null) {
    setCameraIntent('check-in');
    setPresetDealer(dealer);
    setCameraOpen(true);
  }

  // Máy ảnh mở toàn màn hình, che thanh tiêu đề và thanh tab.
  if (cameraOpen) {
    return (
      <WatermarkCamera
        intent={cameraIntent}
        presetDealer={presetDealer}
        canProposeDealer={capabilities?.canProposeDealer === true}
        onClose={() => {
          setPresetDealer(null);
          setCameraOpen(false);
          sync.actions.refreshCounts();
          setRefreshKey((value) => value + 1);
        }}
        onSaved={() => void control.actions.startIfIdle()}
      />
    );
  }

  const account = session ? { user: session.user, sync } : null;

  function reportProblem(detail: string) {
    void rememberScreen('Hôm nay').then((screenshot) => {
      setSupportPrefill({
        title: 'Lỗi gửi dữ liệu check-in',
        body: detail,
        context: { screen: 'Hôm nay' },
        screenshot,
      });
      setOverlay('support');
    });
  }
  const closeOverlay = () => {
    setOverlay(null);
    setSupportPrefill(null);
    setSupportCode(null);
    setRefreshKey((value) => value + 1);
  };
  if (overlay && account) {
    return (
      <View style={styles.fill}>
        <AppHeader />
        {overlay === 'nearby' ? (
          <NearbyScreen
            onClose={closeOverlay}
            onPick={(dealer) => {
              setOverlay(null);
              openCamera(dealer);
            }}
          />
        ) : null}
        {overlay === 'approvals' ? <ApprovalsScreen onClose={closeOverlay} /> : null}
        {overlay === 'consents' ? <ConsentRecordsScreen onClose={closeOverlay} /> : null}
        {overlay === 'support' ? (
          <SupportScreen onClose={closeOverlay} prefill={supportPrefill} openCode={supportCode} />
        ) : null}
      </View>
    );
  }
  return (
    <View style={styles.fill}>
      <AppHeader onOpenGuide={() => setGuideOpen(true)} />
      <View style={styles.fill}>
        {tab === 'today' ? (
          <TodayTab
            control={control}
            sync={account ? sync : null}
            onOpenCamera={() => openCamera(null)}
            onPickDealer={openCamera}
            onOpenRoute={account ? () => setOverlay('nearby') : null}
            showTarget={account !== null && FEATURES.salesTargets}
            onReportProblem={account ? reportProblem : null}
            approvals={
              account && capabilities?.canReviewApprovals
                ? {
                    pendingCount: capabilities.pendingApprovalCount,
                    onOpen: () => setOverlay('approvals'),
                  }
                : null
            }
            onReviewOnWeb={
              account && capabilities?.canApproveDealerProposal
                ? () => void Linking.openURL(`${API_URL}/quan-tri/diem-check-in/diem-moi`)
                : null
            }
            refreshKey={refreshKey}
          />
        ) : null}
        {tab === 'history' ? <HistoryTab /> : null}
        {tab === 'me' ? (
          <MeTab
            control={control}
            account={account}
            onWithdrawConsent={withdrawConsent}
            onOpenConsents={account ? () => setOverlay('consents') : null}
            support={
              account
                ? {
                    unreadCount: supportUnread,
                    pendingCount: countPendingSupport(),
                    onOpen: () => setOverlay('support'),
                  }
                : null
            }
            onOpenGuide={() => setGuideOpen(true)}
          />
        ) : null}
      </View>
      <TabBar active={tab} onChange={setTab} badges={{ me: supportUnread }} />
      <GuideOverlay visible={guideOpen} onSwitchTab={setTab} onClose={closeGuide} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.brandDark },
  rootBrand: { backgroundColor: COLORS.brand },
  body: { flex: 1 },
  bodyCanvas: { backgroundColor: COLORS.canvas },
  loading: { marginTop: 80 },
  fill: { flex: 1, backgroundColor: COLORS.canvas },
});
