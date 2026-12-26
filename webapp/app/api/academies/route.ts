import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sportFilter = searchParams.get('sport');

    let academiesQuery: any = adminDb.collection('academies');
    
    // Note: Firestore doesn't support 'contains' queries natively like SQL ILIKE.
    // For a simple substring filter, frontend filtering is usually better or use Algolia.
    // In this basic version, we will fetch all and filter in memory if needed, or exact match.
    // We will fetch all and filter in memory since dataset is small.
    
    const snapshot = await academiesQuery.get();
    let academies = snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data()
    }));

    if (sportFilter) {
      academies = academies.filter((a: any) => 
        a.sport.toLowerCase().includes(sportFilter.toLowerCase())
      );
    }

    return NextResponse.json(academies);
  } catch (error) {
    console.error('Fetch Academies Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
