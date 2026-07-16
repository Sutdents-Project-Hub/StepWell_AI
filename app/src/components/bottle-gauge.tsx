import { StyleSheet, Text, View } from 'react-native';
import { Brand } from '@/constants/theme';

export function BottleGauge({ current, goal }: { current: number; goal: number }) {
  const ratio = Math.min(1, Math.max(0, current / Math.max(goal, 1)));
  return (
    <View
      accessible
      accessibilityLabel={`今日飲水 ${current} 毫升，目標 ${goal} 毫升，完成 ${Math.round(ratio * 100)}%`}
      style={styles.wrap}>
      <View style={styles.cap} />
      <View style={styles.bottle}>
        <View style={[styles.water, { height: `${Math.max(5, ratio * 100)}%` }]}>
          {[0, 1, 2, 3, 4].map((line) => <View key={line} style={styles.waterLine} />)}
        </View>
        {[25, 50, 75].map((level) => (
          <View key={level} style={[styles.tick, { bottom: `${level}%` }]} />
        ))}
        <View style={styles.labelWrap}>
          <Text style={styles.percent}>{Math.round(ratio * 100)}%</Text>
          <Text style={styles.label}>{current.toLocaleString()} ml</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', width: 144, paddingBottom: 5 },
  cap: { width: 54, height: 18, borderRadius: 6, borderWidth: 3, borderColor: Brand.ink, backgroundColor: Brand.coral, marginBottom: 5 },
  bottle: {
    width: 122,
    height: 190,
    borderRadius: 27,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderWidth: 3,
    borderColor: Brand.ink,
    overflow: 'hidden',
    backgroundColor: Brand.white,
    justifyContent: 'flex-end',
    boxShadow: '5px 5px 0 #242424',
  },
  water: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: Brand.water, gap: 16, paddingTop: 10, overflow: 'hidden' },
  waterLine: { height: 3, width: '120%', marginLeft: -10, backgroundColor: 'rgba(255,255,255,0.38)', transform: [{ rotate: '-6deg' }] },
  tick: { position: 'absolute', right: 8, width: 16, borderTopWidth: 2, borderTopColor: Brand.ink },
  labelWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  percent: { color: Brand.ink, fontSize: 30, lineHeight: 34, fontWeight: '900', letterSpacing: -1, textShadowColor: Brand.white, textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 0 },
  label: { color: Brand.ink, fontSize: 12, lineHeight: 18, fontWeight: '900', backgroundColor: Brand.sun, paddingHorizontal: 7, borderWidth: 1, borderColor: Brand.ink },
});
