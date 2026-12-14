import { describe, expect, it } from "vitest";
import { hashPassword, verifyPasswordHash } from "../lib/passwordHash.js";

describe("hashPassword / verifyPasswordHash", () => {
  it("round-trips: correct password verifies", () => {
    const hash = hashPassword("correct horse battery staple");
    expect(hash.startsWith("scrypt:")).toBe(true);
    expect(verifyPasswordHash("correct horse battery staple", hash)).toBe(true);
  });

  it("rejects wrong passwords", () => {
    const hash = hashPassword("s3cret!");
    expect(verifyPasswordHash("s3cret", hash)).toBe(false);
    expect(verifyPasswordHash("", hash)).toBe(false);
  });

  it("produces different hashes for the same password (random salt)", () => {
    expect(hashPassword("same")).not.toBe(hashPassword("same"));
  });

  it("fails closed on malformed stored values", () => {
    expect(verifyPasswordHash("x", "")).toBe(false);
    expect(verifyPasswordHash("x", "not-a-hash")).toBe(false);
    expect(verifyPasswordHash("x", "bcrypt:abcd:efgh")).toBe(false);
    expect(verifyPasswordHash("x", "scrypt:zz:yy")).toBe(false);
    expect(verifyPasswordHash("x", "scrypt::")).toBe(false);
    expect(verifyPasswordHash("x", null)).toBe(false);
    expect(verifyPasswordHash("x", undefined)).toBe(false);
  });

  it("never stores the plaintext", () => {
    const hash = hashPassword("hunter2");
    expect(hash).not.toContain("hunter2");
  });
});
