'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { dict } from '@/lib/dictionaries';
import { motion } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const { language, toggleLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const t = dict[language];

  useEffect(() => {
    let active = true;
    const syncAuth = async (fbUserPresent?: boolean) => {
      if (fbUserPresent === false) {
        if (active) setIsLoggedIn(false);
        return;
      }
      if (fbUserPresent === true) {
        if (active) setIsLoggedIn(true);
        return;
      }
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        const data = res.ok ? await res.json() : null;
        if (active) {
          setIsLoggedIn(Boolean(data?.user) || Boolean(auth.currentUser));
        }
      } catch {
        if (active) setIsLoggedIn(Boolean(auth.currentUser));
      }
    };

    const unsub = onAuthStateChanged(auth, (user) => {
      if (!active) return;
      if (user) {
        setIsLoggedIn(true);
      } else {
        // Double-check server cookie session before declaring logged out
        syncAuth();
      }
    });

    syncAuth();

    return () => {
      active = false;
      unsub();
    };
  }, [pathname]);

  if (pathname?.startsWith('/dashboard')) return null;

  const handleLogout = async () => {
    setIsLoggedIn(false);
    try {
      await signOut(auth);
    } catch {}
    await fetch('/api/auth/logout', { method: 'POST', cache: 'no-store' });
    window.location.href = '/login';
  };

  return (
    <motion.nav
      className="navbar"
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="container nav-content">
        <Link href="/" className="logo">
          <img src="/logo.png" alt="NadiTech Logo" className="animated-logo nav-logo-img" />
        </Link>
        <div className="nav-links">
          <button
            onClick={toggleTheme}
            className="btn-secondary nav-icon-toggle"
            title={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
            aria-label={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
          >
            {theme === 'dark' ? <Sun size={18} strokeWidth={2} /> : <Moon size={18} strokeWidth={2} />}
          </button>
          {isLoggedIn ? (
            <>
              <Link href="/dashboard" className="btn-secondary">لوحة التحكم</Link>
              <button onClick={handleLogout} className="btn-primary">{t.navLogout}</button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-secondary">{t.navLogin}</Link>
              <Link href="/register" className="btn-primary">{t.navRegister}</Link>
            </>
          )}
          <button
            onClick={toggleLanguage}
            className="btn-secondary nav-lang-btn"
          >
            {language === 'ar' ? 'English' : 'عربي'}
          </button>
        </div>
      </div>
    </motion.nav>
  );
}
