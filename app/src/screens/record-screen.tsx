import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { ActionButton, ChoicePill, Eyebrow, StatusBadge, Surface } from '@/components/ui';
import { Brand } from '@/constants/theme';
import { useStepWell } from '@/context/stepwell-context';
import type { Category, ImageAnalysis } from '@/lib/types';

const categories: { id: Category; label: string; short: string; description: string }[] = [
  { id: 'water', label: '飲水', short: '水', description: '快速容量或水瓶照片' },
  { id: 'drink', label: '飲品', short: '飲', description: '飲品容量與甜度' },
  { id: 'sleep', label: '睡眠', short: '眠', description: '昨晚睡了多久' },
  { id: 'mood', label: '心情', short: '心', description: '現在的主觀感受' },
  { id: 'activity', label: '久坐', short: '坐', description: '這一段坐了多久' },
];

const valueOptions: Record<Category, { label: string; value: number }[]> = {
  water: [100, 200, 300, 500].map((value) => ({ label: `${value} ml`, value })),
  drink: [300, 500, 700].map((value) => ({ label: `${value} ml`, value })),
  sleep: [5, 6, 7, 8].map((value) => ({ label: `${value} 小時`, value: value * 60 })),
  mood: [
    { label: '1 · 很低', value: 1 },
    { label: '2 · 偏低', value: 2 },
    { label: '3 · 普通', value: 3 },
    { label: '4 · 不錯', value: 4 },
    { label: '5 · 很好', value: 5 },
  ],
  activity: [30, 60, 90, 120].map((value) => ({ label: `${value} 分鐘`, value })),
};

const customValueConfig: Partial<Record<Category, { label: string; hint: string; min: number; max: number; unit: string }>> = {
  water: { label: '自訂飲水量', hint: '可輸入 1–3,000 ml，例如 250', min: 1, max: 3000, unit: 'ml' },
  drink: { label: '自訂飲品容量', hint: '可輸入 1–3,000 ml，例如 450', min: 1, max: 3000, unit: 'ml' },
  activity: { label: '自訂久坐時間', hint: '可輸入 1–1,440 分鐘，例如 45', min: 1, max: 1440, unit: '分鐘' },
};

function lastNightOccurredAt() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  date.setHours(12, 0, 0, 0);
  return date.toISOString();
}

