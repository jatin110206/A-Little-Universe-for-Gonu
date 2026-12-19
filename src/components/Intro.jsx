import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';

const LINES = [
  { text: 'Hey Gonu... ❤️', pauseAfter: 900, className: 'intro-line--hero' },
  { text: 'Ek chhoti si baat kehni thi tumse...', pauseAfter: 2000, className: 'intro-line--sub' },
  { text: 'Actually, words kabhi kabhi kam pad jaate hain...', pauseAfter: 1100, className: 'intro-line--sub' },
  { text: 'Toh socha, iss baar kuch alag banaya jaaye.', pauseAfter: 650, className: 'intro-line--final' },
];

export default function Intro({ onEnter }) {
  const [lineIndex, setLineIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [showButton, setShowButton] = useState(false);

  useEffect(() => {
    if (lineIndex >= LINES.length) {
      const btnTimer = setTimeout(() => setShowButton(true), 450);
      return () => clearTimeout(btnTimer);
    }

    const current = LINES[lineIndex];
    if (charCount < current.text.length) {
      const speed = lineIndex === 0 ? 78 : 48;
      const t = setTimeout(() => setCharCount((c) => c + 1), speed);
      return () => clearTimeout(t);
    }

    const pauseTimer = setTimeout(() => {
      setLineIndex((i) => i + 1);
      setCharCount(0);
    }, current.pauseAfter);

    return () => clearTimeout(pauseTimer);
  }, [lineIndex, charCount]);

  return (
    <motion.section
      className="scene-stage"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, filter: 'blur(14px)', scale: 1.03 }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      style={{ textAlign: 'center', gap: '1.1rem' }}
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.9 }}
        style={{
          fontSize: '0.72rem',
          letterSpacing: '0.32em',
          textTransform: 'uppercase',
          color: 'rgba(233, 213, 255, 0.5)',
          marginBottom: '0.9rem',
        }}
      >
        Ek Chhoti Si Surprise
      </motion.div>

      <div
        style={{
          maxWidth: '720px',
          minHeight: '250px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1.15rem',
        }}
      >
        {LINES.map((line, idx) => {
          if (idx > lineIndex) return null;
          const isCurrent = idx === lineIndex;
          const visibleText = isCurrent ? line.text.slice(0, charCount) : line.text;

          const isHero = idx === 0;
          const isLast = idx === LINES.length - 1;

          return (
            <motion.p
              key={idx}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className={isHero ? 'font-display glow-text gradient-title' : 'font-display'}
              style={{
                fontSize: isHero
                  ? 'clamp(2.8rem, 7vw, 4.9rem)'
                  : isLast
                    ? 'clamp(1.38rem, 2.8vw, 1.95rem)'
                    : 'clamp(1.22rem, 2.4vw, 1.65rem)',
                fontStyle: isHero ? 'normal' : 'italic',
                fontWeight: isHero ? 400 : 400,
                lineHeight: 1.35,
                color: isHero
                  ? undefined
                  : isLast
                    ? 'rgba(255, 240, 250, 0.94)'
                    : 'rgba(236, 224, 255, 0.8)',
                textShadow: isLast ? '0 0 24px rgba(244, 114, 182, 0.28)' : undefined,
                letterSpacing: isHero ? '0.02em' : '0.01em',
              }}
            >
              {visibleText}
              {isCurrent && (
                <span
                  aria-hidden="true"
                  style={{
                    display: 'inline-block',
                    width: '2px',
                    height: '0.9em',
                    marginLeft: '4px',
                    verticalAlign: '-0.12em',
                    background: 'rgba(249, 168, 212, 0.85)',
                    animation: 'blinkCursor 0.9s steps(2, start) infinite',
                  }}
                />
              )}
            </motion.p>
          );
        })}
      </div>

      <AnimatePresence>
        {showButton && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            style={{ marginTop: '2.2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.9rem' }}
          >
            <button type="button" className="btn-celestial" onClick={onEnter}>
              <span>There&apos;s something for you</span>
              <Sparkles size={17} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {!showButton && (
        <motion.button
          type="button"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.48 }}
          whileHover={{ opacity: 0.9 }}
          transition={{ delay: 1.4 }}
          onClick={() => {
            setLineIndex(LINES.length);
            setShowButton(true);
          }}
          style={{
            marginTop: '1.8rem',
            background: 'none',
            border: 'none',
            color: 'rgba(233, 213, 255, 0.65)',
            fontSize: '0.78rem',
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            cursor: 'pointer',
          }}
        >
          Reveal instantly
        </motion.button>
      )}
    </motion.section>
  );
}

