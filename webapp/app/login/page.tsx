'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, signOut, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useLanguage } from '@/contexts/LanguageContext';
import { dict } from '@/lib/dictionaries';
import { motion } from 'framer-motion';
import { User } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { language } = useLanguage();
  const t = dict[language];

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [resetMsg, setResetMsg] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');

  const finalizeLogin = async (user: any) => {
    if (!user.emailVerified) {
      await signOut(auth);
      setUnverifiedEmail(user.email);
      return;
    }

    const idToken = await user.getIdToken();
    
    // Fetch user role from Firestore before redirecting
    const { doc, getDoc } = await import('firebase/firestore');
    const { db } = await import('@/lib/firebase');
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const role = userDoc.exists() ? userDoc.data().role?.toLowerCase() : 'trainee';

    const sessionRes = await fetch('/api/auth/session', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
      headers: { 'Content-Type': 'application/json' }
    });

    if (sessionRes.ok) {
      if (role === 'trainee') {
        router.push('/dashboard/trainee');
      } else {
        router.push('/dashboard');
      }
    } else {
      setError(language === 'ar' ? 'حدث خطأ أثناء الاتصال بالخادم. يرجى المحاولة لاحقاً.' : 'Connection error. Please try again.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      await finalizeLogin(userCredential.user);
    } catch (err: any) {
      setError(language === 'ar' ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' : 'Incorrect email or password.');
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    document.body.style.cursor = 'wait'; // UX indication
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      await finalizeLogin(userCredential.user);
    } catch (err: any) {
      console.error('Google Login Error:', err);
      setError(language === 'ar' ? 'حدث خطأ أثناء الاتصال بجوجل: ' : 'Error connecting to Google: ' + (err.message || ''));
    } finally {
      document.body.style.cursor = 'default';
    }
  };

  const handleGuestLogin = async () => {
    setError('');
    document.body.style.cursor = 'wait';
    try {
      const { createUserWithEmailAndPassword } = await import('firebase/auth');
      const { doc, setDoc } = await import('firebase/firestore');
      const { auth, db } = await import('@/lib/firebase');
      
      let userCred;
      try {
        userCred = await signInWithEmailAndPassword(auth, 'guest@naditech.com', 'Guest123!@#');
      } catch (err: any) {
        if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
          userCred = await createUserWithEmailAndPassword(auth, 'guest@naditech.com', 'Guest123!@#');
          await setDoc(doc(db, 'users', userCred.user.uid), {
            email: 'guest@naditech.com',
            role: 'academy',
            createdAt: new Date()
          });
        } else {
          throw err;
        }
      }
      // Bypass email verification for guest account
      const idToken = await userCred.user.getIdToken();
      const sessionRes = await fetch('/api/auth/session', {
        method: 'POST',
        body: JSON.stringify({ idToken }),
        headers: { 'Content-Type': 'application/json' }
      });

      if (sessionRes.ok) {
        window.location.href = '/dashboard';
      } else {
        throw new Error('تعذر إعداد جلسة الزائر.');
      }
    } catch (err: any) {
      console.error('Guest Login Error:', err);
      setError(language === 'ar' ? 'حدث خطأ أثناء تسجيل الدخول كزائر: ' : 'Error logging in as guest: ' + (err.message || ''));
    } finally {
      document.body.style.cursor = 'default';
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setResetMsg('');
    if (!email) {
      setError(t.passwordResetError || 'يرجى إدخال بريدك الإلكتروني أولاً.');
      return;
    }
    
    document.body.style.cursor = 'wait';
    try {
      await sendPasswordResetEmail(auth, email);
      setResetMsg(t.passwordResetSuccess || 'تم إرسال رابط استعادة كلمة المرور لبريدك بنجاح.');
    } catch (err: any) {
      console.error('Password Reset Error:', err);
      setError('حدث خطأ أثناء محاولة إرسال رابط الاستعادة: ' + err.message);
    } finally {
      document.body.style.cursor = 'default';
    }
  };

  if (unverifiedEmail) {
    return (
      <div className="auth-container">
        <motion.div
          className="auth-card"
          style={{ textAlign: 'center' }}
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <h2 style={{ color: 'var(--primary-blue)', marginBottom: '1rem' }}>{t.verifyEmailTitle}</h2>
          <p style={{ lineHeight: '1.6', marginBottom: '2rem', fontSize: '1.1rem', color: 'var(--text-light)' }}>
            {t.verifyEmailDesc} <strong>{unverifiedEmail}</strong>{t.pleaseCheckAndLogin}
          </p>
          <button onClick={() => setUnverifiedEmail('')} className="btn-primary" style={{ display: 'inline-block', width: '100%' }}>
            {t.loginBtn}
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <motion.div
        className="auth-card"
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <h1 className="auth-title">{t.loginTitle}</h1>
        
        {error && <div className="error-msg">{error}</div>}
        {resetMsg && <div style={{ color: '#047857', background: '#d1fae5', padding: '12px', borderRadius: '8px', marginBottom: '15px', fontSize: '0.95rem', textAlign: 'center', border: '1px solid #a7f3d0' }}>{resetMsg}</div>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '1.5rem' }}>
          <button type="button" onClick={handleGoogleLogin} className="btn-secondary" style={{ display: 'flex', gap: '10px', alignItems: 'center', width: '100%', justifyContent: 'center' }}>
            <svg width="20" height="20" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/><path fill="none" d="M0 0h48v48H0z"/></svg>
            {t.loginWithGoogleBtn}
          </button>
          
          <button type="button" onClick={handleGuestLogin} className="btn-success" style={{ display: 'flex', gap: '10px', alignItems: 'center', width: '100%', justifyContent: 'center' }}>
            <User size={18} strokeWidth={2.2} /> {t.loginAsGuest}
          </button>
        </div>

        <div style={{ textAlign: 'center', margin: '15px 0', color: 'var(--text-light)' }}>{t.orUsingEmail}</div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>{t.emailLabel}</label>
            <input type="email" required className="form-control" value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
              <label style={{ margin: 0 }}>{t.passwordLabel}</label>
              <button type="button" onClick={handleForgotPassword} style={{ background: 'none', border: 'none', color: 'var(--primary-blue)', fontSize: '0.85rem', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}>
                {t.forgotPasswordBtn || 'نسيت كلمة المرور؟'}
              </button>
            </div>
            <input type="password" required className="form-control" value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          <button type="submit" className="btn-primary auth-btn">{t.loginBtn}</button>
        </form>
      </motion.div>
    </div>
  );
}
