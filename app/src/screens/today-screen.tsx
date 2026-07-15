import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { BottleGauge } from '@/components/bottle-gauge';
import { ActionButton, Eyebrow, StatusBadge, Surface } from '@/components/ui';
import { Brand } from '@/constants/theme';
import { useStepWell } from '@/context/stepwell-context';
import type { Category, WellnessEvent } from '@/lib/types';

const quickItems: { category: Category; symbol: string; label: string; note: string }[] = [
  { category: 'water', symbol: '水', label: '飲水', note: '一鍵或拍照' },
  { category: 'drink', symbol: '飲', label: '飲品', note: '甜度與容量' },
  { category: 'sleep', symbol: '眠', label: '睡眠', note: '昨晚多久' },
  { category: 'mood', symbol: '心', label: '心情', note: '現在感受' },
  { category: 'activity', symbol: '動', label: '久坐', note: '坐了多久' },
];

const categoryName: Record<Category, string> = {
  water: '飲水',
  drink: '飲品',
  sleep: '睡眠',
  mood: '心情',
  activity: '久坐／活動',
};

function eventValue(event: WellnessEvent) {
  if (event.category === 'water' || event.category === 'drink') return `${Math.round(event.value)} ml`;
  if (event.category === 'sleep') return `${(event.value / 60).toFixed(1)} 小時`;
  if (event.category === 'mood') return `${event.value} / 5`;
  return `${Math.round(event.value)} 分鐘`;
}

