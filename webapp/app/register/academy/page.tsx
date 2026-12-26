'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createUserWithEmailAndPassword, sendEmailVerification, signOut, signInWithPopup, GoogleAuthProvider, updateProfile } from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useLanguage } from '@/contexts/LanguageContext';
import { dict } from '@/lib/dictionaries';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle } from 'lucide-react';

export default function AcademyRegisterPage() {
  const router = useRouter();
  const { language } = useLanguage();
  const t = dict[language];

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [academyName, setAcademyName] = useState('');
  const [phone, setPhone] = useState('');

  // UI States
  const [error, setError] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const finalizeLogin = async (user: any) => {
    // Force role 'academy' in Firestore user document
    const userDocRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userDocRef);
    if (!userSnap.exists()) {
      await setDoc(userDocRef, {
        role: 'academy',
        name: user.displayName || name || '',
        email: user.email || email,
        academyName: academyName || (user.displayName ? `${user.displayName} Academy` : ''),
        phone: phone || '',
        createdAt: serverTimestamp()
      });
    }

    if (!user.emailVerified) {
      await signOut(auth);
      setUnverifiedEmail(user.email);
      return;
    }

    const idToken = await user.getIdToken();
    const sessionRes = await fetch('/api/auth/session', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
      headers: { 'Content-Type': 'application/json' }
    });

    if (sessionRes.ok) {
      router.push('/dashboard');
    } else {
      setError(language === 'ar' ? 'حدث خطأ أثناء الاتصال بالخادم. يرجى المحاولة لاحقاً.' : 'Connection error. Please try again.');
    }
  };

  const handleGoogleSignUp = async () => {
    setError('');
    setLoading(true);
    document.body.style.cursor = 'wait';
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      await finalizeLogin(userCredential.user);
    } catch (err: any) {
      console.error('Google Sign Up Error:', err);
      setError(language === 'ar' ? 'حدث خطأ أثناء الاتصال بجوجل: ' : 'Error connecting to Google: ' + (err.message || ''));
    } finally {
      document.body.style.cursor = 'default';
      setLoading(false);
    }
  };

  const hasItems = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
  const isPasswordValid = password === '' || Object.values(hasItems).every(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      
      // Update Auth Profile
      await updateProfile(cred.user, { displayName: name });
      
      // Save User Data to Firestore forcing role 'academy'
      await setDoc(doc(db, 'users', cred.user.uid), {
        role: 'academy',
        name,
        email,
        academyName,
        phone,
        createdAt: serverTimestamp()
      });
      
      await sendEmailVerification(cred.user);
      await signOut(auth);
      setUnverifiedEmail(cred.user.email || email);
    } catch (err: any) {
      if (err.code === 'auth/email-already-in-use') {
        setError(language === 'ar' ? 'المستخدم موجود مسبقاً. يرجى تسجيل الدخول.' : 'Email already in use. Please login.');
      } else {
        setError(language === 'ar' ? 'حدث خطأ أثناء التسجيل: ' + err.message : 'Registration error: ' + err.message);
      }
    } finally {
      setLoading(false);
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
          <Link href="/login" className="btn-primary" style={{ display: 'inline-block', width: '100%' }}>
            {t.loginBtn}
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <motion.div
        className="auth-card"
        style={{ maxWidth: '500px' }}
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <h1 className="auth-title" style={{ fontSize: '1.8rem', color: 'var(--primary-blue)' }}>
          {language === 'ar' ? 'إنشاء حساب أكاديمية جديد' : 'Create New Academy Account'}
        </h1>
        
        {error && <div className="error-msg">{error}</div>}

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
          <button type="button" onClick={handleGoogleSignUp} className="btn-secondary" disabled={loading} style={{ display: 'flex', gap: '10px', alignItems: 'center', width: '100%', justifyContent: 'center' }}>
            <svg width="20" height="20" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/><path fill="none" d="M0 0h48v48H0z"/></svg>
            {t.googleSignUpBtn} ({t.asManager})
          </button>
        </div>

        <div style={{ textAlign: 'center', margin: '15px 0', color: 'var(--text-light)' }}>{t.orUsingEmailRegister}</div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>{t.fullNameLabel}</label>
            <input type="text" required className="form-control" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="form-group">
            <label>{t.emailLabel}</label>
            <input type="email" required className="form-control" value={email} onChange={e => setEmail(e.target.value)} placeholder="example@email.com" />
          </div>
          <div className="form-group">
            <label>{t.academyNameParam}</label>
            <input type="text" required className="form-control" value={academyName} onChange={e => setAcademyName(e.target.value)} />
          </div>
          <div className="form-group">
            <label>{t.contactPhoneParam}</label>
            <input type="tel" required className="form-control" value={phone} onChange={e => setPhone(e.target.value)} />
          </div>

          <div className="form-group">
            <label>{t.passwordLabel}</label>
            <input type="password" required className="form-control" value={password} onChange={e => setPassword(e.target.value)} />
            {password.length > 0 && (
              <div style={{ marginTop: '10px', fontSize: '0.85rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                <span style={{ color: hasItems.length ? '#10b981' : '#ef4444', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>{hasItems.length ? <CheckCircle2 size={14} /> : <XCircle size={14} />} {t.pwdLength}</span>
                <span style={{ color: hasItems.upper ? '#10b981' : '#ef4444', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>{hasItems.upper ? <CheckCircle2 size={14} /> : <XCircle size={14} />} {t.pwdUpper}</span>
                <span style={{ color: hasItems.lower ? '#10b981' : '#ef4444', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>{hasItems.lower ? <CheckCircle2 size={14} /> : <XCircle size={14} />} {t.pwdLower}</span>
                <span style={{ color: hasItems.number ? '#10b981' : '#ef4444', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>{hasItems.number ? <CheckCircle2 size={14} /> : <XCircle size={14} />} {t.pwdNumber}</span>
                <span style={{ color: hasItems.special ? '#10b981' : '#ef4444', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>{hasItems.special ? <CheckCircle2 size={14} /> : <XCircle size={14} />} {t.pwdSpecial}</span>
              </div>
            )}
          </div>

          <button type="submit" disabled={loading || !isPasswordValid} className="btn-primary auth-btn" style={{ fontSize: '1.1rem', padding: '12px', opacity: (loading || !isPasswordValid) ? 0.6 : 1 }}>
            {loading ? t.creatingAccountLoading : `${t.registerBtn} (${t.asManager})`}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
