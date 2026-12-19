// Shared starfield & parametric heart particle helpers.

export function createStarfield(count, width, height) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    const tier = Math.random();
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: tier > 0.94 ? 1.7 + Math.random() * 1.1 : tier > 0.7 ? 0.95 + Math.random() * 0.7 : 0.4 + Math.random() * 0.55,
      alpha: 0.25 + Math.random() * 0.75,
      twinkleSpeed: 0.008 + Math.random() * 0.024,
      phase: Math.random() * Math.PI * 2,
      driftX: (Math.random() - 0.5) * 0.08,
      driftY: (Math.random() - 0.5) * 0.06,
      hue: Math.random() > 0.65 ? 'pink' : Math.random() > 0.3 ? 'lavender' : 'white',
    });
  }
  return stars;
}

export function getStarColor(hue, alpha) {
  if (hue === 'pink') return `rgba(249, 168, 212, ${alpha})`;
  if (hue === 'lavender') return `rgba(216, 180, 254, ${alpha})`;
  return `rgba(255, 252, 255, ${alpha})`;
}

/**
 * Generates target points along and softly inside a mathematical heart curve.
 */
export function createHeartParticles(count, centerX, centerY, scale) {
  const particles = [];
  for (let i = 0; i < count; i++) {
    const t = Math.random() * Math.PI * 2;
    const isEdge = i % 3 !== 0;
    const fillFactor = isEdge ? 0.88 + Math.random() * 0.16 : Math.pow(Math.random(), 0.52) * 0.92;

    const hx = 16 * Math.pow(Math.sin(t), 3) * fillFactor;
    const hy =
      -(
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)
      ) * fillFactor;

    const angle = Math.random() * Math.PI * 2;
    const radius = Math.max(centerX, centerY) * (0.65 + Math.random() * 0.9);

    const paletteRoll = Math.random();
    const color =
      paletteRoll > 0.62
        ? [255, 244, 252]
        : paletteRoll > 0.28
          ? [244, 114, 182]
          : [192, 132, 252];

    particles.push({
      x: centerX + Math.cos(angle) * radius,
      y: centerY + Math.sin(angle) * radius,
      tx: centerX + hx * scale,
      ty: centerY + hy * scale,
      vx: 0,
      vy: 0,
      size: isEdge ? 1.15 + Math.random() * 1.4 : 0.8 + Math.random() * 1.1,
      alpha: 0.45 + Math.random() * 0.55,
      color,
      phase: Math.random() * Math.PI * 2,
      swirl: (Math.random() - 0.5) * 0.0022,
    });
  }
  return particles;
}

