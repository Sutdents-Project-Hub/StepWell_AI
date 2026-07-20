import type { BootstrapData, DailyInsight, WellnessEvent } from './types';

export function createFallbackData(userId: string): BootstrapData {
  const now = new Date();
  const daily: DailyInsight[] = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now);
    date.setDate(now.getDate() - (6 - index));
    return {
      date: date.toISOString().slice(0, 10),
      waterGoalMl: 2000,
      waterMl: 950 + index * 105,
      sleepMinutes: 385 + (index % 3) * 25,
      moodScore: 3 + (index % 3) * 0.5,
      sedentaryMinutes: 175 - index * 8,
    };
  });
  const events: WellnessEvent[] = daily
    .slice(-3)
    .flatMap((item, index) => [
      {
        id: `offline-water-${index}`,
        userId,
        category: 'water' as const,
        value: item.waterMl,
        metadata: {},
        source: 'demo-seed' as const,
        occurredAt: `${item.date}T07:30:00.000Z`,
        createdAt: `${item.date}T07:30:00.000Z`,
      },
      {
        id: `offline-sleep-${index}`,
        userId,
        category: 'sleep' as const,
        value: item.sleepMinutes ?? 420,
        metadata: {},
        source: 'demo-seed' as const,
        occurredAt: `${item.date}T00:30:00.000Z`,
        createdAt: `${item.date}T00:30:00.000Z`,
      },
    ])
    .reverse();

  return {
    profile: {
      userId,
      displayName: '同學',
      waterGoalMl: 2000,
      bottleCapacityMl: 600,
      quietStart: '08:00',
      quietEnd: '16:00',
      classDays: [1, 2, 3, 4, 5],
      classStart: '08:00',
      classEnd: '16:00',
      focusMode: 'standard',
      tone: 'gentle',
      demoSeeded: true,
    },
    events,
    insights: {
      daily,
      todayWaterMl: daily.at(-1)?.waterMl ?? 0,
      todayWaterGoalMl: 2000,
      goalWasReduced: false,
      waterGoalDays: 0,
      currentWaterStreak: 0,
      bestWaterStreak: 0,
      waterAverageMl: 1265,
      sleepAverageMinutes: 410,
      moodAverage: 3.5,
      sedentaryAverageMinutes: 150,
      sweetDrinkCount: 3,
      positiveMessage: '你這週有持續留下紀錄，這份規律本身就是進步。',
      correlation: '示範資料顯示：有短休息的日子，心情紀錄也較完整；這不是因果或醫療判斷。',
      dataDays: 7,
      coverage: { waterDays: 7, drinkDays: 0, sleepDays: 7, moodDays: 7, sedentaryDays: 7 },
    },
    recommendation: {
      id: `offline_rec_${userId}`,
      userId,
      actionId: 'walk-three-minutes',
      title: '讀完這段，走 3 分鐘',
      body: '不用換衣服或離開教室，站起來走一小圈就完成。',
      reason: '示範資料中，最近有紀錄的日子平均久坐約 150 分鐘。',
      durationMinutes: 3,
      reducedLabel: '站起來伸展 60 秒',
      provider: 'rule',
      createdAt: now.toISOString(),
    },
    rewards: {
      totalPoints: 40,
      todayPoints: 15,
      level: 1,
      pointsToNextLevel: 10,
      weeklyGoalDays: 2,
      badges: [
        { id: 'first-water', label: '第一滴水', earned: true },
        { id: 'micro-action', label: '微行動者', earned: true },
        { id: 'steady-week', label: '穩定節奏', earned: false },
      ],
    },
    meta: {
      aiConfigured: false,
      demoMode: true,
      demoSeeded: true,
      generatedAt: now.toISOString(),
      offline: true,
    },
  };
}
