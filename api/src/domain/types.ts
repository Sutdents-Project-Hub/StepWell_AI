export const eventCategories = ["water", "drink", "sleep", "mood", "activity"] as const;
export type EventCategory = (typeof eventCategories)[number];

export type Profile = {
  userId: string;
  displayName: string;
  waterGoalMl: number;
  bottleCapacityMl: number;
  quietStart: string;
  quietEnd: string;
  tone: "gentle" | "energetic" | "concise";
  demoSeeded: boolean;
};

export type WellnessEvent = {
  id: string;
  userId: string;
  category: EventCategory;
  value: number;
  metadata: Record<string, unknown>;
  source: "manual" | "image-confirmed" | "demo-seed";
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
  provider: "rule" | "liangjie-ai";
  createdAt: string;
};

export type ImageAnalysis = {
  kind: "water" | "sweet-drink" | "unsweetened-drink" | "unknown";
  containerType: "bottle" | "cup" | "can" | "unknown";
  fillRatio: number;
  confidence: number;
  estimatedAmountMl: number;
  needsRetake: boolean;
  note: string;
  provider: "liangjie-ai" | "manual-fallback";
};
