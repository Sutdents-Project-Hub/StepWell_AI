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
    const insights = buildInsights(events, new Date("2026-07-16T12:00:00.000Z"));
    expect(insights.correlation).toContain("4 天配對紀錄");
    expect(insights.correlation).toContain("久坐較少日的平均心情為 4.5 分");
    expect(insights.correlation).toContain("不代表因果");
  });

  it("does not manufacture a relationship from fewer than four paired days", () => {
    const insights = buildInsights(
      [event(16, "mood", 4), event(16, "activity", 120, { kind: "sedentary" })],
      new Date("2026-07-16T12:00:00.000Z"),
    );
    expect(insights.correlation).toContain("至少需要 4 天");
  });
});
