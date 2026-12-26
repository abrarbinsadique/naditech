import * as admin from 'firebase-admin';

function getFirebaseAdminApp() {
  if (!admin.apps.length) {
    if (!process.env.ADMIN_PROJECT_ID || !process.env.ADMIN_PRIVATE_KEY || !process.env.ADMIN_CLIENT_EMAIL) {
      console.error('FIREBASE ADMIN INIT ERROR: Missing Environment Variables', {
        projectId: !!process.env.ADMIN_PROJECT_ID,
        clientEmail: !!process.env.ADMIN_CLIENT_EMAIL,
        privateKey: !!process.env.ADMIN_PRIVATE_KEY,
      });
      throw new Error('Firebase Admin environment variables are missing');
    }

    try {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.ADMIN_PROJECT_ID,
          clientEmail: process.env.ADMIN_CLIENT_EMAIL,
          privateKey: process.env.ADMIN_PRIVATE_KEY.replace(/\\n/g, '\n'),
        }),
      });
    } catch (error) {
      console.error('Firebase admin initialization error', error);
      throw error;
    }
  }
  return admin.app();
}

// Use Proxies to lazily initialize Firebase Admin when used, preserving object syntax
export const adminAuth = new Proxy({} as admin.auth.Auth, {
  get: (_target, prop) => {
    const auth = getFirebaseAdminApp().auth();
    const value = (auth as any)[prop];
    return typeof value === 'function' ? value.bind(auth) : value;
  }
});

export const adminDb = new Proxy({} as admin.firestore.Firestore, {
  get: (_target, prop) => {
    const db = getFirebaseAdminApp().firestore();
    const value = (db as any)[prop];
    return typeof value === 'function' ? value.bind(db) : value;
  }
});
