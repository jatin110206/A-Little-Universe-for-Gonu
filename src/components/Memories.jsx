import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ImagePlus, Trash2, ArrowRight, Sparkles, Pencil, Check } from 'lucide-react';
import { readAndCompressImage } from '../utils/imageProcessor.js';

const SUGGESTED_CAPTIONS = [
  'Ye moment yaad hai? ❤️',
  'Random moments, beautiful memories.',
  'Some smiles are unforgettable.',
];

const ROTATIONS = [-3.2, 2.6, -1.8, 3.1, -2.5, 1.9];

export default function Memories({ memories, onAddMemories, onUpdateCaption, onRemoveMemory, onNext }) {
  const inputRef = useRef(null);
  const [editCaptions, setEditCaptions] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) {
      setErrorMsg('Please select one or more valid image files.');
      return;
    }
    setErrorMsg('');

    const created = [];
    for (let i = 0; i < files.length; i++) {
      try {
        const src = await readAndCompressImage(files[i], 820, 0.8);
        created.push({
          id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
          src,
          caption: SUGGESTED_CAPTIONS[(memories.length + i) % SUGGESTED_CAPTIONS.length],
          rotation: ROTATIONS[(memories.length + i) % ROTATIONS.length],
        });
      } catch {
        // Skip unreadable files gracefully
      }
    }

    if (created.length) {
      onAddMemories(created);
    }
  };

  return (
    <motion.section
      className="scene-stage"
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -18, filter: 'blur(10px)' }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      style={{ gap: '1.15rem' }}
    >
      <div className="scene-eyebrow">Chapter III • Kuch Khoobsurat Pal</div>
      <h2 className="scene-title gradient-title glow-text">
        Some moments deserve to stay forever...
      </h2>
      <p className="scene-subtitle">
        Add your own real photographs and captions — every Polaroid becomes a glowing little keepsake.
      </p>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '0.65rem',
          marginTop: '0.5rem',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          style={{ display: 'none' }}
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          className="btn-ghost active"
          onClick={() => inputRef.current?.click()}
        >
          <ImagePlus size={15} />
          <span>{memories.length ? 'Add More Photos' : 'Upload Memories'}</span>
        </button>

        {memories.length > 0 && (
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setEditCaptions((prev) => !prev)}
          >
            {editCaptions ? <Check size={14} /> : <Pencil size={14} />}
            <span>{editCaptions ? 'Done Editing Captions' : 'Edit Captions'}</span>
          </button>
        )}
      </div>

      {errorMsg && <p style={{ fontSize: '0.82rem', color: '#fda4af' }}>{errorMsg}</p>}

      {memories.length === 0 ? (
        <motion.button
          type="button"
          onClick={() => inputRef.current?.click()}
          whileHover={{ scale: 1.015 }}
          whileTap={{ scale: 0.99 }}
          style={{
            marginTop: '1.6rem',
            width: '100%',
            maxWidth: '580px',
            padding: '3.2rem 2rem',
            borderRadius: '26px',
            border: '1.5px dashed rgba(216, 180, 254, 0.34)',
            background:
              'radial-gradient(circle at 50% 0%, rgba(244, 114, 182, 0.08), transparent 60%), rgba(18, 9, 34, 0.56)',
            backdropFilter: 'blur(16px)',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.9rem',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(192,132,252,0.22), rgba(244,114,182,0.22))',
              border: '1px solid rgba(249,168,212,0.38)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#f9a8d4',
            }}
          >
            <ImagePlus size={24} />
          </div>
          <div className="font-display" style={{ fontSize: '1.55rem', color: '#fff8fe' }}>
            Your Polaroid wall is waiting
          </div>
          <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)', maxWidth: '380px', lineHeight: 1.55 }}>
            No invented photos here — upload real pictures of moments that matter, and write your own heartfelt captions beneath each one.
          </div>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '0.5rem',
              marginTop: '0.4rem',
            }}
          >
            {SUGGESTED_CAPTIONS.map((cap) => (
              <span
                key={cap}
                className="font-hand"
                style={{
                  fontSize: '1.08rem',
                  color: 'rgba(245, 208, 254, 0.78)',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(216, 180, 254, 0.16)',
                  padding: '0.2rem 0.7rem',
                  borderRadius: '999px',
                }}
              >
                &ldquo;{cap}&rdquo;
              </span>
            ))}
          </div>
        </motion.button>
      ) : (
        <div className="memories-grid">
          <AnimatePresence>
            {memories.map((item, idx) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 24, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                transition={{ duration: 0.5, delay: idx * 0.04 }}
                className="polaroid-card"
                style={{
                  transform: `rotate(${item.rotation ?? ROTATIONS[idx % ROTATIONS.length]}deg)`,
                }}
              >
                <div className="polaroid-tape" aria-hidden="true" />
                {editCaptions && (
                  <button
                    type="button"
                    className="polaroid-remove"
                    onClick={() => onRemoveMemory(item.id)}
                    aria-label="Remove photo"
                    title="Remove photo"
                  >
                    <Trash2 size={13} />
                  </button>
                )}

                <div className="polaroid-frame">
                  <img src={item.src} alt={item.caption || 'Memory'} />
                </div>

                {editCaptions ? (
                  <input
                    type="text"
                    className="polaroid-caption-input"
                    value={item.caption}
                    onChange={(e) => onUpdateCaption(item.id, e.target.value)}
                    placeholder="Write a personal caption..."
                    aria-label="Edit photo caption"
                  />
                ) : (
                  <p className="polaroid-caption">
                    {item.caption || 'A moment worth keeping.'}
                  </p>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.8rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
        <Sparkles size={13} color="#f472b6" />
        <span>Hover any Polaroid to bring it softly into focus.</span>
      </div>

      <button type="button" className="btn-celestial" style={{ marginTop: '0.5rem' }} onClick={onNext}>
        <span>Things I want you to remember</span>
        <ArrowRight size={16} />
      </button>
    </motion.section>
  );
}

