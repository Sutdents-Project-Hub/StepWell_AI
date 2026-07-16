import { describe, expect, it } from "vitest";
import type { Recommendation } from "../domain/types";
import { isSafePolish, parseJsonObject } from "./ai";

const recommendation: Recommendation = {
  id: "rec_test_12345678",
  userId: "student_test_123456",
  actionId: "drink-water-200",
  title: "先補一小杯水",
  body: "現在喝 200 ml 就好，不必一次追上整天目標。",
  reason: "今天已記錄 500 ml，先用一個小步驟讓進度繼續。",
  durationMinutes: 1,
  reducedLabel: "先喝 100 ml",
  provider: "rule",
  createdAt: "2026-07-16T00:00:00.000Z",
};

describe("parseJsonObject", () => {
  it("parses JSON wrapped in a markdown fence", () => {
    expect(parseJsonObject('```json\n{"kind":"water"}\n```')).toEqual({ kind: "water" });
  });

  it("rejects text without an object", () => {
    expect(() => parseJsonObject("not-json")).toThrow();
  });
});

describe("isSafePolish", () => {
  it("accepts supportive wording that preserves the chosen action and number", () => {
    expect(
      isSafePolish(
        { title: "先喝一小杯水", body: "現在喝 200 ml 就好，完成一個輕鬆的小步驟。" },
        recommendation,
      ),
    ).toBe(true);
  });

  it("rejects diagnostic or treatment wording", () => {
    expect(
      isSafePolish(
        { title: "避免脫水症狀", body: "喝水可以治療你的健康問題。" },
        recommendation,
      ),
    ).toBe(false);
  });

  it("rejects a newly invented numeric target", () => {
    expect(
      isSafePolish(
        { title: "先補一小杯水", body: "現在喝 800 ml，今天就更有進度。" },
        recommendation,
      ),
    ).toBe(false);
  });
});
