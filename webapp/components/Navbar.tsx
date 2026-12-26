'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { dict } from '@/lib/dictionaries';

export default function Navbar() {
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const { language, toggleLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const t = dict[language];

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => {
        if (data.user) {
          setIsLoggedIn(true);
        }
      })
      .catch(() => {});
  }, []);

  if (pathname?.startsWith('/dashboard')) return null;

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  };

  return (
    <nav className="navbar">
      <div className="container nav-content">
        <Link href="/" className="logo">
          <img src="/logo.png" alt="NadiTech Logo" className="animated-logo" style={{ height: '65px', objectFit: 'contain' }} />
        </Link>
        <div className="nav-links">
          {isLoggedIn ? (
            <>
              <Link href="/dashboard" className="btn-secondary">لوحة التحكم</Link>
              <button onClick={handleLogout} className="btn-primary">{t.navLogout}</button>
            </>
          ) : (
            <>
              <button
                onClick={toggleTheme}
                className="btn-secondary"
                style={{ padding: '8px 12px', fontSize: '1.2rem', display: 'flex', alignItems: 'center' }}
                title={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
              >
                {theme === 'dark' ? '☀️' : '🌙'}
              </button>
              <Link href="/login" className="btn-secondary">{t.navLogin}</Link>
              <Link href="/register" className="btn-primary">{t.navRegister}</Link>
            </>
          )}
          <button
            onClick={toggleLanguage}
            className="btn-secondary"
            style={{ padding: '8px 16px', marginLeft: language === 'ar' ? 0 : '10px', marginRight: language === 'ar' ? '10px' : 0, borderRadius: '8px' }}>
            {language === 'ar' ? 'English' : 'عربي'}
          </button>
        </div>
      </div>
    </nav>
  );
}
