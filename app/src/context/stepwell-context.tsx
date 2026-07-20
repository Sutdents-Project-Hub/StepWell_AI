import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { api } from '@/lib/api';
import { createFallbackData } from '@/lib/fallback-data';
import { scheduleLocalReminder } from '@/lib/notifications';
import type { BootstrapData, Category, ImageAnalysis, Profile, WellnessEvent } from '@/lib/types';

const USER_KEY = 'stepwell.installation-id.v1';
const PENDING_DELETE_KEY = 'stepwell.pending-delete-user-id.v1';

async function pendingDeleteIds() {
  const stored = await AsyncStorage.getItem(PENDING_DELETE_KEY);
  if (!stored) return [] as string[];
  try {
    const ids = JSON.parse(stored) as unknown;
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [stored];
  }
}

async function enqueuePendingDelete(userId: string) {
  const ids = await pendingDeleteIds();
  if (!ids.includes(userId)) ids.push(userId);
  await AsyncStorage.setItem(PENDING_DELETE_KEY, JSON.stringify(ids));
}

async function flushPendingDeletes() {
  const ids = await pendingDeleteIds();
  if (ids.length === 0) return;
  const remaining: string[] = [];
  for (const id of ids) {
    try {
      await api.deleteUser(id);
    } catch {
      remaining.push(id);
    }
  }
  if (remaining.length > 0) {
    await AsyncStorage.setItem(PENDING_DELETE_KEY, JSON.stringify(remaining));
  } else {
    await AsyncStorage.removeItem(PENDING_DELETE_KEY);
  }
}

function average(values: number[]) {
  if (values.length === 0) return null;
  return Math.round((values.reduce((total, value) => total + value, 0) / values.length) * 10) / 10;
}

