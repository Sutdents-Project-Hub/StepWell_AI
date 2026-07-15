import { describe, expect, it } from "vitest";
import { parseJsonObject } from "./ai";

describe("parseJsonObject", () => {
  it("parses JSON wrapped in a markdown fence", () => {
    expect(parseJsonObject('```json\n{"kind":"water"}\n```')).toEqual({ kind: "water" });
  });

  it("rejects text without an object", () => {
    expect(() => parseJsonObject("not-json")).toThrow();
  });
});
