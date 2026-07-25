import { useRef, useState } from 'react';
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
import { AuthScreen } from '@/screens/auth-screen';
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
  const { account, data, loading, refreshing, error, notice, clearNotice, refresh } = useStepWell();
  const [section, setSection] = useState<Section>('today');
  const [recordCategory, setRecordCategory] = useState<Category>('water');
  const scrollRef = useRef<ScrollView>(null);
  const desktop = width >= 960;

  const navigate = (next: Section) => {
    setSection(next);
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: 0, animated: false }));
  };

  const openLog = (category: Category) => {
    setRecordCategory(category);
    navigate('record');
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

  if (!account) return <AuthScreen />;

  if (!data) {
    return (
      <View style={styles.loadingPage}>
        <BrandMark large />
        <Text accessibilityRole="header" style={styles.loadingText}>正在連線到你的資料…</Text>
        <Text style={styles.connectionText}>{error ?? '請確認網路與伺服器是否可用。'}</Text>
        <Pressable accessibilityRole="button" onPress={() => void refresh()} style={styles.retryButton}>
          <Text style={styles.retryText}>重新連線</Text>
        </Pressable>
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
                  onPress={() => navigate(item.id)}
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
                <Text style={styles.errorTitle}>無法讀取雲端資料</Text>
                <Text style={styles.errorText}>{error}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="重新連線"
                accessibilityState={{ disabled: refreshing }}
                disabled={refreshing}
                onPress={() => void refresh()}
                style={styles.retryButton}>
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
            ref={scrollRef}
            style={styles.scroll}
            contentContainerStyle={[
              styles.content,
              !desktop && { paddingBottom: 200 + insets.bottom },
            ]}
            keyboardShouldPersistTaps="handled"
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={Brand.green} />}>
            {section === 'today' && <TodayScreen onLog={openLog} />}
            {section === 'record' && (
              <RecordScreen key={recordCategory} initialCategory={recordCategory} onDone={() => navigate('today')} />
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
                  onPress={() => navigate(item.id)}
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
        <Text style={[styles.brandInitial, large && styles.brandInitialLarge]}>S</Text>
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
  shell: { flex: 1, flexDirection: 'row', backgroundColor: 'transparent' },
  loadingPage: { flex: 1, backgroundColor: Brand.paper, alignItems: 'center', justifyContent: 'center', gap: 18 },
  loadingText: { color: Brand.muted, fontSize: 14, fontWeight: '800' },
  connectionText: { color: Brand.muted, fontSize: 13, fontWeight: '700', textAlign: 'center', maxWidth: 290 },
  sidebar: { width: 240, paddingHorizontal: 20, paddingVertical: 24, backgroundColor: Brand.white, borderRightWidth: 2, borderRightColor: Brand.line },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  brandSymbol: { width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: Brand.ink, backgroundColor: Brand.white, alignItems: 'center', justifyContent: 'center', boxShadow: '3px 3px 0 #08A6AD' },
  brandSymbolLarge: { width: 76, height: 76, borderRadius: 38, boxShadow: '5px 5px 0 #F45D4C' },
  brandInitial: { color: Brand.ink, fontSize: 21, lineHeight: 25, fontWeight: '900' },
  brandInitialLarge: { fontSize: 35, lineHeight: 39 },
  brandStepOne: { position: 'absolute', width: 13, height: 5, backgroundColor: Brand.coral, right: -4, top: 14, borderWidth: 1, borderColor: Brand.ink },
  brandStepTwo: { position: 'absolute', width: 8, height: 5, backgroundColor: Brand.sun, right: -4, top: 23, borderWidth: 1, borderColor: Brand.ink },
  brandName: { color: Brand.ink, fontSize: 20, lineHeight: 22, fontWeight: '900', letterSpacing: -0.8 },
  brandNameCompact: { fontSize: 18 },
  brandTagline: { color: Brand.greenDark, fontSize: 10, lineHeight: 14, fontWeight: '900', letterSpacing: 1.3 },
  desktopNav: { marginTop: 50, gap: 11 },
  desktopNavButton: { minHeight: 54, borderRadius: 10, borderWidth: 2, borderColor: 'transparent', paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 11 },
  desktopNavSelected: { backgroundColor: Brand.sun, borderColor: Brand.ink, boxShadow: '4px 4px 0 #F45D4C' },
  navSymbol: { width: 32, height: 32, borderRadius: 8, borderWidth: 1.5, borderColor: Brand.ink, backgroundColor: Brand.white, alignItems: 'center', justifyContent: 'center' },
  navSymbolSelected: { backgroundColor: Brand.green },
  navSymbolText: { color: Brand.ink, fontSize: 12, fontWeight: '900' },
  navSymbolTextSelected: { color: Brand.ink },
  desktopNavLabel: { color: Brand.muted, fontSize: 14, fontWeight: '900' },
  navLabelSelected: { color: Brand.ink },
  sidebarFoot: { marginTop: 'auto', borderWidth: 2, borderColor: Brand.ink, borderRadius: 9, padding: 13, gap: 6, backgroundColor: Brand.mint, boxShadow: '4px 4px 0 #242424' },
  sidebarFootLabel: { color: Brand.coral, fontSize: 9, fontWeight: '900', letterSpacing: 2 },
  sidebarFootText: { color: Brand.ink, fontSize: 11, lineHeight: 17, fontWeight: '700' },
  main: { flex: 1 },
  mobileHeader: { height: 70, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Brand.white, borderBottomWidth: 2, borderBottomColor: Brand.line },
  liveDot: { width: 12, height: 12, borderRadius: 3, borderWidth: 1.5, borderColor: Brand.ink, backgroundColor: Brand.green, transform: [{ rotate: '8deg' }] },
  scroll: { flex: 1 },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: 24, paddingVertical: 36 },
  errorBanner: { marginHorizontal: 20, marginTop: 14, maxWidth: MaxContentWidth, alignSelf: 'center', width: '90%', borderRadius: 8, borderWidth: 2, borderColor: Brand.ink, backgroundColor: Brand.sun, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12, boxShadow: '4px 4px 0 #242424' },
  errorCopy: { flex: 1 },
  errorTitle: { color: Brand.ink, fontSize: 12, fontWeight: '900' },
  errorText: { color: Brand.ink, fontSize: 10, lineHeight: 15 },
  retryButton: { paddingHorizontal: 13, paddingVertical: 9, backgroundColor: Brand.white, borderWidth: 1.5, borderColor: Brand.ink, borderRadius: 999 },
  retryText: { color: Brand.ink, fontSize: 11, fontWeight: '900' },
  noticeBanner: { marginHorizontal: 20, marginTop: 14, maxWidth: MaxContentWidth, alignSelf: 'center', width: '90%', borderRadius: 8, borderWidth: 2, borderColor: Brand.ink, backgroundColor: Brand.green, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12, boxShadow: '4px 4px 0 #FFD44F' },
  noticeText: { flex: 1, color: Brand.ink, fontSize: 12, lineHeight: 18, fontWeight: '800' },
  noticeClose: { paddingHorizontal: 10, paddingVertical: 7 },
  noticeCloseText: { color: Brand.ink, fontSize: 11, fontWeight: '900' },
  mobileNavWrap: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: Brand.white, borderTopWidth: 2, borderTopColor: Brand.line, paddingHorizontal: 10, paddingTop: 7 },
  mobileNav: { flexDirection: 'row', justifyContent: 'space-around' },
  mobileNavButton: { minWidth: 68, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: 8 },
  mobileNavSelected: { backgroundColor: Brand.sun },
  mobileNavLabel: { color: Brand.muted, fontSize: 10, fontWeight: '900' },
  pressed: { opacity: 0.68 },
});
