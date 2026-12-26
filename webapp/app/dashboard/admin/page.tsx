'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { dict } from '@/lib/dictionaries';

export default function AdminDashboard() {
  const { language } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const t = dict[language];
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/admin/stats');
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    };
    fetchStats();
  }, []);

  if (loading) return <div className="container" style={{ padding: '50px', textAlign: 'center' }}>{t.loadingText}</div>;

  if (!stats) return <div className="container error-msg">{t.adminUnauthorized}</div>;

  return (
    <motion.div
      className="dashboard-container container"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
         <h1 className="dashboard-title">{t.adminDashboardTitle}</h1>
         <button
            onClick={toggleTheme}
            className="v0-icon-btn"
            style={{ width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', borderRadius: '50%' }}
            title={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
          >
            {theme === 'dark' ? <Sun size={18} strokeWidth={2} /> : <Moon size={18} strokeWidth={2} />}
          </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">{t.totalCommissionsLabel}</div>
          <div className="stat-value" style={{ color: '#0ea5e9' }}>{stats.totalCommission.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">{t.totalSubscribersAdminLabel}</div>
          <div className="stat-value">{stats.totalSubscriptions}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">{t.registeredAcademiesAdminLabel}</div>
          <div className="stat-value">{stats.totalAcademies}</div>
        </div>
        <div className="stat-card">
           <div className="stat-label">{t.totalTraineesAdminLabel}</div>
           <div className="stat-value">{stats.totalTrainees}</div>
        </div>
      </div>
    </motion.div>
  );
}
