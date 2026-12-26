import { NextResponse } from 'next/server';
import { getUserFromCookies } from '@/lib/auth';
import { adminDb } from '@/lib/firebase-admin';

export async function POST(request: Request) {
  const decoded = await getUserFromCookies();
  if (!decoded) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const userDoc = await adminDb.collection('users').doc(decoded.uid).get();
    if (userDoc.data()?.role !== 'TRAINEE') {
      return NextResponse.json({ error: 'Only trainees can subscribe' }, { status: 403 });
    }

    const { academyId, planId } = await request.json();

    // Fetch plan to get price securely
    const planDoc = await adminDb.collection(`users/${academyId}/training_plans`).doc(planId).get();
    let price = 0;
    let planName = 'خطة غير معروفة';
    if (planDoc.exists) {
      price = planDoc.data()?.price || 0;
      planName = planDoc.data()?.name || planName;
    }

    // Fetch trainee info to embed in subscription
    const traineeDoc = await adminDb.collection('trainees').doc(decoded.uid).get();
    const traineeData = traineeDoc.data() || {};

    const commissionAmount = price * 0.10;

    // Check if subscription already exists for this specific plan
    const posQuery = adminDb.collection('subscriptions')
        .where('traineeId', '==', decoded.uid)
        .where('planId', '==', planId);
    const existingSubsList = await posQuery.get();
        
    if (!existingSubsList.empty) {
      return NextResponse.json({ error: 'لقد قمت بالاشتراك مسبقاً في هذه الخطة' }, { status: 400 });
    }

    const newSubRef = adminDb.collection('subscriptions').doc();
    await newSubRef.set({
      traineeId: decoded.uid,
      academyId,
      planId,
      planName,
      price,
      commissionAmount,
      paymentStatus: 'COMPLETED',
      createdAt: new Date().toISOString(),
      trainee: {
        name: traineeData.name || 'متدرب غير معروف',
        favoriteSport: traineeData.favoriteSport || ''
      }
    });

    // Create notification for Academy Manager
    const notificationRef = adminDb.collection(`users/${academyId}/notifications`).doc();
    await notificationRef.set({
      type: 'NEW_SUBSCRIPTION',
      title: 'اشتراك جديد',
      message: `قام المتدرب ${traineeData.name || 'متدرب جديد'} بالاشتراك في الخطة الرياضية: ${planName}`,
      isRead: false,
      subscriptionId: newSubRef.id,
      createdAt: new Date().toISOString()
    });

    return NextResponse.json({ message: 'Subscribed successfully' }, { status: 201 });
  } catch (error) {
    console.error('Subscribe Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const decoded = await getUserFromCookies();
  if (!decoded) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const userDoc = await adminDb.collection('users').doc(decoded.uid).get();
    const role = userDoc.data()?.role;

    let subsList: any[] = [];

    if (role === 'ACADEMY' || role === 'academy' || role === 'MANAGER') {
      const q = adminDb.collection('subscriptions').where('academyId', '==', decoded.uid);
      const snapshot = await q.get();
      subsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } else if (role === 'TRAINEE') {
      const q = adminDb.collection('subscriptions').where('traineeId', '==', decoded.uid);
      const snapshot = await q.get();
      subsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }

    // Sort by createdAt desc
    subsList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json(subsList);
  } catch (error) {
    console.error('Fetch Subs Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
