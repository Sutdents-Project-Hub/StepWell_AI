import { z } from "zod";
import { aiConfigured, config } from "../config";
import type { ImageAnalysis, Insights, Profile, Recommendation } from "../domain/types";

type ChatMessage = {
  role: "system" | "user";
  content: unknown;
};

function chatCompletionsUrl() {
  const base = config.AI_BASE_URL.replace(/\/$/, "");
  return base.endsWith("/chat/completions") ? base : `${base}/chat/completions`;
}

export function parseJsonObject(content: string): unknown {
  const withoutFence = content.replace(/```(?:json)?/gi, "").replace(/```/g, "").trim();
  const start = withoutFence.indexOf("{");
  const end = withoutFence.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("AI response did not contain JSON");
  return JSON.parse(withoutFence.slice(start, end + 1));
}

async function requestChat(messages: ChatMessage[], model: string) {
  const response = await fetch(chatCompletionsUrl(), {
    method: "POST",
    headers: {
      authorization: `Bearer ${config.AI_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.2,
      max_tokens: 350,
      stream: false,
    }),
    signal: AbortSignal.timeout(config.AI_TIMEOUT_MS),
  });

  if (!response.ok) throw new Error(`AI provider returned ${response.status}`);
  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new Error("AI provider returned an empty completion");
  return content;
}

const polishedSchema = z.object({
  title: z.string().min(2).max(36),
  body: z.string().min(4).max(100),
});

const unsafeHealthClaim =
  /診斷|治療|治癒|病|症|癌|糖尿病|高血壓|脫水|肥胖|失眠|藥物|服藥|醫囑|醫療風險|健康風險|罹患/;

function numericClaims(text: string) {
  return text.match(/\d+(?:\.\d+)?|[零一二兩三四五六七八九十百千萬億]+(?:分鐘|小時|毫升|ml|杯|次)/gi) ?? [];
}

export function isSafePolish(
  polished: z.infer<typeof polishedSchema>,
  recommendation: Recommendation,
) {
  const output = `${polished.title} ${polished.body}`;
  if (unsafeHealthClaim.test(output)) return false;
  const allowedClaims = new Set(numericClaims(`${recommendation.title} ${recommendation.body}`));
  return numericClaims(output).every((claim) => allowedClaims.has(claim));
}

export async function polishRecommendation(
  recommendation: Recommendation,
  profile: Profile,
  insights: Insights,
): Promise<Recommendation> {
  if (!aiConfigured || !config.AI_MODEL) return recommendation;

  try {
    const content = await requestChat(
      [
        {
          role: "system",
          content:
            "你是 StepWell 的繁體中文微習慣文案助手。不得診斷、治療、恐嚇或新增數字；只能改寫已選定行動。只輸出 JSON：{\"title\":\"...\",\"body\":\"...\"}。",
        },
        {
          role: "user",
          content: JSON.stringify({
            fixedActionId: recommendation.actionId,
            fixedReason: recommendation.reason,
            originalTitle: recommendation.title,
            originalBody: recommendation.body,
            tone: profile.tone,
            facts: {
              waterAverageMl: insights.waterAverageMl,
              sleepAverageMinutes: insights.sleepAverageMinutes,
              sedentaryAverageMinutes: insights.sedentaryAverageMinutes,
              sweetDrinkCount: insights.sweetDrinkCount,
            },
          }),
        },
      ],
      config.AI_MODEL,
    );
    const polished = polishedSchema.parse(parseJsonObject(content));
    if (!isSafePolish(polished, recommendation)) return recommendation;
    return { ...recommendation, ...polished, provider: "liangjie-ai" };
  } catch {
    return recommendation;
  }
}

const imageSchema = z.object({
  kind: z.enum(["water", "sweet-drink", "unsweetened-drink", "unknown"]),
  containerType: z.enum(["bottle", "cup", "can", "unknown"]),
  fillRatio: z.number().min(0).max(1),
  confidence: z.number().min(0).max(1),
  needsRetake: z.boolean(),
  note: z.string().max(100),
});

export async function analyzeImage(
  imageDataUrl: string,
  containerCapacityMl: number,
): Promise<ImageAnalysis> {
  const visionModel = config.AI_VISION_MODEL ?? config.AI_MODEL;
  if (!aiConfigured || !visionModel) {
    return {
      kind: "unknown",
      containerType: "unknown",
      fillRatio: 0.5,
      confidence: 0,
      estimatedAmountMl: Math.round(containerCapacityMl * 0.5),
      needsRetake: true,
      note: "尚未設定量界智算圖片模型，請手動調整液面比例。",
      provider: "manual-fallback",
    };
  }

  try {
    const content = await requestChat(
      [
        {
          role: "system",
          content:
            "你是飲品照片的視覺估算器，不是測量或醫療工具。判斷主要容器、飲品類別與可見液面比例。遮擋、反光或多容器時 needsRetake=true。只輸出 JSON：{\"kind\":\"water|sweet-drink|unsweetened-drink|unknown\",\"containerType\":\"bottle|cup|can|unknown\",\"fillRatio\":0到1,\"confidence\":0到1,\"needsRetake\":true或false,\"note\":\"繁體中文短句\"}。",
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `容器由使用者設定為 ${containerCapacityMl} ml。只估計比例，不要自行宣稱精準容量或營養成分。`,
            },
            { type: "image_url", image_url: { url: imageDataUrl } },
          ],
        },
      ],
      visionModel,
    );
    const result = imageSchema.parse(parseJsonObject(content));
    return {
      ...result,
      needsRetake: result.needsRetake || result.confidence < 0.6,
      estimatedAmountMl: Math.round(containerCapacityMl * result.fillRatio),
      provider: "liangjie-ai",
    };
  } catch {
    return {
      kind: "unknown",
      containerType: "unknown",
      fillRatio: 0.5,
      confidence: 0,
      estimatedAmountMl: Math.round(containerCapacityMl * 0.5),
      needsRetake: true,
      note: "AI 暫時無法可靠辨識，請手動調整後再儲存。",
      provider: "manual-fallback",
    };
  }
}
