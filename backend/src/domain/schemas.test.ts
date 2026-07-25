import { describe, expect, it } from "vitest";
import { authCredentialsSchema, eventInputSchema, recommendationResponseSchema } from "./schemas";

describe("eventInputSchema", () => {
  it("accepts a confirmed water event with bounded analysis metadata", () => {
    const result = eventInputSchema.parse({
      category: "water",
      value: 300,
      source: "image-confirmed",
      metadata: {
        containerCapacityMl: 600,
        fillRatio: 0.5,
        confidence: 0.82,
        analysisKind: "water",
        analysisProvider: "liangjie-ai",
      },
    });
    expect(result.value).toBe(300);
  });

  it("rejects an out-of-range mood value", () => {
    expect(() =>
      eventInputSchema.parse({
        category: "mood",
        value: 9999,
        metadata: {},
      }),
    ).toThrow();
  });

  it("rejects arbitrary metadata fields", () => {
    expect(() =>
      eventInputSchema.parse({
        category: "mood",
        value: 4,
        metadata: { privateNote: "should not be stored" },
      }),
    ).toThrow();
  });

  it("requires sweetness for a drink event", () => {
    expect(() =>
      eventInputSchema.parse({
        category: "drink",
        value: 500,
        metadata: {},
      }),
    ).toThrow();
  });
});

describe("recommendationResponseSchema", () => {
  it("requires a concrete delay when the user asks to be reminded later", () => {
    expect(() =>
      recommendationResponseSchema.parse({
        recommendationId: "rec_20260720_123456",
        response: "remind-later",
      }),
    ).toThrow();
  });

  it("accepts the three supported next steps with bounded data", () => {
    const result = recommendationResponseSchema.parse({
      recommendationId: "rec_20260720_123456",
      response: "remind-later",
      remindAfterMinutes: 10,
    });
    expect(result.remindAfterMinutes).toBe(10);
  });
});

describe("authCredentialsSchema", () => {
  it("normalizes an email address and accepts a strong password", () => {
    const result = authCredentialsSchema.parse({ email: " Student@Example.com ", password: "Stepwell2026" });
    expect(result.email).toBe("student@example.com");
  });

  it("rejects a short or simple password", () => {
    expect(() => authCredentialsSchema.parse({ email: "student@example.com", password: "abcdefghij" })).toThrow();
  });
});
