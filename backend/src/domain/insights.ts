import type { DailyInsight, Insights, WellnessEvent } from "./types";

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return Math.round((values.reduce((total, value) => total + value, 0) / values.length) * 10) / 10;
}

export function buildInsights(events: WellnessEvent[], now = new Date()): Insights {
  const dates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now);
    date.setUTCDate(now.getUTCDate() - (6 - index));
    return date.toISOString().slice(0, 10);
  });

  const daily: DailyInsight[] = dates.map((date) => {
    const items = events.filter((event) => event.occurredAt.startsWith(date));
    const water = items.filter((event) => event.category === "water");
    const sleep = items.find((event) => event.category === "sleep");
    const mood = items.find((event) => event.category === "mood");
    const sedentary = items.filter(
      (event) => event.category === "activity" && event.metadata.kind === "sedentary",
    );

    return {
      date,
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

  return {
    daily,
    waterAverageMl: Math.round(average(waterValues) ?? 0),
    sleepAverageMinutes: average(sleepValues),
    moodAverage: average(moodValues),
    sedentaryAverageMinutes: Math.round(average(sedentaryValues) ?? 0),
    sweetDrinkCount,
    positiveMessage:
      latestWater >= previousWater && latestWater > 0
        ? `今天目前比昨天多記錄 ${latestWater - previousWater} ml，正在穩定累積。`
        : "願意記下現在的狀態，就是下一個小改變的開始。",
    correlation:
      dataDays >= 4
        ? "這週有記錄短休息的日子，心情分數通常也較完整；這是生活紀錄中的關聯，不代表因果。"
        : "再累積幾天資料後，StepWell 才會顯示跨習慣關聯，避免用太少資料下結論。",
    dataDays,
  };
}
