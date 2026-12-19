import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { createHeartParticles } from '../utils/particleEngine.js';

const INTRO_MESSAGES = [
  'Gonu...',
  'Har kisi ko apni life mein koi aisa insaan nahi milta jiske liye dil se kuch likhne ka mann kare.',
  'Main bas chahta hoon ki tum hamesha khush raho.',
  'Chahe life kitni bhi busy ho jaaye, apni smile aur apni beautiful personality kabhi mat khona.',
];

export default function FinalScene({ onReplay }) {
  const canvasRef = useRef(null);
  const [step, setStep] = useState(0);
  const [showFinal, setShowFinal] = useState(false);

  // Sequence the emotional messages softly (6 seconds each)
  useEffect(() => {
    if (showFinal) return;
    if (step < INTRO_MESSAGES.length - 1) {
      const t = setTimeout(() => setStep((s) => s + 1), 6000);
      return () => clearTimeout(t);
    }
    const pauseTimer = setTimeout(() => setShowFinal(true), 6000);
    return () => clearTimeout(pauseTimer);
  }, [step, showFinal]);

  // Thousands of glowing particles converging into a luminous beating heart
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let animId;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let particles = [];
    let orbiters = [];

    const setup = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const scale = Math.min(width, height) * 0.021;
      const count = width < 640 ? 1200 : 2100;
      particles = createHeartParticles(count, width / 2, height * 0.44, scale);

      orbiters = Array.from({ length: 140 }, () => ({
        angle: Math.random() * Math.PI * 2,
        radius: Math.min(width, height) * (0.28 + Math.random() * 0.46),
        speed: (0.0004 + Math.random() * 0.0009) * (Math.random() > 0.5 ? 1 : -1),
        size: 0.7 + Math.random() * 1.4,
        alpha: 0.18 + Math.random() * 0.5,
      }));
    };

    setup();
    window.addEventListener('resize', setup);

    const draw = (now) => {
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height * 0.44;
      const beat = 1 + Math.sin(now * 0.0024) * 0.032 + Math.sin(now * 0.0048) * 0.012;

      // Subtle galaxy ambient glow behind heart
      const aura = ctx.createRadialGradient(
        cx,
        cy,
        20,
        cx,
        cy,
        Math.min(width, height) * 0.48
      );
      aura.addColorStop(0, 'rgba(244, 114, 182, 0.16)');
      aura.addColorStop(0.45, 'rgba(192, 132, 252, 0.1)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, width, height);

      // Slow swirling galaxy orbit dust
      for (let i = 0; i < orbiters.length; i++) {
        const o = orbiters[i];
        o.angle += o.speed;
        const ox = cx + Math.cos(o.angle) * o.radius;
        const oy = cy + Math.sin(o.angle) * o.radius * 0.62;
        ctx.beginPath();
        ctx.arc(ox, oy, o.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(233, 213, 255, ${o.alpha})`;
        ctx.fill();
      }

      // Heart particle convergence
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const targetX = cx + (p.tx - cx) * beat;
        const targetY = cy + (p.ty - cy) * beat;

        const dx = targetX - p.x;
        const dy = targetY - p.y;
        p.vx = (p.vx + dx * 0.016) * 0.88;
        p.vy = (p.vy + dy * 0.016) * 0.88;
        p.x += p.vx;
        p.y += p.vy;

        const pulse = 0.68 + 0.32 * Math.sin(now * 0.0028 + p.phase);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color[0]}, ${p.color[1]}, ${p.color[2]}, ${p.alpha * pulse})`;
        ctx.fill();
      }

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', setup);
    };
  }, []);

  return (
    <motion.section
      className="scene-stage"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, filter: 'blur(12px)' }}
      transition={{ duration: 0.9 }}
      style={{
        paddingTop: '4.5rem',
        paddingBottom: '4.5rem',
        justifyContent: 'space-between',
        textAlign: 'center',
      }}
    >
      {/* Full-viewport heart formation canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      <div
        className="scene-eyebrow"
        style={{ position: 'relative', zIndex: 3, marginTop: '0.8rem' }}
      >
        Chapter V • Ek Aakhri Baat
      </div>

      {/* Centered floating message overlay */}
      <div
        style={{
          position: 'relative',
          zIndex: 3,
          maxWidth: '780px',
          minHeight: '280px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.2rem',
          borderRadius: '28px',
        }}
      >
        <AnimatePresence mode="wait">
          {!showFinal ? (
            <motion.div
              key={`msg-${step}`}
              initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -16, filter: 'blur(6px)' }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '1.2rem',
              }}
            >
              <p
                className="font-display glow-text"
                style={{
                  fontSize: step === 0 ? 'clamp(2.4rem, 6vw, 4rem)' : 'clamp(1.45rem, 3.1vw, 2.25rem)',
                  fontStyle: step === 0 ? 'normal' : 'italic',
                  lineHeight: 1.4,
                  color: '#fff9ff',
                  textShadow:
                    '0 2px 18px rgba(8, 2, 18, 0.92), 0 0 32px rgba(244, 114, 182, 0.36)',
                }}
              >
                {INTRO_MESSAGES[step]}
              </p>

              <button
                type="button"
                onClick={() => setShowFinal(true)}
                style={{
                  marginTop: '0.6rem',
                  background: 'none',
                  border: 'none',
                  color: 'rgba(233, 213, 255, 0.55)',
                  fontSize: '0.74rem',
                  letterSpacing: '0.18em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                }}
              >
                Skip to final words
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="final-reveal"
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '1.05rem',
              }}
            >
              <p
                className="font-display"
                style={{
                  fontSize: 'clamp(1.3rem, 2.8vw, 1.9rem)',
                  fontStyle: 'italic',
                  color: 'rgba(255, 240, 250, 0.92)',
                  textShadow: '0 2px 18px rgba(8, 2, 18, 0.95)',
                }}
              >
                Some people are not just a part of our story...
              </p>
              <p
                className="font-display"
                style={{
                  fontSize: 'clamp(1.45rem, 3.2vw, 2.25rem)',
                  color: '#fde7f3',
                  textShadow: '0 2px 22px rgba(8, 2, 18, 0.95), 0 0 28px rgba(244, 114, 182, 0.45)',
                }}
              >
                They become a beautiful reason to smile.
              </p>
              <h2
                className="font-display gradient-title glow-text-pink"
                style={{
                  marginTop: '0.6rem',
                  fontSize: 'clamp(2.2rem, 5.4vw, 3.8rem)',
                  fontWeight: 500,
                  lineHeight: 1.18,
                }}
              >
                Thank you for existing, Gonu. ❤️
              </h2>

              <motion.button
                type="button"
                className="btn-celestial"
                onClick={onReplay}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.65, duration: 0.7 }}
                style={{ marginTop: '1.5rem' }}
              >
                <span>Experience it again</span>
                <Sparkles size={16} />
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom dedication line */}
      <footer
        style={{
          position: 'relative',
          zIndex: 3,
          fontSize: '0.86rem',
          fontFamily: 'var(--font-display)',
          fontStyle: 'italic',
          color: 'rgba(233, 213, 255, 0.68)',
          maxWidth: '560px',
          lineHeight: 1.5,
          textShadow: '0 2px 12px rgba(8, 2, 18, 0.9)',
        }}
      >
        Made with a little creativity, lots of feelings, and a special place in someone&apos;s heart.
      </footer>
    </motion.section>
  );
}

