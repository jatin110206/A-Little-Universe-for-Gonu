import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import StarfieldBackground from './components/StarfieldBackground.jsx';
import Intro from './components/Intro.jsx';
import ASCIIArt from './components/ASCIIArt.jsx';
import Letter, { DEFAULT_LETTER_CONTENT } from './components/Letter.jsx';
import CollageMaker from './components/CollageMaker.jsx';
import MessageCards from './components/MessageCards.jsx';
import FinalScene from './components/FinalScene.jsx';
import MusicPlayer from './components/MusicPlayer.jsx';
import FloatingPhotosBackground from './components/FloatingPhotosBackground.jsx';

const SCENES = [
  { id: 'intro', label: 'Intro' },
  { id: 'portrait', label: 'Portrait' },
  { id: 'letter', label: 'Letter' },
  { id: 'collage', label: 'Collage' },
  { id: 'remember', label: 'Reminders' },
  { id: 'final', label: 'Finale' },
];

const STORAGE_KEYS = {
  portrait: 'gonu_universe_portrait_v1',
  letter: 'gonu_universe_letter_v1',
  memories: 'gonu_universe_collage_v1',
};

function safeLoad(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeSave(key, value) {
  try {
    if (value === null || value === undefined) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Gracefully ignore storage quota errors for large photo uploads
  }
}

export default function App() {
  const [scene, setScene] = useState('intro');
  const [musicSignal, setMusicSignal] = useState(0);

  const [portraitSrc, setPortraitSrc] = useState(() => safeLoad(STORAGE_KEYS.portrait, null));
  const [letterText, setLetterText] = useState(() =>
    safeLoad(STORAGE_KEYS.letter, DEFAULT_LETTER_CONTENT)
  );
  const [memories, setMemories] = useState(() => safeLoad(STORAGE_KEYS.memories, []));

  useEffect(() => {
    safeSave(STORAGE_KEYS.portrait, portraitSrc);
  }, [portraitSrc]);

  useEffect(() => {
    safeSave(STORAGE_KEYS.letter, letterText);
  }, [letterText]);

  useEffect(() => {
    safeSave(STORAGE_KEYS.memories, memories);
  }, [memories]);

  // Smoothly scroll back to top whenever changing scenes
  const goTo = (targetScene) => {
    setScene(targetScene);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEnterFromIntro = () => {
    setMusicSignal((s) => s + 1);
    goTo('portrait');
  };

  const handleAddMemories = (newItems) => {
    setMemories((prev) => [...prev, ...newItems]);
  };

  const handleClearPhotos = () => {
    setMemories([]);
  };

  const handleRemoveMemory = (id) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
  };

  return (
    <div className="cosmic-shell">
      {/* Atmospheric midnight purple / rose nebulas */}
      <div className="nebula-orb nebula-orb--one" aria-hidden="true" />
      <div className="nebula-orb nebula-orb--two" aria-hidden="true" />
      <div className="nebula-orb nebula-orb--three" aria-hidden="true" />
      <div className="cosmic-grain" aria-hidden="true" />

      {/* Living background starfield */}
      <StarfieldBackground intensity={scene === 'intro' ? 1.25 : 0.95} />

      {/* Dreamy floating photos behind Reminders & Finale */}
      <AnimatePresence>
        {(scene === 'remember' || scene === 'final') && (
          <FloatingPhotosBackground
            key="floating-photos"
            opacity={scene === 'final' ? 0.24 : 0.32}
          />
        )}
      </AnimatePresence>

      {/* Floating top chapter bar (appears after Intro) */}
      <AnimatePresence>
        {scene !== 'intro' && (
          <motion.nav
            className="top-nav"
            aria-label="Universe chapters"
            initial={{ opacity: 0, y: -18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18 }}
            transition={{ duration: 0.5 }}
          >
            {SCENES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-pill ${scene === item.id ? 'is-active' : ''}`}
                onClick={() => goTo(item.id)}
              >
                {item.label}
              </button>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>

      {/* Main animated scene stage */}
      <AnimatePresence mode="wait">
        {scene === 'intro' && <Intro key="intro" onEnter={handleEnterFromIntro} />}

        {scene === 'portrait' && (
          <ASCIIArt
            key="portrait"
            portraitSrc={portraitSrc}
            onUploadPortrait={(src) => setPortraitSrc(src)}
            onClearPortrait={() => setPortraitSrc(null)}
            onNext={() => goTo('letter')}
          />
        )}

        {scene === 'letter' && (
          <Letter
            key="letter"
            letterText={letterText}
            onChangeLetter={setLetterText}
            onNext={() => goTo('collage')}
          />
        )}

        {scene === 'collage' && (
          <CollageMaker
            key="collage"
            photos={memories}
            onAddPhotos={handleAddMemories}
            onRemovePhoto={handleRemoveMemory}
            onClearPhotos={handleClearPhotos}
            onNext={() => goTo('remember')}
          />
        )}

        {scene === 'remember' && (
          <MessageCards key="remember" onNext={() => goTo('final')} />
        )}

        {scene === 'final' && (
          <FinalScene key="final" onReplay={() => goTo('intro')} />
        )}
      </AnimatePresence>

      {/* Subtle corner signature */}
      {scene !== 'intro' && (
        <div className="corner-brand" aria-hidden="true">
          For Gonu ✨
        </div>
      )}

      {/* Optional soft instrumental background music player */}
      <MusicPlayer autoStartSignal={musicSignal} />
    </div>
  );
}

