import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import { ZodError } from "zod";
import { config } from "./config";
import { buildInsights } from "./domain/insights";
import { chooseRecommendation } from "./domain/recommendation";
import { buildRewards } from "./domain/rewards";
import {
  authCredentialsSchema,
  eventInputSchema,
  imageAnalysisInputSchema,
  profileInputSchema,
  recommendationResponseSchema,
} from "./domain/schemas";
import { analyzeImage, polishRecommendation } from "./infrastructure/ai";
import {
  authenticateAccount,
  createSession,
  deleteAccount,
  findAccountBySessionToken,
  registerAccount,
  revokeSession,
  type AuthenticatedAccount,
} from "./infrastructure/auth-repository";
import { hashPassword } from "./infrastructure/auth";
import { pool } from "./infrastructure/database";
import {
  getProfile,
  listRecentWaterGoalAdjustments,
  insertEvent,
  listRecentEvents,
  listRecommendationResponses,
  resetDemoData,
  saveRecommendation,
  saveRecommendationResponse,
  seedDemoEvents,
  updateProfile,
} from "./infrastructure/repository";

const SESSION_COOKIE = "stepwell_session";
const cookieMaxAgeSeconds = config.AUTH_SESSION_TTL_HOURS * 60 * 60;
const configuredOrigins = config.CORS_ORIGIN === "*"
  ? "*"
  : config.CORS_ORIGIN.split(",").map((value) => value.trim()).filter(Boolean);

export function sanitizeLogUrl(url: string) {
  return url.split("?", 1)[0];
}

export function publicHttpError(error: unknown) {
  if (!error || typeof error !== "object" || !("statusCode" in error)) return null;
  const statusCode = error.statusCode;
  if (typeof statusCode !== "number" || statusCode < 400 || statusCode > 499) return null;
  const code = "code" in error && typeof error.code === "string" ? error.code : undefined;
  const message = error instanceof Error ? error.message : undefined;
  if (statusCode === 429) {
    return { statusCode, code: "rate_limited", message: "操作太頻繁，請稍後再試。" };
  }
  if (statusCode === 401) {
    return {
      statusCode,
      code: code === "invalid_credentials" ? "invalid_credentials" : "unauthorized",
      message: code === "invalid_credentials" ? "電子信箱或密碼不正確。" : "請先登入後再繼續。",
    };
  }
  if (statusCode === 403) {
    return { statusCode, code: "forbidden", message: "這個登入工作階段不能執行此操作。" };
  }
  if (statusCode === 404) {
    return { statusCode, code: "not_found", message: "找不到這筆資料，請重新整理後再試。" };
  }
  if (statusCode === 409) {
    return { statusCode, code: code ?? "conflict", message: message ?? "目前無法完成這項操作。" };
  }
  if (statusCode === 413) {
    return { statusCode, code: "payload_too_large", message: "上傳內容太大，請縮小後再試。" };
  }
  return { statusCode, code: "invalid_request", message: "輸入內容不完整或格式不正確。" };
}

const apiSecurityHeaders = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "no-referrer",
} as const;

function httpError(statusCode: number, code: string, message: string) {
  return Object.assign(new Error(message), { statusCode, code });
}

function demoModeDisabledError() {
  return httpError(404, "demo_mode_disabled", "demo controls are disabled");
}

function requestToken(request: FastifyRequest) {
  const authorization = request.headers.authorization;
  const bearer = authorization?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  return { token: bearer ?? request.cookies[SESSION_COOKIE], bearer: Boolean(bearer) };
}

function isTrustedOrigin(origin: string | undefined) {
  if (!origin) return true;
  return configuredOrigins === "*" || configuredOrigins.includes(origin);
}

async function requireAuthenticatedAccount(request: FastifyRequest): Promise<AuthenticatedAccount> {
  const { token, bearer } = requestToken(request);
  if (!token) throw httpError(401, "unauthorized", "登入工作階段不存在");
  if (!bearer && request.method !== "GET" && request.method !== "HEAD" && !isTrustedOrigin(request.headers.origin)) {
    throw httpError(403, "csrf_origin_rejected", "cookie origin rejected");
  }
  const account = await findAccountBySessionToken(token);
  if (!account) throw httpError(401, "unauthorized", "登入工作階段無效或已過期");
  return account;
}

function isNativeClient(request: FastifyRequest) {
  return request.headers["x-stepwell-client"] === "native";
}

function publicAccount(account: AuthenticatedAccount) {
  return { email: account.email };
}

async function sendSession(
  request: FastifyRequest,
  reply: FastifyReply,
  account: AuthenticatedAccount,
) {
  const session = await createSession(account.id, config.AUTH_SESSION_TTL_HOURS);
  if (!isNativeClient(request)) {
    reply.setCookie(SESSION_COOKIE, session.token, {
      httpOnly: true,
      secure: config.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api",
      maxAge: cookieMaxAgeSeconds,
    });
  }
  return {
    account: publicAccount(account),
    expiresAt: session.expiresAt,
    ...(isNativeClient(request) ? { token: session.token } : {}),
  };
}

function withoutUserId<T extends { userId: string }>(record: T): Omit<T, "userId"> {
  const { userId: _userId, ...publicRecord } = record;
  return publicRecord;
}

