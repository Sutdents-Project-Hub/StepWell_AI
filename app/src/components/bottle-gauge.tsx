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
        <View style={[styles.water, { height: `${Math.max(5, ratio * 100)}%` }]} />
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
  wrap: { alignItems: 'center', width: 144 },
  cap: { width: 54, height: 18, borderRadius: 7, backgroundColor: Brand.ink, marginBottom: 5 },
  bottle: {
    width: 122,
    height: 190,
    borderRadius: 34,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 4,
    borderColor: Brand.ink,
    overflow: 'hidden',
    backgroundColor: '#F8FCFB',
    justifyContent: 'flex-end',
  },
  water: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: Brand.waterSoft },
  tick: { position: 'absolute', right: 8, width: 16, borderTopWidth: 2, borderTopColor: 'rgba(23,50,58,0.28)' },
  labelWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  percent: { color: Brand.ink, fontSize: 30, lineHeight: 34, fontWeight: '900', letterSpacing: -1 },
  label: { color: Brand.ink, fontSize: 12, lineHeight: 18, fontWeight: '800' },
});
