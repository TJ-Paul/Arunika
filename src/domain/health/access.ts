/**
 * Doctor access codes. The patient creates a 6-digit code that works for a
 * short time; a doctor needs the patient's mobile number AND the code to open
 * the record, and every opening is logged for the patient to see.
 *
 * Prototype: codes live on this device. With the backend the server issues
 * and checks codes, limits wrong guesses, and only BMDC-verified doctors can
 * use them.
 */
import type { AccessGrant } from './types';

export const CODE_VALID_MINUTES = 30;

/** A random 6-digit code, using the browser's secure random generator when present. */
export function generateCode(): string {
  const n = globalThis.crypto?.getRandomValues
    ? globalThis.crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000
    : Math.floor(Math.random() * 1_000_000);
  return String(n).padStart(6, '0');
}

export function createGrant(now: Date, canAddVisit: boolean, code = generateCode()): AccessGrant {
  return {
    code,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + CODE_VALID_MINUTES * 60_000).toISOString(),
    canAddVisit,
  };
}

export const isGrantLive = (g: AccessGrant, now: Date) => !g.revoked && new Date(g.expiresAt) > now;

/** The live grant matching a code, if any. */
export const findLiveGrant = (grants: AccessGrant[], code: string, now: Date) =>
  grants.find((g) => g.code === code.trim() && isGrantLive(g, now));

/** Whole minutes left (at least 0). */
export const minutesLeft = (g: AccessGrant, now: Date) =>
  Math.min(CODE_VALID_MINUTES, Math.max(0, Math.ceil((new Date(g.expiresAt).getTime() - now.getTime()) / 60_000)));
