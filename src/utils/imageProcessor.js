// Converts an uploaded image (or default procedural silhouette) into a high-definition grid of
// animated ASCII character particles with brightness-based density, local detail sharpening,
// and soft rose/lavender/white glow tinting.

export const ASCII_RAMP = ' .`:-=+*#%@';
export const ASCII_RAMP_DETAILED = ' .\'`^",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$';

/**
 * Resize/compress an image file to a Data URL suitable for preview & localStorage.
 */
export function readAndCompressImage(file, maxDimension = 1200, quality = 0.88) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Choose a luminous pink / lavender / white glow tint based on luminance and subtle spatial gradient.
 */
function pickAsciiColor(brightness, nx, ny) {
  const blend = nx * 0.45 + ny * 0.55;
  if (brightness > 0.82) {
    return `rgba(255, 251, 255, ${Math.min(1, 0.86 + brightness * 0.14)})`;
  }
  if (brightness > 0.58) {
    const r = Math.round(250 - blend * 18);
    const g = Math.round(196 + (1 - blend) * 30);
    const b = 255;
    return `rgba(${r}, ${g}, ${b}, ${0.8 + brightness * 0.2})`;
  }
  if (brightness > 0.34) {
    const r = Math.round(224 + (1 - blend) * 24);
    const g = Math.round(138 + (1 - blend) * 32);
    const b = Math.round(244);
    return `rgba(${r}, ${g}, ${b}, ${0.62 + brightness * 0.28})`;
  }
  const r = Math.round(176 + (1 - blend) * 38);
  const g = Math.round(112 + blend * 26);
  const b = Math.round(228);
  return `rgba(${r}, ${g}, ${b}, ${0.3 + brightness * 0.38})`;
}

/**
 * Build high-quality ASCII particle targets from an HTMLImageElement.
 */
export function buildParticlesFromImage(img, canvasWidth, canvasHeight, densityCols = 164) {
  const safeW = Math.max(240, canvasWidth);
  const safeH = Math.max(240, canvasHeight);

  // Account for monospace character aspect ratio (characters are taller than wide)
  const charAspect = 0.6;
  const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);

  // Fit inside canvas with minimal margin so the portrait appears large and dramatic
  const padX = safeW * 0.02;
  const padY = safeH * 0.025;
  const maxW = safeW - padX * 2;
  const maxH = safeH - padY * 2;

  let drawW = maxW;
  let drawH = drawW / imgAspect;
  if (drawH > maxH) {
    drawH = maxH;
    drawW = drawH * imgAspect;
  }

  const offsetX = (safeW - drawW) / 2;
  const offsetY = (safeH - drawH) / 2;

  const cols = densityCols;
  const rows = Math.max(28, Math.round((drawH / drawW) * cols * charAspect));

  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = cols;
  sampleCanvas.height = rows;
  const sctx = sampleCanvas.getContext('2d', { willReadFrequently: true });
  sctx.imageSmoothingEnabled = true;
  sctx.imageSmoothingQuality = 'high';
  sctx.fillStyle = '#000000';
  sctx.fillRect(0, 0, cols, rows);
  sctx.drawImage(img, 0, 0, cols, rows);

  const imageData = sctx.getImageData(0, 0, cols, rows).data;

  // Luminance extraction
  const lumMap = new Float32Array(cols * rows);
  let minLum = 1;
  let maxLum = 0;
  for (let i = 0; i < cols * rows; i++) {
    const idx = i * 4;
    const r = imageData[idx] / 255;
    const g = imageData[idx + 1] / 255;
    const b = imageData[idx + 2] / 255;
    const a = imageData[idx + 3] / 255;
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) * a;
    lumMap[i] = lum;
    if (lum < minLum) minLum = lum;
    if (lum > maxLum) maxLum = lum;
  }
  const range = Math.max(0.16, maxLum - minLum);

  // Subtle unsharp-mask local edge enhancement so eyes, smiles, and hair read crisply
  const sharpened = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const center = lumMap[i];
      let sum = 0;
      let count = 0;
      if (x > 0) { sum += lumMap[i - 1]; count++; }
      if (x < cols - 1) { sum += lumMap[i + 1]; count++; }
      if (y > 0) { sum += lumMap[i - cols]; count++; }
      if (y < rows - 1) { sum += lumMap[i + cols]; count++; }
      const avg = count > 0 ? sum / count : center;
      const edgeBoost = center + (center - avg) * 0.45;
      sharpened[i] = Math.max(0, Math.min(1, (edgeBoost - minLum) / range));
    }
  }

  const cellW = drawW / cols;
  const cellH = drawH / rows;
  const fontSize = Math.max(5.5, Math.min(cellW * 1.62, cellH * 1.24));

  const particles = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const i = row * cols + col;
      const brightness = Math.pow(sharpened[i], 0.88);

      // Keep soft mid-to-low tones for fuller portrait fidelity
      if (brightness < 0.065) continue;

      const rampIdx = Math.min(
        ASCII_RAMP_DETAILED.length - 1,
        Math.floor(brightness * (ASCII_RAMP_DETAILED.length - 1))
      );
      const char = ASCII_RAMP_DETAILED[rampIdx];
      if (char === ' ') continue;

      const tx = offsetX + col * cellW + cellW / 2;
      const ty = offsetY + row * cellH + cellH / 2;

      const angle = Math.random() * Math.PI * 2;
      const dist = 160 + Math.random() * Math.max(safeW, safeH) * 0.72;

      particles.push({
        char,
        tx,
        ty,
        x: safeW / 2 + Math.cos(angle) * dist,
        y: safeH / 2 + Math.sin(angle) * dist,
        vx: 0,
        vy: 0,
        brightness,
        color: pickAsciiColor(brightness, col / cols, row / rows),
        glow: brightness > 0.76,
        phase: Math.random() * Math.PI * 2,
        delay: Math.random() * 0.3,
      });
    }
  }

  return { particles, fontSize, cols, rows };
}

