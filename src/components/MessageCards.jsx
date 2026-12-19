import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Heart, RotateCcw, Sparkles } from 'lucide-react';

const MESSAGES = [
  "You're more special than you realize.",
  'Never doubt your own worth.',
  'Your smile has its own magic.',
  'You deserve genuine happiness.',
  'Please never change the beautiful parts of yourself.',
  'Even on your difficult days, you are enough.',
  'Life is a little more beautiful with people like you in it.',
];

export default function MessageCards({ onNext }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [seenAll, setSeenAll] = useState(false);

  const handleRevealNext = () => {
    if (currentIndex < MESSAGES.length - 1) {
      const next = currentIndex + 1;
      setCurrentIndex(next);
      if (next === MESSAGES.length - 1) {
        setSeenAll(true);
      }
    } else {
      setCurrentIndex(0);
    }
  };

  return (
    <motion.section
      className="scene-stage"
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -18, filter: 'blur(10px)' }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      style={{ gap: '0.9rem' }}
    >
      <div className="scene-eyebrow">Chapter IV • Little Reminders</div>
      <h2 className="scene-title gradient-title glow-text">
        Things I Want You To Remember
      </h2>
      <p className="scene-subtitle">
        Tap the card to reveal the next little note, one quiet reminder at a time.
      </p>

      <div className="card-stack-wrap">
        {/* Subtle stacked card silhouettes behind the active card */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '14px -8px -10px 8px',
            borderRadius: '26px',
            border: '1px solid rgba(216, 180, 254, 0.14)',
            background: 'rgba(20, 10, 38, 0.45)',
            transform: 'rotate(3deg)',
            zIndex: 0,
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '8px 6px -4px -6px',
            borderRadius: '26px',
            border: '1px solid rgba(244, 114, 182, 0.16)',
            background: 'rgba(24, 12, 46, 0.55)',
            transform: 'rotate(-2.2deg)',
            zIndex: 1,
          }}
        />

        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            className="remember-card"
            onClick={handleRevealNext}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleRevealNext();
              }
            }}
            initial={{ opacity: 0, y: 24, rotate: -2, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, y: -26, rotate: 2, scale: 0.94 }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -4, scale: 1.015 }}
            whileTap={{ scale: 0.985 }}
            style={{ zIndex: 2 }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontSize: '0.72rem',
                letterSpacing: '0.24em',
                textTransform: 'uppercase',
                color: 'rgba(249, 168, 212, 0.78)',
                marginBottom: '1.2rem',
              }}
            >
              <Heart size={12} fill="#f472b6" color="#f472b6" />
              <span>
                Note {currentIndex + 1} of {MESSAGES.length}
              </span>
            </div>

            <p className="remember-card-quote glow-text">
              &ldquo;{MESSAGES[currentIndex]}&rdquo;
            </p>

            <div
              style={{
                marginTop: '1.7rem',
                fontSize: '0.78rem',
                color: 'rgba(216, 198, 240, 0.56)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
              }}
            >
              {currentIndex < MESSAGES.length - 1 ? (
                <>
                  <Sparkles size={12} />
                  <span>Tap for the next card</span>
                </>
              ) : (
                <>
                  <RotateCcw size={12} />
                  <span>Tap to read them again</span>
                </>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Progress dots */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.2rem' }}>
        {MESSAGES.map((_, idx) => (
          <button
            key={idx}
            type="button"
            aria-label={`Show note ${idx + 1}`}
            onClick={() => {
              setCurrentIndex(idx);
              if (idx === MESSAGES.length - 1) setSeenAll(true);
            }}
            style={{
              width: idx === currentIndex ? '24px' : '8px',
              height: '8px',
              borderRadius: '999px',
              border: 'none',
              cursor: 'pointer',
              background:
                idx === currentIndex
                  ? 'linear-gradient(90deg, #c084fc, #f472b6)'
                  : idx < currentIndex
                    ? 'rgba(244, 114, 182, 0.45)'
                    : 'rgba(255, 255, 255, 0.16)',
              transition: 'all 0.3s ease',
            }}
          />
        ))}
      </div>

      <button
        type="button"
        className="btn-celestial"
        onClick={onNext}
        style={{
          opacity: seenAll ? 1 : 0.92,
        }}
      >
        <span>One last thing, Gonu</span>
        <ArrowRight size={16} />
      </button>
    </motion.section>
  );
}

