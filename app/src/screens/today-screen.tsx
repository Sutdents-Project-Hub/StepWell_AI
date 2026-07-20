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
  activity: '久坐',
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
  const todayWater = data.insights.todayWaterMl;
  const todayWaterGoal = data.insights.todayWaterGoalMl;
  const waterRemaining = Math.max(0, todayWaterGoal - todayWater);
  const consistencyText = data.insights.currentWaterStreak > 0
    ? `連續 ${data.insights.currentWaterStreak} 天達標`
    : `本週已達標 ${data.insights.waterGoalDays} 天`;
  const greeting = new Date().getHours() < 12 ? '早安' : new Date().getHours() < 18 ? '午安' : '晚安';

  return (
    <View style={styles.page}>
      <View style={[styles.headingRow, !desktop && styles.headingColumn]}>
        <View style={styles.headingCopy}>
          <Eyebrow>Today · one small step</Eyebrow>
          <Text accessibilityRole="header" style={[styles.title, !desktop && styles.titleMobile]}>
            {greeting}，{data.profile.displayName}
          </Text>
          <Text style={styles.subtitle}>不必一次變完美。今天先完成一個做得到的小行動。</Text>
        </View>
        <StatusBadge tone={data.meta.offline ? 'amber' : data.meta.aiConfigured ? 'green' : 'neutral'}>
          {data.meta.offline ? '離線示範' : data.meta.aiConfigured ? '量界 AI 已設定' : '安全規則模式'}
        </StatusBadge>
      </View>

      <View style={[styles.heroGrid, desktop && styles.heroGridDesktop]}>
        <Surface style={[styles.hydrationCard, desktop && styles.hydrationCardDesktop, !desktop && styles.hydrationCardMobile]}>
          <View style={styles.hydrationCopy}>
            <Eyebrow tone="water">Hydration</Eyebrow>
            <Text style={styles.cardTitle}>今天的水，正在累積</Text>
            <Text style={styles.cardBody}>
              {waterRemaining > 0
                ? `距離今天的目標還有 ${waterRemaining.toLocaleString()} ml。`
                : '今天的飲水目標已達成，維持這個節奏就很好。'}拍水瓶後仍會讓你確認，不把 AI 估算當成事實。
            </Text>
            {data.insights.goalWasReduced && (
              <Text style={styles.adjustedGoalText}>今天已把飲水目標調整為 {todayWaterGoal.toLocaleString()} ml，仍然算是在照顧自己。</Text>
            )}
            <View accessible accessibilityLabel={`${consistencyText}，近七天共 ${data.insights.waterGoalDays} 天達成飲水目標`} style={styles.consistencyRow}>
              <Text style={styles.consistencyText}>{consistencyText}</Text>
              <Text style={styles.consistencyDivider}>·</Text>
              <Text style={styles.consistencyText}>近七天 {data.insights.waterGoalDays} / 7</Text>
            </View>
            <ActionButton label="＋ 快速記水" kind="secondary" onPress={() => onLog('water')} />
          </View>
          <BottleGauge current={todayWater} goal={todayWaterGoal} />
        </Surface>

        <Surface style={[styles.actionCard, desktop && styles.actionCardDesktop]}>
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
          {data.recommendation.status && data.recommendation.status !== 'pending' ? (
            <View accessible accessibilityLiveRegion="polite" style={styles.respondedBox}>
              <Text style={styles.respondedTitle}>
                {data.recommendation.status === 'done-now'
                  ? '這一步完成了'
                  : data.recommendation.status === 'remind-later'
                    ? '已安排稍後處理'
                    : '今天已換成更小的一步'}
              </Text>
              <Text style={styles.respondedText}>你的選擇已記錄，不需要重複點擊。</Text>
              {data.recommendation.status === 'reduce-goal' && (
                <Text style={styles.reducedActionText}>今天改成：{data.recommendation.reducedLabel}</Text>
              )}
            </View>
          ) : (
            <>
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
            </>
          )}
        </Surface>
      </View>

      <Surface style={[styles.energyCard, desktop && styles.energyCardDesktop]}>
        <View style={styles.energyMain}>
          <Eyebrow tone="water">Personal energy</Eyebrow>
          <Text style={styles.energyTitle}>把做得到的事，變成自己的能量</Text>
          <Text style={styles.energyBody}>今天 {data.rewards.todayPoints} 點 · 等級 {data.rewards.level} · 再 {data.rewards.pointsToNextLevel} 點升級</Text>
          <View style={styles.energyTrack} accessibilityLabel={`目前能量 ${data.rewards.totalPoints} 點`}>
            <View style={[styles.energyFill, { width: `${Math.max(8, Math.min(100, ((50 - data.rewards.pointsToNextLevel) / 50) * 100))}%` }]} />
          </View>
        </View>
        <View style={styles.badgeList} accessibilityLabel="本週徽章">
          {data.rewards.badges.map((badge) => (
            <View key={badge.id} style={[styles.badge, badge.earned ? styles.badgeEarned : styles.badgeLocked]}>
              <Text style={styles.badgeText}>{badge.earned ? '★' : '○'} {badge.label}</Text>
            </View>
          ))}
        </View>
      </Surface>

      <View style={styles.sectionHeading}>
        <View>
          <Eyebrow>Quick log</Eyebrow>
          <Text style={styles.sectionTitle}>幾秒鐘，留下現在</Text>
        </View>
        <Text style={styles.sectionHint}>必要欄位不超過兩個</Text>
      </View>
      <View style={styles.quickGrid}>
        {quickItems.map((item, index) => (
          <Pressable
            key={item.category}
            accessibilityRole="button"
            accessibilityLabel={`記錄${item.label}，${item.note}`}
            onPress={() => onLog(item.category)}
            style={({ pressed }) => [
              styles.quickCard,
              index % 4 === 0 && styles.quickTeal,
              index % 4 === 1 && styles.quickCoral,
              index % 4 === 2 && styles.quickYellow,
              index % 4 === 3 && styles.quickBlue,
              pressed && styles.pressed,
            ]}>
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
          {data.events.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>第一筆紀錄會從這裡開始</Text>
              <Text style={styles.emptyBody}>先記一杯水或現在的心情，不需要補齊整天。</Text>
              <ActionButton label="記錄第一杯水" kind="secondary" onPress={() => onLog('water')} />
            </View>
          ) : data.events.slice(0, 5).map((event) => (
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
  page: { gap: 30 },
  headingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 20 },
  headingColumn: { flexDirection: 'column' },
  headingCopy: { flex: 1, gap: 7 },
  title: { color: Brand.ink, fontSize: 44, lineHeight: 47, fontWeight: '900', letterSpacing: -2 },
  titleMobile: { fontSize: 35, lineHeight: 39, letterSpacing: -1.2 },
  subtitle: { color: Brand.muted, fontSize: 15, lineHeight: 23, fontWeight: '700' },
  heroGrid: { gap: 18, flexDirection: 'column-reverse' },
  heroGridDesktop: { flexDirection: 'row', alignItems: 'stretch' },
  hydrationCard: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, overflow: 'hidden', backgroundColor: Brand.green, borderRadius: 8, boxShadow: '7px 7px 0 #242424' },
  hydrationCardDesktop: { flex: 1.05 },
  hydrationCardMobile: { flexDirection: 'column', alignItems: 'center' },
  hydrationCopy: { flex: 1, gap: 13, justifyContent: 'center', minWidth: 160 },
  cardTitle: { color: Brand.ink, fontSize: 27, lineHeight: 31, fontWeight: '900', letterSpacing: -0.8 },
  cardBody: { color: Brand.ink, fontSize: 14, lineHeight: 21, fontWeight: '700' },
  adjustedGoalText: { color: Brand.greenDark, fontSize: 12, lineHeight: 18, fontWeight: '900' },
  consistencyRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  consistencyText: { color: Brand.ink, fontSize: 12, lineHeight: 17, fontWeight: '900' },
  consistencyDivider: { color: Brand.ink, fontSize: 12, fontWeight: '900' },
  actionCard: { gap: 13, backgroundColor: Brand.sun, borderRadius: 8, boxShadow: '7px 7px 0 #F45D4C' },
  actionCardDesktop: { flex: 0.95 },
  energyCard: { gap: 16, backgroundColor: Brand.mint, borderRadius: 8, borderTopWidth: 9, borderTopColor: Brand.water, boxShadow: '6px 6px 0 #242424' },
  energyCardDesktop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  energyMain: { flex: 1, gap: 6 },
  energyTitle: { color: Brand.ink, fontSize: 20, lineHeight: 26, fontWeight: '900', letterSpacing: -0.5 },
  energyBody: { color: Brand.ink, fontSize: 13, lineHeight: 19, fontWeight: '700', fontVariant: ['tabular-nums'] },
  energyTrack: { height: 13, overflow: 'hidden', borderWidth: 1.5, borderColor: Brand.ink, borderRadius: 7, backgroundColor: Brand.white },
  energyFill: { height: '100%', minWidth: 8, backgroundColor: Brand.water, borderRightWidth: 1.5, borderRightColor: Brand.ink },
  badgeList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  badge: { borderWidth: 1.5, borderColor: Brand.ink, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 6 },
  badgeEarned: { backgroundColor: Brand.sun },
  badgeLocked: { backgroundColor: Brand.paper },
  badgeText: { color: Brand.ink, fontSize: 11, fontWeight: '900' },
  actionIndex: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  actionIndexText: { color: Brand.coral, fontSize: 26, fontWeight: '900', fontVariant: ['tabular-nums'] },
  actionIndexLabel: { color: Brand.ink, fontSize: 12, fontWeight: '900', letterSpacing: 1 },
  actionTitle: { color: Brand.ink, fontSize: 28, lineHeight: 33, fontWeight: '900', letterSpacing: -1 },
  actionBody: { color: Brand.ink, fontSize: 15, lineHeight: 23, fontWeight: '700' },
  reasonBox: { padding: 13, borderRadius: 7, borderWidth: 2, borderColor: Brand.ink, backgroundColor: Brand.white, gap: 3 },
  reasonLabel: { color: Brand.coral, fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  reasonText: { color: Brand.ink, fontSize: 13, lineHeight: 19 },
  actionButtons: { flexDirection: 'row', gap: 10 },
  actionButtonGrow: { flex: 1 },
  respondedBox: { gap: 3, padding: 13, borderRadius: 7, borderWidth: 2, borderColor: Brand.ink, backgroundColor: Brand.mint },
  respondedTitle: { color: Brand.ink, fontSize: 14, lineHeight: 20, fontWeight: '900' },
  respondedText: { color: Brand.muted, fontSize: 12, lineHeight: 18, fontWeight: '700' },
  reducedActionText: { color: Brand.greenDark, fontSize: 12, lineHeight: 18, fontWeight: '900' },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' },
  sectionHeadingCompact: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  sectionTitle: { color: Brand.ink, fontSize: 25, lineHeight: 29, fontWeight: '900', marginTop: 4, letterSpacing: -0.7 },
  sectionHint: { color: Brand.ink, backgroundColor: Brand.mint, borderWidth: 1.5, borderColor: Brand.ink, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, fontSize: 11, fontWeight: '900' },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  quickCard: { minWidth: 130, flexGrow: 1, flexBasis: 145, maxWidth: 220, backgroundColor: Brand.white, borderWidth: 2, borderColor: Brand.line, borderRadius: 8, padding: 16, gap: 5, borderTopWidth: 10, boxShadow: '4px 4px 0 #242424' },
  quickTeal: { borderTopColor: Brand.green },
  quickCoral: { borderTopColor: Brand.coral },
  quickYellow: { borderTopColor: Brand.sun },
  quickBlue: { borderTopColor: Brand.water },
  quickSymbol: { width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, borderColor: Brand.ink, backgroundColor: Brand.mint, alignItems: 'center', justifyContent: 'center', marginBottom: 5 },
  quickSymbolText: { color: Brand.ink, fontSize: 16, fontWeight: '900' },
  quickLabel: { color: Brand.ink, fontSize: 16, fontWeight: '900' },
  quickNote: { color: Brand.muted, fontSize: 12, lineHeight: 17, fontWeight: '600' },
  pressed: { opacity: 0.78, transform: [{ translateX: 2 }, { translateY: 2 }] },
  recentCard: { gap: 16, backgroundColor: Brand.white, borderRadius: 8 },
  eventList: { gap: 0 },
  emptyState: { gap: 10, paddingVertical: 8 },
  emptyTitle: { color: Brand.ink, fontSize: 16, fontWeight: '900' },
  emptyBody: { color: Brand.muted, fontSize: 13, lineHeight: 19, fontWeight: '600' },
  eventRow: { flexDirection: 'row', alignItems: 'center', minHeight: 58, borderTopWidth: 1.5, borderTopColor: Brand.ink, gap: 11 },
  eventDot: { width: 10, height: 10, borderRadius: 2, borderWidth: 1, borderColor: Brand.ink, backgroundColor: Brand.water },
  eventCopy: { flex: 1 },
  eventName: { color: Brand.ink, fontSize: 14, lineHeight: 20, fontWeight: '800' },
  eventTime: { color: Brand.muted, fontSize: 11, lineHeight: 16 },
  eventValue: { color: Brand.ink, fontSize: 14, fontWeight: '900', fontVariant: ['tabular-nums'] },
});
