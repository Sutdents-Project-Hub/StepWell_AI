import { describe, expect, it } from "vitest";
import { chooseRecommendation } from "./recommendation";
import type { Insights, Profile } from "./types";

const profile: Profile = {
  userId: "student_12345678",
  displayName: "同學",
  waterGoalMl: 2000,
  bottleCapacityMl: 600,
  quietStart: "08:00",
  quietEnd: "16:00",
  tone: "gentle",
  demoSeeded: false,
};

const baseInsights: Insights = {
  daily: Array.from({ length: 7 }, (_, index) => ({
    date: `2026-07-${String(index + 9).padStart(2, "0")}`,
    waterMl: 1600,
    sleepMinutes: 450,
    moodScore: 4,
    sedentaryMinutes: 80,
  })),
  waterAverageMl: 1600,
  sleepAverageMinutes: 450,
  moodAverage: 4,
  sedentaryAverageMinutes: 80,
  sweetDrinkCount: 1,
  positiveMessage: "有進步",
  correlation: "資料中的關聯",
  dataDays: 7,
};

describe("chooseRecommendation", () => {
  it("prioritizes a small hydration action when today's water is low", () => {
    const insights = structuredClone(baseInsights);
    insights.daily[6].waterMl = 500;
    expect(chooseRecommendation(profile.userId, profile, insights).actionId).toBe(
      "drink-water-200",
    );
  });

  it("selects a movement break after hydration is adequate", () => {
    const insights = { ...baseInsights, sedentaryAverageMinutes: 150 };
    expect(chooseRecommendation(profile.userId, profile, insights).actionId).toBe(
      "walk-three-minutes",
    );
  });

  it("never returns a diagnosis", () => {
    const result = chooseRecommendation(profile.userId, profile, baseInsights);
    expect(`${result.title}${result.body}${result.reason}`).not.toMatch(/診斷|糖尿病|疾病風險/);
  });
});
