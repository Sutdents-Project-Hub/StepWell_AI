import type { Insights, RecommendationResponse, RewardSummary, WellnessEvent } from "./types";
import { zonedDateKey } from "./date-key";

const POINTS_PER_LEVEL = 50;
const WATER_REWARD_MIN_ML = 300;
const WATER_REWARD_INTERVAL_MS = 30 * 60_000;
const WATER_REWARD_DAILY_LIMIT = 4;
const TASK_REWARD_DAILY_LIMIT = 6;

function dayKey(timestamp: string) {
  return zonedDateKey(timestamp);
}

function byDay<T extends { createdAt?: string; occurredAt?: string }>(items: T[]) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const date = dayKey(item.occurredAt ?? item.createdAt ?? "");
    if (!groups.has(date)) groups.set(date, []);
    groups.get(date)?.push(item);
  }
  return groups;
}

export function buildRewards(
  events: WellnessEvent[],
  responses: RecommendationResponse[],
  insights: Insights,
  now = new Date(),
): RewardSummary {
  const pointsByDay = new Map<string, number>();
  const addPoints = (date: string, points: number) => {
    pointsByDay.set(date, Math.min(80, (pointsByDay.get(date) ?? 0) + points));
  };

  const eventsByDay = byDay(events);
  for (const [date, items] of eventsByDay) {
    let rewardedWaterAt = -Infinity;
    let rewardedWaterCount = 0;
    for (const event of [...items].sort((left, right) => left.occurredAt.localeCompare(right.occurredAt))) {
      if (event.category !== "water" || event.value < WATER_REWARD_MIN_ML) continue;
      const occurredAt = new Date(event.occurredAt).getTime();
      if (
        rewardedWaterCount < WATER_REWARD_DAILY_LIMIT &&
        occurredAt - rewardedWaterAt >= WATER_REWARD_INTERVAL_MS
      ) {
        addPoints(date, 5);
        rewardedWaterAt = occurredAt;
        rewardedWaterCount += 1;
      }
    }
  }

  const responsesByDay = byDay(responses);
  for (const [date, items] of responsesByDay) {
    const completed = items.filter((item) => item.response === "done-now").slice(0, TASK_REWARD_DAILY_LIMIT);
    for (const _item of completed) addPoints(date, 5);
  }

  for (const day of insights.daily) {
    if (day.waterMl >= day.waterGoalMl && day.waterMl > 0) addPoints(day.date, 10);
  }

  const totalPoints = [...pointsByDay.values()].reduce((total, points) => total + points, 0);
  const today = zonedDateKey(now);
  const weeklyGoalDays = insights.daily.filter((day) => day.waterMl >= day.waterGoalMl).length;
  const weeklyBonus = weeklyGoalDays >= 5 ? 30 : 0;
  const totalWithBonus = totalPoints + weeklyBonus;
  const level = Math.floor(totalWithBonus / POINTS_PER_LEVEL) + 1;
  const progress = totalWithBonus % POINTS_PER_LEVEL;

  return {
    totalPoints: totalWithBonus,
    todayPoints: pointsByDay.get(today) ?? 0,
    level,
    pointsToNextLevel: progress === 0 ? POINTS_PER_LEVEL : POINTS_PER_LEVEL - progress,
    weeklyGoalDays,
    badges: [
      { id: "first-water", label: "第一滴水", earned: events.some((event) => event.category === "water") },
      { id: "micro-action", label: "微行動者", earned: responses.some((item) => item.response === "done-now") },
      { id: "steady-week", label: "穩定節奏", earned: weeklyGoalDays >= 5 },
    ],
  };
}
