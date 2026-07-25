import { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { ActionButton, ChoicePill, Eyebrow, StatusBadge, Surface } from '@/components/ui';
import { Brand } from '@/constants/theme';
import { useStepWell } from '@/context/stepwell-context';
import type { Profile } from '@/lib/types';

export function SettingsScreen() {
  const { account, data, busy, saveProfile, resetDemo, deleteMyData, signOut } = useStepWell();
  const { width } = useWindowDimensions();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [displayName, setDisplayName] = useState(data?.profile.displayName ?? '同學');
  const [goal, setGoal] = useState(String(data?.profile.waterGoalMl ?? 2000));
  const [capacity, setCapacity] = useState(data?.profile.bottleCapacityMl ?? 600);
  const [quietStart, setQuietStart] = useState(data?.profile.quietStart ?? '08:00');
  const [quietEnd, setQuietEnd] = useState(data?.profile.quietEnd ?? '16:00');
  const [classDays, setClassDays] = useState(data?.profile.classDays ?? [1, 2, 3, 4, 5]);
  const [classStart, setClassStart] = useState(data?.profile.classStart ?? '08:00');
  const [classEnd, setClassEnd] = useState(data?.profile.classEnd ?? '16:00');
  const [focusMode, setFocusMode] = useState<Profile['focusMode']>(data?.profile.focusMode ?? 'standard');
  const [tone, setTone] = useState<Profile['tone']>(data?.profile.tone ?? 'gentle');
  const [formError, setFormError] = useState<string | null>(null);
  if (!data) return null;
  const desktop = width >= 900;

  const save = async () => {
    const validTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
    if (![quietStart, quietEnd, classStart, classEnd].every(validTime)) {
      setFormError('時間請使用 24 小時 HH:mm 格式，例如 08:00。');
      return;
    }
    setFormError(null);
    const parsedGoal = Number(goal);
    await saveProfile({
      displayName: displayName.trim() || '同學',
      waterGoalMl: Number.isFinite(parsedGoal) ? Math.max(500, Math.min(5000, parsedGoal)) : 2000,
      bottleCapacityMl: capacity,
      quietStart,
      quietEnd,
      classDays,
      classStart,
      classEnd,
      focusMode,
      tone,
    });
  };

  const confirmDeletion = async () => {
    await deleteMyData();
    setConfirmDelete(false);
  };

  return (
    <View style={styles.page}>
      <View style={styles.heading}>
        <Eyebrow>Make it fit your day</Eyebrow>
        <Text accessibilityRole="header" style={[styles.title, !desktop && styles.titleMobile]}>提醒應該配合你，不是打斷你</Text>
        <Text style={styles.subtitle}>設定課表、考試週與提醒語氣。StepWell 只蒐集完成核心功能需要的資料。</Text>
      </View>

      <View style={[styles.layout, desktop && styles.layoutDesktop]}>
        <View style={[styles.mainColumn, desktop && styles.mainColumnDesktop]}>
          <Surface style={styles.card}>
            <View style={styles.cardHeading}>
              <View>
                <Eyebrow>Profile</Eyebrow>
                <Text style={styles.cardTitle}>基本偏好</Text>
              </View>
              <StatusBadge tone="green">已登入</StatusBadge>
            </View>
            <LabeledInput label="顯示名稱" value={displayName} onChangeText={setDisplayName} maxLength={30} />
            <LabeledInput
              label="每日飲水目標（ml）"
              value={goal}
              onChangeText={setGoal}
              keyboardType="number-pad"
              helper="建議依個人情況調整；這不是醫療建議。"
            />
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>常用容器</Text>
              <View accessibilityRole="radiogroup" style={styles.optionWrap}>
                {[350, 500, 600, 750, 1000].map((item) => (
                  <ChoicePill key={item} label={`${item} ml`} selected={capacity === item} onPress={() => setCapacity(item)} />
                ))}
              </View>
            </View>
          </Surface>

          <Surface style={styles.card}>
            <View>
              <Eyebrow>Quiet hours</Eyebrow>
              <Text style={styles.cardTitle}>課表與安靜時段</Text>
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>固定上課日</Text>
              <View accessibilityLabel="固定上課日" style={styles.optionWrap}>
                {[
                  [1, '一'], [2, '二'], [3, '三'], [4, '四'], [5, '五'], [6, '六'], [0, '日'],
                ].map(([day, label]) => {
                  const numericDay = day as number;
                  const selected = classDays.includes(numericDay);
                  return (
                    <ChoicePill
                      key={numericDay}
                      label={`週${label}`}
                      selected={selected}
                      selectionRole="checkbox"
                      onPress={() => setClassDays((current) => selected ? current.filter((item) => item !== numericDay) : [...current, numericDay].sort())}
                    />
                  );
                })}
              </View>
            </View>
            <View style={styles.twoFields}>
              <LabeledInput label="上課開始" value={classStart} onChangeText={setClassStart} placeholder="08:00" style={styles.fieldGrow} />
              <LabeledInput label="上課結束" value={classEnd} onChangeText={setClassEnd} placeholder="16:00" style={styles.fieldGrow} />
            </View>
            <Text style={styles.helper}>稍後提醒若撞上上課時間，會自動延到下課後；不會假裝在 Web 建立系統通知。</Text>
            <View style={styles.twoFields}>
              <LabeledInput label="安靜開始" value={quietStart} onChangeText={setQuietStart} placeholder="22:30" style={styles.fieldGrow} />
              <LabeledInput label="安靜結束" value={quietEnd} onChangeText={setQuietEnd} placeholder="07:00" style={styles.fieldGrow} />
            </View>
            <Text style={styles.helper}>安靜時段可與固定課表重疊，例如補習、午休或休息時間。</Text>
            {formError && <Text accessibilityRole="alert" style={styles.formError}>{formError}</Text>}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>這週的節奏</Text>
              <View accessibilityRole="radiogroup" style={styles.optionWrap}>
                <ChoicePill label="一般模式" selected={focusMode === 'standard'} onPress={() => setFocusMode('standard')} />
                <ChoicePill label="考試週：縮小活動任務" selected={focusMode === 'exam'} onPress={() => setFocusMode('exam')} />
              </View>
              <Text style={styles.helper}>考試週不追求更高目標；建議會改成短伸展或深呼吸，既有能量不會扣除。</Text>
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>提醒語氣</Text>
              <View accessibilityRole="radiogroup" style={styles.optionWrap}>
                {[
                  ['gentle', '溫和陪伴'],
                  ['energetic', '有精神'],
                  ['concise', '簡短直接'],
                ].map(([id, label]) => (
                  <ChoicePill key={id} label={label} selected={tone === id} onPress={() => setTone(id as Profile['tone'])} />
                ))}
              </View>
            </View>
            <ActionButton label="儲存偏好" loading={busy} onPress={() => void save()} />
          </Surface>
        </View>

        <View style={[styles.sideColumn, desktop && styles.sideColumnDesktop]}>
          <Surface style={styles.accountCard}>
            <Eyebrow>Account</Eyebrow>
            <Text style={styles.cardTitle}>你的雲端帳號</Text>
            <Text style={styles.accountEmail}>{account?.email}</Text>
            <Text style={styles.body}>紀錄與偏好會跟著這個帳號同步，不會只留在目前裝置。</Text>
            <ActionButton label="登出這台裝置" kind="quiet" disabled={busy} onPress={() => void signOut()} />
          </Surface>
          <Surface style={styles.privacyCard}>
            <View style={styles.privacyMark}><Text style={styles.privacyMarkText}>隱</Text></View>
            <Eyebrow>Privacy by default</Eyebrow>
            <Text style={styles.cardTitle}>照片不進資料庫</Text>
            <Text style={styles.body}>照片只在單次 AI 分析請求中使用；儲存的是你確認後的類別、容量與比例。</Text>
            <View style={styles.ruleList}>
              {['不要求姓名、學校或精確位置', '量界 API 金鑰只存在後端', '可隨時刪除帳號與所有資料'].map((item) => (
                <View key={item} style={styles.ruleRow}>
                  <View style={styles.ruleDot} />
                  <Text style={styles.ruleText}>{item}</Text>
                </View>
              ))}
            </View>
          </Surface>

          {data.meta.demoMode && (
            <Surface style={styles.demoCard}>
              <Eyebrow>Demo controls</Eyebrow>
              <Text style={styles.cardTitle}>決賽示範資料</Text>
              <Text style={styles.body}>重新建立七日合成紀錄，不會使用真實學生資料。</Text>
              <ActionButton label="重建示範資料" kind="secondary" disabled={busy} onPress={() => void resetDemo()} />
            </Surface>
          )}

          <Surface style={styles.dangerCard}>
            <Eyebrow>Data control</Eyebrow>
            <Text style={styles.cardTitle}>刪除我的資料</Text>
            <Text style={styles.body}>會永久刪除帳號、profile、紀錄、建議回應與所有登入工作階段。</Text>
            {confirmDelete ? (
              <View style={styles.confirmBox}>
                <Text accessibilityRole="alert" style={styles.confirmText}>此動作無法復原。確定要刪除嗎？</Text>
                <View style={styles.confirmButtons}>
                  <ActionButton label="取消" kind="quiet" onPress={() => setConfirmDelete(false)} style={styles.fieldGrow} />
                  <ActionButton label="確定刪除" kind="danger" loading={busy} onPress={() => void confirmDeletion()} style={styles.fieldGrow} />
                </View>
              </View>
            ) : (
              <ActionButton label="刪除資料…" kind="danger" onPress={() => setConfirmDelete(true)} />
            )}
          </Surface>
        </View>
      </View>
    </View>
  );
}

function LabeledInput({
  label,
  helper,
  style,
  ...props
}: Omit<React.ComponentProps<typeof TextInput>, 'style'> & {
  label: string;
  helper?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.fieldGroup, style]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#8A9A9E"
        {...props}
        style={styles.input}
      />
      {helper && <Text style={styles.helper}>{helper}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: 28 },
  heading: { gap: 7 },
  title: { color: Brand.ink, fontSize: 42, lineHeight: 46, fontWeight: '900', letterSpacing: -1.8 },
  titleMobile: { fontSize: 34, lineHeight: 39, letterSpacing: -1.1 },
  subtitle: { color: Brand.muted, fontSize: 15, lineHeight: 23, fontWeight: '700' },
  layout: { gap: 20 },
  layoutDesktop: { flexDirection: 'row', alignItems: 'flex-start' },
  mainColumn: { gap: 20 },
  mainColumnDesktop: { flex: 1.2 },
  sideColumn: { gap: 20 },
  sideColumnDesktop: { flex: 0.8 },
  card: { gap: 18, borderRadius: 8, borderTopWidth: 9, borderTopColor: Brand.green },
  cardHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' },
  cardTitle: { color: Brand.ink, fontSize: 23, lineHeight: 28, fontWeight: '900', marginTop: 4, letterSpacing: -0.5 },
  fieldGroup: { gap: 7 },
  fieldLabel: { color: Brand.ink, fontSize: 13, fontWeight: '900' },
  input: { minHeight: 49, borderWidth: 2, borderColor: Brand.line, borderRadius: 7, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: Brand.white, color: Brand.ink, fontSize: 15, fontWeight: '700' },
  helper: { color: Brand.muted, fontSize: 11, lineHeight: 17, fontWeight: '600' },
  formError: { color: Brand.danger, fontSize: 12, lineHeight: 18, fontWeight: '800' },
  optionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  twoFields: { flexDirection: 'row', gap: 12 },
  fieldGrow: { flex: 1 },
  privacyCard: { gap: 12, backgroundColor: Brand.mint, borderRadius: 8, boxShadow: '5px 5px 0 #F45D4C' },
  accountCard: { gap: 12, backgroundColor: Brand.waterSoft, borderRadius: 8, boxShadow: '5px 5px 0 #08A6AD' },
  accountEmail: { color: Brand.ink, fontSize: 14, lineHeight: 20, fontWeight: '900' },
  privacyMark: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: Brand.ink, backgroundColor: Brand.green, alignItems: 'center', justifyContent: 'center' },
  privacyMarkText: { color: Brand.ink, fontWeight: '900', fontSize: 17 },
  body: { color: Brand.ink, fontSize: 13, lineHeight: 20, fontWeight: '600' },
  ruleList: { gap: 9, marginTop: 2 },
  ruleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  ruleDot: { width: 9, height: 9, borderRadius: 2, borderWidth: 1, borderColor: Brand.ink, backgroundColor: Brand.sun, marginTop: 5 },
  ruleText: { flex: 1, color: Brand.ink, fontSize: 12, lineHeight: 18, fontWeight: '700' },
  demoCard: { gap: 12, backgroundColor: Brand.sun, borderRadius: 8, boxShadow: '5px 5px 0 #08A6AD' },
  dangerCard: { gap: 12, borderColor: Brand.ink, borderRadius: 8, borderTopWidth: 9, borderTopColor: Brand.coral },
  confirmBox: { gap: 10, padding: 12, borderRadius: 7, borderWidth: 2, borderColor: Brand.ink, backgroundColor: '#FFE6E0' },
  confirmText: { color: Brand.danger, fontSize: 12, lineHeight: 18, fontWeight: '800' },
  confirmButtons: { flexDirection: 'row', gap: 9 },
});
