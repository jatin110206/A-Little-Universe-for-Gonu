import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ALL_PHOTOS } from '../data/photoList.js';

function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const SLOT_COUNT = 20;

// Frame left/right outer wings heavier than center so the focal card/heart breathes cleanly
const X_ANCHORS = [
  3, 8, 14, 19, 25, 31, 68, 74, 80, 86,
  91, 5, 11, 22, 77, 84, 89, 16, 71, 82,
];

const FRAME_STYLES = ['polaroid', 'glass', 'orb', 'film'];
const MOTION_PATHS = ['drift-arc-left', 'drift-arc-right', 'drift-sway-up'];

export default function FloatingPhotosBackground({ opacity = 0.36 }) {
  const deck = useMemo(() => shuffleArray(ALL_PHOTOS), []);
  const nextCursorRef = useRef(SLOT_COUNT);

  const initialSlots = useMemo(() => {
    return Array.from({ length: Math.min(SLOT_COUNT, deck.length) }, (_, i) => {
      // Three depth planes: 0 = far bokeh, 1 = mid, 2 = near accent
      const depth = i % 5 === 0 ? 2 : i % 3 === 0 ? 0 : 1;
      const frame = depth === 2 ? (i % 2 === 0 ? 'polaroid' : 'glass') : FRAME_STYLES[i % FRAME_STYLES.length];
      const path = MOTION_PATHS[i % MOTION_PATHS.length];

      const size =
        depth === 2
          ? 124 + Math.random() * 44
          : depth === 1
            ? 96 + Math.random() * 34
            : 66 + Math.random() * 24;

      const duration =
        depth === 2
          ? 24 + Math.random() * 10
          : depth === 1
            ? 30 + Math.random() * 14
            : 38 + Math.random() * 16;

      const delay = -(Math.random() * duration);
      const baseLeft = X_ANCHORS[i % X_ANCHORS.length] + (Math.random() - 0.5) * 4;
      const left = Math.max(1, Math.min(93, baseLeft));
      const tilt = (Math.random() - 0.5) * (depth === 2 ? 18 : 24);
      const swayX = (Math.random() > 0.5 ? 1 : -1) * (35 + Math.random() * 55);
      const targetOpacity =
        depth === 2
          ? Math.min(0.62, opacity * 1.45)
          : depth === 1
            ? opacity
            : opacity * 0.58;
      const blur = depth === 0 ? 2.4 : depth === 1 ? 0.35 : 0;

      return {
        id: i,
        src: deck[i],
        depth,
        frame,
        path,
        left,
        size,
        duration,
        delay,
        tilt,
        swayX,
        targetOpacity,
        blur,
      };
    });
  }, [deck, opacity]);

  const [slots, setSlots] = useState(initialSlots);

  const handleCyclePhoto = (slotId) => {
    setSlots((prev) =>
      prev.map((slot) => {
        if (slot.id !== slotId) return slot;
        const nextIdx = nextCursorRef.current % deck.length;
        nextCursorRef.current += 1;
        return {
          ...slot,
          src: deck[nextIdx],
        };
      })
    );
  };

  return (
    <motion.div
      className="floating-photos-layer"
      aria-hidden="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.2, ease: 'easeInOut' }}
    >
      {slots.map((slot) => {
        const aspectRatio = slot.frame === 'orb' ? 1 : slot.frame === 'film' ? 0.82 : 1.18;
        return (
          <div
            key={slot.id}
            className={`floating-photo-card floating-photo-card--${slot.frame} floating-photo-card--${slot.path}`}
            onAnimationIteration={() => handleCyclePhoto(slot.id)}
            style={{
              left: `${slot.left}%`,
              width: `${slot.size}px`,
              height: `${Math.round(slot.size * aspectRatio)}px`,
              animationDuration: `${slot.duration}s`,
              animationDelay: `${slot.delay}s`,
              '--fp-tilt': `${slot.tilt}deg`,
              '--fp-sway': `${slot.swayX}px`,
              '--fp-opacity': slot.targetOpacity,
              filter: slot.blur ? `blur(${slot.blur}px)` : undefined,
              zIndex: slot.depth,
            }}
          >
            <img src={slot.src} alt="" loading="lazy" decoding="async" />
            {slot.frame === 'polaroid' && <span className="floating-photo-shine" />}
          </div>
        );
      })}

      {/* Soft cinematic vignette + warm nebula kiss keeping the focal center crystal clear */}
      <div className="floating-photos-vignette" />
    </motion.div>
  );
}
