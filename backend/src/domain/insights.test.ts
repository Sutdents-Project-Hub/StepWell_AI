import { describe, expect, it } from "vitest";
import { buildInsights } from "./insights";
import type { WellnessEvent } from "./types";

const userId = "student_test_123456";

function event(
  day: number,
  category: WellnessEvent["category"],
  value: number,
  metadata: Record<string, unknown> = {},
): WellnessEvent {
  const timestamp = `2026-07-${String(day).padStart(2, "0")}T08:00:00.000Z`;
  return {
    id: `${category}-${day}`,
    userId,
    category,
    value,
    metadata,
    source: "manual",
    occurredAt: timestamp,
    createdAt: timestamp,
  };
}

describe("buildInsights", () => {
  it("computes a paired descriptive comparison from actual mood and sedentary records", () => {
    const events = [13, 14, 15, 16].flatMap((day, index) => [
      event(day, "mood", 5 - index),
      event(day, "activity", 60 + index * 60, { kind: "sedentary" }),
    ]);
    const insights = buildInsights(events, 2000, new Date("2026-07-16T12:00:00.000Z"));
    expect(insights.correlation).toContain("4 天配對紀錄");
    expect(insights.correlation).toContain("久坐較少日的平均心情為 4.5 分");
    expect(insights.correlation).toContain("不代表因果");
  });

  it("does not manufacture a relationship from fewer than four paired days", () => {
    const insights = buildInsights(
      [event(16, "mood", 4), event(16, "activity", 120, { kind: "sedentary" })],
      2000,
      new Date("2026-07-16T12:00:00.000Z"),
    );
    expect(insights.correlation).toContain("至少需要 4 天");
  });

  it("reports water-goal consistency without treating missing records as completed days", () => {
    const insights = buildInsights(
      [
        event(13, "water", 2000),
        event(14, "water", 2200),
        event(15, "water", 1600),
        event(16, "water", 2100),
      ],
      2000,
      new Date("2026-07-16T12:00:00.000Z"),
    );

    expect(insights.todayWaterMl).toBe(2100);
    expect(insights.waterGoalDays).toBe(3);
    expect(insights.currentWaterStreak).toBe(1);
    expect(insights.bestWaterStreak).toBe(2);
  });

  it("uses the date-specific reduced target without changing other days", () => {
    const insights = buildInsights(
      [event(15, "water", 1600), event(16, "water", 1500)],
      2000,
      new Date("2026-07-16T12:00:00.000Z"),
      { "2026-07-16": 1500 },
    );

    expect(insights.goalWasReduced).toBe(true);
    expect(insights.todayWaterGoalMl).toBe(1500);
    expect(insights.waterGoalDays).toBe(1);
  });

  it("keeps a prior day's reduced target in the seven-day streak", () => {
    const insights = buildInsights(
      [event(15, "water", 1500), event(16, "water", 2000)],
      2000,
      new Date("2026-07-16T12:00:00.000Z"),
      { "2026-07-15": 1500 },
    );

    expect(insights.goalWasReduced).toBe(false);
    expect(insights.daily[5]?.waterGoalMl).toBe(1500);
    expect(insights.waterGoalDays).toBe(2);
    expect(insights.currentWaterStreak).toBe(2);
  });

  it("groups events by the product's Asia/Taipei day instead of the UTC date", () => {
    const lateEveningUtc: WellnessEvent = {
      ...event(15, "water", 300),
      occurredAt: "2026-07-15T16:30:00.000Z",
      createdAt: "2026-07-15T16:30:00.000Z",
    };
    const insights = buildInsights([lateEveningUtc], 2000, new Date("2026-07-16T12:00:00.000Z"));
    expect(insights.todayWaterMl).toBe(300);
  });
});
