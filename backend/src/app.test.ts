import { describe, expect, it } from "vitest";
import { sanitizeLogUrl } from "./app";

describe("sanitizeLogUrl", () => {
  it("removes query strings that may contain anonymous identifiers", () => {
    expect(sanitizeLogUrl("/api/bootstrap?userId=student_private_123")).toBe("/api/bootstrap");
  });

  it("replaces identifier path parameters", () => {
    expect(sanitizeLogUrl("/api/users/student_private_123")).toBe("/api/users/:userId");
  });
});
