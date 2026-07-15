import { z } from "zod";
import { eventCategories } from "./types";

export const userIdSchema = z
  .string()
  .min(8)
  .max(80)
  .regex(/^[a-zA-Z0-9_-]+$/, "userId 格式不正確");

export const eventInputSchema = z.object({
  userId: userIdSchema,
  category: z.enum(eventCategories),
  value: z.number().finite().positive().max(10000),
  metadata: z.record(z.string(), z.unknown()).default({}),
  source: z.enum(["manual", "image-confirmed", "demo-seed"]).default("manual"),
  occurredAt: z.string().datetime().optional(),
});

export const profileInputSchema = z.object({
  userId: userIdSchema,
  displayName: z.string().trim().min(1).max(30).optional(),
  waterGoalMl: z.number().int().min(500).max(5000).optional(),
  bottleCapacityMl: z.number().int().min(100).max(3000).optional(),
  quietStart: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  quietEnd: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  tone: z.enum(["gentle", "energetic", "concise"]).optional(),
});

export const imageAnalysisInputSchema = z.object({
  userId: userIdSchema,
  imageDataUrl: z
    .string()
    .max(4_000_000)
    .regex(/^data:image\/(jpeg|jpg|png|webp);base64,/i, "只接受 JPEG、PNG 或 WebP 圖片"),
  containerCapacityMl: z.number().int().min(100).max(3000),
});

export const recommendationResponseSchema = z.object({
  userId: userIdSchema,
  recommendationId: z.string().min(8).max(160),
  response: z.enum(["done-now", "remind-later", "reduce-goal", "dismissed"]),
  remindAfterMinutes: z.number().int().min(5).max(240).optional(),
});
