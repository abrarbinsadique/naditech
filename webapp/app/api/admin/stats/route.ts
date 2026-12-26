import { NextResponse } from 'next/server';
import { getUserFromCookies } from '@/lib/auth';
import { adminDb } from '@/lib/firebase-admin';

export async function GET(request: Request) {
  const decoded = await getUserFromCookies();
  if (!decoded) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const userDoc = await adminDb.collection('users').doc(decoded.uid).get();
    if (userDoc.data()?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const subsSnapshot = await adminDb.collection('subscriptions').get();
    const academiesSnapshot = await adminDb.collection('academies').get();
    const traineesSnapshot = await adminDb.collection('trainees').get();

    let totalCommission = 0;
    subsSnapshot.docs.forEach((doc: any) => {
      totalCommission += (doc.data().commissionAmount || 0);
    });

    return NextResponse.json({
      totalCommission,
      totalSubscriptions: subsSnapshot.size,
      totalAcademies: academiesSnapshot.size,
      totalTrainees: traineesSnapshot.size,
    });
  } catch (error) {
    console.error('Admin Stats Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
