import crypto from "crypto";

const SALT_BYTES = 16;
const KEY_BYTES = 64;
const FORMAT_PREFIX = "scrypt";

/**
 * Hashes a password with scrypt and a random salt.
 * Stored format: `scrypt:<saltHex>:<hashHex>`.
 *
 * @param {string} password
 * @returns {string}
 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(SALT_BYTES);
  const hash = crypto.scryptSync(String(password), salt, KEY_BYTES);
  return `${FORMAT_PREFIX}:${salt.toString("hex")}:${hash.toString("hex")}`;
}

/**
 * Verifies a password against a stored `hashPassword` value in constant time.
 * Returns false for malformed/unknown-format stored values (fail closed).
 *
 * @param {string} input
 * @param {string} stored
 * @returns {boolean}
 */
export function verifyPasswordHash(input, stored) {
  if (typeof stored !== "string") return false;
  const parts = stored.split(":");
  if (parts.length !== 3 || parts[0] !== FORMAT_PREFIX) return false;

  const [, saltHex, hashHex] = parts;
  if (!/^[0-9a-f]+$/i.test(saltHex) || !/^[0-9a-f]+$/i.test(hashHex)) {
    return false;
  }

  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  if (salt.length === 0 || expected.length === 0) return false;

  const actual = crypto.scryptSync(String(input), salt, expected.length);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}