/**
 * Generates an artistic default glowing portrait placeholder (abstract celestial silhouette + halo).
 */
export function buildDefaultConstellationPortrait(canvasWidth, canvasHeight, densityCols = 96) {
  const safeW = Math.max(240, canvasWidth);
  const safeH = Math.max(240, canvasHeight);
  const charAspect = 0.6;
  const cols = densityCols;
  const rows = Math.round(cols * 0.88 * charAspect);

  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = cols;
  sampleCanvas.height = rows;
  const ctx = sampleCanvas.getContext('2d', { willReadFrequently: true });

  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, cols, rows);

  const cx = cols * 0.5;
  const cy = rows * 0.48;
  const halo = ctx.createRadialGradient(cx, cy, cols * 0.08, cx, cy, cols * 0.44);
  halo.addColorStop(0, 'rgba(255,255,255,0.22)');
  halo.addColorStop(0.55, 'rgba(220,180,255,0.18)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, cols * 0.44, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy - rows * 0.02);
  ctx.scale(cols * 0.0155, rows * 0.026);
  const hg = ctx.createRadialGradient(0, -1, 1, 0, 2, 18);
  hg.addColorStop(0, 'rgba(255,255,255,0.98)');
  hg.addColorStop(0.45, 'rgba(248,180,220,0.88)');
  hg.addColorStop(1, 'rgba(180,120,255,0.35)');
  ctx.fillStyle = hg;
  ctx.beginPath();
  for (let t = 0; t <= Math.PI * 2; t += 0.04) {
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    if (t === 0) ctx.moveTo(hx, hy);
    else ctx.lineTo(hx, hy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const imageData = ctx.getImageData(0, 0, cols, rows).data;
  const drawW = Math.min(safeW * 0.85, safeH * 0.94);
  const drawH = drawW * 0.88;
  const offsetX = (safeW - drawW) / 2;
  const offsetY = (safeH - drawH) / 2;
  const cellW = drawW / cols;
  const cellH = drawH / rows;
  const fontSize = Math.max(7, Math.min(cellW * 1.56, cellH * 1.2));

  const particles = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const idx = (row * cols + col) * 4;
      const brightness =
        (0.299 * imageData[idx] + 0.587 * imageData[idx + 1] + 0.114 * imageData[idx + 2]) / 255;
      if (brightness < 0.12) continue;

      const ramp = ' .·:*+=#%@♥';
      const rampIdx = Math.min(ramp.length - 1, Math.floor(brightness * (ramp.length - 1)));
      const char = ramp[rampIdx];
      if (char === ' ') continue;

      const tx = offsetX + col * cellW + cellW / 2;
      const ty = offsetY + row * cellH + cellH / 2;
      const angle = Math.random() * Math.PI * 2;
      const dist = 160 + Math.random() * Math.max(safeW, safeH) * 0.7;

      particles.push({
        char,
        tx,
        ty,
        x: safeW / 2 + Math.cos(angle) * dist,
        y: safeH / 2 + Math.sin(angle) * dist,
        vx: 0,
        vy: 0,
        brightness,
        color: pickAsciiColor(brightness, col / cols, row / rows),
        glow: brightness > 0.65,
        phase: Math.random() * Math.PI * 2,
        delay: Math.random() * 0.35,
      });
    }
  }

  return { particles, fontSize, cols, rows };
}

/**
 * Renders the settled high-resolution ASCII portrait onto a downloadable PNG Data URL.
 */
export function exportPortraitToPng(img, options = {}) {
  const {
    width = 1800,
    height = 1400,
    densityCols = 180,
    caption = 'A Little Universe For Gonu ❤️',
  } = options;

  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const ctx = out.getContext('2d');

  // Rich midnight purple celestial backdrop
  const bg = ctx.createRadialGradient(width / 2, height * 0.46, 80, width / 2, height / 2, width * 0.72);
  bg.addColorStop(0, '#1e0c36');
  bg.addColorStop(0.55, '#0c0518');
  bg.addColorStop(1, '#040109');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Delicate ambient glow stars
  for (let i = 0; i < 240; i++) {
    const sx = Math.random() * width;
    const sy = Math.random() * height;
    const sr = Math.random() * 1.8 + 0.4;
    ctx.fillStyle = `rgba(245, 224, 255, ${0.15 + Math.random() * 0.55})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Generate crisp portrait particles targeting the export dimensions
  const portraitAreaH = height - 110;
  const { particles, fontSize } = buildParticlesFromImage(img, width, portraitAreaH, densityCols);

  ctx.font = `500 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (p.glow) {
      ctx.shadowColor = 'rgba(249, 168, 212, 0.55)';
      ctx.shadowBlur = 8;
    } else {
      ctx.shadowBlur = 0;
    }
    ctx.fillStyle = p.color;
    ctx.fillText(p.char, p.tx, p.ty + 18);
  }

  ctx.shadowBlur = 0;
  // Subtle footer signature
  ctx.font = 'italic 34px "Cormorant Garamond", Georgia, serif';
  ctx.fillStyle = 'rgba(249, 196, 232, 0.85)';
  ctx.fillText(caption, width / 2, height - 48);

  return out.toDataURL('image/png');
}
