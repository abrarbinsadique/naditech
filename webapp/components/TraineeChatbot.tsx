"use client";

import { useState, useRef, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, X } from 'lucide-react';

export default function TraineeChatbot({ plansContext }: { plansContext: any[] }) {
  const { language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{role: 'user' | 'model', text: string}[]>([]);
  const [inputVal, setInputVal] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const toggleChat = () => {
    if (!isOpen && messages.length === 0) {
       // Start with a greeting
       setMessages([{ role: 'model', text: language === 'ar' ? 'مرحباً! أنا ناديبوت، مساعدك الشخصي اليوم. كيف يمكنني مساعدتك في العثور على خطتك الرياضية؟' : 'Hello! I am NadiBot, your personal assistant. How can I help you find the perfect sports plan today?' }]);
    }
    setIsOpen(!isOpen);
  };

  const handleSend = async (overrideText?: string) => {
    const textToSend = overrideText || inputVal.trim();
    if (!textToSend) return;
    
    setMessages(prev => [...prev, { role: 'user', text: textToSend }]);
    if (!overrideText) setInputVal('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/ai/trainee-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          history: messages,
          plansContext,
          language
        })
      });
      const data = await res.json();
      if (res.ok && data.reply) {
         setMessages(prev => [...prev, { role: 'model', text: data.reply }]);
      } else {
         setMessages(prev => [...prev, { role: 'model', text: language === 'ar' ? 'عذراً، حدث خطأ في الاتصال.' : 'Sorry, connection error.' }]);
      }
    } catch {
       setMessages(prev => [...prev, { role: 'model', text: language === 'ar' ? 'عذراً، حدث خطأ في النظام.' : 'Sorry, a system error occurred.' }]);
    }
    setIsLoading(false);
  };

  return (
    <>
      {/* Trigger Button */}
      <motion.button
        onClick={toggleChat}
        whileHover={{ scale: 1.08, y: -2 }}
        whileTap={{ scale: 0.94 }}
        style={{
          position: 'fixed',
          bottom: '30px',
          right: language === 'ar' ? 'auto' : '30px',
          left: language === 'ar' ? '30px' : 'auto',
          width: '60px',
          height: '60px',
          borderRadius: '30px',
          background: 'linear-gradient(135deg, #00A896, #02C39A)',
          color: 'white',
          border: '1px solid rgba(255,255,255,0.4)',
          boxShadow: '0 12px 28px rgba(0, 168, 150, 0.4), inset 0 1px 0 rgba(255,255,255,0.45)',
          cursor: 'pointer',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
        className={isOpen ? "bounce-out" : "bounce-in"}
      >
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
      </motion.button>

      {/* Chat Window */}
      <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          style={{
          position: 'fixed',
          bottom: '100px',
          right: language === 'ar' ? 'auto' : '30px',
          left: language === 'ar' ? '30px' : 'auto',
          width: '320px',
          height: '450px',
          background: 'var(--card-bg)',
          backdropFilter: 'blur(24px) saturate(170%)',
          WebkitBackdropFilter: 'blur(24px) saturate(170%)',
          border: '1px solid rgba(255, 255, 255, 0.45)',
          borderRadius: '24px',
          boxShadow: '0 24px 50px rgba(11, 25, 44, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.6)',
          zIndex: 1000,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}>
          {/* Header */}
          <div style={{
            background: 'linear-gradient(135deg, #00A896, #1C527B)',
            padding: '15px 20px',
            color: 'white',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontWeight: 'bold'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Bot size={20} strokeWidth={2} />
              {language === 'ar' ? 'نادي‌بوت (تريبي)' : 'NadiBot (Beta)'}
            </div>
            <button onClick={toggleChat} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: '5px', display: 'flex', alignItems: 'center' }} aria-label="Close">
              <X size={18} strokeWidth={2.2} />
            </button>
          </div>

          {/* Messages Area */}
          <div style={{ flex: 1, padding: '15px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', background: 'var(--surface-container-low)' }}>
             {messages.map((m, i) => (
                <div key={i} style={{
                    alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                    background: m.role === 'user' ? '#8b5cf6' : 'var(--surface-container-highest)',
                    color: m.role === 'user' ? 'white' : 'var(--text-main)',
                    padding: '10px 14px',
                    borderRadius: '15px',
                    borderBottomRightRadius: m.role === 'user' ? '2px' : '15px',
                    borderBottomLeftRadius: m.role === 'model' ? '2px' : '15px',
                    maxWidth: '85%',
                    fontSize: '0.9rem',
                    lineHeight: '1.4'
                }}>
                   {m.text}
                </div>
             ))}
             {messages.length === 1 && !isLoading && (
                 <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-light)', margin: '0 0 5px 0' }}>{language === 'ar' ? 'أسئلة شائعة:' : 'Frequent Questions:'}</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      <button onClick={() => handleSend(language === 'ar' ? 'ما هي أرخص خطة تدريب؟' : 'What is the cheapest plan?')} style={{ background: 'var(--surface-container-high)', border: '1px solid var(--outline-variant)', borderRadius: '15px', padding: '6px 12px', fontSize: '0.8rem', color: 'var(--text-main)', cursor: 'pointer', transition: 'background 0.2s', textAlign: 'center' }}>
                        {language === 'ar' ? 'أرخص خطة تدريب؟' : 'Cheapest Plan?'}
                      </button>
                      <button onClick={() => handleSend(language === 'ar' ? 'ما هي الرياضات المتاحة لديكم؟' : 'What sports are available?')} style={{ background: 'var(--surface-container-high)', border: '1px solid var(--outline-variant)', borderRadius: '15px', padding: '6px 12px', fontSize: '0.8rem', color: 'var(--text-main)', cursor: 'pointer', transition: 'background 0.2s', textAlign: 'center' }}>
                        {language === 'ar' ? 'الرياضات المتاحة؟' : 'Available Sports?'}
                      </button>
                      <button onClick={() => handleSend(language === 'ar' ? 'هل يوجد خطط للمبتدئين؟' : 'Are there beginner plans?')} style={{ background: 'var(--surface-container-high)', border: '1px solid var(--outline-variant)', borderRadius: '15px', padding: '6px 12px', fontSize: '0.8rem', color: 'var(--text-main)', cursor: 'pointer', transition: 'background 0.2s', textAlign: 'center' }}>
                        {language === 'ar' ? 'خطط للمبتدئين؟' : 'Beginner Plans?'}
                      </button>
                    </div>
                 </div>
              )}
             {isLoading && (
                 <div style={{
                    alignSelf: 'flex-start',
                    background: 'var(--surface-container-highest)',
                    color: 'var(--text-light)',
                    padding: '10px 14px',
                    borderRadius: '15px',
                    borderBottomLeftRadius: '2px',
                    fontSize: '0.8rem'
                }}>
                   {language === 'ar' ? 'يكتب...' : 'Typing...'}
                </div>
             )}
             <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div style={{ padding: '15px', background: 'var(--surface-container-lowest)', borderTop: '1px solid var(--outline-variant)', display: 'flex', gap: '8px' }}>
             <input 
                type="text" 
                value={inputVal}
                onChange={e => setInputVal(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
                placeholder={language === 'ar' ? 'اسأل ناديبوت...' : 'Ask NadiBot...'}
                style={{ flex: 1, padding: '10px 15px', borderRadius: '20px', border: '1px solid var(--outline-variant)', background: 'var(--surface-container-low)', color: 'var(--text-main)', outline: 'none' }}
             />
             <button 
                onClick={() => handleSend()}
                disabled={isLoading || !inputVal.trim()}
                style={{ background: inputVal.trim() ? '#3b82f6' : 'var(--surface-container-high)', color: 'white', border: 'none', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: inputVal.trim() ? 'pointer' : 'not-allowed', transition: 'background 0.2s' }}
             >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
             </button>
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </>
  );
}
