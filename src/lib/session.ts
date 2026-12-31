import { getAuthEnv } from "@/lib/env";
import {
  OFFICER_ROLE,
  type AuthenticatedUser,
  type SessionPayload,
} from "@/types/domain";

/**
 * Checks whether a role is authorized to access the Sub-Sisfor Keluarga dashboard.
 */
export function isAllowedOfficerRole(role: string): boolean {
  return role === OFFICER_ROLE;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padding = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + "=".repeat(padding);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(
  secret: string,
  usage: "sign" | "verify"
): Promise<CryptoKey> {
  return globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    [usage]
  );
}

function isValidPayload(value: unknown): value is SessionPayload {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.sub === "number" &&
    Number.isInteger(candidate.sub) &&
    typeof candidate.username === "string" &&
    candidate.username.length > 0 &&
    typeof candidate.fullName === "string" &&
    typeof candidate.role === "string" &&
    candidate.role.length > 0 &&
    typeof candidate.iat === "number" &&
    typeof candidate.exp === "number"
  );
}

/**
 * Signs an authenticated user's session payload into a compact HMAC-SHA256 token.
 * Compatible with both Node.js and Edge runtimes.
 */
export async function createSessionToken(
  user: AuthenticatedUser,
  nowMs: number = Date.now()
): Promise<string> {
  const { secret, sessionMaxAgeSeconds } = getAuthEnv();
  const iat = Math.floor(nowMs / 1000);
  const exp = iat + sessionMaxAgeSeconds;

  const payload: SessionPayload = {
    sub: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role,
    iat,
    exp,
  };

  const payloadEncoded = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret, "sign");
  const signatureBuffer = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payloadEncoded)
  );
  const signatureEncoded = toBase64Url(new Uint8Array(signatureBuffer));

  return `${payloadEncoded}.${signatureEncoded}`;
}

/**
 * Verifies an HMAC-SHA256 session token and checks expiration.
 * Returns null if the token is missing, malformed, tampered, or expired.
 */
export async function verifySessionToken(
  token: string,
  nowMs: number = Date.now()
): Promise<SessionPayload | null> {
  if (!token) {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }

  const [payloadEncoded, signatureEncoded] = parts;
  if (!payloadEncoded || !signatureEncoded) {
    return null;
  }

  try {
    const { secret } = getAuthEnv();
    const key = await importHmacKey(secret, "verify");
    const signatureBytes = fromBase64Url(signatureEncoded);

    const isValidSignature = await globalThis.crypto.subtle.verify(
      "HMAC",
      key,
      signatureBytes as BufferSource,
      encoder.encode(payloadEncoded)
    );

    if (!isValidSignature) {
      return null;
    }

    const decodedJson = decoder.decode(fromBase64Url(payloadEncoded));
    const parsed: unknown = JSON.parse(decodedJson);

    if (!isValidPayload(parsed)) {
      return null;
    }

    const nowSeconds = Math.floor(nowMs / 1000);
    if (parsed.exp <= nowSeconds) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}
