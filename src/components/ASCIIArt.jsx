import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Upload,
  Sparkles,
  RefreshCw,
  ArrowRight,
  Heart,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Shuffle,
  Download,
} from 'lucide-react';
import {
  buildDefaultConstellationPortrait,
  buildParticlesFromImage,
  exportPortraitToPng,
  readAndCompressImage,
} from '../utils/imageProcessor.js';
import { ALL_PHOTOS } from '../data/photoList.js';

const CYCLE_SECONDS = 5;

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function ASCIIArt({ portraitSrc, onUploadPortrait, onClearPortrait, onNext }) {
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const particlesRef = useRef([]);
  const fontSizeRef = useRef(8);
  const currentImgRef = useRef(null);
  const mouseRef = useRef({ x: -9999, y: -9999, active: false });
  const dispersedRef = useRef(false);
  const startTimeRef = useRef(0);
  const loadTokenRef = useRef(0);
  const instantSnapRef = useRef(false);

  const [density, setDensity] = useState(164);
  const [particleCount, setParticleCount] = useState(0);
  const [isDispersed, setIsDispersed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Shuffle all 168 photos on load so every visit shows a fresh random order
  const [shuffledDeck, setShuffledDeck] = useState(() => shuffleArray(ALL_PHOTOS));
  const [slideIndex, setSlideIndex] = useState(0);
  const [autoCycle, setAutoCycle] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(CYCLE_SECONDS);

  const photoList = useMemo(() => {
    if (portraitSrc) {
      return [portraitSrc, ...shuffledDeck];
    }
    return shuffledDeck;
  }, [portraitSrc, shuffledDeck]);

  const activePhotoSrc = photoList[slideIndex % photoList.length];

  // Jump to uploaded photo immediately when a custom photo is added
  useEffect(() => {
    if (portraitSrc) {
      instantSnapRef.current = true;
      setSlideIndex(0);
      setSecondsLeft(CYCLE_SECONDS);
    }
  }, [portraitSrc]);

  // Countdown + auto-cycle every 5 seconds
  useEffect(() => {
    if (!autoCycle || isDispersed || photoList.length <= 1) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSlideIndex((idx) => (idx + 1) % photoList.length);
          return CYCLE_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [autoCycle, isDispersed, photoList.length]);

  const setupPortrait = (canvas, morphFromCurrent = false, instant = false) => {
    const token = ++loadTokenRef.current;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(280, Math.round(rect.width));
    const height = Math.max(300, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const finalize = (result) => {
      if (token !== loadTokenRef.current) return;
      const prev = particlesRef.current;
      if (instant) {
        for (let i = 0; i < result.particles.length; i++) {
          const p = result.particles[i];
          p.x = p.tx;
          p.y = p.ty;
          p.vx = 0;
          p.vy = 0;
          p.delay = 0;
        }
      } else if (morphFromCurrent && prev.length > 0) {
        for (let i = 0; i < result.particles.length; i++) {
          const donor = prev[i % prev.length];
          const p = result.particles[i];
          p.x = donor.x + (Math.random() - 0.5) * 16;
          p.y = donor.y + (Math.random() - 0.5) * 16;
          p.vx = (Math.random() - 0.5) * 2.6;
          p.vy = (Math.random() - 0.5) * 2.6;
          p.delay = Math.random() * 0.22;
        }
      }
      particlesRef.current = result.particles;
      fontSizeRef.current = result.fontSize;
      setParticleCount(result.particles.length);
      dispersedRef.current = false;
      setIsDispersed(false);
      startTimeRef.current = performance.now();
    };

    if (activePhotoSrc) {
      const img = new Image();
      if (!activePhotoSrc.startsWith('data:')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        if (token !== loadTokenRef.current) return;
        currentImgRef.current = img;
        finalize(buildParticlesFromImage(img, width, height, density));
      };
      img.onerror = () => {
        if (token !== loadTokenRef.current) return;
        currentImgRef.current = null;
        finalize(buildDefaultConstellationPortrait(width, height, Math.min(density, 100)));
      };
      img.src = activePhotoSrc;
    } else {
      currentImgRef.current = null;
      finalize(buildDefaultConstellationPortrait(width, height, Math.min(density, 100)));
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const isInstant = instantSnapRef.current;
    instantSnapRef.current = false;
    const shouldMorph = !isInstant && particlesRef.current.length > 0;
    setupPortrait(canvas, shouldMorph, isInstant);

    const handleResize = () => setupPortrait(canvas, false, true);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [activePhotoSrc, density]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const render = (now) => {
      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      ctx.clearRect(0, 0, width, height);

      // Subtle inner halo behind portrait
      const halo = ctx.createRadialGradient(
        width / 2,
        height / 2,
        12,
        width / 2,
        height / 2,
        Math.min(width, height) * 0.5
      );
      halo.addColorStop(0, 'rgba(192, 132, 252, 0.08)');
      halo.addColorStop(0.55, 'rgba(244, 114, 182, 0.04)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);

      const fontSize = fontSizeRef.current;
      ctx.font = `500 ${fontSize}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const elapsed = (now - startTimeRef.current) / 1000;
      const mouse = mouseRef.current;
      const particles = particlesRef.current;
      const dispersed = dispersedRef.current;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (!dispersed) {
          if (elapsed > p.delay) {
            const dx = p.tx - p.x;
            const dy = p.ty - p.y;
            const spring = 0.068;
            p.vx = (p.vx + dx * spring) * 0.78;
            p.vy = (p.vy + dy * spring) * 0.78;
          }
        } else {
          const driftX = Math.cos(now * 0.0005 + p.phase) * 0.25;
          const driftY = Math.sin(now * 0.00045 + p.phase * 1.3) * 0.25;
          p.vx = (p.vx + driftX * 0.08) * 0.96;
          p.vy = (p.vy + driftY * 0.08) * 0.96;
        }

        if (mouse.active) {
          const mdx = p.x - mouse.x;
          const mdy = p.y - mouse.y;
          const distSq = mdx * mdx + mdy * mdy;
          const radius = 84;
          if (distSq < radius * radius && distSq > 1) {
            const dist = Math.sqrt(distSq);
            const force = ((radius - dist) / radius) * 3.4;
            p.vx += (mdx / dist) * force;
            p.vy += (mdy / dist) * force;
          }
        }

        p.x += p.vx;
        p.y += p.vy;

        const shimmer = 0.92 + 0.08 * Math.sin(now * 0.002 + p.phase);
        ctx.globalAlpha = shimmer;

        ctx.fillStyle = p.color;
        ctx.fillText(p.char, p.x, p.y);
      }

      ctx.globalAlpha = 1;
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  const handleDisperse = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;

    dispersedRef.current = true;
    setIsDispersed(true);

    for (const p of particlesRef.current) {
      const dx = p.x - cx + (Math.random() - 0.5) * 40;
      const dy = p.y - cy + (Math.random() - 0.5) * 40;
      const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.8;
      const speed = 4 + Math.random() * 14;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
    }
  };

  const handleReform = () => {
    dispersedRef.current = false;
    setIsDispersed(false);
    startTimeRef.current = performance.now();
  };

  const handlePrevSlide = () => {
    setSlideIndex((idx) => (idx - 1 + photoList.length) % photoList.length);
    setSecondsLeft(CYCLE_SECONDS);
  };

  const handleNextSlide = () => {
    setSlideIndex((idx) => (idx + 1) % photoList.length);
    setSecondsLeft(CYCLE_SECONDS);
  };

  const handleShuffle = () => {
    setShuffledDeck(shuffleArray(ALL_PHOTOS));
    setSlideIndex(0);
    setSecondsLeft(CYCLE_SECONDS);
  };

  const handleDownload = () => {
    const img = currentImgRef.current;
    if (!img || isDownloading) return;
    setIsDownloading(true);
    setErrorMsg('');

    try {
      const dataUrl = exportPortraitToPng(img, {
        width: 1800,
        height: 1440,
        densityCols: Math.max(density, 180),
        caption: 'A Little Universe For Gonu ❤️',
      });
      const link = document.createElement('a');
      link.download = `gonu-ascii-portrait-${String(slideIndex + 1).padStart(3, '0')}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      setErrorMsg('Could not export this portrait right now.');
    } finally {
      setTimeout(() => setIsDownloading(false), 350);
    }
  };

  const processFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    setErrorMsg('');
    try {
      const dataUrl = await readAndCompressImage(file, 1200, 0.88);
      instantSnapRef.current = true;
      setSlideIndex(0);
      setSecondsLeft(CYCLE_SECONDS);
      onUploadPortrait(dataUrl);
    } catch (err) {
      setErrorMsg(err.message || 'Could not load that photograph.');
    }
  };

  const handlePointerMove = (e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    mouseRef.current = {
      x: clientX - rect.left,
      y: clientY - rect.top,
      active: true,
    };
  };

  const handlePointerLeave = () => {
    mouseRef.current.active = false;
  };

  const progressPct = ((CYCLE_SECONDS - secondsLeft) / CYCLE_SECONDS) * 100;
  const detailLabel = density === 124 ? 'Balanced' : density === 164 ? 'HD' : 'Ultra HD';

  return (
    <motion.section
      className="scene-stage"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -18, filter: 'blur(10px)' }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      style={{ gap: '1.1rem' }}
    >
      <div className="scene-eyebrow">Chapter I • Written In Light</div>
      <h2 className="scene-title gradient-title glow-text">A Portrait Made of Stars</h2>

      {/* Canvas Container */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          processFile(file);
        }}
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '1240px',
          height: 'clamp(460px, 76vh, 780px)',
          borderRadius: '26px',
          border: isDragging
            ? '1.5px dashed rgba(244, 114, 182, 0.9)'
            : '1px solid rgba(216, 180, 254, 0.18)',
          background:
            'radial-gradient(circle at 50% 50%, rgba(22, 10, 42, 0.76), rgba(5, 2, 10, 0.94))',
          boxShadow:
            '0 28px 80px rgba(0, 0, 0, 0.65), 0 0 60px rgba(192, 132, 252, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
          overflow: 'hidden',
          backdropFilter: 'blur(14px)',
        }}
      >
        <canvas
          ref={canvasRef}
          onMouseMove={handlePointerMove}
          onMouseLeave={handlePointerLeave}
          onTouchMove={handlePointerMove}
          onTouchEnd={handlePointerLeave}
          style={{
            width: '100%',
            height: '100%',
            display: 'block',
            cursor: 'crosshair',
          }}
        />

        {/* Subtle status pill */}
        <div
          style={{
            position: 'absolute',
            top: '0.9rem',
            left: '1rem',
            fontSize: '0.72rem',
            fontFamily: 'var(--font-mono)',
            color: 'rgba(233, 213, 255, 0.72)',
            background: 'rgba(10, 4, 20, 0.64)',
            padding: '0.3rem 0.65rem',
            borderRadius: '999px',
            border: '1px solid rgba(216, 180, 254, 0.14)',
            pointerEvents: 'none',
          }}
        >
          {particleCount.toLocaleString()} living characters
        </div>

        {/* Slideshow counter pill */}
        <div
          style={{
            position: 'absolute',
            top: '0.9rem',
            right: '1rem',
            fontSize: '0.72rem',
            fontFamily: 'var(--font-mono)',
            color: 'rgba(249, 168, 212, 0.9)',
            background: 'rgba(10, 4, 20, 0.64)',
            padding: '0.3rem 0.72rem',
            borderRadius: '999px',
            border: '1px solid rgba(244, 114, 182, 0.26)',
            pointerEvents: 'none',
          }}
        >
          {slideIndex + 1} / {photoList.length} •{' '}
          {autoCycle && !isDispersed ? `Next in ${secondsLeft}s` : 'Paused'}
        </div>

        {/* 5-second subtle progress bar */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '3px',
            background: 'rgba(255, 255, 255, 0.06)',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${autoCycle && !isDispersed ? progressPct : 0}%`,
              background: 'linear-gradient(90deg, #c084fc, #f472b6)',
              transition: 'width 0.9s linear',
              boxShadow: '0 0 12px rgba(244, 114, 182, 0.7)',
            }}
          />
        </div>
      </div>

      {/* Interactive Controls */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.52rem',
          marginTop: '0.2rem',
        }}
      >
        <button
          type="button"
          className="btn-ghost"
          onClick={handlePrevSlide}
          aria-label="Previous photo"
          title="Previous photo"
        >
          <ChevronLeft size={15} />
        </button>

        <button
          type="button"
          className={`btn-ghost ${autoCycle ? 'active' : ''}`}
          onClick={() => {
            setAutoCycle((prev) => !prev);
            setSecondsLeft(CYCLE_SECONDS);
          }}
        >
          {autoCycle ? <Pause size={13} /> : <Play size={13} />}
          <span>{autoCycle ? 'Auto 5s' : 'Resume 5s'}</span>
        </button>

        <button
          type="button"
          className="btn-ghost"
          onClick={handleNextSlide}
          aria-label="Next photo"
          title="Next photo"
        >
          <ChevronRight size={15} />
        </button>

        <button
          type="button"
          className="btn-ghost"
          onClick={handleShuffle}
          title="Shuffle all photos"
        >
          <Shuffle size={14} />
          <span>Shuffle ({ALL_PHOTOS.length})</span>
        </button>

        <button
          type="button"
          className="btn-ghost active"
          onClick={handleDownload}
          disabled={isDownloading || !currentImgRef.current}
          title="Download this ASCII portrait as HD PNG"
        >
          <Download size={14} />
          <span>{isDownloading ? 'Saving...' : 'Download Portrait'}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            processFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          className="btn-ghost"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={14} />
          <span>{portraitSrc ? 'Replace Custom' : 'Upload Photo'}</span>
        </button>

        <button
          type="button"
          className="btn-ghost"
          onClick={isDispersed ? handleReform : handleDisperse}
        >
          {isDispersed ? <RefreshCw size={14} /> : <Sparkles size={14} />}
          <span>{isDispersed ? 'Reform' : 'Disperse'}</span>
        </button>

        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setDensity((d) => (d === 124 ? 164 : d === 164 ? 208 : 124));
          }}
          title="Cycle ASCII portrait resolution"
        >
          <span>Quality: {detailLabel}</span>
        </button>

        {portraitSrc && (
          <button
            type="button"
            className="btn-ghost"
            onClick={onClearPortrait}
            title="Remove custom uploaded photo"
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>

      {errorMsg && (
        <p style={{ fontSize: '0.82rem', color: '#fda4af', marginTop: '0.1rem' }}>{errorMsg}</p>
      )}

      {/* Emotional caption below portrait */}
      <div
        style={{
          marginTop: '1rem',
          textAlign: 'center',
          maxWidth: '580px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.45rem',
        }}
      >
        <p
          className="font-display"
          style={{ fontSize: 'clamp(1.18rem, 2.2vw, 1.42rem)', color: 'rgba(255, 244, 252, 0.92)' }}
        >
          &ldquo;Thousands of characters hain yahan...&rdquo;
        </p>
        <p
          className="font-display"
          style={{
            fontSize: 'clamp(1.06rem, 2vw, 1.28rem)',
            fontStyle: 'italic',
            color: 'rgba(233, 213, 255, 0.78)',
            lineHeight: 1.5,
          }}
        >
          &ldquo;Par tumhari ek smile ko describe karne ke liye shayad ye bhi kam pad jaayein.&rdquo;
        </p>
        <span className="heart-pulse" style={{ marginTop: '0.35rem', color: '#f472b6' }}>
          <Heart size={20} fill="#f472b6" />
        </span>
      </div>

      <button type="button" className="btn-celestial" style={{ marginTop: '0.55rem' }} onClick={onNext}>
        <span>Read something from the heart</span>
        <ArrowRight size={16} />
      </button>
    </motion.section>
  );
}
