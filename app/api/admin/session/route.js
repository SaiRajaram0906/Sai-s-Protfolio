import { NextResponse } from 'next/server';
import {
  checkPassword,
  clearAttempts,
  endSession,
  isSameOrigin,
  isSignedIn,
  jsonError,
  setupProblem,
  startSession,
  tooManyAttempts,
} from '../../../../lib/adminAuth';

export async function GET() {
  return NextResponse.json({ signedIn: await isSignedIn(), setupProblem: setupProblem() });
}

export async function POST(request) {
  const problem = setupProblem();
  if (problem) return jsonError(503, problem);
  if (!isSameOrigin(request)) return jsonError(403, 'This request came from another site.');

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';

  try {
    if (await tooManyAttempts(ip)) {
      return jsonError(429, 'Too many attempts. Try again in 15 minutes.');
    }
    const body = await request.json().catch(() => null);
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!checkPassword(password)) return jsonError(401, 'That password is not correct.');

    await clearAttempts(ip);
    await startSession();
    return NextResponse.json({ signedIn: true });
  } catch (error) {
    console.error('Sign-in failed:', error);
    return jsonError(503, 'The database could not be reached. Check DATABASE_URL and try again.');
  }
}

export async function DELETE(request) {
  if (!isSameOrigin(request)) return jsonError(403, 'This request came from another site.');
  await endSession();
  return NextResponse.json({ signedIn: false });
}
