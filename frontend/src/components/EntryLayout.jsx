import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { lazyScene } from './3d/lazyScene';

const AuthScene = lazyScene(() => import('./3d/AuthScene'));

const FEATURES = [
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
        <circle cx="12" cy="12" r="5"/>
      </svg>
    ),
    label: 'Weather',
    desc: '7-day forecast with warnings for the field.',
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 20A7 7 0 0 1 9.8 6.9C15.5 4.9 17 3.5 19 2c1 2 2 4.5 2 8c0 5.5-4.5 10-10 10Z"/>
        <path d="M2 21c0-3 1.9-5.5 4.5-6.3"/>
      </svg>
    ),
    label: 'Crop Prediction',
    desc: 'Crops that suit your soil and climate values.',
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3"/>
        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
      </svg>
    ),
    label: 'Fertilizer',
    desc: 'Product and dose from the nutrients in your soil.',
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
    ),
    label: 'Farm Assistant',
    desc: 'Quick answers to common farming questions.',
  },
];

// The two halves of the first page: what the site offers, and a card for the way in.
export default function EntryLayout({ children }) {
  return (
    <div className="relative min-h-screen overflow-hidden flex">

      {/* Left panel — 3D scene */}
      <div className="hidden lg:flex lg:w-[55%] relative flex-col" style={{ background: '#040d08' }}>
        <Suspense fallback={null}>
          <AuthScene className="absolute inset-0" />
        </Suspense>

        {/* Gradient overlay bottom fade */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-black/20 pointer-events-none" />
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />

        {/* Brand overlay content */}
        <div className="relative z-10 flex flex-col h-full p-10 pb-12">
          {/* Logo */}
          <motion.div
            className="flex items-center gap-3"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(41,160,100,0.18)', border: '1px solid rgba(41,160,100,0.3)' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#41b878" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 20A7 7 0 0 1 9.8 6.9C15.5 4.9 17 3.5 19 2c1 2 2 4.5 2 8c0 5.5-4.5 10-10 10Z"/>
                <path d="M2 21c0-3 1.9-5.5 4.5-6.3"/>
              </svg>
            </div>
            <span className="text-white font-bold text-lg tracking-tight">Smart Agri Hub</span>
          </motion.div>

          {/* Hero copy */}
          <motion.div
            className="mt-auto"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
          >
            <p className="text-xs font-bold uppercase tracking-[0.22em] mb-3" style={{ color: '#41b878' }}>
              Precision Agriculture Platform
            </p>
            <h1 className="text-4xl xl:text-5xl font-extrabold text-white leading-[1.08] tracking-tight">
              Grow with clarity,<br/>
              <span style={{ color: '#7ad5a0' }}>act with confidence.</span>
            </h1>
            <p className="mt-4 text-sm leading-7 max-w-md" style={{ color: 'rgba(255,255,255,0.62)' }}>
              Weather, crop prediction, fertilizer planning and a farm assistant in one place.
            </p>

            {/* Feature pills */}
            <div className="mt-7 grid grid-cols-2 gap-3">
              {FEATURES.map((feat) => (
                <motion.div
                  key={feat.label}
                  className="rounded-2xl p-3.5 flex items-start gap-3"
                  style={{
                    background: 'rgba(7,20,13,0.65)',
                    border: '1px solid rgba(41,160,100,0.18)',
                    backdropFilter: 'blur(16px)',
                  }}
                  whileHover={{ scale: 1.02, borderColor: 'rgba(41,160,100,0.4)' }}
                >
                  <span style={{ color: '#41b878', flexShrink: 0 }}>{feat.icon}</span>
                  <div>
                    <p className="text-xs font-bold text-white mb-0.5">{feat.label}</p>
                    <p className="text-[11px] leading-4" style={{ color: 'rgba(255,255,255,0.5)' }}>{feat.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right panel — the way in */}
      <div
        className="flex-1 flex items-center justify-center px-6 py-10 lg:py-0"
        style={{ background: 'var(--bg-main)' }}
      >
        {/* Mobile logo */}
        <div className="lg:hidden absolute top-6 left-6 flex items-center gap-2">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-500">
            <path d="M11 20A7 7 0 0 1 9.8 6.9C15.5 4.9 17 3.5 19 2c1 2 2 4.5 2 8c0 5.5-4.5 10-10 10Z"/>
            <path d="M2 21c0-3 1.9-5.5 4.5-6.3"/>
          </svg>
          <span className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>Smart Agri Hub</span>
        </div>

        <motion.div
          className="w-full max-w-[400px]"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          {/* Card */}
          <div
            className="rounded-[28px] p-7 md:p-8"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-light)',
              borderTopColor: 'rgba(255,255,255,0.22)',
              boxShadow: '0 8px 48px var(--shadow-depth), 0 1px 0 rgba(255,255,255,0.1) inset',
              backdropFilter: 'blur(24px)',
            }}
          >
            {children}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