function productDateKey(value: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(value));
  const part = (type: 'year' | 'month' | 'day') => parts.find((item) => item.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function waterConsistency(daily: BootstrapData['insights']['daily']) {
  let runningStreak = 0;
  let bestWaterStreak = 0;
  for (const day of daily) {
    if (day.waterMl >= day.waterGoalMl) {
      runningStreak += 1;
      bestWaterStreak = Math.max(bestWaterStreak, runningStreak);
    } else {
      runningStreak = 0;
    }
  }

  let currentWaterStreak = 0;
  for (const day of [...daily].reverse()) {
    if (day.waterMl < day.waterGoalMl) break;
    currentWaterStreak += 1;
  }

  return {
    todayWaterMl: daily.at(-1)?.waterMl ?? 0,
    waterGoalDays: daily.filter((day) => day.waterMl >= day.waterGoalMl).length,
    currentWaterStreak,
    bestWaterStreak,
  };
}

function addLocalEvent(current: BootstrapData, event: WellnessEvent): BootstrapData {
  const eventDate = productDateKey(event.occurredAt);
  const daily = current.insights.daily.map((item) => {
    if (item.date !== eventDate) return item;
    if (event.category === 'water') return { ...item, waterMl: item.waterMl + event.value };
    if (event.category === 'sleep') return { ...item, sleepMinutes: event.value };
    if (event.category === 'mood') return { ...item, moodScore: event.value };
    if (event.category === 'activity') return { ...item, sedentaryMinutes: item.sedentaryMinutes + event.value };
    return item;
  });
  const waterValues = daily.filter((item) => item.waterMl > 0).map((item) => item.waterMl);
  const sleepValues = daily.flatMap((item) => item.sleepMinutes === null ? [] : [item.sleepMinutes]);
  const moodValues = daily.flatMap((item) => item.moodScore === null ? [] : [item.moodScore]);
  const sedentaryValues = daily.filter((item) => item.sedentaryMinutes > 0).map((item) => item.sedentaryMinutes);
  const dataDays = daily.filter(
    (item) => item.waterMl > 0 || item.sleepMinutes !== null || item.moodScore !== null || item.sedentaryMinutes > 0,
  ).length;

  return {
    ...current,
    events: [event, ...current.events],
    insights: {
      ...current.insights,
      daily,
      waterAverageMl: Math.round(average(waterValues) ?? 0),
      sleepAverageMinutes: average(sleepValues),
      moodAverage: average(moodValues),
      sedentaryAverageMinutes: Math.round(average(sedentaryValues) ?? 0),
      ...waterConsistency(daily),
      sweetDrinkCount:
        current.insights.sweetDrinkCount +
        (event.category === 'drink' && event.metadata.sweetness !== 'unsweetened' ? 1 : 0),
      dataDays,
    },
    meta: { ...current.meta, offline: true },
  };
}

function newUserId() {
  return `student_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

type ContextValue = {
  data: BootstrapData | null;
  loading: boolean;
  refreshing: boolean;
  busy: boolean;
  error: string | null;
  notice: string | null;
  refresh: () => Promise<void>;
  recordEvent: (input: {
    category: Category;
    value: number;
    metadata?: Record<string, unknown>;
    source?: 'manual' | 'image-confirmed';
    occurredAt?: string;
  }) => Promise<void>;
  analyzePhoto: (imageDataUrl: string, capacityMl: number) => Promise<ImageAnalysis>;
  respond: (response: 'done-now' | 'remind-later' | 'reduce-goal') => Promise<void>;
  saveProfile: (changes: Partial<Profile>) => Promise<void>;
  resetDemo: () => Promise<void>;
  deleteMyData: () => Promise<void>;
  clearNotice: () => void;
};

const StepWellContext = createContext<ContextValue | null>(null);

export function StepWellProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [data, setData] = useState<BootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      void flushPendingDeletes().catch(() => undefined);
      const stored = await AsyncStorage.getItem(USER_KEY);
      const next = stored ?? newUserId();
      if (!stored) await AsyncStorage.setItem(USER_KEY, next);
      if (!active) return;
      setUserId(next);
      try {
        const initial = await api.bootstrap(next);
        if (active) setData(initial);
      } catch (caught) {
        if (!active) return;
        setData(createFallbackData(next));
        setError(caught instanceof Error ? caught.message : '目前使用離線示範資料。');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    if (!userId) return;
    setRefreshing(true);
    setError(null);
    try {
      setData(await api.bootstrap(userId));
    } catch (caught) {
      setData((current) => current ?? createFallbackData(userId));
      setError(caught instanceof Error ? caught.message : '目前使用離線示範資料。');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId]);

  const recordEvent: ContextValue['recordEvent'] = async (input) => {
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      await api.addEvent({ userId, ...input });
      await refresh();
      setNotice('已記下來，今天的進度更新了。');
    } catch {
      const event: WellnessEvent = {
        id: `local_${Date.now()}`,
        userId,
        category: input.category,
        value: input.value,
        metadata: input.metadata ?? {},
        source: input.source ?? 'manual',
        occurredAt: input.occurredAt ?? new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      setData((current) => {
        const fallback = current ?? createFallbackData(userId);
        return addLocalEvent(fallback, event);
      });
      setNotice('網路未連線，這筆先保留在目前畫面；恢復連線後請再確認同步。');
    } finally {
      setBusy(false);
    }
  };

  const analyzePhoto = async (imageDataUrl: string, capacityMl: number) => {
    if (!userId) throw new Error('使用者尚未準備完成');
    setBusy(true);
    try {
      return (await api.analyzeImage({ userId, imageDataUrl, containerCapacityMl: capacityMl })).analysis;
    } catch {
      return {
        kind: 'unknown' as const,
        containerType: 'unknown' as const,
        fillRatio: 0.5,
        confidence: 0,
        estimatedAmountMl: Math.round(capacityMl * 0.5),
        needsRetake: true,
        note: '目前無法連線到量界智算，請手動確認比例。',
        provider: 'manual-fallback' as const,
      };
    } finally {
      setBusy(false);
    }
  };

  const respond: ContextValue['respond'] = async (response) => {
    if (!userId || !data) return;
    setBusy(true);
    let synced = true;
    try {
      await api.respond({
        userId,
        recommendationId: data.recommendation.id,
        response,
        remindAfterMinutes: response === 'remind-later' ? 10 : undefined,
      });
      await refresh();
    } catch {
      synced = false;
    }

    setData((current) =>
      current
        ? { ...current, recommendation: { ...current.recommendation, status: response } }
        : current,
    );
    const syncNote = synced ? '' : ' 這次回應目前只保留在畫面上。';

    if (response === 'remind-later') {
      let scheduled = false;
      try {
        scheduled = await scheduleLocalReminder(
          data.recommendation.title,
          data.recommendation.body,
          10,
          {
            quietStart: data.profile.quietStart,
            quietEnd: data.profile.quietEnd,
            classDays: data.profile.classDays,
            classStart: data.profile.classStart,
            classEnd: data.profile.classEnd,
          },
        );
      } catch {
        scheduled = false;
      }
      setNotice(
        `${scheduled ? '好，10 分鐘後提醒你。' : '已記下稍後處理；瀏覽器或通知權限未開啟。'}${syncNote}`,
      );
    } else if (response === 'reduce-goal') {
      setNotice(`今天改成：${data.recommendation.reducedLabel}。降低難度也算前進。${syncNote}`);
    } else {
      setNotice(`完成了。這次行動會幫助 StepWell 找到更適合你的時機。${syncNote}`);
    }
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    }
    setBusy(false);
  };

  const saveProfile: ContextValue['saveProfile'] = async (changes) => {
    if (!userId || !data) return;
    setBusy(true);
    try {
      const result = await api.updateProfile({ userId, ...changes });
      setData((current) => current ? { ...current, profile: result.profile } : current);
      await refresh();
      setNotice('偏好已儲存。');
    } catch {
      setData((current) => current ? { ...current, profile: { ...current.profile, ...changes } } : current);
      setNotice('目前離線，偏好只更新在這個畫面。');
    } finally {
      setBusy(false);
    }
  };

  const resetDemo = async () => {
    if (!userId) return;
    setBusy(true);
    try {
      setData(await api.resetDemo(userId));
      setNotice('示範資料已重建。');
    } catch {
      setData(createFallbackData(userId));
      setNotice('已切換為本機示範資料。');
    } finally {
      setBusy(false);
    }
  };

  const deleteMyData = async () => {
    if (!userId) return;
    setBusy(true);
    let remoteDeleted = true;
    try {
      await api.deleteUser(userId);
    } catch {
      remoteDeleted = false;
      await enqueuePendingDelete(userId);
    }
    const next = newUserId();
    await AsyncStorage.setItem(USER_KEY, next);
    setUserId(next);
    try {
      setData(await api.bootstrap(next));
    } catch {
      setData(createFallbackData(next));
    }
    setNotice(
      remoteDeleted
        ? '這個裝置與伺服器上的資料都已刪除。'
        : '本機識別已重設；伺服器刪除已排入下次連線重試。',
    );
    setBusy(false);
  };

  const value: ContextValue = {
    data,
    loading,
    refreshing,
    busy,
    error,
    notice,
    refresh,
    recordEvent,
    analyzePhoto,
    respond,
    saveProfile,
    resetDemo,
    deleteMyData,
    clearNotice: () => setNotice(null),
  };

  return <StepWellContext.Provider value={value}>{children}</StepWellContext.Provider>;
}

export function useStepWell() {
  const value = useContext(StepWellContext);
  if (!value) throw new Error('useStepWell must be used inside StepWellProvider');
  return value;
}
