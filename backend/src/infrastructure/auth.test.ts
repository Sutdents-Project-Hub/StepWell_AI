import { describe, expect, it } from "vitest";
import { createSessionToken, hashPassword, hashSessionToken, verifyPassword } from "./auth";

describe("password hashing", () => {
  it("uses an Argon2id hash and verifies only the original password", async () => {
    const passwordHash = await hashPassword("Stepwell2026");
    expect(passwordHash).toContain("$argon2id$");
    await expect(verifyPassword(passwordHash, "Stepwell2026")).resolves.toBe(true);
    await expect(verifyPassword(passwordHash, "not-the-password")).resolves.toBe(false);
  });
});

describe("session tokens", () => {
  it("creates a high-entropy token and stores only a deterministic hash", () => {
    const token = createSessionToken();
    expect(token).toHaveLength(43);
    expect(hashSessionToken(token)).toHaveLength(64);
    expect(hashSessionToken(token)).not.toBe(token);
  });
});
