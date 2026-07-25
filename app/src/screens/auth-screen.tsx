import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton, Eyebrow, Surface } from '@/components/ui';
import { Brand, MaxContentWidth } from '@/constants/theme';
import { useStepWell } from '@/context/stepwell-context';

export function AuthScreen() {
  const { width } = useWindowDimensions();
  const { busy, authMessage, clearAuthMessage, login, register } = useStepWell();
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const desktop = width >= 780;
  const isRegister = mode === 'register';

  const submit = async () => {
    if (isRegister) await register({ email, password });
    else await login({ email, password });
  };

  const switchMode = () => {
    clearAuthMessage();
    setMode((current) => current === 'register' ? 'login' : 'register');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.keyboardAvoiding}>
        <ScrollView contentContainerStyle={[styles.page, desktop && styles.pageDesktop]} keyboardShouldPersistTaps="handled">
          <View style={[styles.intro, desktop && styles.introDesktop]}>
            <View style={styles.brandRow}>
              <View style={styles.brandMark}><Text style={styles.brandLetter}>S</Text></View>
              <View><Text style={styles.brandName}>StepWell</Text><Text style={styles.brandTagline}>AI 生活助手</Text></View>
            </View>
            <Eyebrow>One step at a time</Eyebrow>
            <Text accessibilityRole="header" style={styles.title}>把每一小步，安全地留在你的帳號裡。</Text>
            <Text style={styles.subtitle}>在不同裝置登入後，都能繼續查看你的習慣紀錄、進度與個人設定。</Text>
            <View style={styles.promiseList}>
              {['所有紀錄儲存在 PostgreSQL，不會只留在這台裝置', '密碼以 Argon2id 雜湊保護，StepWell 不會看見明文', '照片僅用於單次分析，不會保存到資料庫'].map((item) => (
                <View key={item} style={styles.promiseRow}>
                  <View style={styles.promiseCheck}><Text style={styles.promiseCheckText}>✓</Text></View>
                  <Text style={styles.promiseText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>

          <Surface style={[styles.formCard, desktop && styles.formCardDesktop]}>
            <View style={styles.formHeading}>
              <Eyebrow>{isRegister ? 'Create your account' : 'Welcome back'}</Eyebrow>
              <Text accessibilityRole="header" style={styles.formTitle}>{isRegister ? '建立你的帳號' : '登入 StepWell'}</Text>
              <Text style={styles.formSubtitle}>{isRegister ? '先建立帳號，之後每次登入都能接續你的資料。' : '登入後繼續今天的一小步。'}</Text>
            </View>
            {authMessage && <Text accessibilityRole="alert" style={styles.message}>{authMessage}</Text>}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>電子信箱</Text>
              <TextInput accessibilityLabel="電子信箱" autoCapitalize="none" autoComplete="email" autoCorrect={false} keyboardType="email-address" onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor="#8A9A9E" textContentType="emailAddress" value={email} style={styles.input} />
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>密碼</Text>
              <View style={styles.passwordRow}>
                <TextInput accessibilityLabel="密碼" autoCapitalize="none" autoComplete={isRegister ? 'new-password' : 'current-password'} autoCorrect={false} onChangeText={setPassword} onSubmitEditing={() => void submit()} placeholder="至少 10 個字元" placeholderTextColor="#8A9A9E" returnKeyType="go" secureTextEntry={!showPassword} textContentType={isRegister ? 'newPassword' : 'password'} value={password} style={[styles.input, styles.passwordInput]} />
                <Pressable accessibilityRole="button" accessibilityLabel={showPassword ? '隱藏密碼' : '顯示密碼'} onPress={() => setShowPassword((current) => !current)} style={styles.showPassword}>
                  <Text style={styles.showPasswordText}>{showPassword ? '隱藏' : '顯示'}</Text>
                </Pressable>
              </View>
              {isRegister && <Text style={styles.helper}>至少 10 個字元，並同時包含英文字母與數字。</Text>}
            </View>
            <ActionButton label={isRegister ? '建立帳號並開始' : '登入並繼續'} loading={busy} onPress={() => void submit()} />
            <View style={styles.switchRow}>
              <Text style={styles.switchText}>{isRegister ? '已經有帳號了？' : '第一次使用 StepWell？'}</Text>
              <Pressable accessibilityRole="button" onPress={switchMode} style={styles.switchButton}><Text style={styles.switchButtonText}>{isRegister ? '改為登入' : '建立帳號'}</Text></Pressable>
            </View>
            <Text style={styles.privacyNote}>註冊即表示你了解 StepWell 是生活習慣輔助工具，不提供醫療診斷或治療建議。</Text>
          </Surface>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Brand.paper },
  keyboardAvoiding: { flex: 1 },
  page: { flexGrow: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: 22, paddingVertical: 30, justifyContent: 'center', gap: 32 },
  pageDesktop: { flexDirection: 'row', alignItems: 'center', gap: 72, paddingHorizontal: 46 },
  intro: { gap: 16 }, introDesktop: { flex: 1, maxWidth: 540 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 8 },
  brandMark: { width: 48, height: 48, borderRadius: 14, borderWidth: 2, borderColor: Brand.ink, backgroundColor: Brand.sun, alignItems: 'center', justifyContent: 'center', boxShadow: '4px 4px 0 #08A6AD' },
  brandLetter: { color: Brand.ink, fontSize: 26, lineHeight: 30, fontWeight: '900' }, brandName: { color: Brand.ink, fontSize: 21, lineHeight: 24, fontWeight: '900', letterSpacing: -0.7 }, brandTagline: { color: Brand.muted, fontSize: 11, lineHeight: 15, fontWeight: '800' },
  title: { color: Brand.ink, fontSize: 37, lineHeight: 44, fontWeight: '900', letterSpacing: -1.5 }, subtitle: { color: Brand.muted, fontSize: 16, lineHeight: 25, fontWeight: '700' },
  promiseList: { gap: 12, marginTop: 6 }, promiseRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  promiseCheck: { width: 22, height: 22, borderWidth: 1.5, borderColor: Brand.ink, borderRadius: 6, backgroundColor: Brand.mint, alignItems: 'center', justifyContent: 'center', marginTop: 1 }, promiseCheckText: { color: Brand.greenDark, fontWeight: '900', fontSize: 14 }, promiseText: { flex: 1, color: Brand.ink, fontSize: 13, lineHeight: 20, fontWeight: '700' },
  formCard: { gap: 18, borderTopWidth: 10, borderTopColor: Brand.coral, boxShadow: '7px 7px 0 #242424' }, formCardDesktop: { width: 420 }, formHeading: { gap: 6 }, formTitle: { color: Brand.ink, fontSize: 28, lineHeight: 34, fontWeight: '900', letterSpacing: -0.8 }, formSubtitle: { color: Brand.muted, fontSize: 13, lineHeight: 20, fontWeight: '700' },
  message: { color: Brand.danger, fontSize: 13, lineHeight: 19, fontWeight: '800', padding: 11, borderRadius: 7, borderWidth: 1.5, borderColor: Brand.coral, backgroundColor: '#FFE6E0' }, fieldGroup: { gap: 7 }, label: { color: Brand.ink, fontSize: 13, fontWeight: '900' },
  input: { minHeight: 50, flex: 1, borderWidth: 2, borderColor: Brand.line, borderRadius: 7, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: Brand.white, color: Brand.ink, fontSize: 15, fontWeight: '700' }, passwordRow: { flexDirection: 'row', alignItems: 'center' }, passwordInput: { paddingRight: 65 }, showPassword: { position: 'absolute', right: 7, paddingHorizontal: 10, paddingVertical: 9, borderRadius: 6 }, showPasswordText: { color: Brand.greenDark, fontSize: 12, fontWeight: '900' }, helper: { color: Brand.muted, fontSize: 11, lineHeight: 17, fontWeight: '600' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: 4 }, switchText: { color: Brand.muted, fontSize: 13, fontWeight: '700' }, switchButton: { paddingHorizontal: 4, paddingVertical: 3 }, switchButtonText: { color: Brand.greenDark, fontSize: 13, fontWeight: '900', textDecorationLine: 'underline' }, privacyNote: { color: Brand.muted, fontSize: 11, lineHeight: 17, textAlign: 'center', fontWeight: '600' },
});
