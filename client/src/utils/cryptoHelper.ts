/**
 * Thin wrapper around the Web Crypto API.
 * Use `globalThis.crypto.randomUUID()` directly in most cases.
 */
export function randomId(): string {
  return globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
}
