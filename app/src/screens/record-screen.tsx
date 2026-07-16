import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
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
  const [sweetness, setSweetness] = useState('half');
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ImageAnalysis | null>(null);
  const [photoMessage, setPhotoMessage] = useState<string | null>(null);
  if (!data) return null;

  const desktop = width >= 880;
  const supportsPhoto = category === 'water' || category === 'drink';
  const capacity = data.profile.bottleCapacityMl;

  const selectCategory = (next: Category) => {
    setCategory(next);
    setValue(valueOptions[next][1]?.value ?? valueOptions[next][0].value);
    setAnalysis(null);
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
      setPhotoMessage('正在估算液面與類別…');
      const analyzed = await analyzePhoto(`data:image/jpeg;base64,${compressed.base64}`, capacity);
      setAnalysis(analyzed);
      setValue(analyzed.estimatedAmountMl);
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
        ? { ...current, fillRatio: ratio, estimatedAmountMl: Math.round(capacity * ratio) }
        : current,
    );
    setValue(Math.round(capacity * ratio));
  };

  const save = async () => {
    const metadata: Record<string, unknown> = {};
    if (category === 'water') {
      metadata.containerCapacityMl = capacity;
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
        metadata.containerCapacityMl = capacity;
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
      value,
      metadata,
      source: analysis?.provider === 'liangjie-ai' ? 'image-confirmed' : 'manual',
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

        <Surface style={styles.formCard}>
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
                selected={value === option.value}
                onPress={() => setValue(option.value)}
              />
            ))}
          </View>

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
                  <Text style={styles.helper}>常用容器 {capacity} ml；圖片只送出分析，不寫入資料庫。</Text>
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
                  <View style={styles.analysisNumberRow}>
                    <Text style={styles.analysisNumber}>{Math.round(analysis.fillRatio * 100)}%</Text>
                    <Text style={styles.analysisAmount}>約 {analysis.estimatedAmountMl} ml</Text>
                  </View>
                  <Text style={styles.helper}>請依實際液面調整比例後再儲存。</Text>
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
            </View>
          )}

          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>即將儲存</Text>
            <Text style={styles.summaryValue}>
              {category === 'sleep' ? `${(value / 60).toFixed(1)} 小時` : category === 'mood' ? `${value} / 5` : category === 'activity' ? `${value} 分鐘` : `${value} ml`}
            </Text>
          </View>
          <ActionButton label="確認並記錄" loading={busy} disabled={value < 1} onPress={() => void save()} />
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
  formCard: { flex: 1, gap: 20, borderRadius: 8, borderTopWidth: 10, borderTopColor: Brand.coral, boxShadow: '6px 6px 0 #242424' },
  formHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' },
  formTitle: { color: Brand.ink, fontSize: 26, lineHeight: 31, fontWeight: '900', marginTop: 4, letterSpacing: -0.7 },
  optionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  fieldGroup: { gap: 10 },
  fieldLabel: { color: Brand.ink, fontSize: 14, lineHeight: 20, fontWeight: '900' },
  helper: { color: Brand.muted, fontSize: 12, lineHeight: 18, fontWeight: '600' },
  photoSection: { gap: 12, paddingTop: 18, borderTopWidth: 2, borderTopColor: Brand.line },
  photoHeading: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  photoButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  buttonGrow: { flexGrow: 1 },
  preview: { width: '100%', height: 230, borderRadius: 8, borderWidth: 2, borderColor: Brand.ink, backgroundColor: Brand.mint },
  photoMessage: { color: Brand.ink, backgroundColor: Brand.mint, borderRadius: 6, borderWidth: 1.5, borderColor: Brand.ink, padding: 12, fontSize: 13, lineHeight: 19, fontWeight: '700' },
  analysisBox: { gap: 10, padding: 15, backgroundColor: Brand.waterSoft, borderRadius: 8, borderWidth: 2, borderColor: Brand.ink },
  analysisNumberRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  analysisNumber: { color: Brand.ink, fontSize: 32, lineHeight: 36, fontWeight: '900' },
  analysisAmount: { color: Brand.greenDark, fontSize: 16, fontWeight: '900' },
  summaryBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, borderRadius: 7, borderWidth: 2, borderColor: Brand.ink, backgroundColor: Brand.mint },
  summaryLabel: { color: Brand.ink, fontSize: 13, fontWeight: '800' },
  summaryValue: { color: Brand.ink, fontSize: 19, fontWeight: '900', fontVariant: ['tabular-nums'] },
  pressed: { opacity: 0.78, transform: [{ translateX: 2 }, { translateY: 2 }] },
});
