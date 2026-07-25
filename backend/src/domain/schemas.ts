import { z } from "zod";

const emailSchema = z.string().trim().toLowerCase().email("請輸入有效的電子信箱").max(254);
const passwordSchema = z
  .string()
  .min(10, "密碼至少需要 10 個字元")
  .max(128, "密碼最多 128 個字元")
  .refine((value) => /[a-zA-Z]/.test(value) && /\d/.test(value), "密碼須同時包含英文字母與數字");

export const authCredentialsSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

const eventBase = {
  source: z.enum(["manual", "image-confirmed"]).default("manual"),
  occurredAt: z.string().datetime().optional(),
};

const analysisMetadata = {
  containerCapacityMl: z.number().int().min(100).max(3000).optional(),
  fillRatio: z.number().min(0).max(1).optional(),
  confidence: z.number().min(0).max(1).optional(),
  analysisKind: z.enum(["water", "sweet-drink", "unsweetened-drink", "unknown"]).optional(),
  analysisProvider: z.enum(["liangjie-ai", "manual-fallback"]).optional(),
};

export const eventInputSchema = z.discriminatedUnion("category", [
  z.object({
    ...eventBase,
    category: z.literal("water"),
    value: z.number().int().min(1).max(3000),
    metadata: z.object(analysisMetadata).strict().default({}),
  }),
  z.object({
    ...eventBase,
    category: z.literal("drink"),
    value: z.number().int().min(1).max(3000),
    metadata: z
      .object({
        ...analysisMetadata,
        sweetness: z.enum(["unsweetened", "light", "half", "full"]),
      })
      .strict(),
  }),
  z.object({
    ...eventBase,
    category: z.literal("sleep"),
    value: z.number().int().min(30).max(1440),
    metadata: z.object({ quality: z.number().int().min(1).max(5).optional() }).strict().default({}),
  }),
  z.object({
    ...eventBase,
    category: z.literal("mood"),
    value: z.number().int().min(1).max(5),
    metadata: z.object({}).strict().default({}),
  }),
  z.object({
    ...eventBase,
    category: z.literal("activity"),
    value: z.number().int().min(1).max(1440),
    metadata: z.object({ kind: z.literal("sedentary") }).strict(),
  }),
]);

export const profileInputSchema = z.object({
  displayName: z.string().trim().min(1).max(30).optional(),
  waterGoalMl: z.number().int().min(500).max(5000).optional(),
  bottleCapacityMl: z.number().int().min(100).max(3000).optional(),
  quietStart: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  quietEnd: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  classDays: z.array(z.number().int().min(0).max(6)).max(7).optional(),
  classStart: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  classEnd: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  focusMode: z.enum(["standard", "exam"]).optional(),
  tone: z.enum(["gentle", "energetic", "concise"]).optional(),
});

export const imageAnalysisInputSchema = z.object({
  imageDataUrl: z
    .string()
    .max(4_000_000)
    .regex(/^data:image\/(jpeg|jpg|png|webp);base64,/i, "只接受 JPEG、PNG 或 WebP 圖片"),
  containerCapacityMl: z.number().int().min(100).max(3000),
});

export const recommendationResponseSchema = z
  .object({
    recommendationId: z.string().min(8).max(160),
    response: z.enum(["done-now", "remind-later", "reduce-goal", "dismissed"]),
    remindAfterMinutes: z.number().int().min(5).max(240).optional(),
  })
  .superRefine((value, context) => {
    if (value.response === "remind-later" && value.remindAfterMinutes === undefined) {
      context.addIssue({
        code: "custom",
        path: ["remindAfterMinutes"],
        message: "稍後提醒需要指定分鐘數",
      });
    }
  });
