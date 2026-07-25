import * as Haptics from 'expo-haptics';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { api, isUnauthorized, setNativeSessionToken, type Account } from '@/lib/api';
import { scheduleLocalReminder } from '@/lib/notifications';
import { clearSessionToken, readSessionToken, saveSessionToken } from '@/lib/session-storage';
import type { BootstrapData, Category, ImageAnalysis, Profile } from '@/lib/types';

type ContextValue = {
  account: Account | null;
  data: BootstrapData | null;
  loading: boolean;
  refreshing: boolean;
  busy: boolean;
  error: string | null;
  notice: string | null;
  authMessage: string | null;
  refresh: () => Promise<void>;
  register: (input: { email: string; password: string }) => Promise<void>;
  login: (input: { email: string; password: string }) => Promise<void>;
  signOut: () => Promise<void>;
  clearAuthMessage: () => void;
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

function messageFor(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function StepWellProvider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [data, setData] = useState<BootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  const clearLocalSession = useCallback(async () => {
    setNativeSessionToken(null);
    await clearSessionToken();
    setAccount(null);
    setData(null);
    setError(null);
    setNotice(null);
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const token = await readSessionToken();
        setNativeSessionToken(token);
        if (Platform.OS !== 'web' && !token) return;
        const session = await api.me();
        const initial = await api.bootstrap();
        if (!active) return;
        setAccount(session.account);
        setData(initial);
      } catch {
        setNativeSessionToken(null);
        await clearSessionToken();
        if (active) {
          setAccount(null);
          setData(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    if (!account) return;
    setRefreshing(true);
    setError(null);
    try {
      setData(await api.bootstrap());
    } catch (caught) {
      if (isUnauthorized(caught)) {
        await clearLocalSession();
        setAuthMessage('登入已過期，請重新登入。');
      } else {
        setError(messageFor(caught, '目前無法讀取你的雲端資料。'));
      }
    } finally {
      setRefreshing(false);
    }
  }, [account, clearLocalSession]);

  const completeAuthentication = async (action: (input: { email: string; password: string }) => ReturnType<typeof api.login>, input: { email: string; password: string }) => {
    setBusy(true);
    setAuthMessage(null);
    try {
      const session = await action(input);
      if (Platform.OS !== 'web') {
        if (!session.token) throw new Error('登入服務未提供安全憑證，請稍後再試。');
        setNativeSessionToken(session.token);
        await saveSessionToken(session.token);
      }
      setAccount(session.account);
      setData(await api.bootstrap());
      setNotice('已安全同步到你的帳號。');
    } catch (caught) {
      setAuthMessage(messageFor(caught, '目前無法完成登入，請稍後再試。'));
      await clearLocalSession();
    } finally {
      setBusy(false);
    }
  };

  const register: ContextValue['register'] = (input) => completeAuthentication(api.register, input);
  const login: ContextValue['login'] = (input) => completeAuthentication(api.login, input);

  const signOut = async () => {
    setBusy(true);
    try {
      await api.logout();
    } catch {
      // Clearing the local credential is still the safe choice when a network call fails.
    } finally {
      await clearLocalSession();
      setAuthMessage('你已登出。');
      setBusy(false);
    }
  };

  const recordEvent: ContextValue['recordEvent'] = async (input) => {
    setBusy(true);
    setError(null);
    try {
      await api.addEvent(input);
      await refresh();
      setNotice('已記下來，今天的進度更新了。');
    } catch (caught) {
      setError(isUnauthorized(caught) ? '登入已過期，請重新登入。' : '這筆紀錄尚未儲存，請恢復連線後重新送出。');
      if (isUnauthorized(caught)) await clearLocalSession();
    } finally {
      setBusy(false);
    }
  };

  const analyzePhoto = async (imageDataUrl: string, capacityMl: number) => {
    setBusy(true);
    try {
      return (await api.analyzeImage({ imageDataUrl, containerCapacityMl: capacityMl })).analysis;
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
    if (!data) return;
    setBusy(true);
    try {
      await api.respond({
        recommendationId: data.recommendation.id,
        response,
        remindAfterMinutes: response === 'remind-later' ? 10 : undefined,
      });
      await refresh();
      if (response === 'remind-later') {
        const scheduled = await scheduleLocalReminder(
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
        ).catch(() => false);
        setNotice(scheduled ? '好，10 分鐘後提醒你。' : '已儲存稍後處理；瀏覽器或通知權限未開啟。');
      } else if (response === 'reduce-goal') {
        setNotice(`今天改成：${data.recommendation.reducedLabel}。降低難度也算前進。`);
      } else {
        setNotice('完成了。這次行動會幫助 StepWell 找到更適合你的時機。');
      }
      if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    } catch (caught) {
      setError(isUnauthorized(caught) ? '登入已過期，請重新登入。' : '這次回應尚未儲存，請重新嘗試。');
      if (isUnauthorized(caught)) await clearLocalSession();
    } finally {
      setBusy(false);
    }
  };

  const saveProfile: ContextValue['saveProfile'] = async (changes) => {
    if (!data) return;
    setBusy(true);
    try {
      const result = await api.updateProfile(changes);
      setData((current) => current ? { ...current, profile: result.profile } : current);
      await refresh();
      setNotice('偏好已儲存到你的帳號。');
    } catch (caught) {
      setError(isUnauthorized(caught) ? '登入已過期，請重新登入。' : '偏好尚未儲存，請重新嘗試。');
      if (isUnauthorized(caught)) await clearLocalSession();
    } finally {
      setBusy(false);
    }
  };

  const resetDemo = async () => {
    setBusy(true);
    try {
      setData(await api.resetDemo());
      setNotice('示範資料已重建到這個帳號。');
    } catch (caught) {
      setError(messageFor(caught, '示範資料尚未重建，請重新嘗試。'));
    } finally {
      setBusy(false);
    }
  };

  const deleteMyData = async () => {
    setBusy(true);
    try {
      await api.deleteAccount();
      await clearLocalSession();
      setAuthMessage('帳號與所有雲端資料已刪除。');
    } catch (caught) {
      setError(messageFor(caught, '目前無法刪除帳號，請恢復連線後重試。'));
    } finally {
      setBusy(false);
    }
  };

  const value: ContextValue = {
    account,
    data,
    loading,
    refreshing,
    busy,
    error,
    notice,
    authMessage,
    refresh,
    register,
    login,
    signOut,
    clearAuthMessage: () => setAuthMessage(null),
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
