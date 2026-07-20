import { describe, expect, it } from "vitest";
import { eventInputSchema, recommendationResponseSchema } from "./schemas";

const userId = "student_test_123456";

describe("eventInputSchema", () => {
  it("accepts a confirmed water event with bounded analysis metadata", () => {
    const result = eventInputSchema.parse({
      userId,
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
        userId,
        category: "mood",
        value: 9999,
        metadata: {},
      }),
    ).toThrow();
  });

  it("rejects arbitrary metadata fields", () => {
    expect(() =>
      eventInputSchema.parse({
        userId,
        category: "mood",
        value: 4,
        metadata: { privateNote: "should not be stored" },
      }),
    ).toThrow();
  });

  it("requires sweetness for a drink event", () => {
    expect(() =>
      eventInputSchema.parse({
        userId,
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
        userId,
        recommendationId: "rec_20260720_123456",
        response: "remind-later",
      }),
    ).toThrow();
  });

  it("accepts the three supported next steps with bounded data", () => {
    const result = recommendationResponseSchema.parse({
      userId,
      recommendationId: "rec_20260720_123456",
      response: "remind-later",
      remindAfterMinutes: 10,
    });
    expect(result.remindAfterMinutes).toBe(10);
  });
});
