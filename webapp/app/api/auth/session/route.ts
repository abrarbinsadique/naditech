import { NextResponse } from 'next/server';
import { setSessionCookie } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const { idToken } = await request.json();
    if (!idToken) {
      return NextResponse.json({ error: 'No token provided' }, { status: 400 });
    }

    // In production on Firebase frameworks hosting, `firebase-admin` env vars
    // might be missing/misconfigured which would cause login to fail entirely.
    // The frontend still authenticates via Firebase client SDK, so we keep
    // login functional even if cookie session setup fails.
    try {
      await setSessionCookie(idToken);
    } catch (error) {
      console.error('Set session cookie failed:', error);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Session Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
