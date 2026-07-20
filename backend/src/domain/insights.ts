import type { DailyInsight, Insights, WellnessEvent } from "./types";
import { zonedDateKey } from "./date-key";

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return Math.round((values.reduce((total, value) => total + value, 0) / values.length) * 10) / 10;
}

function waterStreaks(daily: DailyInsight[]) {
  let currentWaterStreak = 0;
  let bestWaterStreak = 0;
  let runningStreak = 0;

  for (const item of daily) {
    if (item.waterMl >= item.waterGoalMl) {
      runningStreak += 1;
      bestWaterStreak = Math.max(bestWaterStreak, runningStreak);
    } else {
      runningStreak = 0;
    }
  }

  for (const item of [...daily].reverse()) {
    if (item.waterMl < item.waterGoalMl) break;
    currentWaterStreak += 1;
  }

  return {
    waterGoalDays: daily.filter((item) => item.waterMl >= item.waterGoalMl).length,
    currentWaterStreak,
    bestWaterStreak,
  };
}

export function buildInsights(
  events: WellnessEvent[],
  waterGoalMl: number,
  now = new Date(),
  dailyGoalAdjustments: Record<string, number> = {},
): Insights {
  const dates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now);
    date.setUTCDate(now.getUTCDate() - (6 - index));
    return zonedDateKey(date);
  });

  const daily: DailyInsight[] = dates.map((date) => {
    const items = events.filter((event) => zonedDateKey(event.occurredAt) === date);
    const water = items.filter((event) => event.category === "water");
    const sleep = items.find((event) => event.category === "sleep");
    const mood = items.find((event) => event.category === "mood");
    const sedentary = items.filter(
      (event) => event.category === "activity" && event.metadata.kind === "sedentary",
    );

    return {
      date,
      waterGoalMl: dailyGoalAdjustments[date] ?? waterGoalMl,
      waterMl: Math.round(water.reduce((total, event) => total + event.value, 0)),
      sleepMinutes: sleep ? Math.round(sleep.value) : null,
      moodScore: mood ? Math.round(mood.value * 10) / 10 : null,
      sedentaryMinutes: Math.round(
        sedentary.reduce((total, event) => total + event.value, 0),
      ),
    };
  });

  const waterValues = daily.filter((item) => item.waterMl > 0).map((item) => item.waterMl);
  const sleepValues = daily
    .filter((item) => item.sleepMinutes !== null)
    .map((item) => item.sleepMinutes as number);
  const moodValues = daily
    .filter((item) => item.moodScore !== null)
    .map((item) => item.moodScore as number);
  const sedentaryValues = daily
    .filter((item) => item.sedentaryMinutes > 0)
    .map((item) => item.sedentaryMinutes);
  const sweetDrinkCount = events.filter(
    (event) => event.category === "drink" && event.metadata.sweetness !== "unsweetened",
  ).length;

  const dataDays = daily.filter(
    (item) =>
      item.waterMl > 0 ||
      item.sleepMinutes !== null ||
      item.moodScore !== null ||
      item.sedentaryMinutes > 0,
  ).length;
  const latestWater = daily.at(-1)?.waterMl ?? 0;
  const previousWater = daily.at(-2)?.waterMl ?? 0;
  const todayWaterGoalMl = daily.at(-1)?.waterGoalMl ?? waterGoalMl;
  const streaks = waterStreaks(daily);
  const daySetFor = (category: WellnessEvent["category"], predicate?: (event: WellnessEvent) => boolean) =>
    new Set(
      events
        .filter((event) => event.category === category && (!predicate || predicate(event)))
        .map((event) => zonedDateKey(event.occurredAt))
        .filter((date) => dates.includes(date)),
    ).size;
  const pairedMoodAndSedentary = daily
    .filter((item) => item.moodScore !== null && item.sedentaryMinutes > 0)
    .sort((left, right) => left.sedentaryMinutes - right.sedentaryMinutes);
  let correlation =
    "至少需要 4 天同時包含心情與久坐紀錄，StepWell 才會比較兩者，避免用太少資料下結論。";

  if (pairedMoodAndSedentary.length >= 4) {
    const midpoint = Math.floor(pairedMoodAndSedentary.length / 2);
    const lowerSedentary = pairedMoodAndSedentary.slice(0, midpoint);
    const higherSedentary = pairedMoodAndSedentary.slice(midpoint);
    const lowerMood = average(lowerSedentary.map((item) => item.moodScore as number)) ?? 0;
    const higherMood = average(higherSedentary.map((item) => item.moodScore as number)) ?? 0;
    const difference = Math.abs(lowerMood - higherMood);
    correlation =
      difference < 0.2
        ? `在 ${pairedMoodAndSedentary.length} 天配對紀錄中，久坐較少與較多日的平均心情接近（${lowerMood}／${higherMood} 分）。這是描述性比較，不代表因果。`
        : `在 ${pairedMoodAndSedentary.length} 天配對紀錄中，久坐較少日的平均心情為 ${lowerMood} 分，較多日為 ${higherMood} 分。這是描述性比較，不代表因果。`;
  }

  return {
    daily,
    todayWaterMl: latestWater,
    todayWaterGoalMl,
    goalWasReduced: todayWaterGoalMl < waterGoalMl,
    ...streaks,
    waterAverageMl: Math.round(average(waterValues) ?? 0),
    sleepAverageMinutes: average(sleepValues),
    moodAverage: average(moodValues),
    sedentaryAverageMinutes: Math.round(average(sedentaryValues) ?? 0),
    sweetDrinkCount,
    positiveMessage:
      latestWater >= previousWater && latestWater > 0
        ? `今天目前比昨天多記錄 ${latestWater - previousWater} ml，正在穩定累積。`
        : "願意記下現在的狀態，就是下一個小改變的開始。",
    correlation,
    dataDays,
    coverage: {
      waterDays: daySetFor("water"),
      drinkDays: daySetFor("drink"),
      sleepDays: daySetFor("sleep"),
      moodDays: daySetFor("mood"),
      sedentaryDays: daySetFor("activity", (event) => event.metadata.kind === "sedentary"),
    },
  };
}
