import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { hasDatabase, query } from './db';

const COOKIE_NAME = 'portfolio_admin';
const SESSION_SECONDS = 8 * 60 * 60;
const MIN_PASSWORD_LENGTH = 12;
const MIN_SECRET_LENGTH = 32;
const MAX_ATTEMPTS = 5;

const { ADMIN_PASSWORD = '', SESSION_SECRET = '' } = process.env;

/** Explains what is missing from the environment, or returns null when admin mode can run. */
export function setupProblem() {
  if (!hasDatabase) return 'DATABASE_URL is not set, so changes cannot be saved.';
  if (ADMIN_PASSWORD.length < MIN_PASSWORD_LENGTH) {
    return `ADMIN_PASSWORD must be set and at least ${MIN_PASSWORD_LENGTH} characters long.`;
  }
  if (SESSION_SECRET.length < MIN_SECRET_LENGTH) {
    return `SESSION_SECRET must be set and at least ${MIN_SECRET_LENGTH} characters long.`;
  }
  return null;
}

const sha256 = (value) => createHash('sha256').update(value).digest();
const safeEqual = (a, b) => timingSafeEqual(sha256(a), sha256(b));

// The password is part of the key, so changing it signs out every existing session.
const sign = (payload) =>
  createHmac('sha256', sha256(`${SESSION_SECRET}\0${ADMIN_PASSWORD}`)).update(payload).digest('base64url');

export const checkPassword = (password) => safeEqual(password, ADMIN_PASSWORD);

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/',
};

export async function startSession() {
  const expires = String(Date.now() + SESSION_SECONDS * 1000);
  (await cookies()).set(COOKIE_NAME, `${expires}.${sign(expires)}`, {
    ...cookieOptions,
    maxAge: SESSION_SECONDS,
  });
}

export async function endSession() {
  (await cookies()).set(COOKIE_NAME, '', { ...cookieOptions, maxAge: 0 });
}

export async function isSignedIn() {
  if (setupProblem()) return false;
  const [expires, signature] = ((await cookies()).get(COOKIE_NAME)?.value ?? '').split('.');
  if (!expires || !signature || !safeEqual(signature, sign(expires))) return false;
  return Number(expires) > Date.now();
}

/** Counts this sign-in attempt, then reports whether the address has used up its allowance. */
export async function tooManyAttempts(ip) {
  await query("DELETE FROM admin_login_attempts WHERE attempted_at < now() - interval '15 minutes'");
  await query('INSERT INTO admin_login_attempts (ip) VALUES ($1)', [ip]);
  const { rows } = await query('SELECT count(*)::int AS total FROM admin_login_attempts WHERE ip = $1', [ip]);
  return rows[0].total > MAX_ATTEMPTS;
}

export const clearAttempts = (ip) => query('DELETE FROM admin_login_attempts WHERE ip = $1', [ip]);

export const jsonError = (status, error, extra) => NextResponse.json({ error, ...extra }, { status });

export function isSameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host === request.headers.get('host');
  } catch {
    return false;
  }
}

/** Wraps an admin API handler: same-origin for writes, a valid session, and no leaked errors. */
export function adminRoute(handler) {
  return async (request, context) => {
    try {
      if (request.method !== 'GET' && !isSameOrigin(request)) {
        return jsonError(403, 'This request came from another site.');
      }
      if (!(await isSignedIn())) return jsonError(401, 'Your session has ended. Sign in again.');
      return await handler(request, context);
    } catch (error) {
      console.error('Admin request failed:', error);
      return jsonError(500, 'The change could not be saved. Try again.');
    }
  };
}
