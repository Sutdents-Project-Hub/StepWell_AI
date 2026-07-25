import "dotenv/config";
import { z } from "zod";

const booleanValue = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1).optional(),
  DB_HOST: z.string().default("localhost"),
  DB_PORT: z.coerce.number().int().positive().default(5432),
  DB_NAME: z.string().default("stepwell"),
  DB_USER: z.string().default("stepwell"),
  DB_PASSWORD: z.string().default(""),
  APP_DB_USER: z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/).optional(),
  APP_DB_PASSWORD: z.string().min(16).optional(),
  DATABASE_SSL: booleanValue,
  CORS_ORIGIN: z.string().trim().min(1).default("*"),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
  SEED_DEMO_DATA: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  AUTH_SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(24 * 30).default(24 * 7),
  AI_BASE_URL: z.string().url().default("https://liangjiewis.com/v1"),
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().optional(),
  AI_VISION_MODEL: z.string().optional(),
  AI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(20000),
  AI_MAX_REQUESTS_PER_MINUTE: z.coerce.number().int().min(1).max(120).default(12),
}).superRefine((env, context) => {
  if (env.NODE_ENV === "production" && env.CORS_ORIGIN.trim() === "*") {
    context.addIssue({
      code: "custom",
      path: ["CORS_ORIGIN"],
      message: "production CORS_ORIGIN must list the public web origin",
    });
  }
});

export const config = envSchema.parse(process.env);
export const aiConfigured = Boolean(config.AI_API_KEY && config.AI_MODEL);
