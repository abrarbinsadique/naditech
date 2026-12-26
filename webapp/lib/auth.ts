import { cookies } from 'next/headers';
import { adminAuth } from './firebase-admin';

export async function getUserFromCookies() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session')?.value;
  if (!sessionCookie) return null;
  try {
    const decodedClaims = await adminAuth.verifySessionCookie(sessionCookie, true);
    return decodedClaims; // Contains uid, email, etc.
  } catch (error) {
    return null;
  }
}

export async function clearAuthCookies() {
  const cookieStore = await cookies();
  cookieStore.delete('session');
}

export async function setSessionCookie(idToken: string) {
  const expiresIn = 60 * 60 * 24 * 7 * 1000; // 7 days in ms
  const sessionCookie = await adminAuth.createSessionCookie(idToken, { expiresIn });
  const cookieStore = await cookies();
  cookieStore.set({
    name: 'session',
    value: sessionCookie,
    httpOnly: true,
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 7 // 7 days in seconds
  });
}
