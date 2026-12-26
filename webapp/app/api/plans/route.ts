import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sportFilter = searchParams.get('sport')?.toLowerCase() || '';

    // Alternative to collectionGroup to avoid Firestore index requirement error
    const managersSnap = await adminDb.collection('users').where('role', 'in', ['MANAGER', 'ACADEMY', 'academy']).get();
    
    let plans: any[] = [];
    
    for (const managerDoc of managersSnap.docs) {
      const managerId = managerDoc.id;
      const managerData = managerDoc.data();
      const defaultAcademyName = managerData.name || managerData.email?.split('@')[0] || 'أكاديمية غير معروفة';
      
      const plansSnap = await adminDb.collection(`users/${managerId}/training_plans`).get();
      
      for (const planDoc of plansSnap.docs) {
        const planData = planDoc.data();
        let sportName = 'رياضة عامة';
        
        if (planData.sportId) {
          const sportDoc = await adminDb.collection(`users/${managerId}/sports_categories`).doc(planData.sportId).get();
          if (sportDoc.exists) {
             sportName = sportDoc.data()?.name || sportName;
          }
        }
        
        plans.push({
          id: planDoc.id,
          managerId,
          academyName: defaultAcademyName,
          sportName,
          ...planData,
        });
      }
    }

    if (sportFilter) {
      plans = plans.filter((p: any) => 
        p.sportName.toLowerCase().includes(sportFilter) ||
        p.name.toLowerCase().includes(sportFilter)
      );
    }

    // Sort by newest
    plans.sort((a, b) => {
        const timeA = a.createdAt?._seconds || 0;
        const timeB = b.createdAt?._seconds || 0;
        return timeB - timeA;
    });

    return NextResponse.json(plans);
  } catch (error) {
    console.error('Fetch Plans Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
