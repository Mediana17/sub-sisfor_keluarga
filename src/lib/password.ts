import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const HASH_PREFIX = "scrypt";
const KEY_LENGTH = 64;

/**
 * Hashes a plain-text password with a random 16-byte salt using Node's scrypt.
 * Stored format: `scrypt$<saltHex>$<derivedKeyHex>`.
 */
export function hashPassword(plainText: string): string {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(plainText, salt, KEY_LENGTH).toString("hex");
  return `${HASH_PREFIX}$${salt}$${derivedKey}`;
}

/**
 * Verifies a plain-text password against a stored `scrypt$salt$hash` string
 * using a constant-time comparison.
 */
export function verifyPassword(plainText: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 3) {
    return false;
  }

  const [prefix, salt, expectedHex] = parts;
  if (prefix !== HASH_PREFIX || !salt || !expectedHex) {
    return false;
  }

  if (!/^[0-9a-f]+$/i.test(expectedHex) || expectedHex.length !== KEY_LENGTH * 2) {
    return false;
  }

  try {
    const expectedBuffer = Buffer.from(expectedHex, "hex");
    const actualBuffer = scryptSync(plainText, salt, KEY_LENGTH);

    if (actualBuffer.length !== expectedBuffer.length) {
      return false;
    }

    return timingSafeEqual(actualBuffer, expectedBuffer);
  } catch {
    return false;
  }
}
