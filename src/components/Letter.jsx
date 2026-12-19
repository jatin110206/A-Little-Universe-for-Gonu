import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Heart } from 'lucide-react';

export const DEFAULT_LETTER_HEADING = 'Dear Gonu...';

export const DEFAULT_LETTER_CONTENT = `Pata nahi kaise shuru karun...

Kabhi kabhi life mein kuch log aise mil jaate hain jo dheere dheere hamari daily life ka ek beautiful part ban jaate hain.

Aur tum unhi logon mein se ek ho.

Shayad main har baar express nahi kar paata, but tumhari presence genuinely matter karti hai.

Tumse baat karna, random si conversations, chhoti chhoti baatein aur bina kisi reason ke smile kar dena... ye sab moments mere liye kaafi special hain.

I don't know what the future holds, aur na hi main koi bade bade promises karna chahta hoon.

Bas itna kehna hai ki tumhari khushi mere liye important hai.

Jab tum smile karti ho, I hope life gives you a thousand more reasons to smile.

Jab tum kabhi low feel karo, I hope tumhe yaad rahe ki tum jitna sochti ho usse kahin zyada amazing ho.

Tumhe hamesha woh happiness mile jo tum deserve karti ho.

And Gonu...

Thank you for being you.

Kuch logon ko explain nahi kiya ja sakta, bas unki presence feel hoti hai.

And you're one of those people.

Please, kabhi apni smile mat khona.

You are special. More than words can explain.

With lots of warmth,
Someone who genuinely cares about you. ❤️`;

export default function Letter({ letterText, onNext }) {
  const paragraphs = useMemo(
    () =>
      (letterText || DEFAULT_LETTER_CONTENT)
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean),
    [letterText]
  );

  const [paraIndex, setParaIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);

  const isComplete = paraIndex >= paragraphs.length;

  useEffect(() => {
    setParaIndex(0);
    setCharIndex(0);
  }, [letterText]);

  useEffect(() => {
    if (isComplete) return;

    const current = paragraphs[paraIndex];
    if (charIndex < current.length) {
      const ch = current[charIndex];
      const speed = ch === '.' || ch === ',' ? 42 : 16;
      const timer = setTimeout(() => setCharIndex((c) => c + 1), speed);
      return () => clearTimeout(timer);
    }

    const pause = setTimeout(() => {
      setParaIndex((p) => p + 1);
      setCharIndex(0);
    }, 260);

    return () => clearTimeout(pause);
  }, [isComplete, paraIndex, charIndex, paragraphs]);

  return (
    <motion.section
      className="scene-stage"
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -18, filter: 'blur(10px)' }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      style={{ gap: '1.3rem' }}
    >
      <div className="scene-eyebrow">Chapter II • Dil Se</div>
      <h2 className="scene-title gradient-title glow-text">A Letter Just For You</h2>

      <motion.div
        className="letter-outer"
        initial={{ scale: 0.97, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      >
        <article className="letter-paper">
          <div className="letter-inner">
            <div className="letter-meta">
              <span>Written quietly, from the heart</span>
              <span>For Gonu</span>
            </div>

            <h3 className="letter-heading">{DEFAULT_LETTER_HEADING}</h3>

            <div className="letter-flourish" aria-hidden="true">
              <Heart size={13} fill="rgba(180, 72, 112, 0.72)" color="rgba(180, 72, 112, 0.72)" />
              <span className="letter-flourish-line" />
            </div>

            <div className="letter-body">
              {paragraphs.map((para, idx) => {
                if (idx > paraIndex) return null;
                const isCurrent = idx === paraIndex && !isComplete;
                const text = isCurrent ? para.slice(0, charIndex) : para;
                const isLast = idx === paragraphs.length - 1;
                const isFirst = idx === 0;

                return (
                  <motion.p
                    key={idx}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35 }}
                    className={isLast ? 'letter-signature' : 'letter-paragraph'}
                    style={
                      isFirst
                        ? { fontStyle: 'italic', fontSize: 'clamp(1.26rem, 2.3vw, 1.48rem)', color: '#4d223e' }
                        : undefined
                    }
                  >
                    {text}
                    {isCurrent && <span className="letter-cursor" aria-hidden="true" />}
                  </motion.p>
                );
              })}
            </div>
          </div>

          <div className="letter-wax-seal" aria-hidden="true">
            <Heart size={20} fill="rgba(255, 232, 240, 0.92)" color="rgba(255, 232, 240, 0.92)" />
          </div>
        </article>
      </motion.div>

      <button type="button" className="btn-celestial" style={{ marginTop: '0.9rem' }} onClick={onNext}>
        <span>Make your own collage ✨</span>
        <ArrowRight size={16} />
      </button>
    </motion.section>
  );
}