async function bootstrapData(userId: string) {
  if (config.SEED_DEMO_DATA) await seedDemoEvents(userId);
  const profile = await getProfile(userId);
  const events = await listRecentEvents(userId);
  const goalAdjustments = await listRecentWaterGoalAdjustments(userId);
  const insights = buildInsights(events, profile.waterGoalMl, new Date(), goalAdjustments);
  const recommendation = await polishRecommendation(
    chooseRecommendation(userId, profile, insights),
    profile,
    insights,
  );
  const savedRecommendation = await saveRecommendation(recommendation);
  const rewardEvents = await listRecentEvents(userId, 370);
  const responses = await listRecommendationResponses(userId);
  const rewards = buildRewards(rewardEvents, responses, insights);

  return {
    profile: withoutUserId(profile),
    events: events.slice(-12).reverse().map(withoutUserId),
    insights,
    rewards,
    recommendation: withoutUserId(savedRecommendation),
    meta: {
      aiConfigured: Boolean(config.AI_API_KEY && config.AI_MODEL),
      demoMode: config.SEED_DEMO_DATA,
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
          return { method: request.method, url: sanitizeLogUrl(request.url) };
        },
      },
      redact: [
        "req.headers.authorization",
        "req.headers.cookie",
        "req.body.password",
        "req.body.imageDataUrl",
        "req.body.AI_API_KEY",
        "res.headers.set-cookie",
      ],
    },
    bodyLimit: 4_500_000,
    trustProxy: config.TRUST_PROXY_HOPS,
  });

  await app.register(cookie);
  await app.register(cors, {
    origin: configuredOrigins,
    credentials: configuredOrigins !== "*",
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Stepwell-Client"],
  });
  await app.register(rateLimit, { max: 120, timeWindow: "1 minute" });

  app.addHook("onSend", async (request, reply, payload) => {
    if (request.url.startsWith("/api/")) {
      for (const [name, value] of Object.entries(apiSecurityHeaders)) reply.header(name, value);
    }
    return payload;
  });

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
    const publicError = publicHttpError(error);
    if (publicError) return reply.status(publicError.statusCode).send({ error: publicError });
    const internalError = error as Error & { code?: string };
    app.log.error({ errorName: internalError.name, errorCode: internalError.code ?? "unknown" }, "request failed");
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

  app.post("/api/auth/register", { config: { rateLimit: { max: 8, timeWindow: "1 minute" } } }, async (request, reply) => {
    const input = authCredentialsSchema.parse(request.body);
    const account = await registerAccount({ email: input.email, passwordHash: await hashPassword(input.password) });
    return reply.status(201).send(await sendSession(request, reply, account));
  });

  app.post("/api/auth/login", { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } }, async (request, reply) => {
    const input = authCredentialsSchema.parse(request.body);
    const account = await authenticateAccount(input.email, input.password);
    return reply.send(await sendSession(request, reply, account));
  });

  app.post("/api/auth/logout", async (request, reply) => {
    await requireAuthenticatedAccount(request);
    const { token } = requestToken(request);
    await revokeSession(token!);
    reply.clearCookie(SESSION_COOKIE, { path: "/api" });
    return reply.status(204).send();
  });

  app.get("/api/auth/me", async (request) => ({ account: publicAccount(await requireAuthenticatedAccount(request)) }));

  app.post("/api/bootstrap", async (request) => bootstrapData((await requireAuthenticatedAccount(request)).id));

  app.post("/api/events", async (request, reply) => {
    const account = await requireAuthenticatedAccount(request);
    const input = eventInputSchema.parse(request.body);
    const event = await insertEvent({ ...input, userId: account.id });
    return reply.status(201).send({ event: withoutUserId(event) });
  });

  app.patch("/api/profile", async (request) => {
    const account = await requireAuthenticatedAccount(request);
    const input = profileInputSchema.parse(request.body);
    return { profile: withoutUserId(await updateProfile({ ...input, userId: account.id })) };
  });

  app.post(
    "/api/analyze-image",
    { config: { rateLimit: { max: config.AI_MAX_REQUESTS_PER_MINUTE, timeWindow: "1 minute" } } },
    async (request) => {
      await requireAuthenticatedAccount(request);
      const input = imageAnalysisInputSchema.parse(request.body);
      const analysis = await analyzeImage(input.imageDataUrl, input.containerCapacityMl);
      return { analysis };
    },
  );

  app.post("/api/recommendations/respond", async (request) => {
    const account = await requireAuthenticatedAccount(request);
    const input = recommendationResponseSchema.parse(request.body);
    const schedule = await saveRecommendationResponse({ ...input, userId: account.id });
    return { ok: true, ...schedule };
  });

  app.post("/api/demo/reset", async (request) => {
    if (!config.SEED_DEMO_DATA) throw demoModeDisabledError();
    const account = await requireAuthenticatedAccount(request);
    await resetDemoData(account.id);
    return bootstrapData(account.id);
  });

  app.delete("/api/account", async (request, reply) => {
    const account = await requireAuthenticatedAccount(request);
    await deleteAccount(account.id);
    reply.clearCookie(SESSION_COOKIE, { path: "/api" });
    return reply.status(204).send();
  });

  return app;
}
