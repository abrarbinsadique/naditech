import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { setSessionCookie } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const { idToken, role, name, age, sport, location, price, favoriteSport } = await request.json();

    // Verify token
    const decodedToken = await adminAuth.verifyIdToken(idToken);
    const uid = decodedToken.uid;
    const email = decodedToken.email;

    // Check if user already registered profile to prevent overwriting
    const existingUser = await adminDb.collection('users').doc(uid).get();
    if (existingUser.exists) {
      return NextResponse.json({ error: 'User profile already exists' }, { status: 400 });
    }

    // Save to Firestore
    const batch = adminDb.batch();

    const userRef = adminDb.collection('users').doc(uid);
    batch.set(userRef, {
      email,
      role,
      name,
      createdAt: new Date().toISOString()
    });

    if (role === 'TRAINEE') {
      const traineeRef = adminDb.collection('trainees').doc(uid);
      batch.set(traineeRef, {
        name,
        age: parseInt(age) || 18,
        favoriteSport: favoriteSport || ''
      });
    } else if (role === 'ACADEMY' || role === 'academy') {
      const academyRef = adminDb.collection('academies').doc(uid);
      batch.set(academyRef, {
        name,
        sport,
        location,
        price: parseFloat(price) || 0
      });
    }

    await batch.commit();

    // Set Session Cookie for Next.js
    await setSessionCookie(idToken);

    return NextResponse.json({ message: 'Profile created', role }, { status: 201 });
  } catch (error) {
    console.error('Register Profile Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
