import { createHash } from "node:crypto";
import type { Insights, Profile, Recommendation } from "./types";
import { zonedDateKey } from "./date-key";

type ActionTemplate = Omit<Recommendation, "id" | "userId" | "createdAt" | "provider">;

export function chooseRecommendation(
  userId: string,
  profile: Profile,
  insights: Insights,
  now = new Date(),
): Recommendation {
  const todayWater = insights.daily.at(-1)?.waterMl ?? 0;
  const todayWaterGoal = insights.todayWaterGoalMl;
  let action: ActionTemplate;

  if (todayWater < todayWaterGoal * 0.55) {
    action = {
      actionId: "drink-water-200",
      title: "先補一小杯水",
      body: "現在喝 200 ml 就好，不必一次追上整天目標。",
      reason: `今天已記錄 ${todayWater} ml，先用一個小步驟讓進度繼續。`,
      durationMinutes: 1,
      reducedLabel: "先喝 100 ml",
    };
  } else if (insights.sedentaryAverageMinutes >= 120) {
    action = {
      actionId: profile.focusMode === "exam" ? "exam-stretch-three-minutes" : "walk-three-minutes",
      title: profile.focusMode === "exam" ? "讀書 90 分鐘後，伸展 3 分鐘" : "讀完這段，走 3 分鐘",
      body:
        profile.focusMode === "exam"
          ? "不需要中斷讀書節奏，轉轉肩頸、站起來伸展一下就好。"
          : "不用換衣服或離開教室，站起來走一小圈就完成。",
      reason:
        profile.focusMode === "exam"
          ? `你正在使用考試週模式；最近有紀錄的日子平均久坐約 ${insights.sedentaryAverageMinutes} 分鐘。`
          : `最近有紀錄的日子平均久坐約 ${insights.sedentaryAverageMinutes} 分鐘。`,
      durationMinutes: 3,
      reducedLabel: "站起來伸展 60 秒",
    };
  } else if (insights.sweetDrinkCount >= 3) {
    action = {
      actionId: "choose-unsweetened-next",
      title: "下一杯先選無糖",
      body: "今天只換一杯，不需要把所有喜歡的飲料一次戒掉。",
      reason: `最近 7 天記錄了 ${insights.sweetDrinkCount} 次含糖飲品。`,
      durationMinutes: 1,
      reducedLabel: "先降一級甜度",
    };
  } else if ((insights.sleepAverageMinutes ?? 480) < 420) {
    action = {
      actionId: "screen-off-fifteen-minutes-earlier",
      title: "今晚提早 15 分鐘放下手機",
      body: "先把充電線放遠一點，替睡前留一小段安靜時間。",
      reason: `最近平均睡眠約 ${Math.round((insights.sleepAverageMinutes ?? 0) / 60)} 小時。`,
      durationMinutes: 15,
      reducedLabel: "先提早 5 分鐘",
    };
  } else {
    action = {
      actionId: profile.focusMode === "exam" ? "exam-breathe-one-minute" : "breathe-one-minute",
      title: profile.focusMode === "exam" ? "讀書前，深呼吸 60 秒" : "留一分鐘給自己",
      body:
        profile.focusMode === "exam"
          ? "讓肩膀放鬆，慢慢呼吸四次，再回到眼前的一小題。"
          : "肩膀放鬆，慢慢呼吸四次，完成後再繼續今天的事。",
      reason:
        profile.focusMode === "exam"
          ? "考試週不追求更高目標；先用一個不打斷專注的動作維持節奏。"
          : "你的主要紀錄目前穩定，今天用一個低負擔行動維持節奏。",
      durationMinutes: 1,
      reducedLabel: "做一次深呼吸",
    };
  }

  const date = zonedDateKey(now).replaceAll("-", "");
  const anonymousKey = createHash("sha256").update(userId).digest("hex").slice(0, 16);
  return {
    ...action,
    id: `rec_${date}_${anonymousKey}`,
    userId,
    provider: "rule",
    createdAt: now.toISOString(),
  };
}
