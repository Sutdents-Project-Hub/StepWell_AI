import { describe, expect, it } from "vitest";
import { buildRewards } from "./rewards";
import type { Insights, WellnessEvent } from "./types";

const userId = "student_reward_123";
const insights: Insights = {
  daily: Array.from({ length: 7 }, (_, index) => ({
    date: `2026-07-${String(index + 10).padStart(2, "0")}`,
    waterGoalMl: 2000,
    waterMl: index === 6 ? 2100 : 0,
    sleepMinutes: null,
    moodScore: null,
    sedentaryMinutes: 0,
  })),
  todayWaterMl: 2100,
  todayWaterGoalMl: 2000,
  goalWasReduced: false,
  waterGoalDays: 1,
  currentWaterStreak: 1,
  bestWaterStreak: 1,
  waterAverageMl: 2100,
  sleepAverageMinutes: null,
  moodAverage: null,
  sedentaryAverageMinutes: 0,
  sweetDrinkCount: 0,
  positiveMessage: "做得好",
  correlation: "資料不足",
  dataDays: 1,
  coverage: { waterDays: 1, drinkDays: 0, sleepDays: 0, moodDays: 0, sedentaryDays: 0 },
};

function water(id: string, minute: number): WellnessEvent {
  const time = `2026-07-16T08:${String(minute).padStart(2, "0")}:00.000Z`;
  return { id, userId, category: "water", value: 300, metadata: {}, source: "manual", occurredAt: time, createdAt: time };
}

describe("buildRewards", () => {
  it("awards spaced water logs, a completed action, and a daily goal without exceeding the water cap", () => {
    const rewards = buildRewards(
      [water("water-1", 0), water("water-2", 10), water("water-3", 31)],
      [{ recommendationId: "rec-1", actionId: "walk-three-minutes", response: "done-now", createdAt: "2026-07-16T09:00:00.000Z" }],
      insights,
      new Date("2026-07-16T12:00:00.000Z"),
    );
    expect(rewards.todayPoints).toBe(25);
    expect(rewards.badges.find((badge) => badge.id === "micro-action")?.earned).toBe(true);
  });
});
