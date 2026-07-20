import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Eyebrow, StatusBadge, Surface } from '@/components/ui';
import { Brand } from '@/constants/theme';
import { useStepWell } from '@/context/stepwell-context';

function formatHours(minutes: number | null) {
  if (minutes === null) return '資料不足';
  return `${(minutes / 60).toFixed(1)} 小時`;
}

export function InsightsScreen() {
  const { data } = useStepWell();
  const { width } = useWindowDimensions();
  if (!data) return null;
  const desktop = width >= 860;
  const maxWater = Math.max(data.profile.waterGoalMl, ...data.insights.daily.map((day) => day.waterMl));

  return (
    <View style={styles.page}>
      <View style={styles.headingRow}>
        <View style={styles.headingCopy}>
          <Eyebrow>Seven days, made understandable</Eyebrow>
          <Text accessibilityRole="header" style={[styles.title, !desktop && styles.titleMobile]}>不是成績單，是你前進的線索</Text>
          <Text style={styles.subtitle}>所有數字都來自確認後紀錄；漏記不會被當成零，關聯也不會被說成因果。</Text>
        </View>
        <StatusBadge tone="neutral">{data.insights.dataDays} / 7 天有資料</StatusBadge>
      </View>

      <View style={styles.statGrid}>
        {[
          ['平均飲水', `${data.insights.waterAverageMl.toLocaleString()} ml`, '每個有記錄的日子'],
          ['飲水達標', `${data.insights.waterGoalDays} / 7 天`, '只計達到個人目標的日子'],
          ['目前連續', `${data.insights.currentWaterStreak} 天`, `本週最長 ${data.insights.bestWaterStreak} 天`],
          ['紀錄覆蓋', `${data.insights.coverage.waterDays} 天飲水`, `睡眠 ${data.insights.coverage.sleepDays} · 心情 ${data.insights.coverage.moodDays}`],
          ['平均睡眠', formatHours(data.insights.sleepAverageMinutes), '主觀紀錄'],
          ['平均心情', data.insights.moodAverage ? `${data.insights.moodAverage} / 5` : '資料不足', '不作心理診斷'],
          ['平均久坐', `${data.insights.sedentaryAverageMinutes} 分鐘`, '有紀錄的時段'],
        ].map(([label, value, note], index) => (
          <Surface key={label} style={[styles.statCard, index % 4 === 0 && styles.statTeal, index % 4 === 1 && styles.statCoral, index % 4 === 2 && styles.statYellow, index % 4 === 3 && styles.statBlue]}>
            <Text style={styles.statLabel}>{label}</Text>
            <Text style={styles.statValue}>{value}</Text>
            <Text style={styles.statNote}>{note}</Text>
          </Surface>
        ))}
      </View>

      <View style={[styles.contentGrid, desktop && styles.contentGridDesktop]}>
        <Surface style={[styles.chartCard, desktop && styles.chartCardDesktop]}>
          <View style={styles.cardHeading}>
            <View>
              <Eyebrow tone="water">Water rhythm</Eyebrow>
              <Text style={styles.cardTitle}>七日飲水節奏</Text>
            </View>
            <Text style={styles.goalLabel}>{data.insights.goalWasReduced ? '今日調整' : '目標'} {data.insights.todayWaterGoalMl} ml</Text>
          </View>
          <View
            accessible
            accessibilityLabel={`七日飲水量：${data.insights.daily.map((day) => `${day.date} ${day.waterMl} 毫升`).join('；')}`}
            style={styles.chart}>
            {data.insights.daily.map((day) => {
              const height = Math.max(5, (day.waterMl / maxWater) * 160);
              const reached = day.waterMl >= day.waterGoalMl;
              return (
                <View key={day.date} style={styles.barColumn}>
                  <Text style={styles.barValue}>{day.waterMl > 0 ? day.waterMl : '—'}</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.bar, reached && styles.barReached, { height }]} />
                  </View>
                  <Text style={styles.barDay}>
                    {new Date(`${day.date}T12:00:00`).toLocaleDateString('zh-TW', { weekday: 'short' })}
                  </Text>
                </View>
              );
            })}
          </View>
          <View style={styles.legendRow}>
            <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: Brand.water }]} /><Text style={styles.legendText}>累積中</Text></View>
            <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: Brand.green }]} /><Text style={styles.legendText}>達成目標</Text></View>
          </View>
        </Surface>

        <View style={[styles.insightColumn, desktop && styles.insightColumnDesktop]}>
          <Surface style={[styles.positiveCard, desktop && styles.positiveCardDesktop]}>
            <View style={styles.positiveNumber}><Text style={styles.positiveNumberText}>＋</Text></View>
            <Eyebrow>What went well</Eyebrow>
            <Text style={styles.insightTitle}>這週做對的事</Text>
            <Text style={styles.insightBody}>{data.insights.positiveMessage}</Text>
          </Surface>
          <Surface style={[styles.correlationCard, desktop && styles.correlationCardDesktop]}>
            <Eyebrow>Pattern, not diagnosis</Eyebrow>
            <Text style={styles.insightTitle}>資料中的小關聯</Text>
            <Text style={styles.insightBody}>{data.insights.correlation}</Text>
            <View style={styles.disclaimer}>
              <Text style={styles.disclaimerText}>生活紀錄摘要，不是醫療判斷或疾病預測。</Text>
            </View>
          </Surface>
        </View>
      </View>

      <Surface style={styles.nextCard}>
        <View style={styles.nextIndex}><Text style={styles.nextIndexText}>NEXT</Text></View>
        <View style={styles.nextCopy}>
          <Text style={styles.nextTitle}>下一步仍只選一個方向</Text>
          <Text style={styles.nextBody}>目前建議「{data.recommendation.title}」。{data.recommendation.body}</Text>
        </View>
      </Surface>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: 28 },
  headingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' },
  headingCopy: { flex: 1, minWidth: 260, gap: 7 },
  title: { color: Brand.ink, fontSize: 42, lineHeight: 46, fontWeight: '900', letterSpacing: -1.8 },
  titleMobile: { fontSize: 34, lineHeight: 39, letterSpacing: -1.1 },
  subtitle: { color: Brand.muted, fontSize: 15, lineHeight: 23, fontWeight: '700' },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statCard: { flexGrow: 1, flexBasis: 150, padding: 17, gap: 3, borderRadius: 8, borderTopWidth: 10 },
  statTeal: { borderTopColor: Brand.green },
  statCoral: { borderTopColor: Brand.coral },
  statYellow: { borderTopColor: Brand.sun },
  statBlue: { borderTopColor: Brand.water },
  statLabel: { color: Brand.muted, fontSize: 12, fontWeight: '900' },
  statValue: { color: Brand.ink, fontSize: 23, lineHeight: 29, fontWeight: '900', letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  statNote: { color: Brand.muted, fontSize: 11, fontWeight: '600' },
  contentGrid: { gap: 16 },
  contentGridDesktop: { flexDirection: 'row', alignItems: 'stretch' },
  chartCard: { gap: 20, borderRadius: 8, backgroundColor: Brand.white, boxShadow: '6px 6px 0 #242424' },
  chartCardDesktop: { flex: 1.35 },
  cardHeading: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' },
  cardTitle: { color: Brand.ink, fontSize: 25, lineHeight: 29, fontWeight: '900', marginTop: 4, letterSpacing: -0.6 },
  goalLabel: { color: Brand.ink, backgroundColor: Brand.sun, borderWidth: 1.5, borderColor: Brand.ink, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5, fontSize: 11, fontWeight: '900' },
  chart: { height: 216, flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingTop: 22 },
  barColumn: { flex: 1, alignItems: 'center', gap: 6 },
  barValue: { color: Brand.muted, fontSize: 9, fontWeight: '800', fontVariant: ['tabular-nums'] },
  barTrack: { height: 160, width: '72%', maxWidth: 38, borderRadius: 5, borderWidth: 1.5, borderColor: Brand.ink, backgroundColor: Brand.paper, justifyContent: 'flex-end', overflow: 'hidden' },
  bar: { width: '100%', backgroundColor: Brand.water, borderTopWidth: 1.5, borderTopColor: Brand.ink },
  barReached: { backgroundColor: Brand.green },
  barDay: { color: Brand.ink, fontSize: 11, fontWeight: '800' },
  legendRow: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 2, borderWidth: 1, borderColor: Brand.ink },
  legendText: { color: Brand.muted, fontSize: 11, fontWeight: '700' },
  insightColumn: { gap: 16 },
  insightColumnDesktop: { flex: 0.8 },
  positiveCard: { gap: 10, backgroundColor: Brand.mint, borderRadius: 8, boxShadow: '5px 5px 0 #F45D4C' },
  positiveCardDesktop: { flex: 1 },
  correlationCard: { gap: 10, borderRadius: 8 },
  correlationCardDesktop: { flex: 1.15 },
  positiveNumber: { width: 42, height: 42, borderRadius: 21, borderWidth: 2, borderColor: Brand.ink, alignItems: 'center', justifyContent: 'center', backgroundColor: Brand.green },
  positiveNumberText: { color: Brand.ink, fontSize: 24, fontWeight: '900' },
  insightTitle: { color: Brand.ink, fontSize: 20, lineHeight: 26, fontWeight: '900' },
  insightBody: { color: Brand.ink, fontSize: 14, lineHeight: 21, fontWeight: '600' },
  disclaimer: { padding: 10, borderRadius: 6, borderWidth: 1.5, borderColor: Brand.ink, backgroundColor: Brand.paper },
  disclaimerText: { color: Brand.muted, fontSize: 11, lineHeight: 16, fontWeight: '700' },
  nextCard: { flexDirection: 'row', alignItems: 'center', gap: 17, backgroundColor: Brand.sun, borderRadius: 8, boxShadow: '6px 6px 0 #08A6AD' },
  nextIndex: { width: 58, height: 58, borderRadius: 8, borderWidth: 2, borderColor: Brand.ink, backgroundColor: Brand.coral, alignItems: 'center', justifyContent: 'center' },
  nextIndexText: { color: Brand.ink, fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  nextCopy: { flex: 1, gap: 4 },
  nextTitle: { color: Brand.ink, fontSize: 17, fontWeight: '900' },
  nextBody: { color: Brand.ink, fontSize: 13, lineHeight: 20, fontWeight: '600' },
});
