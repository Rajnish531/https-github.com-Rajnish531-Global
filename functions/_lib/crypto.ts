/**
 * Zero-dependency Web Crypto utilities for Cloudflare Pages Functions & Node.js 22.
 * Uses PBKDF2-HMAC-SHA256 (100,000 iterations) and SHA-256 without nodejs_compat.
 */

const PBKDF2_ITERATIONS = 100_000;
const DERIVED_KEY_BITS = 256;

function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const len = clean.length / 2;
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function generateId(prefix: string): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  return `${prefix}-${bytesToHex(bytes).toUpperCase()}`;
}

export function generateSessionToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

async function derivePbkdf2(password: string, saltHex: string, iterations: number): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const saltBytes = hexToBytes(saltHex);
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: saltBytes as BufferSource,
      iterations,
    },
    keyMaterial,
    DERIVED_KEY_BITS
  );
  return bytesToHex(new Uint8Array(derived));
}

export async function hashPasswordPbkdf2(
  password: string
): Promise<{ hash: string; salt: string; algo: string }> {
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const salt = bytesToHex(saltBytes);
  const derived = await derivePbkdf2(password, salt, PBKDF2_ITERATIONS);
  return {
    hash: `pbkdf2$${PBKDF2_ITERATIONS}$${derived}`,
    salt,
    algo: 'pbkdf2-sha256',
  };
}

export async function verifyPasswordHash(
  password: string,
  salt: string,
  storedHash: string,
  algo?: string
): Promise<boolean> {
  if (!password || !salt || !storedHash) return false;
  if (algo === 'pbkdf2-sha256' || storedHash.startsWith('pbkdf2$')) {
    const parts = storedHash.split('$');
    if (parts.length !== 3) return false;
    const iterations = Number(parts[1]);
    if (!Number.isFinite(iterations) || iterations < 10_000 || iterations > 500_000) return false;
    const expected = parts[2];
    const actual = await derivePbkdf2(password, salt, iterations);
    return constantTimeEqual(actual, expected);
  }
  // Legacy scrypt hashes cannot run natively in Cloudflare Workers without nodejs_compat
  return false;
}
