import { useState } from 'react';
import {
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { APP_NAME } from '@seedgw/config/brand';
import loginRiceFieldBg from '../../assets/images/login-rice-field-bg.jpg';
import seedGwLogoColor from '../../assets/images/seedgw-logo-color.png';
import { login } from '../api/client';
import { COLORS, FONT, RADIUS, SHADOW, SPACE } from '../theme';
import { AppFooter } from './app-footer';
import { Button } from './button';
import { FadeSlideIn } from './motion';
import { StatusPill } from './status-pill';
import { Text, TextInput } from './text';

// Logo SeedGW phương án D (969 x 203.55 = 4.76 : 1) hiển thị sắc nét trên thẻ đăng nhập.
const LOGO_WIDTH = 196;
const LOGO_HEIGHT = Math.round((LOGO_WIDTH * 203.55) / 969);

// M1: cùng tài khoản web. Giao diện đồng nhất trang /login web với logo SeedGW D và hiệu ứng Agri-Tech.
export function LoginScreen() {
  const [employeeCode, setEmployeeCode] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState<'code' | 'password' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!employeeCode.trim() || !password) {
      setError('Nhập mã nhân viên và mật khẩu.');
      return;
    }
    setBusy(true);
    setError(null);
    const result = await login(employeeCode.trim(), password);
    setBusy(false);
    // Thành công thì App tự chuyển màn nhờ theo dõi phiên đăng nhập.
    if (!result.ok) setError(result.message);
  }

  return (
    <ImageBackground source={loginRiceFieldBg} resizeMode="cover" style={styles.backdrop}>
      <View style={styles.scrim}>
        <View style={styles.orbTop} pointerEvents="none" />
        <View style={styles.orbBottom} pointerEvents="none" />
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <FadeSlideIn distance={16}>
              <View style={[styles.card, SHADOW.hero]}>
                <View style={styles.logoWrap}>
                  <Image
                    source={seedGwLogoColor}
                    style={{ width: LOGO_WIDTH, height: LOGO_HEIGHT }}
                    accessibilityLabel="SeedGW"
                    resizeMode="contain"
                  />
                </View>

                <View style={styles.divider} />

                <StatusPill tone="brand" dotTone="olive" label={`Cổng làm việc ${APP_NAME}`} />

                <Text style={styles.title}>Đăng nhập</Text>
                <Text style={styles.muted}>
                  Hệ thống làm việc nội bộ của Tập đoàn Giống cây trồng Việt Nam. Dùng mã nhân viên
                  và mật khẩu như trên web.
                </Text>

                <View style={styles.field}>
                  <Text style={styles.label}>Mã nhân viên</Text>
                  <TextInput
                    value={employeeCode}
                    onChangeText={setEmployeeCode}
                    onFocus={() => setFocused('code')}
                    onBlur={() => setFocused(null)}
                    placeholder="Ví dụ KD001"
                    placeholderTextColor={COLORS.textMuted}
                    accessibilityLabel="Mã nhân viên"
                    autoCapitalize="characters"
                    autoCorrect={false}
                    textContentType="username"
                    style={[styles.input, focused === 'code' && styles.inputFocused]}
                  />
                </View>

                <View style={styles.field}>
                  <View style={styles.labelRow}>
                    <Text style={styles.label}>Mật khẩu</Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      onPress={() => setShowPassword((value) => !value)}
                      style={styles.togglePass}
                    >
                      <Text style={styles.togglePassText}>
                        {showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      </Text>
                    </Pressable>
                  </View>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    onFocus={() => setFocused('password')}
                    onBlur={() => setFocused(null)}
                    placeholder="Nhập mật khẩu"
                    placeholderTextColor={COLORS.textMuted}
                    accessibilityLabel="Mật khẩu"
                    secureTextEntry={!showPassword}
                    textContentType="password"
                    onSubmitEditing={() => void submit()}
                    style={[styles.input, focused === 'password' && styles.inputFocused]}
                  />
                </View>

                {error ? (
                  <View style={styles.errorBox}>
                    <Text style={styles.error} accessibilityRole="alert">
                      {error}
                    </Text>
                  </View>
                ) : null}

                <Button
                  label={busy ? 'Đang đăng nhập...' : 'Đăng nhập'}
                  onPress={() => void submit()}
                />

                <Text style={styles.note}>
                  Nếu quên mật khẩu hoặc gặp vướng mắc khi đăng nhập, vui lòng liên hệ Quản trị đơn
                  vị hoặc Phòng ĐMST&CĐS.
                </Text>
              </View>
            </FadeSlideIn>

            <FadeSlideIn delay={110} distance={12}>
              <View style={styles.footerWrap}>
                <AppFooter />
              </View>
            </FadeSlideIn>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: COLORS.brandDeep },
  scrim: { flex: 1, backgroundColor: COLORS.loginScrim, overflow: 'hidden' },
  orbTop: {
    position: 'absolute',
    top: -90,
    left: -70,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: COLORS.orbMint,
  },
  orbBottom: {
    position: 'absolute',
    right: -80,
    bottom: -70,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: COLORS.orbGold,
  },
  fill: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SPACE.lg,
    gap: SPACE.md,
  },
  card: {
    backgroundColor: COLORS.cardTranslucent,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.surface,
    padding: SPACE.xl,
    gap: SPACE.md,
  },
  logoWrap: {
    alignItems: 'center',
    paddingVertical: SPACE.sm,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  title: { fontSize: 24, fontWeight: FONT.bold, color: COLORS.brand },
  muted: { fontSize: 14, lineHeight: 20, color: COLORS.textMuted },
  field: { gap: SPACE.xs },
  labelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACE.sm,
  },
  label: { fontSize: 14, fontWeight: FONT.bold, color: COLORS.text },
  togglePass: { minHeight: 32, justifyContent: 'center' },
  togglePassText: { fontSize: 13, fontWeight: FONT.bold, color: COLORS.emerald },
  input: {
    minHeight: 48,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.md,
    fontSize: 16,
    color: COLORS.text,
  },
  inputFocused: {
    borderColor: COLORS.emerald,
    backgroundColor: COLORS.tint,
  },
  errorBox: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm,
  },
  error: { fontSize: 14, fontWeight: FONT.bold, color: COLORS.danger },
  note: { fontSize: 13, lineHeight: 19, color: COLORS.textMuted },
  footerWrap: {
    backgroundColor: COLORS.cardTranslucent,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACE.md,
    paddingBottom: SPACE.sm,
  },
});
