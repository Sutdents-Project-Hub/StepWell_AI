import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand, MaxContentWidth } from '@/constants/theme';
import { useStepWell } from '@/context/stepwell-context';
import type { Category } from '@/lib/types';
import { InsightsScreen } from '@/screens/insights-screen';
import { RecordScreen } from '@/screens/record-screen';
import { SettingsScreen } from '@/screens/settings-screen';
import { TodayScreen } from '@/screens/today-screen';

type Section = 'today' | 'record' | 'insights' | 'settings';

const navItems: { id: Section; label: string; symbol: string }[] = [
  { id: 'today', label: '今天', symbol: '今' },
  { id: 'record', label: '記錄', symbol: '記' },
  { id: 'insights', label: '趨勢', symbol: '趨' },
  { id: 'settings', label: '設定', symbol: '設' },
];

export function StepWellApp() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { data, loading, error, notice, clearNotice, refresh } = useStepWell();
  const [section, setSection] = useState<Section>('today');
  const [recordCategory, setRecordCategory] = useState<Category>('water');
  const desktop = width >= 960;

  const openLog = (category: Category) => {
    setRecordCategory(category);
    setSection('record');
  };

  if (loading && !data) {
    return (
      <View style={styles.loadingPage}>
        <BrandMark large />
        <ActivityIndicator color={Brand.green} size="large" />
        <Text style={styles.loadingText}>正在整理今天的一小步…</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={desktop ? ['top', 'bottom', 'left', 'right'] : ['top']}>
      <View style={styles.shell}>
        {desktop && (
          <View style={styles.sidebar}>
            <BrandMark />
            <View accessibilityRole="tablist" style={styles.desktopNav}>
              {navItems.map((item) => (
                <NavButton
                  key={item.id}
                  item={item}
                  selected={section === item.id}
                  desktop
                  onPress={() => setSection(item.id)}
                />
              ))}
            </View>
            <View style={styles.sidebarFoot}>
              <Text style={styles.sidebarFootLabel}>STEP BY STEP</Text>
              <Text style={styles.sidebarFootText}>不診斷，不責備。{`\n`}只陪你走下一小步。</Text>
            </View>
          </View>
        )}

        <View style={styles.main}>
          {!desktop && (
            <View style={styles.mobileHeader}>
              <BrandMark compact />
              <View style={styles.liveDot} />
            </View>
          )}

          {error && (
            <View accessibilityRole="alert" style={styles.errorBanner}>
              <View style={styles.errorCopy}>
                <Text style={styles.errorTitle}>目前使用離線示範資料</Text>
                <Text style={styles.errorText}>{error}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="重新連線" onPress={() => void refresh()} style={styles.retryButton}>
                <Text style={styles.retryText}>重試</Text>
              </Pressable>
            </View>
          )}

          {notice && (
            <View accessibilityRole="alert" style={styles.noticeBanner}>
              <Text style={styles.noticeText}>{notice}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="關閉訊息" onPress={clearNotice} style={styles.noticeClose}>
                <Text style={styles.noticeCloseText}>關閉</Text>
              </Pressable>
            </View>
          )}

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[
              styles.content,
              !desktop && { paddingBottom: 92 + insets.bottom },
            ]}
            keyboardShouldPersistTaps="handled"
            refreshControl={<RefreshControl refreshing={false} onRefresh={() => void refresh()} tintColor={Brand.green} />}>
            {section === 'today' && <TodayScreen onLog={openLog} />}
            {section === 'record' && (
              <RecordScreen key={recordCategory} initialCategory={recordCategory} onDone={() => setSection('today')} />
            )}
            {section === 'insights' && <InsightsScreen />}
            {section === 'settings' && <SettingsScreen />}
          </ScrollView>
        </View>

        {!desktop && (
          <View style={[styles.mobileNavWrap, { paddingBottom: Math.max(insets.bottom, 8) }]}>
            <View accessibilityRole="tablist" style={styles.mobileNav}>
              {navItems.map((item) => (
                <NavButton
                  key={item.id}
                  item={item}
                  selected={section === item.id}
                  onPress={() => setSection(item.id)}
                />
              ))}
            </View>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

function BrandMark({ large, compact }: { large?: boolean; compact?: boolean }) {
  return (
    <View accessible accessibilityLabel="StepWell AI 生活助手" style={styles.brand}>
      <View style={[styles.brandSymbol, large && styles.brandSymbolLarge]}>
        <View style={styles.brandDrop} />
        <View style={styles.brandStepOne} />
        <View style={styles.brandStepTwo} />
      </View>
      {!large && (
        <View>
          <Text style={[styles.brandName, compact && styles.brandNameCompact]}>StepWell</Text>
          {!compact && <Text style={styles.brandTagline}>AI 生活助手</Text>}
        </View>
      )}
    </View>
  );
}

function NavButton({
  item,
  selected,
  desktop,
  onPress,
}: {
  item: (typeof navItems)[number];
  selected: boolean;
  desktop?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={item.label}
      onPress={onPress}
      style={({ pressed }) => [
        desktop ? styles.desktopNavButton : styles.mobileNavButton,
        selected && (desktop ? styles.desktopNavSelected : styles.mobileNavSelected),
        pressed && styles.pressed,
      ]}>
      <View style={[styles.navSymbol, selected && styles.navSymbolSelected]}>
        <Text style={[styles.navSymbolText, selected && styles.navSymbolTextSelected]}>{item.symbol}</Text>
      </View>
      <Text style={[desktop ? styles.desktopNavLabel : styles.mobileNavLabel, selected && styles.navLabelSelected]}>
        {item.label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Brand.paper },
  shell: { flex: 1, flexDirection: 'row', backgroundColor: Brand.paper },
  loadingPage: { flex: 1, backgroundColor: Brand.paper, alignItems: 'center', justifyContent: 'center', gap: 18 },
  loadingText: { color: '#637A80', fontSize: 14, fontWeight: '700' },
  sidebar: { width: 228, paddingHorizontal: 20, paddingVertical: 24, backgroundColor: Brand.white, borderRightWidth: 1, borderRightColor: Brand.line },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  brandSymbol: { width: 46, height: 46, borderRadius: 17, backgroundColor: Brand.ink, overflow: 'hidden' },
  brandSymbolLarge: { width: 74, height: 74, borderRadius: 26 },
  brandDrop: { position: 'absolute', width: 28, height: 28, borderRadius: 15, backgroundColor: Brand.water, left: 7, top: 6, transform: [{ rotate: '24deg' }] },
  brandStepOne: { position: 'absolute', width: 18, height: 7, borderRadius: 4, backgroundColor: Brand.mint, right: 4, bottom: 8 },
  brandStepTwo: { position: 'absolute', width: 10, height: 7, borderRadius: 4, backgroundColor: Brand.sun, right: 4, bottom: 19 },
  brandName: { color: Brand.ink, fontSize: 19, lineHeight: 22, fontWeight: '900', letterSpacing: -0.5 },
  brandNameCompact: { fontSize: 18 },
  brandTagline: { color: '#6F8489', fontSize: 10, lineHeight: 14, fontWeight: '800', letterSpacing: 1 },
  desktopNav: { marginTop: 54, gap: 8 },
  desktopNavButton: { minHeight: 52, borderRadius: 16, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', gap: 11 },
  desktopNavSelected: { backgroundColor: Brand.mint },
  navSymbol: { width: 32, height: 32, borderRadius: 11, backgroundColor: '#EDF2F0', alignItems: 'center', justifyContent: 'center' },
  navSymbolSelected: { backgroundColor: Brand.greenDark },
  navSymbolText: { color: Brand.ink, fontSize: 12, fontWeight: '900' },
  navSymbolTextSelected: { color: Brand.white },
  desktopNavLabel: { color: '#637A80', fontSize: 14, fontWeight: '800' },
  navLabelSelected: { color: Brand.ink },
  sidebarFoot: { marginTop: 'auto', borderTopWidth: 1, borderTopColor: Brand.line, paddingTop: 17, gap: 6 },
  sidebarFootLabel: { color: Brand.green, fontSize: 9, fontWeight: '900', letterSpacing: 2 },
  sidebarFootText: { color: '#72868A', fontSize: 11, lineHeight: 17 },
  main: { flex: 1 },
  mobileHeader: { height: 68, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Brand.white, borderBottomWidth: 1, borderBottomColor: Brand.line },
  liveDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: Brand.green },
  scroll: { flex: 1 },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 30 },
  errorBanner: { marginHorizontal: 20, marginTop: 14, maxWidth: MaxContentWidth, alignSelf: 'center', width: '90%', borderRadius: 16, backgroundColor: '#FFF0DF', padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  errorCopy: { flex: 1 },
  errorTitle: { color: '#70451C', fontSize: 12, fontWeight: '900' },
  errorText: { color: '#8C673F', fontSize: 10, lineHeight: 15 },
  retryButton: { paddingHorizontal: 13, paddingVertical: 9, backgroundColor: Brand.white, borderRadius: 11 },
  retryText: { color: '#70451C', fontSize: 11, fontWeight: '900' },
  noticeBanner: { marginHorizontal: 20, marginTop: 14, maxWidth: MaxContentWidth, alignSelf: 'center', width: '90%', borderRadius: 16, backgroundColor: Brand.ink, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  noticeText: { flex: 1, color: Brand.white, fontSize: 12, lineHeight: 18, fontWeight: '700' },
  noticeClose: { paddingHorizontal: 10, paddingVertical: 7 },
  noticeCloseText: { color: Brand.mint, fontSize: 11, fontWeight: '900' },
  mobileNavWrap: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(255,255,255,0.97)', borderTopWidth: 1, borderTopColor: Brand.line, paddingHorizontal: 10, paddingTop: 7 },
  mobileNav: { flexDirection: 'row', justifyContent: 'space-around' },
  mobileNavButton: { minWidth: 68, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: 15 },
  mobileNavSelected: { backgroundColor: '#EFF8F4' },
  mobileNavLabel: { color: '#71858A', fontSize: 10, fontWeight: '800' },
  pressed: { opacity: 0.68 },
});
