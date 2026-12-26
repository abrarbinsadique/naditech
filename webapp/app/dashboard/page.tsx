'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { collection, doc, getDoc, onSnapshot, addDoc, query, orderBy, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { dict } from '@/lib/dictionaries';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, ClipboardList, Star, Users, Sun, Moon, Sparkles, Award, User, FileText, CheckCircle2 } from 'lucide-react';

// Custom Modal Component
function Modal({ isOpen, title, onClose, onSubmit, children, loading, cancelBtn, saveBtn, savingBtn }: any) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="modal-overlay"
          style={{ zIndex: 9999 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className="modal-content"
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            <h2>{title}</h2>
            <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
              <div className="modal-body">{children}</div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>{cancelBtn}</button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? savingBtn : saveBtn}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { language, toggleLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const t = dict[language];
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('home');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };
  
  // Collections Data
  const [sports, setSports] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [evals, setEvals] = useState<any[]>([]);
  const [coaches, setCoaches] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);

  // Modals visibility
  const [modals, setModals] = useState({ sport: false, plan: false, eval: false, coach: false });
  const [loading, setLoading] = useState({ sport: false, plan: false, eval: false, coach: false });

  // Forms Data
  const [sportName, setSportName] = useState('');
  const [planForm, setPlanForm] = useState({ name: '', sportId: '', level: 'مبتدئ', price: '', description: '' }); 
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [evalForm, setEvalForm] = useState({ traineeName: '', notes: '', fitnessLevel: 5, discipline: 5 });
  const [coachForm, setCoachForm] = useState({ name: '', specialty: '', role: '' });
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [insightText, setInsightText] = useState('');
  const [isInsightLoading, setIsInsightLoading] = useState(false);

  // Auth & Real-Time Subscriptions
  useEffect(() => {
    setPlanForm(p => ({ ...p, level: t.levelBeginner || 'مبتدئ' }));
  }, [t.levelBeginner]);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        // Role Check before loading Manager data
        const userRef = doc(db, 'users', currentUser.uid);
        const userDoc = await getDoc(userRef);
        const role = userDoc.exists() ? userDoc.data().role?.toLowerCase() : '';
        
        if (role !== 'academy' && role !== 'manager') {
          router.replace('/');
          return;
        }

        setUser(currentUser);
        setDoc(userRef, { email: currentUser.email }, { merge: true });
        const uid = currentUser.uid;
        
        const unsubSports = onSnapshot(query(collection(db, `users/${uid}/sports_categories`), orderBy('createdAt', 'desc')), (snap) => setSports(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
        const unsubPlans = onSnapshot(query(collection(db, `users/${uid}/training_plans`), orderBy('createdAt', 'desc')), (snap) => setPlans(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
        const unsubEvals = onSnapshot(query(collection(db, `users/${uid}/trainee_evaluations`), orderBy('createdAt', 'desc')), (snap) => setEvals(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
        const unsubCoaches = onSnapshot(query(collection(db, `users/${uid}/coaches`), orderBy('createdAt', 'desc')), (snap) => setCoaches(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
        
        // Fetch Subscriptions (for Revenue and Activity) where academyId == uid
        const { where } = await import('firebase/firestore');
        const unsubSubs = onSnapshot(query(collection(db, 'subscriptions'), where('academyId', '==', uid)), (snap) => {
          setSubscriptions(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        });

        // Fetch Notifications
        const unsubNotifs = onSnapshot(query(collection(db, `users/${uid}/notifications`), orderBy('createdAt', 'desc')), (snap) => {
          setNotifications(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        });

        return () => { unsubSports(); unsubPlans(); unsubEvals(); unsubCoaches(); unsubSubs(); unsubNotifs(); };
      } else {
        setUser(null);
        fetch('/api/auth/logout', { method: 'POST' }).then(() => {
          router.push('/login');
        });
      }
    });
    return () => unsubAuth();
  }, [router]);

  const toggleModal = (modalName: string, state: boolean) => setModals(prev => ({ ...prev, [modalName]: state }));

  const handleAddSport = async () => {
    if (!sportName) return;
    setLoading(p => ({ ...p, sport: true }));
    try {
      await addDoc(collection(db, `users/${user.uid}/sports_categories`), { name: sportName, createdAt: serverTimestamp() });
      toggleModal('sport', false);
      setSportName('');
    } finally { setLoading(p => ({ ...p, sport: false })); }
  };

  const handleAddPlan = async () => {
    if (!planForm.name || !planForm.sportId) return;
    setLoading(p => ({ ...p, plan: true }));
    try {
      await addDoc(collection(db, `users/${user.uid}/training_plans`), { ...planForm, price: parseFloat(planForm.price) || 0, createdAt: serverTimestamp() });
      toggleModal('plan', false);
      setPlanForm({ name: '', sportId: '', level: t.levelBeginner, price: '', description: '' });
    } finally { setLoading(p => ({ ...p, plan: false })); }
  };

  const handleEnhanceWithAI = async () => {
    if (!planForm.name || !planForm.sportId) {
      alert(language === 'ar' ? 'يرجى إدخال اسم الرياضة واسم الخطة أولاً.' : 'Please enter sport and plan name first.');
      return;
    }
    const sportNameStr = sports.find(s => s.id === planForm.sportId)?.name || '';
    setIsEnhancing(true);
    try {
      const res = await fetch('/api/ai/generate-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: planForm.name, sportName: sportNameStr, level: planForm.level, language })
      });
      const data = await res.json();
      if (res.ok && data) {
        setPlanForm(prev => ({ ...prev, description: data.description || prev.description, price: data.price || prev.price }));
      } else {
         console.error(data.error);
         alert(language === 'ar' ? 'حدث خطأ في توليد المحتوى الذكي.' : 'AI generation error.');
      }
    } catch (error) {
       console.error(error);
    }
    setIsEnhancing(false);
  };

  const handleAddEval = async () => {
    if (!evalForm.traineeName || !evalForm.notes) return;
    setLoading(p => ({ ...p, eval: true }));
    try {
      await addDoc(collection(db, `users/${user.uid}/trainee_evaluations`), { ...evalForm, createdAt: serverTimestamp() });
      toggleModal('eval', false);
      setEvalForm({ traineeName: '', notes: '', fitnessLevel: 5, discipline: 5 });
    } finally { setLoading(p => ({ ...p, eval: false })); }
  };

  const handleAddCoach = async () => {
    if (!coachForm.name || !coachForm.specialty || !coachForm.role) return;
    setLoading(p => ({ ...p, coach: true }));
    try {
      await addDoc(collection(db, `users/${user.uid}/coaches`), { ...coachForm, createdAt: serverTimestamp() });
      toggleModal('coach', false);
      setCoachForm({ name: '', specialty: '', role: '' });
    } finally { setLoading(p => ({ ...p, coach: false })); }
  };

  if (!user) return <div style={{ padding: '50px', textAlign: 'center' }}>{t.dashLoading || 'جاري تحميل اللوحة...'}</div>;

  // Recent Activity Compiler
  const allActivities = [...plans.map(p => ({ ...p, type: 'plan', label: t.newActivityPlan })), 
                         ...evals.map(e => ({ ...e, type: 'eval', label: t.newActivityEval })),
                         ...coaches.map(c => ({ ...c, type: 'coach', label: t.newActivityCoach })),
                         ...subscriptions.map(s => ({ ...s, type: 'sub', label: 'اشتراك جديد', name: `اشترك ${s.trainee?.name || ''} في ${s.planName || ''}` }))]
                         .sort((a, b) => {
                            const dateA = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : new Date(a.createdAt).getTime();
                            const dateB = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : new Date(b.createdAt).getTime();
                            return dateB - dateA;
                         }).slice(0, 5);

  const getLocalDate = (ts: any) => {
    if (!ts) return 'Now';
    if (ts.toDate) return ts.toDate().toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US');
    return new Date(ts).toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US');
  };

  const currentRevenue = subscriptions.reduce((sum, sub) => sum + (parseFloat(sub.price) || 0), 0);
  const unreadNotificationsCount = notifications.filter(n => !n.isRead).length;

  const generateSmartInsights = async () => {
    setIsInsightLoading(true);
    try {
      const res = await fetch('/api/ai/smart-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          metrics: {
            revenue: currentRevenue,
            activeTrainees: evals.length,
            totalPlans: plans.length + sports.length,
            totalCoaches: coaches.length
          }
        })
      });
      const data = await res.json();
      if (res.ok && data.insight) {
        setInsightText(data.insight);
      } else {
        setInsightText(language === 'ar' ? 'فشل في توليد التحليل الذكي.' : 'Failed to generate insight.');
      }
    } catch {
      setInsightText(language === 'ar' ? 'خطأ في النظام.' : 'System error.');
    }
    setIsInsightLoading(false);
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? t.goodMorning : t.goodEvening;
  const managerName = user?.displayName || user?.email?.split('@')[0] || '';

  return (
    <div className="v0-dashboard-layout" style={{ direction: language === 'ar' ? 'rtl' : 'ltr' }}>
      {/* SIDEBAR */}
      <aside className={`v0-sidebar ${isSidebarOpen ? 'open' : 'collapsed'}`}>
        <div className="v0-sidebar-header">
          <Link href="/" title={language === 'ar' ? 'العودة للرئيسية' : 'Back to Home'} style={{ display: 'flex', alignItems: 'center', margin: isSidebarOpen ? '0' : '0 auto' }}>
            {isSidebarOpen ? (
              <img src="/logo.png" alt="Logo" style={{height: '50px', objectFit: 'contain'}} />
            ) : (
              <img src="/logo.png" alt="Logo" style={{height: '32px', objectFit: 'contain'}} />
            )}
          </Link>
        </div>
        
        <nav className="v0-sidebar-nav">
          <button className={`v0-nav-link ${activeTab === 'home' ? 'active' : ''}`} onClick={() => setActiveTab('home')} title={t.homeNav}>
            <span className="nav-icon" style={{ display: 'flex', alignItems: 'center' }}><Home size={20} strokeWidth={2} /></span>
            {isSidebarOpen && <span className="nav-label">{t.homeNav}</span>}
          </button>
          <button className={`v0-nav-link ${activeTab === 'plans' ? 'active' : ''}`} onClick={() => setActiveTab('plans')} title={t.plansNav}>
            <span className="nav-icon" style={{ display: 'flex', alignItems: 'center' }}><ClipboardList size={20} strokeWidth={2} /></span>
            {isSidebarOpen && <span className="nav-label">{t.plansNav}</span>}
          </button>
          <button className={`v0-nav-link ${activeTab === 'evals' ? 'active' : ''}`} onClick={() => setActiveTab('evals')} title={t.evalsNav}>
            <span className="nav-icon" style={{ display: 'flex', alignItems: 'center' }}><Star size={20} strokeWidth={2} /></span>
            {isSidebarOpen && <span className="nav-label">{t.evalsNav}</span>}
          </button>
          <button className={`v0-nav-link ${activeTab === 'coaches' ? 'active' : ''}`} onClick={() => setActiveTab('coaches')} title={t.coachesNav}>
            <span className="nav-icon" style={{ display: 'flex', alignItems: 'center' }}><Users size={20} strokeWidth={2} /></span>
            {isSidebarOpen && <span className="nav-label">{t.coachesNav}</span>}
          </button>
        </nav>

        {isSidebarOpen && (
          <div className="v0-sidebar-footer">
            <div className="v0-profile-card">
              <div className="v0-avatar">{user.email?.charAt(0).toUpperCase()}</div>
              <div className="v0-profile-info">
                <span className="v0-profile-name">{user.email?.split('@')[0]}</span>
                <span className="v0-profile-role">{t.academyManagerRole}</span>
              </div>
            </div>
          </div>
        )}

        {/* Collapse / Expand Toggle */}
        <button className="v0-sidebar-toggle" onClick={() => setIsSidebarOpen(!isSidebarOpen)} title={isSidebarOpen ? 'طي القائمة' : 'توسيع القائمة'}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            {isSidebarOpen 
              ? <><polyline points="11 17 6 12 11 7"></polyline><polyline points="18 17 13 12 18 7"></polyline></>
              : <><polyline points="13 17 18 12 13 7"></polyline><polyline points="6 17 11 12 6 7"></polyline></>
            }
          </svg>
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <main className="v0-main-content">
        {/* TOP HEADER */}
        <header className="v0-top-header">
          <div className="v0-header-left">
            <div>
              <h2 style={{margin: 0, fontSize: '1.4rem', color: 'var(--text-main)', fontWeight: 'bold'}}>{greeting}، {managerName}</h2>
              <p style={{margin: '5px 0 0 0', color: 'var(--text-light)', fontSize: '0.95rem'}}>{t.academySummaryDesc}</p>
            </div>
          </div>
          <div className="v0-header-right" style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
            <button
              onClick={toggleLanguage}
              className="v0-icon-btn"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '1.1rem', color: 'var(--primary-blue)', border: '1px solid var(--outline-variant)', background: 'var(--surface-container-lowest)' }}
              title={language === 'ar' ? 'Switch to English' : 'التبديل للعربية'}
            >
              {language === 'ar' ? 'EN' : 'ع'}
            </button>
            <button
              onClick={toggleTheme}
              className="v0-icon-btn"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}
              title={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
            >
              {theme === 'dark' ? <Sun size={18} strokeWidth={2} /> : <Moon size={18} strokeWidth={2} />}
            </button>
            <div style={{ position: 'relative' }}>
              <button onClick={() => setIsNotificationsOpen(!isNotificationsOpen)} className="v0-icon-btn" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title={t.notificationsTitle || 'الإشعارات'}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>
                {unreadNotificationsCount > 0 && <span style={{ position: 'absolute', top: '0', right: '0', background: '#e11d48', width: '10px', height: '10px', borderRadius: '50%', border: '2px solid white' }}></span>}
              </button>
              {isNotificationsOpen && (
                <div className="fade-in v0-profile-menu" style={{ position: 'absolute', top: '100%', left: language === 'ar' ? 0 : 'auto', right: language === 'en' ? 0 : 'auto', marginTop: '10px', background: 'var(--surface-container-lowest)', border: '1px solid var(--outline-variant)', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', width: '280px', zIndex: 100, overflow: 'hidden' }}>
                  <div style={{ padding: '15px', borderBottom: '1px solid var(--surface-container-high)', background: 'var(--surface-container-low)' }}>
                    <p style={{ margin: 0, fontWeight: 'bold', color: 'var(--text-main)' }}>{t.notificationsTitle || 'الإشعارات'}</p>
                  </div>
                  <div style={{ maxHeight: '250px', overflowY: 'auto' }}>
                    {notifications.length === 0 ? (
                      <div style={{ padding: '15px', textAlign: 'center', color: 'var(--text-light)', fontSize: '0.9rem' }}>لا توجد إشعارات حالياً</div>
                    ) : (
                      notifications.slice(0, 10).map((n, i) => (
                        <div key={i} style={{ padding: '12px 15px', borderBottom: '1px solid var(--surface-container-high)', background: n.isRead ? 'none' : 'rgba(52,211,153,0.1)', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                           <strong style={{ color: 'var(--text-main)', fontSize: '0.9rem' }}>{n.title}</strong>
                           <span style={{ color: 'var(--text-light)', fontSize: '0.85rem' }}>{n.message}</span>
                           <small style={{ color: '#94a3b8', fontSize: '0.75rem' }}>{getLocalDate(n.createdAt)}</small>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            
            <button className="v0-icon-btn" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }} title={t.personalSettingsTitle}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
            </button>
            <button className="v0-icon-btn" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title={t.ordersCartTitle}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path><path d="M3 6h18"></path><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
              <span style={{ position: 'absolute', top: '-2px', right: language === 'ar' ? '-2px' : 'auto', left: language === 'en' ? '-2px' : 'auto', background: '#e11d48', color: 'white', fontSize: '11px', fontWeight: 'bold', width: '18px', height: '18px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid white' }}>0</span>
            </button>
            <div style={{ position: 'relative' }}>
              <button onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)} className="v0-icon-btn" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--outline-variant)', background: 'var(--surface-container-lowest)' }} title={t.profileTitle}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
              </button>
              {isProfileMenuOpen && (
                <div className="fade-in v0-profile-menu" style={{ position: 'absolute', top: '100%', left: language === 'ar' ? 0 : 'auto', right: language === 'en' ? 0 : 'auto', marginTop: '10px', background: 'var(--surface-container-lowest)', border: '1px solid var(--outline-variant)', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', width: '220px', zIndex: 100, overflow: 'hidden' }}>
                  <div style={{ padding: '15px', borderBottom: '1px solid var(--surface-container-high)', background: 'var(--surface-container-low)' }}>
                    <p style={{ margin: 0, fontWeight: 'bold', color: 'var(--text-main)' }}>{managerName}</p>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-light)', wordBreak: 'break-all' }}>{user?.email}</p>
                  </div>
                  <button onClick={() => { setIsProfileMenuOpen(false); alert('Settings under development'); }} style={{ width: '100%', padding: '12px 15px', background: 'none', border: 'none', borderBottom: '1px solid var(--surface-container-high)', textAlign: language === 'ar' ? 'right' : 'left', cursor: 'pointer', color: 'var(--text-light)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {t.accountSettings}
                  </button>
                  <button onClick={handleLogout} style={{ width: '100%', padding: '12px 15px', background: 'none', border: 'none', textAlign: language === 'ar' ? 'right' : 'left', cursor: 'pointer', color: '#e11d48', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {t.logoutBtn}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="v0-content-body">
          {activeTab === 'home' && (
            <div className="fade-in">
              {/* STATS CARDS */}
              <div className="v0-stats-grid">
                <div className="v0-stat-card animate-slide-up">
                   <div className="v0-stat-title">{t.currentRevenueLabel}</div>
                   <div className="v0-stat-value" style={{ color: 'var(--primary-green)' }}>{currentRevenue.toLocaleString()} <span style={{fontSize: '1rem', color:'var(--text-light)', fontWeight: 'normal'}}>{t.sar}</span></div>
                </div>
                <div className="v0-stat-card animate-slide-up delay-100">
                   <div className="v0-stat-title">{language === 'ar' ? 'عمولة المنصة (2.5%)' : 'Platform Commission (2.5%)'}</div>
                   <div className="v0-stat-value" style={{ color: 'var(--secondary)' }}>{(currentRevenue * 0.025).toLocaleString()} <span style={{fontSize: '1rem', color:'var(--text-light)', fontWeight: 'normal'}}>{t.sar}</span></div>
                </div>
                <div className="v0-stat-card animate-slide-up delay-200">
                   <div className="v0-stat-title">{t.availableSportsPlansLabel}</div>
                   <div className="v0-stat-value">{plans.length + sports.length}</div>
                </div>
                <div className="v0-stat-card animate-slide-up delay-300">
                   <div className="v0-stat-title">{t.traineeManagementLabel}</div>
                   <div className="v0-stat-value">{evals.length}</div>
                </div>
                <div className="v0-stat-card animate-slide-up delay-400">
                   <div className="v0-stat-title">{t.coachesStaffLabel}</div>
                   <div className="v0-stat-value">{coaches.length}</div>
                </div>
              </div>

              {/* RECENT ACTIVITY & CHARTS */}
              <div className="v0-layout-row">
                <div className="v0-card v0-activity-feed">
                   <h3 className="v0-card-title">{t.latestActivityTitle}</h3>
                   {allActivities.length === 0 ? <p className="v0-text-muted">{t.noActivityMsg}</p> : (
                     <div className="v0-timeline">
                       {allActivities.map((act, i) => (
                         <div key={i} className="v0-timeline-item">
                           <div className="v0-timeline-icon">
                             {act.type === 'plan' ? <FileText size={18} strokeWidth={2} /> : act.type === 'eval' ? <Star size={18} strokeWidth={2} /> : act.type === 'coach' ? <Users size={18} strokeWidth={2} /> : <CheckCircle2 size={18} strokeWidth={2} />}
                           </div>
                           <div className="v0-timeline-content">
                             <h4>{act.label}</h4>
                             <p>{act.name || act.traineeName}</p>
                             <span className="v0-time">{getLocalDate(act.createdAt)}</span>
                           </div>
                         </div>
                       ))}
                     </div>
                   )}
                </div>
                <div className="v0-card v0-chart-placeholder" style={{ background: 'linear-gradient(145deg, var(--surface-container-highest), var(--surface-container-low))', border: '1px solid var(--outline-variant)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                    <h3 className="v0-card-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Sparkles size={18} strokeWidth={2} style={{ color: '#00A896' }} /> 
                      {language === 'ar' ? 'التحليلات الذكية' : 'AI Smart Insights'}
                    </h3>
                    <button 
                       onClick={generateSmartInsights} 
                       disabled={isInsightLoading}
                       style={{ background: 'var(--primary-blue)', color: 'white', border: 'none', padding: '6px 15px', borderRadius: '20px', fontSize: '0.8rem', cursor: isInsightLoading ? 'not-allowed' : 'pointer', opacity: isInsightLoading ? 0.7 : 1, transition: '0.2s', fontWeight: 'bold' }}
                    >
                      {isInsightLoading ? (language === 'ar' ? 'يتم التحليل...' : 'Analyzing...') : (language === 'ar' ? 'توليد تحليل ذكي' : 'Ask AI Analyst')}
                    </button>
                  </div>
                  
                  <div style={{ 
                    display: 'flex', 
                    alignItems: insightText ? 'flex-start' : 'center', 
                    justifyContent: insightText ? 'flex-start' : 'center', 
                    minHeight: '140px', 
                    background: 'var(--surface-container-lowest)', 
                    borderRadius: '10px', 
                    color: insightText ? 'var(--text-main)' : 'var(--text-light)', 
                    textAlign: insightText ? (language === 'ar' ? 'right' : 'left') : 'center', 
                    padding: '20px',
                    fontSize: '1.05rem',
                    lineHeight: '1.6',
                    border: '1px solid rgba(139, 92, 246, 0.2)'
                  }}>
                    {insightText ? (
                       <div className="fade-in" style={{ letterSpacing: '0.3px' }}>
                         {insightText}
                       </div>
                    ) : (
                       <div style={{ fontSize: '0.95rem' }}>
                         {language === 'ar' ? 'اضغط على الزر أعلاه لقراءة بيانتك للحصول على توصية ذكية.' : 'Click the button above to analyze your metrics and get an AI recommendation.'}
                       </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'plans' && (
            <div className="fade-in v0-card">
              <div className="flex-between m-b-20">
                <h3 className="v0-card-title">{t.plansNav}</h3>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button className="btn-secondary" onClick={() => toggleModal('sport', true)}>{t.addSportBtn}</button>
                  <button className="btn-primary" onClick={() => toggleModal('plan', true)}>{t.addPlanBtn}</button>
                </div>
              </div>
              
              <div className="grid-cards">
                {sports.length === 0 ? <div className="empty-state">{t.noSportsMsg}</div> : sports.map(sport => (
                    <div key={sport.id} className="saas-card">
                      <h3 className="card-title text-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Award size={20} strokeWidth={2} /> {sport.name}</h3>
                      <hr style={{ margin: '15px 0', border: 'none', borderTop: '1px solid var(--surface-container-high)' }} />
                      <h4 style={{ fontSize: '0.9rem', color: 'var(--text-light)', marginBottom: '10px' }}>{t.plansTitle}</h4>
                      <ul className="plan-list">
                        {plans.filter(p => p.sportId === sport.id).map(plan => (
                          <li key={plan.id} className="plan-item">
                            <strong>{plan.name}</strong><span className="badge">{plan.level}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {activeTab === 'evals' && (
            <div className="fade-in v0-card">
              <div className="flex-between m-b-20">
                <h3 className="v0-card-title">{t.evaluationsTitle}</h3>
                <button className="btn-primary" onClick={() => toggleModal('eval', true)}>{t.newEvalBtn}</button>
              </div>
              <div className="grid-cards">
                {evals.length === 0 ? <div className="empty-state">{t.noEvalsMsg}</div> : evals.map((ev, i) => (
                    <div key={ev.id || i} className="saas-card eval-card animate-slide-up" style={{ animationDelay: `${i * 80}ms` }}>
                      <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><User size={20} strokeWidth={2} /> {ev.traineeName}</h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', margin: '12px 0 8px 0', fontSize: '0.9rem', color: 'var(--text-light)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span>{t.evalFitnessLabel}:</span>
                          <span style={{ color: '#f59e0b', display: 'inline-flex', gap: '2px' }}>
                            {[1,2,3,4,5].map(s => <Star key={s} size={15} fill={s <= (ev.fitnessLevel || 5) ? '#f59e0b' : 'none'} stroke="#f59e0b" />)}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span>{t.evalDisciplineLabel}:</span>
                          <span style={{ color: '#f59e0b', display: 'inline-flex', gap: '2px' }}>
                            {[1,2,3,4,5].map(s => <Star key={s} size={15} fill={s <= (ev.discipline || 5) ? '#f59e0b' : 'none'} stroke="#f59e0b" />)}
                          </span>
                        </div>
                      </div>
                      <div className="eval-notes" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}><FileText size={16} strokeWidth={2} style={{ marginTop: '4px', flexShrink: 0 }} /> <span>"{ev.notes}"</span></div>
                      <div className="eval-date">{getLocalDate(ev.createdAt)}</div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {activeTab === 'coaches' && (
            <div className="fade-in v0-card">
              <div className="flex-between m-b-20">
                <h3 className="v0-card-title">{t.coachesManagementTitle}</h3>
                <button className="btn-primary" onClick={() => toggleModal('coach', true)}>{t.addCoachBtn}</button>
              </div>
              <div className="table-responsive animate-slide-up delay-200">
                <table className="saas-table">
                  <thead><tr><th>{t.coachNameTh}</th><th>{t.coachRoleLabel}</th><th>{t.coachSpecialtyTh}</th><th>{t.joinDateTh}</th></tr></thead>
                  <tbody>
                    {coaches.map((c, i) => (
                      <tr key={c.id || i}>
                        <td><strong>{c.name}</strong></td>
                        <td><span className="badge" style={{ background: 'var(--surface-container-high)', color: 'var(--text-main)' }}>{c.role || (language === 'ar' ? 'مدرب' : 'Coach')}</span></td>
                        <td><span className="badge-blue">{c.specialty}</span></td>
                        <td>{getLocalDate(c.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* MODALS */}
      <Modal isOpen={modals.sport} title={t.modalAddSport} onClose={() => toggleModal('sport', false)} onSubmit={handleAddSport} loading={loading.sport} cancelBtn={t.cancelBtn} saveBtn={t.saveBtn} savingBtn={t.savingBtn}>
        <div className="form-group"><label>{t.sportNameLabel}</label><input type="text" required className="form-control" value={sportName} onChange={e => setSportName(e.target.value)} /></div>
      </Modal>
      <Modal isOpen={modals.plan} title={t.modalAddPlan} onClose={() => toggleModal('plan', false)} onSubmit={handleAddPlan} loading={loading.plan} cancelBtn={t.cancelBtn} saveBtn={t.saveBtn} savingBtn={t.savingBtn}>
        <div className="form-group"><label>{t.assocSportLabel}</label><select required className="form-control" value={planForm.sportId} onChange={e => setPlanForm({...planForm, sportId: e.target.value})}><option value="">{t.selectSportOpt}</option>{sports.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <div className="form-group"><label>{t.planNameLabel}</label><input type="text" required className="form-control" value={planForm.name} onChange={e => setPlanForm({...planForm, name: e.target.value})} /></div>
        <div className="form-group"><label>{t.levelLabel}</label><select className="form-control" value={planForm.level} onChange={e => setPlanForm({...planForm, level: e.target.value})}><option value={t.levelBeginner}>{t.levelBeginner}</option><option value={t.levelAdvanced}>{t.levelAdvanced}</option></select></div>
        
        <div className="form-group" style={{ position: 'relative' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
             <label style={{ margin: 0 }}>{(t as any).planDescriptionLabel || 'وصف الخطة'}</label>
             <button type="button" onClick={handleEnhanceWithAI} disabled={isEnhancing} style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none', color: '#8b5cf6', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold' }}>
               {isEnhancing ? (language === 'ar' ? 'يتم التوليد...' : 'Generating...') : <><Sparkles size={14} strokeWidth={2} /> {language === 'ar' ? 'تحسين بالذكاء الاصطناعي' : 'Enhance with AI'}</>}
             </button>
          </div>
          <textarea rows={3} placeholder={language === 'ar' ? 'وصف تسويقي وتفصيلي للمتدربين...' : 'Marketing description...'} className="form-control" value={planForm.description} onChange={e => setPlanForm({...planForm, description: e.target.value})} style={{ resize: 'vertical' }} />
        </div>

        <div className="form-group"><label>{t.priceLabel || 'سعر الاشتراك'}</label><input type="number" min="0" required className="form-control" value={planForm.price} onChange={e => setPlanForm({...planForm, price: e.target.value})} /></div>
      </Modal>
      <Modal isOpen={modals.eval} title={t.modalAddEval} onClose={() => toggleModal('eval', false)} onSubmit={handleAddEval} loading={loading.eval} cancelBtn={t.cancelBtn} saveBtn={t.saveBtn} savingBtn={t.savingBtn}>
        <div className="form-group"><label>{t.traineeNameLabel}</label><input type="text" required className="form-control" value={evalForm.traineeName} onChange={e => setEvalForm({...evalForm, traineeName: e.target.value})} /></div>
        
        <div className="form-group">
          <label style={{ marginBottom: '8px', display: 'block' }}>{t.evalFitnessLabel}</label>
          <div style={{ display: 'flex', gap: '8px', fontSize: '1.8rem', color: '#f59e0b', margin: '5px 0' }}>
            {[1, 2, 3, 4, 5].map((star) => (
              <span
                key={star}
                style={{ cursor: 'pointer', transition: 'transform 0.1s' }}
                onClick={() => setEvalForm({ ...evalForm, fitnessLevel: star })}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.25)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
              >
                {star <= evalForm.fitnessLevel ? '★' : '☆'}
              </span>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label style={{ marginBottom: '8px', display: 'block' }}>{t.evalDisciplineLabel}</label>
          <div style={{ display: 'flex', gap: '8px', fontSize: '1.8rem', color: '#f59e0b', margin: '5px 0' }}>
            {[1, 2, 3, 4, 5].map((star) => (
              <span
                key={star}
                style={{ cursor: 'pointer', transition: 'transform 0.1s' }}
                onClick={() => setEvalForm({ ...evalForm, discipline: star })}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.25)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
              >
                {star <= evalForm.discipline ? '★' : '☆'}
              </span>
            ))}
          </div>
        </div>

        <div className="form-group"><label>{t.technicalEvalLabel}</label><textarea required className="form-control" rows={4} value={evalForm.notes} onChange={e => setEvalForm({...evalForm, notes: e.target.value})} /></div>
      </Modal>
      <Modal isOpen={modals.coach} title={t.modalAddCoach} onClose={() => toggleModal('coach', false)} onSubmit={handleAddCoach} loading={loading.coach} cancelBtn={t.cancelBtn} saveBtn={t.saveBtn} savingBtn={t.savingBtn}>
        <div className="form-group"><label>{t.coachNameLabel}</label><input type="text" required className="form-control" value={coachForm.name} onChange={e => setCoachForm({...coachForm, name: e.target.value})} /></div>
        
        <div className="form-group">
          <label>{t.coachRoleLabel}</label>
          <select
            className="form-control"
            value={coachForm.role}
            onChange={(e) => setCoachForm({ ...coachForm, role: e.target.value })}
            required
          >
            <option value="">{language === 'ar' ? 'اختر الدور الوظيفي...' : 'Select role...'}</option>
            <option value={t.roleHeadCoach}>{t.roleHeadCoach}</option>
            <option value={t.roleAssistantCoach}>{t.roleAssistantCoach}</option>
            <option value={t.roleFitnessTrainer}>{t.roleFitnessTrainer}</option>
          </select>
        </div>

        <div className="form-group"><label>{t.specialtyLabel}</label><input type="text" required className="form-control" value={coachForm.specialty} onChange={e => setCoachForm({...coachForm, specialty: e.target.value})} /></div>
      </Modal>
    </div>
  );
}