export function TodayScreen({ onLog }: { onLog: (category: Category) => void }) {
  const { data, busy, respond } = useStepWell();
  const { width } = useWindowDimensions();
  if (!data) return null;

  const desktop = width >= 900;
  const todayWater = data.insights.daily.at(-1)?.waterMl ?? 0;
  const greeting = new Date().getHours() < 12 ? '早安' : new Date().getHours() < 18 ? '午安' : '晚安';

  return (
    <View style={styles.page}>
      <View style={[styles.headingRow, !desktop && styles.headingColumn]}>
        <View style={styles.headingCopy}>
          <Eyebrow>Today · one small step</Eyebrow>
          <Text accessibilityRole="header" style={styles.title}>
            {greeting}，{data.profile.displayName}
          </Text>
          <Text style={styles.subtitle}>不必一次變完美。今天先完成一個做得到的小行動。</Text>
        </View>
        <StatusBadge tone={data.meta.offline ? 'amber' : data.meta.aiConfigured ? 'green' : 'neutral'}>
          {data.meta.offline ? '離線示範' : data.meta.aiConfigured ? '量界 AI 已連線' : '安全規則模式'}
        </StatusBadge>
      </View>

      <View style={[styles.heroGrid, desktop && styles.heroGridDesktop]}>
        <Surface style={styles.hydrationCard}>
          <View style={styles.hydrationCopy}>
            <Eyebrow tone="water">Hydration</Eyebrow>
            <Text style={styles.cardTitle}>今天的水，正在累積</Text>
            <Text style={styles.cardBody}>
              目標 {data.profile.waterGoalMl.toLocaleString()} ml。拍水瓶後仍會讓你確認，不把 AI 估算當成事實。
            </Text>
            <ActionButton label="＋ 快速記水" kind="secondary" onPress={() => onLog('water')} />
          </View>
          <BottleGauge current={todayWater} goal={data.profile.waterGoalMl} />
        </Surface>

        <Surface style={styles.actionCard}>
          <View style={styles.actionIndex}>
            <Text style={styles.actionIndexText}>01</Text>
            <Text style={styles.actionIndexLabel}>今天的一步</Text>
          </View>
          <Text style={styles.actionTitle}>{data.recommendation.title}</Text>
          <Text style={styles.actionBody}>{data.recommendation.body}</Text>
          <View style={styles.reasonBox}>
            <Text style={styles.reasonLabel}>為什麼是現在</Text>
            <Text style={styles.reasonText}>{data.recommendation.reason}</Text>
          </View>
          <View style={styles.actionButtons}>
            <ActionButton
              label="現在完成"
              loading={busy}
              onPress={() => void respond('done-now')}
              style={styles.actionButtonGrow}
            />
            <ActionButton
              label="10 分鐘後"
              kind="secondary"
              disabled={busy}
              onPress={() => void respond('remind-later')}
              style={styles.actionButtonGrow}
            />
          </View>
          <ActionButton
            label={`今天降低目標：${data.recommendation.reducedLabel}`}
            kind="quiet"
            disabled={busy}
            onPress={() => void respond('reduce-goal')}
          />
        </Surface>
      </View>

      <View style={styles.sectionHeading}>
        <View>
          <Eyebrow>Quick log</Eyebrow>
          <Text style={styles.sectionTitle}>幾秒鐘，留下現在</Text>
        </View>
        <Text style={styles.sectionHint}>必要欄位不超過兩個</Text>
      </View>
      <View style={styles.quickGrid}>
        {quickItems.map((item) => (
          <Pressable
            key={item.category}
            accessibilityRole="button"
            accessibilityLabel={`記錄${item.label}，${item.note}`}
            onPress={() => onLog(item.category)}
            style={({ pressed }) => [styles.quickCard, pressed && styles.pressed]}>
            <View style={styles.quickSymbol}>
              <Text style={styles.quickSymbolText}>{item.symbol}</Text>
            </View>
            <Text style={styles.quickLabel}>{item.label}</Text>
            <Text style={styles.quickNote}>{item.note}</Text>
          </Pressable>
        ))}
      </View>

      <Surface style={styles.recentCard}>
        <View style={styles.sectionHeadingCompact}>
          <View>
            <Eyebrow>Recent</Eyebrow>
            <Text style={styles.sectionTitle}>最近紀錄</Text>
          </View>
          <StatusBadge tone="neutral">只顯示確認後資料</StatusBadge>
        </View>
        <View style={styles.eventList}>
          {data.events.slice(0, 5).map((event) => (
            <View key={event.id} style={styles.eventRow}>
              <View style={styles.eventDot} />
              <View style={styles.eventCopy}>
                <Text style={styles.eventName}>{categoryName[event.category]}</Text>
                <Text style={styles.eventTime}>
                  {new Date(event.occurredAt).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  {event.source === 'demo-seed' ? ' · 示範' : ''}
                </Text>
              </View>
              <Text style={styles.eventValue}>{eventValue(event)}</Text>
            </View>
          ))}
        </View>
      </Surface>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: 24 },
  headingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 20 },
  headingColumn: { flexDirection: 'column' },
  headingCopy: { flex: 1, gap: 7 },
  title: { color: Brand.ink, fontSize: 36, lineHeight: 42, fontWeight: '900', letterSpacing: -1.3 },
  subtitle: { color: '#587077', fontSize: 15, lineHeight: 23, fontWeight: '500' },
  heroGrid: { gap: 18 },
  heroGridDesktop: { flexDirection: 'row', alignItems: 'stretch' },
  hydrationCard: { flex: 1.05, flexDirection: 'row', justifyContent: 'space-between', gap: 14, overflow: 'hidden' },
  hydrationCopy: { flex: 1, gap: 13, justifyContent: 'center', minWidth: 160 },
  cardTitle: { color: Brand.ink, fontSize: 25, lineHeight: 31, fontWeight: '900', letterSpacing: -0.6 },
  cardBody: { color: '#61777C', fontSize: 14, lineHeight: 21 },
  actionCard: { flex: 0.95, gap: 13, borderTopWidth: 5, borderTopColor: Brand.green },
  actionIndex: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  actionIndexText: { color: Brand.green, fontSize: 24, fontWeight: '900', fontVariant: ['tabular-nums'] },
  actionIndexLabel: { color: Brand.greenDark, fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  actionTitle: { color: Brand.ink, fontSize: 27, lineHeight: 33, fontWeight: '900', letterSpacing: -0.8 },
  actionBody: { color: '#536D73', fontSize: 15, lineHeight: 23 },
  reasonBox: { padding: 13, borderRadius: 15, backgroundColor: '#F1F7F4', gap: 3 },
  reasonLabel: { color: Brand.greenDark, fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  reasonText: { color: '#4E686D', fontSize: 13, lineHeight: 19 },
  actionButtons: { flexDirection: 'row', gap: 10 },
  actionButtonGrow: { flex: 1 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 },
  sectionHeadingCompact: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  sectionTitle: { color: Brand.ink, fontSize: 22, lineHeight: 28, fontWeight: '900', marginTop: 4 },
  sectionHint: { color: '#71858A', fontSize: 12, fontWeight: '600' },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  quickCard: { minWidth: 130, flexGrow: 1, flexBasis: 145, maxWidth: 220, backgroundColor: Brand.white, borderWidth: 1, borderColor: Brand.line, borderRadius: 20, padding: 16, gap: 5 },
  quickSymbol: { width: 38, height: 38, borderRadius: 13, backgroundColor: Brand.mint, alignItems: 'center', justifyContent: 'center', marginBottom: 5 },
  quickSymbolText: { color: Brand.greenDark, fontSize: 16, fontWeight: '900' },
  quickLabel: { color: Brand.ink, fontSize: 16, fontWeight: '900' },
  quickNote: { color: '#71858A', fontSize: 12, lineHeight: 17 },
  pressed: { opacity: 0.7, transform: [{ translateY: 1 }] },
  recentCard: { gap: 16 },
  eventList: { gap: 0 },
  eventRow: { flexDirection: 'row', alignItems: 'center', minHeight: 58, borderTopWidth: 1, borderTopColor: '#E9EFED', gap: 11 },
  eventDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Brand.water },
  eventCopy: { flex: 1 },
  eventName: { color: Brand.ink, fontSize: 14, lineHeight: 20, fontWeight: '800' },
  eventTime: { color: '#809095', fontSize: 11, lineHeight: 16 },
  eventValue: { color: Brand.ink, fontSize: 14, fontWeight: '900', fontVariant: ['tabular-nums'] },
});
