'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';
import { dict } from '@/lib/dictionaries';
import AnimatedCounter from '@/components/AnimatedCounter';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';

export default function Home() {
  const router = useRouter();
  const { language } = useLanguage();
  const t = dict[language];

  // Request modal & form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [academyName, setAcademyName] = useState('');
  const [managerName, setManagerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [sports, setSports] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await addDoc(collection(db, 'academy_registration_requests'), {
        academyName,
        managerName,
        email,
        phone,
        sports,
        description,
        createdAt: serverTimestamp()
      });
      setSuccessMsg(t.requestSuccessMsg || 'تم إرسال طلبك بنجاح!');
      // Reset form
      setAcademyName('');
      setManagerName('');
      setEmail('');
      setPhone('');
      setSports('');
      setDescription('');
      setTimeout(() => {
        setIsModalOpen(false);
        setSuccessMsg('');
      }, 3500);
    } catch (err: any) {
      console.error('Error submitting academy request:', err);
      setErrorMsg(language === 'ar' ? 'حدث خطأ أثناء إرسال الطلب. يرجى المحاولة لاحقاً.' : 'Error submitting request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        try {
          const userRef = doc(db, 'users', currentUser.uid);
          const userDoc = await getDoc(userRef);
          if (userDoc.exists()) {
            const role = userDoc.data().role?.toLowerCase();
            if (role === 'trainee') {
              router.replace('/dashboard/trainee');
            } else if (role === 'academy' || role === 'manager') {
              router.replace('/dashboard');
            }
          }
        } catch (err) {
          console.error('Error verifying user role on home mount:', err);
        }
      }
    });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
        }
      });
    }, { threshold: 0.15 });

    const hiddenElements = document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale');
    hiddenElements.forEach(el => observer.observe(el));

    return () => {
      unsubAuth();
      observer.disconnect();
    };
  }, [router]);

  return (
    <div className="landing-page">
      <header className="hero-section">
        <div className="container hero-content">
          <div className="hero-logo-placeholder reveal-scale">
            <img src="/logo.png" alt="NadiTech Logo" className="animated-logo" style={{ height: '120px', objectFit: 'contain', marginBottom: '15px' }} />
          </div>
          <h1 className="hero-title reveal">{t.heroTitle}</h1>
          <p className="hero-subtitle reveal delay-1">
            {t.heroSubtitle}
          </p>
          <div className="hero-actions reveal delay-2">
            <Link href="/register?role=TRAINEE" className="btn-primary-lg">{t.btnTrainee}</Link>
          </div>
        </div>
        <div className="hero-bg-shapes">
          <div className="shape shape-1"></div>
          <div className="shape shape-2"></div>
        </div>
      </header>

      {/* Madrasati-like Statistics Banner */}
      <section className="stats-banner-section reveal">
        <div className="container">
          <div className="platform-stats-grid">
            <div className="platform-stat-item reveal-scale delay-1">
              <span className="stat-number"><AnimatedCounter value={1200} suffix="+" /></span>
              <span className="stat-text">{t.statAcademies}</span>
            </div>
            <div className="platform-stat-item reveal-scale delay-2">
              <span className="stat-number"><AnimatedCounter value={50000} suffix="+" /></span>
              <span className="stat-text">{t.statTrainees}</span>
            </div>
            <div className="platform-stat-item reveal-scale delay-3">
              <span className="stat-number"><AnimatedCounter value={150} suffix="+" /></span>
              <span className="stat-text">{t.statEvents}</span>
            </div>
            <div className="platform-stat-item reveal-scale delay-4">
              <span className="stat-number"><AnimatedCounter value={24} suffix="/7" /></span>
              <span className="stat-text">{t.statSupport}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="features-section container">
        <div className="feature-card reveal delay-1">
          <div className="feature-icon">🏅</div>
          <h3>{t.feat1Title}</h3>
          <p>{t.feat1Desc}</p>
        </div>
        <div className="feature-card reveal delay-2">
          <div className="feature-icon">⚡</div>
          <h3>{t.feat2Title}</h3>
          <p>{t.feat2Desc}</p>
        </div>
        <div className="feature-card reveal delay-3">
          <div className="feature-icon">📈</div>
          <h3>{t.feat3Title}</h3>
          <p>{t.feat3Desc}</p>
        </div>
      </section>

      {/* Events and Updates Section */}
      <section className="events-section container">
        <h2 className="section-title reveal">{t.eventsTitle}</h2>
        <div className="events-grid">
          <div className="event-card reveal-left delay-1">
            <div className="event-date">15 {language === 'ar' ? 'مارس' : 'Mar'} 2026</div>
            <h4>{t.event1Title}</h4>
            <p>{t.event1Desc}</p>
            <Link href="#" className="read-more">{t.readMore}</Link>
          </div>
          <div className="event-card reveal-left delay-2">
            <div className="event-date">10 {language === 'ar' ? 'مارس' : 'Mar'} 2026</div>
            <h4>{t.event2Title}</h4>
            <p>{t.event2Desc}</p>
            <Link href="#" className="read-more">{t.readMore}</Link>
          </div>
          <div className="event-card reveal-left delay-3">
            <div className="event-date">5 {language === 'ar' ? 'مارس' : 'Mar'} 2026</div>
            <h4>{t.event3Title}</h4>
            <p>{t.event3Desc}</p>
            <Link href="#" className="read-more">{t.readMore}</Link>
          </div>
        </div>
      </section>

      {/* Important / Related Links Section */}
      <section className="important-links-section">
        <div className="container">
          <h2 className="section-title text-center text-white reveal">{t.linksTitle}</h2>
          <div className="links-flex reveal delay-1">
            <Link href="#" className="gov-link reveal-scale delay-1">{t.link1}</Link>
            <Link href="#" className="gov-link reveal-scale delay-2">{t.link2}</Link>
            <Link href="#" className="gov-link reveal-scale delay-3">{t.link3}</Link>
            <Link href="#" className="gov-link reveal-scale delay-4">{t.link4}</Link>
          </div>
        </div>
      </section>

      {/* Academy CTA Section */}
      <section className="academy-cta-section reveal">
        <div className="container">
          <h2 className="cta-title">{t.ctaWaitingTitle}</h2>
          <p className="cta-desc">{t.ctaWaitingDesc}</p>
          <button onClick={() => setIsModalOpen(true)} className="btn-primary-lg btn-glow" style={{ fontSize: '1.2rem', padding: '16px 40px' }}>
            {t.btnRegisterAcademyRequest}
          </button>
        </div>
      </section>

      {/* Madrasati-like Comprehensive Footer */}
      <footer className="main-footer">
        <div className="container footer-content">
          <div className="footer-col reveal-right delay-1">
            <img src="/logo.png" alt="NadiTech Logo" style={{ height: '60px', marginBottom: '15px', filter: 'brightness(0) invert(1)' }} />
            <p className="footer-about">{t.footerAbout}</p>
          </div>
          <div className="footer-col reveal-right delay-2">
            <h3>{t.footerQuickLinks}</h3>
            <ul>
              <li><Link href="/">{t.footerHome}</Link></li>
              <li><Link href="/register">{t.footerRegister}</Link></li>
              <li><Link href="/login">{t.footerLogin}</Link></li>
              <li><Link href="#">{t.footerTerms}</Link></li>
            </ul>
          </div>
          <div className="footer-col reveal-right delay-3">
            <h3>{t.footerMedia}</h3>
            <ul>
              <li><Link href="#">{t.footerNews}</Link></li>
              <li><Link href="#">{t.statEvents}</Link></li>
              <li><Link href="#">{t.footerFAQ}</Link></li>
            </ul>
          </div>
          <div className="footer-col reveal-right delay-4">
            <h3>{t.footerContact}</h3>
            <ul className="contact-list">
              <li>{t.footerEmail}</li>
              <li>{t.footerPhone}</li>
              <li>{t.footerHours}</li>
            </ul>
            <div className="social-links">
              <div className="social-icon">X</div>
              <div className="social-icon">in</div>
              <div className="social-icon">YT</div>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p>{t.footerRights}</p>
        </div>
      </footer>

      {/* Academy Registration Request Modal */}
      {isModalOpen && (
        <div className="modal-overlay academy-request-modal" style={{ zIndex: 99999 }}>
          <div className="modal-content" style={{ maxWidth: '550px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, color: 'var(--primary-blue)' }}>{t.modalAcademyRequestTitle}</h2>
              <button 
                onClick={() => { setIsModalOpen(false); setErrorMsg(''); setSuccessMsg(''); }} 
                style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-light)' }}
              >
                ×
              </button>
            </div>
            
            {successMsg && (
              <div style={{ color: '#047857', background: '#d1fae5', padding: '15px', borderRadius: '8px', marginBottom: '20px', textAlign: 'center', border: '1px solid #a7f3d0', fontWeight: 'bold' }}>
                {successMsg}
              </div>
            )}
            
            {errorMsg && <div className="error-msg">{errorMsg}</div>}
            
            {!successMsg && (
              <form onSubmit={handleSubmitRequest}>
                <div className="form-group">
                  <label>{t.academyNameLabel}</label>
                  <input 
                    type="text" 
                    required 
                    className="form-control" 
                    value={academyName} 
                    onChange={e => setAcademyName(e.target.value)} 
                  />
                </div>
                
                <div className="form-group">
                  <label>{t.academyManagerNameLabel}</label>
                  <input 
                    type="text" 
                    required 
                    className="form-control" 
                    value={managerName} 
                    onChange={e => setManagerName(e.target.value)} 
                  />
                </div>
                
                <div className="form-group">
                  <label>{t.emailLabel}</label>
                  <input 
                    type="email" 
                    required 
                    className="form-control" 
                    value={email} 
                    onChange={e => setEmail(e.target.value)} 
                  />
                </div>
                
                <div className="form-group">
                  <label>{t.academyPhoneLabel}</label>
                  <input 
                    type="tel" 
                    required 
                    className="form-control" 
                    value={phone} 
                    onChange={e => setPhone(e.target.value)} 
                    placeholder="05xxxxxxx"
                  />
                </div>
                
                <div className="form-group">
                  <label>{t.academySportsLabel}</label>
                  <input 
                    type="text" 
                    required 
                    className="form-control" 
                    value={sports} 
                    onChange={e => setSports(e.target.value)} 
                    placeholder={language === 'ar' ? 'كرة قدم، كرة سلة، سباحة...' : 'Football, Basketball, Swimming...'}
                  />
                </div>
                
                <div className="form-group">
                  <label>{t.academyDescriptionLabel}</label>
                  <textarea 
                    rows={3} 
                    className="form-control" 
                    value={description} 
                    onChange={e => setDescription(e.target.value)} 
                    style={{ resize: 'vertical' }}
                  />
                </div>
                
                <div className="modal-footer" style={{ marginTop: '20px' }}>
                  <button 
                    type="button" 
                    className="btn-secondary" 
                    onClick={() => { setIsModalOpen(false); setErrorMsg(''); setSuccessMsg(''); }} 
                    disabled={loading}
                  >
                    {t.cancelBtn}
                  </button>
                  <button 
                    type="submit" 
                    className="btn-primary" 
                    disabled={loading}
                  >
                    {loading ? t.savingBtn : t.submitRequestBtn}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
