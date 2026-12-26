'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { dict } from '@/lib/dictionaries';
import { useRouter } from 'next/navigation';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

type Subscription = {
  id: string;
  paymentStatus: string;
  commissionAmount: number;
  createdAt: string;
  trainee: {
    name: string;
    favoriteSport: string;
  };
};

export default function AcademyDashboard() {
  const router = useRouter();
  const { language } = useLanguage();
  const t = dict[language];
  const [user, setUser] = useState<any>(null);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        try {
          const userRef = doc(db, 'users', currentUser.uid);
          const userDoc = await getDoc(userRef);
          const role = userDoc.exists() ? userDoc.data().role?.toLowerCase() : '';
          
          if (role !== 'academy' && role !== 'manager') {
            router.replace('/');
            return;
          }
          
          setUser(currentUser);
          
          const res = await fetch('/api/subscriptions');
          const data = await res.json();
          if (Array.isArray(data)) {
             setSubscriptions(data);
          }
        } catch (e) {
          console.error(e);
        }
        setLoading(false);
      } else {
        setUser(null);
        router.push('/login');
      }
    });
    return () => unsubAuth();
  }, [router]);

  if (loading) return <div className="container" style={{ padding: '50px', textAlign: 'center' }}>{t.loadingText}</div>;

  const totalIncome = subscriptions.reduce((sum, sub) => sum + (sub.commissionAmount / 0.10), 0);
  const activeSubs = subscriptions.filter(s => s.paymentStatus === 'COMPLETED').length;

  return (
    <motion.div
      className="dashboard-container container"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="dashboard-header">
         <h1 className="dashboard-title">{t.academyDashboardTitle}</h1>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">{t.totalIncomeLabel}</div>
          <div className="stat-value">{totalIncome.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">{t.activeSubscribersLabel}</div>
          <div className="stat-value">{activeSubs}</div>
        </div>
        <div className="stat-card">
           <div className="stat-label">{t.totalPlatformSubscribersLabel}</div>
           <div className="stat-value">{subscriptions.length}</div>
        </div>
      </div>

      <h2 style={{ marginBottom: '20px', color: 'var(--primary-blue)' }}>{t.subscribersLogTitle}</h2>
      <table className="data-table">
        <thead>
          <tr>
            <th>{t.traineeNameTh}</th>
            <th>{t.favSportTh}</th>
            <th>{t.paymentStatusTh}</th>
            <th>{t.subscribeDateTh}</th>
          </tr>
        </thead>
        <tbody>
          {subscriptions.length === 0 ? (
            <tr><td colSpan={4} style={{ textAlign: 'center' }}>{t.noSubscribersFound}</td></tr>
          ) : (
            subscriptions.map(sub => (
              <tr key={sub.id}>
                <td>{sub.trainee?.name || t.unknown}</td>
                <td>{sub.trainee?.favoriteSport || t.dash}</td>
                <td><span className={`badge ${sub.paymentStatus.toLowerCase()}`}>{sub.paymentStatus === 'COMPLETED' ? t.statusCompleted : t.statusPending}</span></td>
                <td>{new Date(sub.createdAt).toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US')}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </motion.div>
  );
}
