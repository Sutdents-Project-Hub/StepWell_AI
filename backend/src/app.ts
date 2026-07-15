import Fastify from "fastify";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import { ZodError } from "zod";
import { config } from "./config";
import { buildInsights } from "./domain/insights";
import { chooseRecommendation } from "./domain/recommendation";
import {
  eventInputSchema,
  imageAnalysisInputSchema,
  profileInputSchema,
  recommendationResponseSchema,
  userIdSchema,
} from "./domain/schemas";
import { analyzeImage, polishRecommendation } from "./infrastructure/ai";
import { pool } from "./infrastructure/database";
import {
  deleteUser,
  ensureProfile,
  getProfile,
  insertEvent,
  listRecentEvents,
  resetDemoData,
  saveRecommendation,
  saveRecommendationResponse,
  seedDemoEvents,
  updateProfile,
} from "./infrastructure/repository";

export function sanitizeLogUrl(url: string) {
  const pathname = url.split("?", 1)[0];
  return pathname.replace(/^\/api\/users\/[^/]+$/, "/api/users/:userId");
}

async function bootstrapData(userId: string) {
  await ensureProfile(userId);
  if (config.SEED_DEMO_DATA) await seedDemoEvents(userId);
  const profile = await getProfile(userId);
  const events = await listRecentEvents(userId);
  const insights = buildInsights(events);
  const recommendation = await polishRecommendation(
    chooseRecommendation(userId, profile, insights),
    profile,
    insights,
  );
  await saveRecommendation(recommendation);

  return {
    profile,
    events: events.slice(-12).reverse(),
    insights,
    recommendation,
    meta: {
      aiConfigured: Boolean(config.AI_API_KEY && config.AI_MODEL),
      demoSeeded: profile.demoSeeded,
      generatedAt: new Date().toISOString(),
    },
  };
}

export async function buildApp() {
  const app = Fastify({
    logger: {
      level: config.NODE_ENV === "production" ? "info" : "debug",
      serializers: {
        req(request) {
          return {
            method: request.method,
            url: sanitizeLogUrl(request.url),
          };
        },
      },
      redact: [
        "req.headers.authorization",
        "req.body.imageDataUrl",
        "req.body.AI_API_KEY",
        "res.headers.set-cookie",
      ],
    },
    bodyLimit: 4_500_000,
    trustProxy: true,
  });

  await app.register(cors, {
    origin: config.CORS_ORIGIN === "*" ? "*" : config.CORS_ORIGIN.split(",").map((v) => v.trim()),
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  });
  await app.register(rateLimit, { max: 120, timeWindow: "1 minute" });

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: {
          code: "invalid_request",
          message: "輸入內容不完整或格式不正確。",
          fields: error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
        },
      });
    }
    app.log.error({ error }, "request failed");
    return reply.status(500).send({
      error: { code: "internal_error", message: "服務暫時無法完成操作，請稍後再試。" },
    });
  });

  app.get("/api/health", async (_request, reply) => {
    await pool.query("SELECT 1");
    return reply.header("cache-control", "no-store").send({
      service: "stepwell-api",
      status: "ok",
      database: "connected",
      ai: config.AI_API_KEY && config.AI_MODEL ? "configured" : "fallback",
    });
  });

  app.get("/api/bootstrap", async (request) => {
    const query = request.query as { userId?: string };
    const userId = userIdSchema.parse(query.userId);
    return bootstrapData(userId);
  });

  app.post("/api/events", async (request, reply) => {
    const input = eventInputSchema.parse(request.body);
    const event = await insertEvent(input);
    return reply.status(201).send({ event });
  });

  app.patch("/api/profile", async (request) => {
    const input = profileInputSchema.parse(request.body);
    return { profile: await updateProfile(input) };
  });

  app.post(
    "/api/analyze-image",
    { config: { rateLimit: { max: config.AI_MAX_REQUESTS_PER_MINUTE, timeWindow: "1 minute" } } },
    async (request) => {
      const input = imageAnalysisInputSchema.parse(request.body);
      const analysis = await analyzeImage(input.imageDataUrl, input.containerCapacityMl);
      return { analysis };
    },
  );

  app.post("/api/recommendations/respond", async (request) => {
    const input = recommendationResponseSchema.parse(request.body);
    const schedule = await saveRecommendationResponse(input);
    return { ok: true, ...schedule };
  });

  app.post("/api/demo/reset", async (request) => {
    const body = request.body as { userId?: string };
    const userId = userIdSchema.parse(body.userId);
    await resetDemoData(userId);
    return bootstrapData(userId);
  });

  app.delete("/api/users/:userId", async (request, reply) => {
    const params = request.params as { userId?: string };
    const userId = userIdSchema.parse(params.userId);
    await deleteUser(userId);
    return reply.status(204).send();
  });

  return app;
}
