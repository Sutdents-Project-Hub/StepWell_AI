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
  DATABASE_SSL: booleanValue,
  CORS_ORIGIN: z.string().default("*"),
  SEED_DEMO_DATA: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),
  AI_BASE_URL: z.string().url().default("https://liangjiewis.com/v1"),
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().optional(),
  AI_VISION_MODEL: z.string().optional(),
  AI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(20000),
  AI_MAX_REQUESTS_PER_MINUTE: z.coerce.number().int().min(1).max(120).default(12),
});

export const config = envSchema.parse(process.env);
export const aiConfigured = Boolean(config.AI_API_KEY && config.AI_MODEL);
