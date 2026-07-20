export type Category = 'water' | 'drink' | 'sleep' | 'mood' | 'activity';

export type Profile = {
  userId: string;
  displayName: string;
  waterGoalMl: number;
  bottleCapacityMl: number;
  quietStart: string;
  quietEnd: string;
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
  waterMl: number;
  sleepMinutes: number | null;
  moodScore: number | null;
  sedentaryMinutes: number;
};

export type Insights = {
  daily: DailyInsight[];
  waterAverageMl: number;
  sleepAverageMinutes: number | null;
  moodAverage: number | null;
  sedentaryAverageMinutes: number;
  sweetDrinkCount: number;
  positiveMessage: string;
  correlation: string;
  dataDays: number;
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
  recommendation: Recommendation;
  meta: {
    aiConfigured: boolean;
    demoMode: boolean;
    demoSeeded: boolean;
    generatedAt: string;
    offline?: boolean;
  };
};
