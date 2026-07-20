export type Category = 'water' | 'drink' | 'sleep' | 'mood' | 'activity';

export type Profile = {
  userId: string;
  displayName: string;
  waterGoalMl: number;
  bottleCapacityMl: number;
  quietStart: string;
  quietEnd: string;
  classDays: number[];
  classStart: string;
  classEnd: string;
  focusMode: 'standard' | 'exam';
  tone: 'gentle' | 'energetic' | 'concise';
  demoSeeded: boolean;
};

export type WellnessEvent = {
  id: string;
  userId: string;
  category: Category;
  value: number;
  metadata: Record<string, unknown>;
  source: 'manual' | 'image-confirmed' | 'demo-seed';
  occurredAt: string;
  createdAt: string;
};

export type DailyInsight = {
  date: string;
  waterGoalMl: number;
  waterMl: number;
  sleepMinutes: number | null;
  moodScore: number | null;
  sedentaryMinutes: number;
};

export type Insights = {
  daily: DailyInsight[];
  todayWaterMl: number;
  todayWaterGoalMl: number;
  goalWasReduced: boolean;
  waterGoalDays: number;
  currentWaterStreak: number;
  bestWaterStreak: number;
  waterAverageMl: number;
  sleepAverageMinutes: number | null;
  moodAverage: number | null;
  sedentaryAverageMinutes: number;
  sweetDrinkCount: number;
  positiveMessage: string;
  correlation: string;
  dataDays: number;
  coverage: {
    waterDays: number;
    drinkDays: number;
    sleepDays: number;
    moodDays: number;
    sedentaryDays: number;
  };
};

export type RewardSummary = {
  totalPoints: number;
  todayPoints: number;
  level: number;
  pointsToNextLevel: number;
  weeklyGoalDays: number;
  badges: { id: string; label: string; earned: boolean }[];
};

export type Recommendation = {
  id: string;
  userId: string;
  actionId: string;
  title: string;
  body: string;
  reason: string;
  durationMinutes: number;
  reducedLabel: string;
  provider: 'rule' | 'liangjie-ai';
  status?: 'pending' | 'done-now' | 'remind-later' | 'reduce-goal' | 'dismissed';
  createdAt: string;
};

export type ImageAnalysis = {
  kind: 'water' | 'sweet-drink' | 'unsweetened-drink' | 'unknown';
  containerType: 'bottle' | 'cup' | 'can' | 'unknown';
  fillRatio: number;
  confidence: number;
  estimatedAmountMl: number;
  needsRetake: boolean;
  note: string;
  provider: 'liangjie-ai' | 'manual-fallback';
};

export type BootstrapData = {
  profile: Profile;
  events: WellnessEvent[];
  insights: Insights;
  rewards: RewardSummary;
  recommendation: Recommendation;
  meta: {
    aiConfigured: boolean;
    demoMode: boolean;
    demoSeeded: boolean;
    generatedAt: string;
    offline?: boolean;
  };
};