export function RecordScreen({
  initialCategory,
  onDone,
}: {
  initialCategory: Category;
  onDone: () => void;
}) {
  const { data, busy, recordEvent, analyzePhoto } = useStepWell();
  const { width } = useWindowDimensions();
  const [category, setCategory] = useState<Category>(initialCategory);
  const [value, setValue] = useState(valueOptions[initialCategory][1]?.value ?? 200);
  const [customValue, setCustomValue] = useState('');
  const [sweetness, setSweetness] = useState('half');
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ImageAnalysis | null>(null);
  const [analysisReviewed, setAnalysisReviewed] = useState(false);
  const [analysisCapacity, setAnalysisCapacity] = useState<number | null>(null);
  const [photoMessage, setPhotoMessage] = useState<string | null>(null);
  if (!data) return null;

  const desktop = width >= 880;
  const supportsPhoto = category === 'water' || category === 'drink';
  const capacity = data.profile.bottleCapacityMl;
  const confirmedCapacity = analysisCapacity ?? capacity;
  const customConfig = customValueConfig[category];
  const parsedCustomValue = customValue.trim() === '' ? null : Number(customValue);
  const recordedValue = parsedCustomValue ?? value;
  const customValueValid = !customConfig || parsedCustomValue === null || (
    Number.isInteger(parsedCustomValue) && parsedCustomValue >= customConfig.min && parsedCustomValue <= customConfig.max
  );
  const requiresManualReview = Boolean(analysis?.needsRetake && !analysisReviewed);
  const analysisCapacityValid = confirmedCapacity >= 100 && confirmedCapacity <= 3000;

  const selectCategory = (next: Category) => {
    setCategory(next);
    setValue(valueOptions[next][1]?.value ?? valueOptions[next][0].value);
    setCustomValue('');
    setAnalysis(null);
    setAnalysisReviewed(false);
    setAnalysisCapacity(null);
    setPreviewUri(null);
    setPhotoMessage(null);
  };

  const pickImage = async (camera: boolean) => {
    setPhotoMessage(null);
    try {
      if (camera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setPhotoMessage('相機權限未開啟，你仍可從相簿選擇或手動記錄。');
          return;
        }
      }
      const result = camera
        ? await ImagePicker.launchCameraAsync({ quality: 0.55, allowsEditing: false })
        : await ImagePicker.launchImageLibraryAsync({ quality: 0.55, allowsEditing: false });
      if (result.canceled || !result.assets[0]) return;

      const compressed = await manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 900 } }],
        { compress: 0.58, format: SaveFormat.JPEG, base64: true },
      );
      if (!compressed.base64) {
        setPhotoMessage('圖片處理失敗，請改用手動輸入。');
        return;
      }
      setPreviewUri(compressed.uri);
      setAnalysisCapacity(capacity);
      setPhotoMessage('正在估算液面與類別…');
      const analyzed = await analyzePhoto(`data:image/jpeg;base64,${compressed.base64}`, capacity);
      setAnalysis(analyzed);
      setValue(analyzed.estimatedAmountMl);
      setCustomValue(String(analyzed.estimatedAmountMl));
      setAnalysisReviewed(!analyzed.needsRetake);
      if (analyzed.kind === 'water') setCategory('water');
      if (analyzed.kind === 'sweet-drink' || analyzed.kind === 'unsweetened-drink') {
        setCategory('drink');
        setSweetness(analyzed.kind === 'unsweetened-drink' ? 'unsweetened' : 'half');
      }
      setPhotoMessage(analyzed.note);
    } catch {
      setPhotoMessage('無法讀取或處理這張圖片，請換一張或改用手動輸入。');
    }
  };

  const confirmRatio = (ratio: number) => {
    setAnalysis((current) =>
      current
        ? { ...current, fillRatio: ratio, estimatedAmountMl: Math.round(confirmedCapacity * ratio) }
        : current,
    );
    const nextAmount = Math.round(confirmedCapacity * ratio);
    setValue(nextAmount);
    setCustomValue(String(nextAmount));
    setAnalysisReviewed(true);
  };

  const updateCustomValue = (next: string) => {
    setCustomValue(next.replace(/[^0-9]/g, ''));
  };

  const updateAnalysisCapacity = (next: string) => {
    const parsed = Number(next.replace(/[^0-9]/g, ''));
    setAnalysisCapacity(Number.isFinite(parsed) ? parsed : 0);
    if (analysis && Number.isFinite(parsed)) {
      const nextAmount = Math.round(parsed * analysis.fillRatio);
      setValue(nextAmount);
      setCustomValue(String(nextAmount));
    }
  };

  const save = async () => {
    if (!customValueValid || !analysisCapacityValid || requiresManualReview) return;
    const metadata: Record<string, unknown> = {};
    if (category === 'water') {
      metadata.containerCapacityMl = confirmedCapacity;
      if (analysis) {
        metadata.fillRatio = analysis.fillRatio;
        metadata.confidence = analysis.confidence;
        metadata.analysisKind = analysis.kind;
        metadata.analysisProvider = analysis.provider;
      }
    }
    if (category === 'drink') {
      metadata.sweetness = sweetness;
      if (analysis) {
        metadata.containerCapacityMl = confirmedCapacity;
        metadata.fillRatio = analysis.fillRatio;
        metadata.confidence = analysis.confidence;
        metadata.analysisKind = analysis.kind;
        metadata.analysisProvider = analysis.provider;
      }
    }
    if (category === 'activity') metadata.kind = 'sedentary';
    if (category === 'sleep') metadata.quality = Math.max(1, Math.min(5, Math.round(value / 90)));
    await recordEvent({
      category,
      value: recordedValue,
      metadata,
      source: analysis?.provider === 'liangjie-ai' ? 'image-confirmed' : 'manual',
      occurredAt: category === 'sleep' ? lastNightOccurredAt() : undefined,
    });
    onDone();
  };

  return (
    <View style={styles.page}>
      <View style={styles.heading}>
        <Eyebrow>Log what is real</Eyebrow>
        <Text accessibilityRole="header" style={[styles.title, !desktop && styles.titleMobile]}>留下現在，不必寫健康日記</Text>
        <Text style={styles.subtitle}>選一種類型、一個數字就完成。照片辨識永遠要經過你的確認。</Text>
      </View>

      <View style={[styles.layout, desktop && styles.layoutDesktop]}>
        <View style={[styles.categoryRail, !desktop && styles.categoryRailMobile]} accessibilityRole="radiogroup">
          {categories.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: category === item.id }}
              accessibilityLabel={`${item.label}，${item.description}`}
              onPress={() => selectCategory(item.id)}
              style={({ pressed }) => [
                styles.categoryCard,
                !desktop && styles.categoryCardMobile,
                category === item.id && styles.categoryCardSelected,
                pressed && styles.pressed,
              ]}>
              <View style={[styles.categorySymbol, category === item.id && styles.categorySymbolSelected]}>
                <Text style={[styles.categorySymbolText, category === item.id && styles.categorySymbolTextSelected]}>
                  {item.short}
                </Text>
              </View>
              <View style={styles.categoryCopy}>
                <Text style={styles.categoryLabel}>{item.label}</Text>
                <Text style={styles.categoryDescription}>{item.description}</Text>
              </View>
            </Pressable>
          ))}
        </View>

        <Surface style={[styles.formCard, desktop && styles.formCardDesktop]}>
          <View style={styles.formHeading}>
            <View>
              <Eyebrow>{categories.find((item) => item.id === category)?.label}</Eyebrow>
              <Text style={styles.formTitle}>選擇這次的數值</Text>
            </View>
            {analysis && (
              <StatusBadge tone={analysis.provider === 'liangjie-ai' ? 'green' : 'amber'}>
                {analysis.provider === 'liangjie-ai' ? `AI 信心 ${Math.round(analysis.confidence * 100)}%` : '手動確認模式'}
              </StatusBadge>
            )}
          </View>

          <View accessibilityRole="radiogroup" style={styles.optionWrap}>
            {valueOptions[category].map((option) => (
              <ChoicePill
                key={option.value}
                label={option.label}
                selected={customValue === '' && value === option.value}
                onPress={() => {
                  setValue(option.value);
                  setCustomValue('');
                }}
              />
            ))}
          </View>

          {customConfig && (
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>{customConfig.label}</Text>
              <View style={styles.customValueRow}>
                <TextInput
                  accessibilityLabel={customConfig.label}
                  keyboardType="number-pad"
                  maxLength={4}
                  onChangeText={updateCustomValue}
                  placeholder="輸入數字"
                  placeholderTextColor="#8A9A9E"
                  value={customValue}
                  style={styles.customValueInput}
                />
                <Text style={styles.customValueUnit}>{customConfig.unit}</Text>
              </View>
              <Text style={styles.helper}>{customConfig.hint}</Text>
              {!customValueValid && <Text accessibilityRole="alert" style={styles.validationMessage}>請輸入 {customConfig.min}–{customConfig.max} {customConfig.unit} 的整數。</Text>}
            </View>
          )}

          {category === 'sleep' && (
            <View style={styles.sleepDateNotice}>
              <Text style={styles.sleepDateTitle}>昨晚的睡眠會歸入昨天</Text>
              <Text style={styles.helper}>這樣七日趨勢會把睡眠放在實際發生的夜晚，而不是今天填寫的時間。</Text>
            </View>
          )}

          {category === 'drink' && (
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>甜度</Text>
              <View accessibilityRole="radiogroup" style={styles.optionWrap}>
                {[
                  ['unsweetened', '無糖'],
                  ['light', '微糖'],
                  ['half', '半糖'],
                  ['full', '全糖'],
                ].map(([id, label]) => (
                  <ChoicePill key={id} label={label} selected={sweetness === id} onPress={() => setSweetness(id)} />
                ))}
              </View>
            </View>
          )}

          {supportsPhoto && (
            <View style={styles.photoSection}>
              <View style={styles.photoHeading}>
                <View>
                  <Text style={styles.fieldLabel}>AI 照片輔助</Text>
                  <Text style={styles.helper}>先以常用容器 {capacity} ml 估算；圖片不會寫入資料庫。</Text>
                </View>
              </View>
              <View style={styles.photoButtons}>
                <ActionButton label="拍一張" kind="secondary" disabled={busy} onPress={() => void pickImage(true)} style={styles.buttonGrow} />
                <ActionButton label="從相簿選擇" kind="quiet" disabled={busy} onPress={() => void pickImage(false)} style={styles.buttonGrow} />
              </View>
              {previewUri && <Image source={{ uri: previewUri }} accessibilityLabel="待確認的飲品照片" style={styles.preview} />}
              {photoMessage && <Text accessibilityRole="alert" style={styles.photoMessage}>{photoMessage}</Text>}
              {analysis && (
                <View style={styles.analysisBox}>
                  <View style={styles.analysisMetaRow}>
                    <Text style={styles.analysisMeta}>{analysis.containerType === 'bottle' ? '偵測到水瓶' : analysis.containerType === 'cup' ? '偵測到杯子' : '容器待確認'}</Text>
                    <Text style={styles.analysisMeta}>{analysis.kind === 'water' ? '看起來是水' : analysis.kind === 'unsweetened-drink' ? '推測無糖飲品' : analysis.kind === 'sweet-drink' ? '推測含糖飲品' : '飲品類別待確認'}</Text>
                  </View>
                  <View style={styles.analysisNumberRow}>
                    <Text style={styles.analysisNumber}>{Math.round(analysis.fillRatio * 100)}%</Text>
                    <Text style={styles.analysisAmount}>約 {analysis.estimatedAmountMl} ml</Text>
                  </View>
                  <Text style={styles.helper}>請確認這次容器容量與液面比例；數量會依「容量 × 比例」重算。</Text>
                  <View style={styles.capacityConfirmRow}>
                    <TextInput
                      accessibilityLabel="這次照片的容器容量"
                      keyboardType="number-pad"
                      maxLength={4}
                      onChangeText={updateAnalysisCapacity}
                      value={String(confirmedCapacity || '')}
                      style={styles.capacityInput}
                    />
                    <Text style={styles.customValueUnit}>ml 容器容量</Text>
                  </View>
                  {!analysisCapacityValid && <Text accessibilityRole="alert" style={styles.validationMessage}>照片容器容量請輸入 100–3,000 ml。</Text>}
                  <View accessibilityRole="radiogroup" style={styles.optionWrap}>
                    {[0.25, 0.5, 0.75, 1].map((ratio) => (
                      <ChoicePill
                        key={ratio}
                        label={`${ratio * 100}%`}
                        selected={analysis.fillRatio === ratio}
                        onPress={() => confirmRatio(ratio)}
                      />
                    ))}
                  </View>
                </View>
              )}
              {analysis?.needsRetake && (
                <View accessibilityRole="alert" style={styles.reviewBox}>
                  <Text style={styles.reviewTitle}>這張照片需要你再確認</Text>
                  <Text style={styles.reviewBody}>AI 信心較低或畫面不夠清楚。你可以重新拍攝，或改用上方數值手動確認。</Text>
                  <View style={styles.photoButtons}>
                    <ActionButton label="重新拍攝" kind="secondary" disabled={busy} onPress={() => void pickImage(true)} style={styles.buttonGrow} />
                    <ActionButton
                      label={analysisReviewed ? '已手動確認' : '改用手動數值'}
                      kind="quiet"
                      disabled={analysisReviewed}
                      onPress={() => setAnalysisReviewed(true)}
                      style={styles.buttonGrow}
                    />
                  </View>
                </View>
              )}
            </View>
          )}

          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>即將儲存</Text>
            <Text style={styles.summaryValue}>
              {category === 'sleep' ? `${(recordedValue / 60).toFixed(1)} 小時` : category === 'mood' ? `${recordedValue} / 5` : category === 'activity' ? `${recordedValue} 分鐘` : `${recordedValue} ml`}
            </Text>
          </View>
          <ActionButton
            label={requiresManualReview ? '請先確認照片結果' : '確認並記錄'}
            loading={busy}
            disabled={!customValueValid || !analysisCapacityValid || requiresManualReview || recordedValue < 1}
            onPress={() => void save()}
          />
        </Surface>
      </View>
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
  categoryRail: { gap: 11, flexBasis: 288 },
  categoryRailMobile: { flexDirection: 'row', flexWrap: 'wrap' },
  categoryCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Brand.white, borderWidth: 2, borderColor: Brand.line, padding: 13, borderRadius: 8, boxShadow: '4px 4px 0 #242424' },
  categoryCardMobile: { flexBasis: 150, flexGrow: 1 },
  categoryCardSelected: { borderColor: Brand.ink, backgroundColor: Brand.sun, boxShadow: '4px 4px 0 #F45D4C' },
  categorySymbol: { width: 42, height: 42, borderRadius: 21, borderWidth: 1.5, borderColor: Brand.ink, backgroundColor: Brand.mint, alignItems: 'center', justifyContent: 'center' },
  categorySymbolSelected: { backgroundColor: Brand.green },
  categorySymbolText: { color: Brand.ink, fontWeight: '900' },
  categorySymbolTextSelected: { color: Brand.ink },
  categoryCopy: { flex: 1, gap: 2 },
  categoryLabel: { color: Brand.ink, fontSize: 15, fontWeight: '900' },
  categoryDescription: { color: Brand.muted, fontSize: 11, lineHeight: 15, fontWeight: '600' },
  formCard: { gap: 20, borderRadius: 8, borderTopWidth: 10, borderTopColor: Brand.coral, boxShadow: '6px 6px 0 #242424' },
  formCardDesktop: { flex: 1 },
  formHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' },
  formTitle: { color: Brand.ink, fontSize: 26, lineHeight: 31, fontWeight: '900', marginTop: 4, letterSpacing: -0.7 },
  optionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  fieldGroup: { gap: 10 },
  fieldLabel: { color: Brand.ink, fontSize: 14, lineHeight: 20, fontWeight: '900' },
  helper: { color: Brand.muted, fontSize: 12, lineHeight: 18, fontWeight: '600' },
  customValueRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  customValueInput: { flex: 1, minHeight: 47, borderWidth: 2, borderColor: Brand.line, borderRadius: 7, paddingHorizontal: 13, backgroundColor: Brand.white, color: Brand.ink, fontSize: 16, fontWeight: '800' },
  customValueUnit: { minWidth: 42, color: Brand.ink, fontSize: 14, fontWeight: '900' },
  validationMessage: { color: Brand.danger, fontSize: 12, lineHeight: 18, fontWeight: '800' },
  sleepDateNotice: { gap: 4, padding: 13, borderRadius: 7, borderWidth: 1.5, borderColor: Brand.ink, backgroundColor: Brand.mint },
  sleepDateTitle: { color: Brand.ink, fontSize: 13, fontWeight: '900' },
  photoSection: { gap: 12, paddingTop: 18, borderTopWidth: 2, borderTopColor: Brand.line },
  photoHeading: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  photoButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  buttonGrow: { flexGrow: 1 },
  preview: { width: '100%', height: 230, borderRadius: 8, borderWidth: 2, borderColor: Brand.ink, backgroundColor: Brand.mint },
  photoMessage: { color: Brand.ink, backgroundColor: Brand.mint, borderRadius: 6, borderWidth: 1.5, borderColor: Brand.ink, padding: 12, fontSize: 13, lineHeight: 19, fontWeight: '700' },
  analysisBox: { gap: 10, padding: 15, backgroundColor: Brand.waterSoft, borderRadius: 8, borderWidth: 2, borderColor: Brand.ink },
  analysisMetaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  analysisMeta: { color: Brand.ink, fontSize: 11, fontWeight: '900', borderRadius: 999, borderWidth: 1, borderColor: Brand.ink, backgroundColor: Brand.white, paddingHorizontal: 8, paddingVertical: 4 },
  reviewBox: { gap: 10, padding: 15, backgroundColor: Brand.sun, borderRadius: 8, borderWidth: 2, borderColor: Brand.ink },
  reviewTitle: { color: Brand.ink, fontSize: 15, fontWeight: '900' },
  reviewBody: { color: Brand.ink, fontSize: 13, lineHeight: 19, fontWeight: '700' },
  analysisNumberRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  analysisNumber: { color: Brand.ink, fontSize: 32, lineHeight: 36, fontWeight: '900' },
  analysisAmount: { color: Brand.greenDark, fontSize: 16, fontWeight: '900' },
  capacityConfirmRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  capacityInput: { width: 88, minHeight: 43, borderWidth: 2, borderColor: Brand.ink, borderRadius: 7, backgroundColor: Brand.white, color: Brand.ink, paddingHorizontal: 10, fontSize: 15, fontWeight: '900' },
  summaryBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, borderRadius: 7, borderWidth: 2, borderColor: Brand.ink, backgroundColor: Brand.mint },
  summaryLabel: { color: Brand.ink, fontSize: 13, fontWeight: '800' },
  summaryValue: { color: Brand.ink, fontSize: 19, fontWeight: '900', fontVariant: ['tabular-nums'] },
  pressed: { opacity: 0.78, transform: [{ translateX: 2 }, { translateY: 2 }] },
});
