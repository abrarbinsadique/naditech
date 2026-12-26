'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Award, Zap, TrendingUp } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { dict } from '@/lib/dictionaries';
import AnimatedCounter from '@/components/AnimatedCounter';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export default function Home() {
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
      observer.disconnect();
    };
  }, []);

  return (
    <div className="landing-page">
      <header className="hero-section">
        <div className="container hero-content">
          <motion.div
            className="hero-logo-placeholder"
            initial={{ opacity: 0, scale: 0.85, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            <img src="/logo.png" alt="NadiTech Logo" className="animated-logo" style={{ height: '120px', objectFit: 'contain', marginBottom: '15px' }} />
          </motion.div>
          <motion.h1
            className="hero-title"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          >
            {t.heroTitle}
          </motion.h1>
          <motion.p
            className="hero-subtitle"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {t.heroSubtitle}
          </motion.p>
          <motion.div
            className="hero-actions"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.36, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link href="/register?role=TRAINEE" className="btn-primary-lg">{t.btnTrainee}</Link>
            </motion.div>
          </motion.div>
        </div>
        <div className="hero-bg-shapes">
          <div className="shape shape-1"></div>
          <div className="shape shape-2"></div>
        </div>
      </header>

      {/* Madrasati-like Statistics Banner */}
      <motion.section
        className="stats-banner-section"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="container">
          <div className="platform-stats-grid">
            <motion.div className="platform-stat-item" initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, delay: 0.05 }}>
              <span className="stat-number"><AnimatedCounter value={1200} suffix="+" /></span>
              <span className="stat-text">{t.statAcademies}</span>
            </motion.div>
            <motion.div className="platform-stat-item" initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, delay: 0.12 }}>
              <span className="stat-number"><AnimatedCounter value={50000} suffix="+" /></span>
              <span className="stat-text">{t.statTrainees}</span>
            </motion.div>
            <motion.div className="platform-stat-item" initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, delay: 0.19 }}>
              <span className="stat-number"><AnimatedCounter value={150} suffix="+" /></span>
              <span className="stat-text">{t.statEvents}</span>
            </motion.div>
            <motion.div className="platform-stat-item" initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, delay: 0.26 }}>
              <span className="stat-number"><AnimatedCounter value={24} suffix="/7" /></span>
              <span className="stat-text">{t.statSupport}</span>
            </motion.div>
          </div>
        </div>
      </motion.section>

      <section className="features-section container">
        <motion.div
          className="feature-card"
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ y: -6 }}
        >
          <div className="feature-icon"><Award size={30} strokeWidth={2} /></div>
          <h3>{t.feat1Title}</h3>
          <p>{t.feat1Desc}</p>
        </motion.div>
        <motion.div
          className="feature-card"
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ y: -6 }}
        >
          <div className="feature-icon"><Zap size={30} strokeWidth={2} /></div>
          <h3>{t.feat2Title}</h3>
          <p>{t.feat2Desc}</p>
        </motion.div>
        <motion.div
          className="feature-card"
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, delay: 0.23, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ y: -6 }}
        >
          <div className="feature-icon"><TrendingUp size={30} strokeWidth={2} /></div>
          <h3>{t.feat3Title}</h3>
          <p>{t.feat3Desc}</p>
        </motion.div>
      </section>

      {/* Events and Updates Section */}
      <section className="events-section container">
        <motion.h2
          className="section-title"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
        >
          {t.eventsTitle}
        </motion.h2>
        <div className="events-grid">
          <motion.div className="event-card" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, delay: 0.05 }} whileHover={{ y: -5 }}>
            <div className="event-date">15 {language === 'ar' ? 'مارس' : 'Mar'} 2026</div>
            <h4>{t.event1Title}</h4>
            <p>{t.event1Desc}</p>
            <Link href="#" className="read-more">{t.readMore}</Link>
          </motion.div>
          <motion.div className="event-card" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, delay: 0.14 }} whileHover={{ y: -5 }}>
            <div className="event-date">10 {language === 'ar' ? 'مارس' : 'Mar'} 2026</div>
            <h4>{t.event2Title}</h4>
            <p>{t.event2Desc}</p>
            <Link href="#" className="read-more">{t.readMore}</Link>
          </motion.div>
          <motion.div className="event-card" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, delay: 0.23 }} whileHover={{ y: -5 }}>
            <div className="event-date">5 {language === 'ar' ? 'مارس' : 'Mar'} 2026</div>
            <h4>{t.event3Title}</h4>
            <p>{t.event3Desc}</p>
            <Link href="#" className="read-more">{t.readMore}</Link>
          </motion.div>
        </div>
      </section>

      {/* Important / Related Links Section */}
      <motion.section
        className="important-links-section"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6 }}
      >
        <div className="container">
          <h2 className="section-title text-center text-white">{t.linksTitle}</h2>
          <div className="links-flex">
            <motion.div whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.97 }}><Link href="#" className="gov-link">{t.link1}</Link></motion.div>
            <motion.div whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.97 }}><Link href="#" className="gov-link">{t.link2}</Link></motion.div>
            <motion.div whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.97 }}><Link href="#" className="gov-link">{t.link3}</Link></motion.div>
            <motion.div whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.97 }}><Link href="#" className="gov-link">{t.link4}</Link></motion.div>
          </div>
        </div>
      </motion.section>

      {/* Academy CTA Section */}
      <motion.section
        className="academy-cta-section"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6 }}
      >
        <div className="container">
          <h2 className="cta-title">{t.ctaWaitingTitle}</h2>
          <p className="cta-desc">{t.ctaWaitingDesc}</p>
          <motion.button
            onClick={() => setIsModalOpen(true)}
            className="btn-primary-lg btn-glow"
            style={{ fontSize: '1.2rem', padding: '16px 40px' }}
            whileHover={{ scale: 1.04, y: -2 }}
            whileTap={{ scale: 0.97 }}
          >
            {t.btnRegisterAcademyRequest}
          </motion.button>
        </div>
      </motion.section>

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
              <a href="#" className="social-icon social-x" aria-label="X">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
              </a>
              <a href="#" className="social-icon social-linkedin" aria-label="LinkedIn">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                </svg>
              </a>
              <a href="#" className="social-icon social-youtube" aria-label="YouTube">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
              </a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p>{t.footerRights}</p>
        </div>
      </footer>

      {/* Academy Registration Request Modal */}
      <AnimatePresence>
      {isModalOpen && (
        <motion.div
          className="modal-overlay academy-request-modal"
          style={{ zIndex: 99999 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className="modal-content"
            style={{ maxWidth: '550px' }}
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 18 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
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
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
