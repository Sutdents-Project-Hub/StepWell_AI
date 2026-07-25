import { describe, expect, it } from "vitest";
import { buildApp, publicHttpError, sanitizeLogUrl } from "./app";

describe("sanitizeLogUrl", () => {
  it("removes query strings from logs", () => {
    expect(sanitizeLogUrl("/api/bootstrap?unexpected=private")).toBe("/api/bootstrap");
  });
});

describe("publicHttpError", () => {
  it("keeps client errors out of the 500 path", () => {
    expect(publicHttpError({ statusCode: 400 })).toEqual({
      statusCode: 400,
      code: "invalid_request",
      message: "輸入內容不完整或格式不正確。",
    });
  });

  it("returns a stable response for route-level rate limiting", () => {
    expect(publicHttpError({ statusCode: 429 })).toEqual({
      statusCode: 429,
      code: "rate_limited",
      message: "操作太頻繁，請稍後再試。",
    });
  });

  it("does not expose unexpected server errors", () => {
    expect(publicHttpError({ statusCode: 500 })).toBeNull();
  });
});

describe("API response safety headers", () => {
  it("prevents API responses from being cached or framed", async () => {
    const app = await buildApp();
    try {
      const response = await app.inject({ method: "GET", url: "/api/not-found" });
      expect(response.headers["cache-control"]).toBe("no-store");
      expect(response.headers["x-content-type-options"]).toBe("nosniff");
      expect(response.headers["x-frame-options"]).toBe("DENY");
      expect(response.headers["referrer-policy"]).toBe("no-referrer");
    } finally {
      await app.close();
    }
  });
});

describe("authentication boundary", () => {
  it("rejects data access before a session is established", async () => {
    const app = await buildApp();
    try {
      const response = await app.inject({ method: "POST", url: "/api/bootstrap" });
      expect(response.statusCode).toBe(401);
      expect(response.json()).toEqual({
        error: { statusCode: 401, code: "unauthorized", message: "請先登入後再繼續。" },
      });
    } finally {
      await app.close();
    }
  });

  it("does not allow a cross-site request to force a logout without a session", async () => {
    const app = await buildApp();
    try {
      const response = await app.inject({ method: "POST", url: "/api/auth/logout" });
      expect(response.statusCode).toBe(401);
    } finally {
      await app.close();
    }
  });
});
