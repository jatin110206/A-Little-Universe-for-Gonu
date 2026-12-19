import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Play, Pause } from 'lucide-react';

const MUSIC_SRC = `${import.meta.env.BASE_URL}audio/romantic-piano.mp3`;

export default function MusicPlayer({ autoStartSignal }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const audioRef = useRef(null);
  const startedOnceRef = useRef(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.45;
    audio.muted = isMuted;
  }, [isMuted]);

  const startMusic = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      await audio.play();
      setIsPlaying(true);
      startedOnceRef.current = true;
    } catch {
      // Browser autoplay policy blocked playback until a direct gesture
      setIsPlaying(false);
    }
  };

  const stopMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    setIsPlaying(false);
  };

  const togglePlay = () => {
    if (isPlaying) {
      stopMusic();
    } else {
      startMusic();
    }
  };

  const toggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      if (audioRef.current) {
        audioRef.current.muted = next;
      }
      return next;
    });
  };

  // Start softly only after explicit user interaction (clicking "There's something for you")
  useEffect(() => {
    if (autoStartSignal > 0 && !startedOnceRef.current) {
      startMusic();
    }
  }, [autoStartSignal]);

  return (
    <div className="music-widget" role="group" aria-label="Background music controls">
      <audio
        ref={audioRef}
        src={MUSIC_SRC}
        loop
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      <div className={`music-bars ${isPlaying && !isMuted ? 'playing' : ''}`} aria-hidden="true">
        <span className="music-bar" />
        <span className="music-bar" />
        <span className="music-bar" />
      </div>

      <button
        type="button"
        className="music-btn"
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pause music' : 'Play music'}
        title={isPlaying ? 'Pause music' : 'Play Romantic Piano'}
      >
        {isPlaying ? <Pause size={14} /> : <Play size={14} />}
        <span>{isPlaying ? 'Romantic Piano' : 'Play Music'}</span>
      </button>

      <button
        type="button"
        className="music-btn"
        onClick={toggleMute}
        aria-label={isMuted ? 'Unmute music' : 'Mute music'}
        title={isMuted ? 'Unmute' : 'Mute'}
      >
        {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
      </button>
    </div>
  );
}
