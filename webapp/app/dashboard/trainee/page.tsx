'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, query, where, onSnapshot, doc, getDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { dict } from '@/lib/dictionaries';
import TraineeChatbot from '@/components/TraineeChatbot';
import { motion, AnimatePresence } from 'framer-motion';
import { Compass, Bookmark, Sun, Moon, Trophy, ClipboardList } from 'lucide-react';

// Custom Modal Component for Trainee View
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
            <h2 style={{color: 'var(--primary-blue)', margin: 0, paddingBottom: '15px'}}>{title}</h2>
            <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
              <div className="modal-body" style={{lineHeight: '1.8', fontSize: '1rem', color: 'var(--text-light)'}}>{children}</div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>{cancelBtn}</button>
                <button type="submit" className="btn-success" disabled={loading}>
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

export default function TraineeDashboard() {
  const router = useRouter();
  const { language, toggleLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const t = dict[language];
  
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('explore');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  // Data States
  const [plans, setPlans] = useState<any[]>([]);
  const [sportFilter, setSportFilter] = useState('');
  const [mySubs, setMySubs] = useState<any[]>([]);
  
  // Modals & UI states
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [selectedPlan, setSelectedPlan] = useState<any>(null);
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    let unsubSubs: (() => void) | undefined;
    const unsubAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        try {
          const userRef = doc(db, 'users', currentUser.uid);
          const userDoc = await getDoc(userRef);
          const role = userDoc.exists() ? userDoc.data().role?.toLowerCase() : 'trainee';
          
          if (role === 'academy' || role === 'manager') {
            router.replace('/dashboard');
            return;
          }
          
          setUser(currentUser);
          
          const q = query(collection(db, 'subscriptions'), where('traineeId', '==', currentUser.uid));
          unsubSubs = onSnapshot(q, (snap) => {
             setMySubs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
          });
        } catch (err) {
          console.error('Error verifying role in trainee dashboard:', err);
        }
      } else {
        setUser(null);
        if (unsubSubs) unsubSubs();
        fetch('/api/auth/logout', { method: 'POST' }).then(() => router.push('/login'));
      }
    });
    return () => {
      unsubAuth();
      if (unsubSubs) unsubSubs();
    };
  }, [router]);

  useEffect(() => {
    fetchPlans('');
  }, []);

  const fetchPlans = async (sport: string) => {
    setLoading(true);
    const url = sport ? `/api/plans?sport=${encodeURIComponent(sport)}` : '/api/plans';
    try {
      const res = await fetch(url);
      const data = await res.json();
      setPlans(data);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleFilter = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPlans(sportFilter);
  };

  const confirmSubscription = async () => {
    if (!selectedPlan) return;
    setSubscribing(true);
    setMessage('');
    try {
      const res = await fetch('/api/subscriptions', {
        method: 'POST',
        body: JSON.stringify({ planId: selectedPlan.id, academyId: selectedPlan.managerId }),
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(t.subscribeSuccess);
        setSelectedPlan(null);
      } else {
        setMessage(data.error || t.subscribeError);
      }
    } catch (e) {
      setMessage(t.connectionError);
    }
    setSubscribing(false);
  };

  const handleLogout = async () => {
    try { 
      await signOut(auth); 
      await fetch('/api/auth/logout', { method: 'POST' }); 
      router.push('/login'); 
    } catch (err) {
      console.error('Logout failed', err);
    }
  };

  if (!user) return <div style={{ padding: '50px', textAlign: 'center' }}>{t.dashLoading || 'جاري تحميل اللوحة...'}</div>;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? t.goodMorning : t.goodEvening;
  const traineeName = user?.displayName || user?.email?.split('@')[0] || '';

  return (
    <div className="v0-dashboard-layout" style={{ direction: language === 'ar' ? 'rtl' : 'ltr' }}>
      {/* SIDEBAR */}
      <aside className={`v0-sidebar ${isSidebarOpen ? 'open' : 'closed'}`}>
        <div className="v0-sidebar-header">
          <Link href="/" title={language === 'ar' ? 'العودة للرئيسية' : 'Back to Home'} style={{ display: 'flex', alignItems: 'center' }}>
            <img src="/logo.png" alt="Logo" style={{height: '60px', objectFit: 'contain'}} />
          </Link>
          <button onClick={() => setIsSidebarOpen(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '1.5rem', cursor: 'pointer', padding: '0 10px' }}>×</button>
        </div>
        
        <nav className="v0-sidebar-nav">
          <button className={`v0-nav-link ${activeTab === 'explore' ? 'active' : ''}`} onClick={() => setActiveTab('explore')}>
            <Compass size={19} strokeWidth={2} /> <span>{t.exploreAcademies}</span>
          </button>
          <button className={`v0-nav-link ${activeTab === 'my_subs' ? 'active' : ''}`} onClick={() => setActiveTab('my_subs')}>
            <Bookmark size={19} strokeWidth={2} /> <span>{t.mySubscriptions}</span> <span className="badge-blue" style={language === 'ar' ? {marginRight: 'auto'} : {marginLeft: 'auto'}}>{mySubs.length}</span>
          </button>
        </nav>

        <div className="v0-sidebar-footer">
          <div className="v0-profile-card">
            <div className="v0-avatar">{user.email?.charAt(0).toUpperCase()}</div>
            <div className="v0-profile-info">
              <span className="v0-profile-name">{user.email?.split('@')[0]}</span>
              <span className="v0-profile-role">{t.studentAccountRole}</span>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="v0-main-content">
        {/* TOP HEADER */}
        <header className="v0-top-header">
          <div className="v0-header-left">
            <button className="v0-menu-btn" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>☰</button>
            <div>
              <h2 style={{margin: 0, fontSize: '1.4rem', color: 'var(--text-main)', fontWeight: 'bold'}}>{greeting}، {traineeName}</h2>
              <p style={{margin: '5px 0 0 0', color: 'var(--text-light)', fontSize: '0.95rem'}}>{t.traineeStartJourney}</p>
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
            <button className="v0-icon-btn" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title={t.notificationsTitle}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>
              {mySubs.length > 0 && <span style={{ position: 'absolute', top: '0', right: '0', background: '#e11d48', width: '10px', height: '10px', borderRadius: '50%', border: '2px solid white' }}></span>}
            </button>
            <div style={{ position: 'relative' }}>
              <button onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)} className="v0-icon-btn" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--outline-variant)', background: 'var(--surface-container-lowest)' }} title={t.profileTitle}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
              </button>
              {isProfileMenuOpen && (
                <div className="fade-in v0-profile-menu" style={{ position: 'absolute', top: '100%', left: language === 'ar' ? 0 : 'auto', right: language === 'en' ? 0 : 'auto', marginTop: '10px', background: 'var(--surface-container-lowest)', border: '1px solid var(--outline-variant)', borderRadius: '14px', boxShadow: 'var(--shadow-md)', width: '220px', zIndex: 100, overflow: 'hidden' }}>
                  <div style={{ padding: '15px', borderBottom: '1px solid var(--surface-container-high)', background: 'var(--surface-container-low)' }}>
                    <p style={{ margin: 0, fontWeight: 'bold', color: 'var(--text-main)' }}>{traineeName}</p>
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
          {message && <div className={`error-msg ${message.includes('نجاح') || message.includes('success') ? 'success' : ''}`} style={message.includes('نجاح') || message.includes('success') ? { background: '#d1fae5', color: '#065f46', border: '1px solid #34d399' } : {}}>{message}</div>}

          {activeTab === 'explore' && (
            <div className="fade-in">
              <div className="v0-card">
                <div className="flex-between m-b-20" style={{ alignItems: 'flex-start' }}>
                  <div>
                    <h3 className="v0-card-title">{t.exploreAcademiesTitle}</h3>
                    <p style={{ color: 'var(--text-light)', fontSize: '0.9rem', marginTop: '5px' }}>{t.exploreAcademiesDesc}</p>
                  </div>
                  <form onSubmit={handleFilter} style={{ display: 'flex', gap: '10px' }}>
                    <input 
                      type="text" 
                      placeholder={t.searchSport}
                      className="form-control" 
                      style={{ width: '220px', padding: '10px' }}
                      value={sportFilter}
                      onChange={e => setSportFilter(e.target.value)}
                    />
                    <button type="submit" className="btn-primary" style={{ padding: '0 20px' }}>{t.filterBtn}</button>
                  </form>
                </div>

                {loading ? (
                  <div style={{ textAlign: 'center', padding: '50px', color: '#94a3b8' }}>{t.loadingText}</div>
                ) : (
                  <div className="grid-cards">
                    {plans.length === 0 ? (
                      <div className="empty-state">{t.noAcademiesFound || 'لا توجد خطط متاحة حالياً'}</div>
                    ) : (
                      plans.map((plan, i) => (
                        <div key={plan.id} className="saas-card animate-slide-up" style={{ display: 'flex', flexDirection: 'column', height: '100%', animationDelay: `${i * 80}ms` }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '15px' }}>
                            <div style={{ width: '50px', height: '50px', borderRadius: '14px', background: 'rgba(0, 168, 150, 0.12)', color: '#00A896', border: '1px solid rgba(0, 168, 150, 0.22)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              {plan.sportName?.includes('قدم') || plan.sportName?.includes('سلة') || plan.sportName?.includes('تنس') ? <Trophy size={22} strokeWidth={2} /> : <ClipboardList size={22} strokeWidth={2} />}
                            </div>
                            <div>
                              <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-main)' }}>{plan.name}</h3>
                              <span className="badge-blue" style={{ marginTop: '5px', display: 'inline-block' }}>{plan.sportName} - {plan.level}</span>
                            </div>
                          </div>
                          <div style={{ marginTop: 'auto' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-light)' }}>
                              <span>أكاديمية:</span> <strong>{plan.academyName}</strong>
                            </div>
                            <button className="btn-success" style={{ width: '100%', marginTop: '10px' }} onClick={() => { setSelectedPlan(plan); setMessage(''); }}>
                              {t.subscribeAndEnrollBtn}
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'my_subs' && (
            <div className="fade-in v0-card animate-slide-up">
              <h3 className="v0-card-title m-b-20">{t.mySubscriptionsTitle}</h3>
              {mySubs.length === 0 ? (
                <div className="empty-state">{t.noSubscriptionsMsg}</div>
              ) : (
                <div className="table-responsive animate-slide-up delay-100">
                  <table className="saas-table">
                    <thead>
                      <tr>
                        <th>{t.subIdTh}</th>
                        <th>{t.startDateTh}</th>
                        <th>{t.pricePaidTh || 'المبلغ المدفوع'}</th>
                        <th>{t.statusTh}</th>
                        <th>{t.actionsTh}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mySubs.map((sub, i) => (
                        <tr key={sub.id || i} className="animate-slide-up" style={{ animationDelay: `${i * 60}ms` }}>
                          <td><strong>#{sub.id?.substring(0,6).toUpperCase()}</strong></td>
                          <td>{sub.createdAt?.toDate ? sub.createdAt.toDate().toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US') : 'Now'}</td>
                          <td><strong style={{ color: 'var(--primary-green)' }}>{sub.price ? `${sub.price} ${t.sar}` : t.dash}</strong></td>
                          <td>
                            <span className={sub.status === 'Completed' ? "badge-success" : "badge-warning"}>
                              {sub.status === 'Completed' ? t.statusCompleted : t.statusPending}
                            </span>
                          </td>
                          <td>
                            <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>{t.detailsBtn}</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* MODALS */}
      <Modal 
        isOpen={!!selectedPlan} 
        title={t.planDetailsTitle || 'تفاصيل الخطة الرياضية'} 
        onClose={() => setSelectedPlan(null)} 
        onSubmit={confirmSubscription} 
        loading={subscribing} 
        cancelBtn={t.cancelBtn} 
        saveBtn={t.confirmSubscribeBtn || 'تأكيد الاشتراك'} 
        savingBtn={t.savingBtn}>
        {selectedPlan && (
          <div style={{ padding: '0 10px' }}>
            <p><strong>{t.planNameLabel}:</strong> <span style={{color: 'var(--primary-blue)'}}>{selectedPlan.name}</span></p>
            <p><strong>{t.assocSportLabel || 'الرياضة'}:</strong> {selectedPlan.sportName}</p>
            <p><strong>{t.levelLabel}:</strong> {selectedPlan.level}</p>
            <p><strong>{t.academyManagerRole || 'الأكاديمية'}:</strong> {selectedPlan.academyName}</p>
            <hr style={{margin: '20px 0', border: 'none', borderTop: '1px solid var(--surface-container-high)'}} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--surface-container-low)', padding: '15px', borderRadius: '14px', border: '1px dashed var(--outline-variant)' }}>
               <span style={{fontWeight: 'bold'}}>{t.priceLabel || 'سعر الاشتراك'}:</span>
               <strong style={{ color: 'var(--primary-green)', fontSize: '1.4rem' }}>{selectedPlan.price} {t.sar}</strong>
            </div>
          </div>
        )}
      </Modal>

      <TraineeChatbot plansContext={plans} />
    </div>
  );
}
