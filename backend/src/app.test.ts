import { describe, expect, it } from "vitest";
import { publicHttpError, sanitizeLogUrl } from "./app";

describe("sanitizeLogUrl", () => {
  it("removes query strings that may contain anonymous identifiers", () => {
    expect(sanitizeLogUrl("/api/bootstrap?userId=student_private_123")).toBe("/api/bootstrap");
  });

  it("replaces identifier path parameters", () => {
    expect(sanitizeLogUrl("/api/users/student_private_123")).toBe("/api/users/:userId");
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
