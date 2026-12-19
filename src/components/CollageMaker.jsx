import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ImagePlus,
  Shuffle,
  Download,
  Trash2,
  ArrowRight,
  Sparkles,
  Blend,
  Cloud,
  SunMedium,
  Orbit,
  Layers,
  Waves,
  Droplets,
  Aperture,
  MoonStar,
  AlignVerticalJustifyCenter,
  Compass,
  Diamond,
  Flower2,
} from 'lucide-react';
import { readAndCompressImage } from '../utils/imageProcessor.js';
import { ALL_PHOTOS } from '../data/photoList.js';

const LAYOUTS = [
  { id: 'blend', label: 'Dreamy Mix', icon: Blend },
  { id: 'horizon', label: 'Horizon Fade', icon: Waves },
  { id: 'silk', label: 'Vertical Silk', icon: AlignVerticalJustifyCenter },
  { id: 'silhouette', label: 'Light Fuse', icon: Aperture },
  { id: 'watercolor', label: 'Watercolor Melt', icon: Droplets },
  { id: 'echo', label: 'Cinema Echo', icon: MoonStar },
  { id: 'vortex', label: 'Spiral Vortex', icon: Compass },
  { id: 'diamond', label: 'Diamond Fuse', icon: Diamond },
  { id: 'kaleido', label: 'Radial Wedges', icon: Flower2 },
  { id: 'double', label: 'Double Exposure', icon: SunMedium },
  { id: 'prism', label: 'Prism Slices', icon: Layers },
  { id: 'aurora', label: 'Cloud Drift', icon: Cloud },
  { id: 'bloom', label: 'Starlight Bloom', icon: Orbit },
];

const THEMES = {
  midnight: {
    label: 'Midnight Rose',
    bgStops: ['#2b1146', '#140826', '#070211'],
    border: 'rgba(249, 168, 212, 0.28)',
    veil: 'rgba(16, 6, 30, 0.36)',
    leakA: 'rgba(244, 114, 182, 0.22)',
    leakB: 'rgba(192, 132, 252, 0.2)',
    titleColor: '#fff1fa',
    footerColor: 'rgba(249, 196, 232, 0.88)',
  },
  lavender: {
    label: 'Lavender Dream',
    bgStops: ['#3d2163', '#23113f', '#110622'],
    border: 'rgba(216, 180, 254, 0.35)',
    veil: 'rgba(26, 10, 48, 0.34)',
    leakA: 'rgba(216, 180, 254, 0.24)',
    leakB: 'rgba(249, 168, 212, 0.18)',
    titleColor: '#f6edff',
    footerColor: 'rgba(233, 213, 255, 0.88)',
  },
  cream: {
    label: 'Warm Vintage',
    bgStops: ['#fff9f2', '#f7ebe6', '#eedde4'],
    border: 'rgba(176, 110, 132, 0.35)',
    veil: 'rgba(255, 246, 240, 0.28)',
    leakA: 'rgba(244, 154, 188, 0.24)',
    leakB: 'rgba(216, 180, 254, 0.2)',
    titleColor: '#5c1f43',
    footerColor: 'rgba(92, 31, 67, 0.8)',
  },
};

function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawImageCover(ctx, img, x, y, w, h) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/**
 * Draws a softly feathered / cloud-masked image so every photo melts seamlessly into the collage.
 */
function drawFeatheredPhoto(ctx, img, cx, cy, w, h, alpha = 0.92, angleDeg = 0, innerStop = 0.36) {
  const temp = document.createElement('canvas');
  temp.width = Math.max(2, Math.round(w));
  temp.height = Math.max(2, Math.round(h));
  const tctx = temp.getContext('2d');

  drawImageCover(tctx, img, 0, 0, temp.width, temp.height);

  tctx.globalCompositeOperation = 'destination-in';
  const rx = temp.width / 2;
  const ry = temp.height / 2;
  const r = Math.min(rx, ry);
  tctx.save();
  tctx.translate(rx, ry);
  tctx.scale(rx / Math.max(1, r), ry / Math.max(1, r));
  const mask = tctx.createRadialGradient(0, 0, r * innerStop, 0, 0, r * 0.99);
  mask.addColorStop(0, 'rgba(0,0,0,1)');
  mask.addColorStop(0.68, 'rgba(0,0,0,0.92)');
  mask.addColorStop(1, 'rgba(0,0,0,0)');
  tctx.fillStyle = mask;
  tctx.fillRect(-r * 1.25, -r * 1.25, r * 2.5, r * 2.5);
  tctx.restore();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.globalAlpha = alpha;
  ctx.drawImage(temp, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function addLightLeaks(ctx, width, height, theme, rand) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const leak1 = ctx.createRadialGradient(width * 0.16, height * 0.22, 10, width * 0.16, height * 0.22, width * 0.36);
  leak1.addColorStop(0, theme.leakA);
  leak1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = leak1;
  ctx.fillRect(0, 0, width, height);

  const leak2 = ctx.createRadialGradient(width * 0.84, height * 0.78, 10, width * 0.84, height * 0.78, width * 0.38);
  leak2.addColorStop(0, theme.leakB);
  leak2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = leak2;
  ctx.fillRect(0, 0, width, height);

  // Delicate floating bokeh sparks
  for (let i = 0; i < 42; i++) {
    const bx = rand() * width;
    const by = rand() * height;
    const br = rand() * 3.2 + 0.8;
    ctx.fillStyle = `rgba(255, 236, 252, ${0.12 + rand() * 0.42})`;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Renders the single merged artistic collage onto the canvas.
 */
function renderCollageCanvas(canvas, imgs, { layout, themeKey, title, seed }) {
  const width = 1600;
  const height = 1080;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const theme = THEMES[themeKey];
  const rand = seededRand(seed * 97 + 13);

  // Deep atmospheric backdrop
  const bg = ctx.createRadialGradient(width * 0.5, height * 0.44, 60, width * 0.5, height * 0.5, width * 0.72);
  bg.addColorStop(0, theme.bgStops[0]);
  bg.addColorStop(0.55, theme.bgStops[1]);
  bg.addColorStop(1, theme.bgStops[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  if (!imgs.length) return;

  // Subtle ambient wash using first 2 photos for every artistic style
  const washCount = Math.min(imgs.length, 2);
  for (let i = 0; i < washCount; i++) {
    ctx.save();
    ctx.globalAlpha = 0.16;
    drawImageCover(ctx, imgs[i], 0, 0, width, height);
    ctx.restore();
  }
  ctx.fillStyle = theme.veil;
  ctx.fillRect(0, 0, width, height);

  if (layout === 'blend') {
    // DREAMY MIX: Seamless feathered overlapping grid without harsh duplicates
    const count = imgs.length;
    const cols = count <= 2 ? 2 : count <= 4 ? 2 : count <= 6 ? 3 : 3;
    const rows = Math.ceil(count / cols);
    const cellW = width / cols;
    const cellH = (height - 40) / Math.max(1, rows);

    imgs.forEach((img, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const itemsInRow = r === rows - 1 ? count - r * cols : cols;
      const rowCellW = width / itemsInRow;
      const cx = c * rowCellW + rowCellW / 2 + (rand() - 0.5) * rowCellW * 0.08;
      const cy = r * cellH + cellH / 2 + (rand() - 0.5) * cellH * 0.08 + 20;
      const w = rowCellW * 1.24;
      const h = cellH * 1.28;
      const angle = (rand() - 0.5) * 6;
      drawFeatheredPhoto(ctx, img, cx, cy, w, h, 0.94, angle, 0.42);
    });
  } else if (layout === 'double') {
    // DOUBLE EXPOSURE: One luminous centerpiece portrait with memory echoes drifting around her
    const hero = imgs[0];
    const echoes = imgs.slice(1);
    const echoSlots = [
      [0.18, 0.28], [0.82, 0.26], [0.16, 0.72], [0.84, 0.74],
      [0.34, 0.16], [0.66, 0.18], [0.34, 0.84], [0.66, 0.82],
    ];
    echoes.forEach((img, idx) => {
      const [px, py] = echoSlots[idx % echoSlots.length];
      drawFeatheredPhoto(
        ctx,
        img,
        px * width + (rand() - 0.5) * 40,
        py * height + (rand() - 0.5) * 30,
        width * 0.36,
        height * 0.52,
        0.72,
        (rand() - 0.5) * 8,
        0.24
      );
    });
    // Crisp glowing center hero
    drawFeatheredPhoto(ctx, hero, width * 0.5, height * 0.5, width * 0.52, height * 0.88, 0.98, 0, 0.46);
  } else if (layout === 'prism') {
    // PRISM SLICES: Editorial diagonal Vogue-style sweeping panels with hairline light seams
    const count = Math.min(imgs.length, 8);
    const skew = 140;
    const totalW = width + skew * 2;
    const sliceW = totalW / Math.max(1, count);

    imgs.slice(0, count).forEach((img, idx) => {
      const x0 = -skew + idx * sliceW;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0 + skew, 0);
      ctx.lineTo(x0 + sliceW + skew, 0);
      ctx.lineTo(x0 + sliceW, height);
      ctx.lineTo(x0, height);
      ctx.closePath();
      ctx.clip();

      drawImageCover(ctx, img, x0 - 20, 0, sliceW + skew + 40, height);

      // Subtle moody editorial color veil varying softly per slice
      ctx.fillStyle =
        idx % 2 === 0
          ? 'rgba(244, 114, 182, 0.06)'
          : 'rgba(139, 92, 246, 0.08)';
      ctx.fillRect(x0 - 20, 0, sliceW + skew + 40, height);
      ctx.restore();

      // Delicate glowing diagonal glass seam
      if (idx > 0) {
        ctx.save();
        ctx.strokeStyle =
          themeKey === 'cream'
            ? 'rgba(255, 255, 255, 0.72)'
            : 'rgba(249, 208, 240, 0.42)';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = 'rgba(244, 114, 182, 0.45)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(x0 + skew, 0);
        ctx.lineTo(x0, height);
        ctx.stroke();
        ctx.restore();
      }
    });

    // Soft top & bottom cinematic gradient fade so title glows effortlessly
    const topFade = ctx.createLinearGradient(0, 0, 0, 175);
    topFade.addColorStop(0, themeKey === 'cream' ? 'rgba(255,248,242,0.75)' : 'rgba(8,3,18,0.78)');
    topFade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topFade;
    ctx.fillRect(0, 0, width, 175);

    const botFade = ctx.createLinearGradient(0, height - 125, 0, height);
    botFade.addColorStop(0, 'rgba(0,0,0,0)');
    botFade.addColorStop(1, themeKey === 'cream' ? 'rgba(255,248,242,0.7)' : 'rgba(8,3,18,0.75)');
    ctx.fillStyle = botFade;
    ctx.fillRect(0, height - 125, width, 125);
  } else if (layout === 'horizon') {
    // HORIZON FADE: Seamless horizontal panoramic cross-dissolve like a cinema poster
    const count = Math.min(imgs.length, 8);
    const sliceW = width / Math.max(1, count);
    const overlap = Math.max(120, sliceW * 0.65);

    imgs.slice(0, count).forEach((img, idx) => {
      const startX = idx * sliceW - (idx > 0 ? overlap * 0.5 : 0);
      const drawW = sliceW + (idx > 0 ? overlap * 0.5 : 0) + (idx < count - 1 ? overlap * 0.5 : 0);

      const temp = document.createElement('canvas');
      temp.width = Math.max(2, Math.round(drawW));
      temp.height = height;
      const tctx = temp.getContext('2d');
      drawImageCover(tctx, img, 0, 0, temp.width, height);

      // Horizontal linear fade mask on left/right edges so neighboring photos melt together
      tctx.globalCompositeOperation = 'destination-in';
      const fade = tctx.createLinearGradient(0, 0, temp.width, 0);
      const leftStop = idx === 0 ? 0 : Math.min(0.42, (overlap * 0.85) / temp.width);
      const rightStop = idx === count - 1 ? 1 : Math.max(0.58, 1 - (overlap * 0.85) / temp.width);
      fade.addColorStop(0, idx === 0 ? 'rgba(0,0,0,1)' : 'rgba(0,0,0,0)');
      fade.addColorStop(leftStop, 'rgba(0,0,0,1)');
      fade.addColorStop(rightStop, 'rgba(0,0,0,1)');
      fade.addColorStop(1, idx === count - 1 ? 'rgba(0,0,0,1)' : 'rgba(0,0,0,0)');
      tctx.fillStyle = fade;
      tctx.fillRect(0, 0, temp.width, height);

      ctx.save();
      ctx.globalAlpha = 0.96;
      ctx.drawImage(temp, startX, 0, drawW, height);
      ctx.restore();
    });
  } else if (layout === 'silk') {
    // VERTICAL SILK: Top-to-bottom silky cross-dissolve fusing photos into one tall dream
    const count = Math.min(imgs.length, 7);
    const sliceH = height / Math.max(1, count);
    const overlap = Math.max(110, sliceH * 0.72);

    imgs.slice(0, count).forEach((img, idx) => {
      const startY = idx * sliceH - (idx > 0 ? overlap * 0.5 : 0);
      const drawH = sliceH + (idx > 0 ? overlap * 0.5 : 0) + (idx < count - 1 ? overlap * 0.5 : 0);

      const temp = document.createElement('canvas');
      temp.width = width;
      temp.height = Math.max(2, Math.round(drawH));
      const tctx = temp.getContext('2d');
      drawImageCover(tctx, img, 0, 0, width, temp.height);

      tctx.globalCompositeOperation = 'destination-in';
      const fade = tctx.createLinearGradient(0, 0, 0, temp.height);
      const topStop = idx === 0 ? 0 : Math.min(0.42, (overlap * 0.88) / temp.height);
      const botStop = idx === count - 1 ? 1 : Math.max(0.58, 1 - (overlap * 0.88) / temp.height);
      fade.addColorStop(0, idx === 0 ? 'rgba(0,0,0,1)' : 'rgba(0,0,0,0)');
      fade.addColorStop(topStop, 'rgba(0,0,0,1)');
      fade.addColorStop(botStop, 'rgba(0,0,0,1)');
      fade.addColorStop(1, idx === count - 1 ? 'rgba(0,0,0,1)' : 'rgba(0,0,0,0)');
      tctx.fillStyle = fade;
      tctx.fillRect(0, 0, width, temp.height);

      ctx.save();
      ctx.globalAlpha = 0.96;
      ctx.drawImage(temp, 0, startY, width, drawH);
      ctx.restore();
    });
  } else if (layout === 'vortex') {
    // SPIRAL VORTEX: Swirling feathered layers orbiting inward toward a radiant centerpiece
    const cx = width / 2;
    const cy = height / 2;
    const count = Math.min(imgs.length, 10);

    for (let i = count - 1; i >= 1; i--) {
      const t = i / Math.max(1, count - 1);
      const angle = i * 1.15 + seed * 0.4;
      const dist = 120 + t * Math.min(width, height) * 0.42;
      const px = cx + Math.cos(angle) * dist * 1.28;
      const py = cy + Math.sin(angle) * dist * 0.78;
      const w = width * (0.38 + (1 - t) * 0.14);
      const h = height * (0.48 + (1 - t) * 0.14);
      const rot = (angle * 180) / Math.PI * 0.08;
      drawFeatheredPhoto(ctx, imgs[i], px, py, w, h, 0.86, rot, 0.28);
    }

    // Bright center portrait anchoring the spiral
    drawFeatheredPhoto(ctx, imgs[0], cx, cy, width * 0.44, height * 0.72, 0.98, 0, 0.46);
  } else if (layout === 'diamond') {
    // DIAMOND FUSE: Large softly feathered diamond masks interlocking seamlessly
    const count = Math.min(imgs.length, 9);
    const slots = [
      [0.5, 0.5, 0.52],
      [0.24, 0.34, 0.44],
      [0.76, 0.34, 0.44],
      [0.24, 0.68, 0.44],
      [0.76, 0.68, 0.44],
      [0.5, 0.16, 0.38],
      [0.5, 0.84, 0.38],
      [0.12, 0.5, 0.36],
      [0.88, 0.5, 0.36],
    ];

    for (let i = count - 1; i >= 0; i--) {
      const [px, py, sizeRatio] = slots[i % slots.length];
      const size = Math.round(height * sizeRatio * 1.35);
      const temp = document.createElement('canvas');
      temp.width = size;
      temp.height = size;
      const tctx = temp.getContext('2d');

      tctx.save();
      tctx.beginPath();
      tctx.moveTo(size / 2, 0);
      tctx.lineTo(size, size / 2);
      tctx.lineTo(size / 2, size);
      tctx.lineTo(0, size / 2);
      tctx.closePath();
      tctx.clip();
      drawImageCover(tctx, imgs[i], 0, 0, size, size);
      tctx.restore();

      // Feather diamond edges softly into neighbors
      tctx.globalCompositeOperation = 'destination-in';
      const g = tctx.createRadialGradient(size / 2, size / 2, size * 0.18, size / 2, size / 2, size * 0.52);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.88)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      tctx.fillStyle = g;
      tctx.fillRect(0, 0, size, size);

      ctx.save();
      ctx.globalAlpha = i === 0 ? 0.98 : 0.88;
      ctx.drawImage(temp, px * width - size / 2, py * height - size / 2, size, size);
      ctx.restore();
    }
  } else if (layout === 'kaleido') {
    // RADIAL WEDGES: Artistic feathered pie slices radiating softly around a glowing heart/center
    const cx = width / 2;
    const cy = height / 2;
    const outerR = Math.hypot(width, height) * 0.58;
    const count = Math.min(imgs.length, 10);
    const step = (Math.PI * 2) / Math.max(1, count);
    const overlapAngle = step * 0.36;

    imgs.slice(0, count).forEach((img, idx) => {
      const a0 = idx * step - Math.PI / 2 - overlapAngle;
      const a1 = (idx + 1) * step - Math.PI / 2 + overlapAngle;

      const temp = document.createElement('canvas');
      temp.width = width;
      temp.height = height;
      const tctx = temp.getContext('2d');

      tctx.save();
      tctx.beginPath();
      tctx.moveTo(cx, cy);
      tctx.arc(cx, cy, outerR, a0, a1);
      tctx.closePath();
      tctx.clip();

      const mid = (a0 + a1) / 2;
      const focusX = cx + Math.cos(mid) * width * 0.24;
      const focusY = cy + Math.sin(mid) * height * 0.24;
      drawImageCover(tctx, img, focusX - width * 0.42, focusY - height * 0.42, width * 0.84, height * 0.84);
      tctx.restore();

      // Soft radial dissolve so wedges melt gently together near the center & seams
      tctx.globalCompositeOperation = 'destination-in';
      const mg = tctx.createRadialGradient(
        cx + Math.cos(mid) * 280,
        cy + Math.sin(mid) * 190,
        80,
        cx + Math.cos(mid) * 280,
        cy + Math.sin(mid) * 190,
        680
      );
      mg.addColorStop(0, 'rgba(0,0,0,0.98)');
      mg.addColorStop(0.62, 'rgba(0,0,0,0.82)');
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      tctx.fillStyle = mg;
      tctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.drawImage(temp, 0, 0);
      ctx.restore();
    });

    // Soft radiant centerpiece tying every wedge together
    drawFeatheredPhoto(ctx, imgs[0], cx, cy, width * 0.34, height * 0.56, 0.95, 0, 0.38);
  } else if (layout === 'silhouette') {
    // LIGHT FUSE: Fine-art multi-exposure fusing every photo via screen & soft-light blending
    drawImageCover(ctx, imgs[0], 0, 0, width, height);
    ctx.fillStyle = themeKey === 'cream' ? 'rgba(255, 240, 245, 0.25)' : 'rgba(18, 6, 36, 0.42)';
    ctx.fillRect(0, 0, width, height);

    const rest = imgs.slice(1, 7);
    const weight = rest.length > 0 ? Math.max(0.28, Math.min(0.52, 1.35 / rest.length)) : 0;

    rest.forEach((img, idx) => {
      ctx.save();
      ctx.globalCompositeOperation = idx % 2 === 0 ? 'screen' : 'soft-light';
      ctx.globalAlpha = weight;
      const zoom = 1 + (idx % 3) * 0.08;
      const dw = width * zoom;
      const dh = height * zoom;
      const ox = (width - dw) / 2 + (rand() - 0.5) * 90;
      const oy = (height - dh) / 2 + (rand() - 0.5) * 50;
      drawImageCover(ctx, img, ox, oy, dw, dh);
      ctx.restore();
    });

    // Subtle crisp hero highlight in the middle so her main face shines through cleanly
    drawFeatheredPhoto(ctx, imgs[0], width / 2, height * 0.5, width * 0.54, height * 0.9, 0.58, 0, 0.35);
  } else if (layout === 'watercolor') {
    // WATERCOLOR MELT: Organic ink-bleed washes fusing photos softly in overlapping petals
    const count = Math.min(imgs.length, 10);
    imgs.slice(0, count).forEach((img, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const rows = Math.ceil(count / 3);
      const cx = (col + 0.5) * (width / 3) + (rand() - 0.5) * 220;
      const cy = (row + 0.5) * (height / Math.max(1, rows)) + (rand() - 0.5) * 180;
      const rx = width * (0.3 + rand() * 0.16);
      const ry = height * (0.38 + rand() * 0.18);

      const temp = document.createElement('canvas');
      temp.width = Math.round(rx * 2);
      temp.height = Math.round(ry * 2);
      const tctx = temp.getContext('2d');
      drawImageCover(tctx, img, 0, 0, temp.width, temp.height);

      // Multi-lobe radial cloud mask for organic watercolor edges
      tctx.globalCompositeOperation = 'destination-in';
      const lobes = 4;
      for (let l = 0; l < lobes; l++) {
        const lx = temp.width * (0.5 + (rand() - 0.5) * 0.28);
        const ly = temp.height * (0.5 + (rand() - 0.5) * 0.28);
        const lr = Math.min(rx, ry) * (0.62 + rand() * 0.24);
        const g = tctx.createRadialGradient(lx, ly, lr * 0.12, lx, ly, lr);
        g.addColorStop(0, 'rgba(0,0,0,0.72)');
        g.addColorStop(0.65, 'rgba(0,0,0,0.45)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        tctx.fillStyle = g;
        tctx.fillRect(0, 0, temp.width, temp.height);
      }

      ctx.save();
      ctx.globalCompositeOperation = idx % 3 === 0 ? 'screen' : 'source-over';
      ctx.globalAlpha = 0.88;
      ctx.translate(cx, cy);
      ctx.rotate(((rand() - 0.5) * 14 * Math.PI) / 180);
      ctx.drawImage(temp, -rx, -ry, rx * 2, ry * 2);
      ctx.restore();
    });
  } else if (layout === 'echo') {
    // CINEMA ECHO: Luminous center portrait flanked by soft dreamy mirrored side-echoes
    const hero = imgs[0];
    const leftEcho = imgs[1] || hero;
    const rightEcho = imgs[2] || leftEcho;
    const accents = imgs.slice(3, 7);

    // Wide translucent side echoes melting behind the centerpiece
    drawFeatheredPhoto(ctx, leftEcho, width * 0.24, height * 0.5, width * 0.58, height * 0.98, 0.72, -2, 0.3);
    drawFeatheredPhoto(ctx, rightEcho, width * 0.76, height * 0.5, width * 0.58, height * 0.98, 0.72, 2, 0.3);

    // Subtle upper/lower corner whispers for extra depth when more photos are uploaded
    const corners = [
      [0.14, 0.22],
      [0.86, 0.22],
      [0.14, 0.78],
      [0.86, 0.78],
    ];
    accents.forEach((img, idx) => {
      const [px, py] = corners[idx % corners.length];
      drawFeatheredPhoto(ctx, img, px * width, py * height, width * 0.3, height * 0.44, 0.56, (rand() - 0.5) * 8, 0.22);
    });

    // Razor-clean glowing center portrait rising smoothly out of the echoes
    drawFeatheredPhoto(ctx, hero, width * 0.5, height * 0.5, width * 0.5, height * 0.92, 0.98, 0, 0.52);
  } else if (layout === 'aurora') {
    // CLOUD DRIFT: Diagonal flowing river of dreamy floating photo clouds
    const count = imgs.length;
    imgs.forEach((img, idx) => {
      const ratio = count <= 1 ? 0.5 : idx / (count - 1);
      const cx = width * (0.14 + ratio * 0.72) + (rand() - 0.5) * 90;
      const wave = Math.sin(ratio * Math.PI * 2 + seed) * 200;
      const cy = height * 0.5 + wave + (rand() - 0.5) * 90;
      const w = width * (0.34 + rand() * 0.12);
      const h = height * (0.48 + rand() * 0.12);
      drawFeatheredPhoto(ctx, img, cx, cy, w, h, 0.9, (rand() - 0.5) * 14, 0.3);
    });
  } else {
    // STARLIGHT BLOOM: Radial ethereal flower of memories surrounding a luminous center portrait
    const cx = width / 2;
    const cy = height * 0.5;
    const outer = imgs.slice(1);
    outer.forEach((img, idx) => {
      const angle = (idx / Math.max(1, outer.length)) * Math.PI * 2 - Math.PI / 2;
      const rx = width * 0.32;
      const ry = height * 0.32;
      drawFeatheredPhoto(
        ctx,
        img,
        cx + Math.cos(angle) * rx,
        cy + Math.sin(angle) * ry,
        width * 0.32,
        height * 0.48,
        0.88,
        Math.cos(angle) * 6,
        0.3
      );
    });
    drawFeatheredPhoto(ctx, imgs[0], cx, cy, width * 0.38, height * 0.62, 0.98, 0, 0.48);
  }

  // Dreamy light leaks & bokeh glow
  addLightLeaks(ctx, width, height, theme, rand);

  // Soft edge vignette
  const vig = ctx.createRadialGradient(width / 2, height / 2, width * 0.28, width / 2, height / 2, width * 0.68);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, themeKey === 'cream' ? 'rgba(92, 31, 67, 0.18)' : 'rgba(4, 1, 10, 0.62)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  // Elegant floating title & dedication
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = themeKey === 'cream' ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 22;
  ctx.font = 'italic 62px "Cormorant Garamond", Georgia, serif';
  ctx.fillStyle = theme.titleColor;
  ctx.fillText(title || "Gonu's Little Collage ❤️", width / 2, 76);

  ctx.font = 'italic 26px "Cormorant Garamond", Georgia, serif';
  ctx.fillStyle = theme.footerColor;
  ctx.fillText('A Little Universe For Gonu ✨', width / 2, height - 30);
  ctx.restore();
}

export default function CollageMaker({ photos, onAddPhotos, onRemovePhoto, onClearPhotos, onNext }) {
  const inputRef = useRef(null);
  const canvasRef = useRef(null);

  const [layout, setLayout] = useState('blend');
  const [themeKey, setThemeKey] = useState('midnight');
  const [title, setTitle] = useState("Gonu's Little Collage ❤️");
  const [seed, setSeed] = useState(1);
  const [errorMsg, setErrorMsg] = useState('');
  const [isRendering, setIsRendering] = useState(false);

  const displayPhotos = useMemo(() => {
    if (!photos.length) return [];
    const base = [...photos];
    if (seed > 1) {
      const rand = seededRand(seed * 31);
      for (let i = base.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [base[i], base[j]] = [base[j], base[i]];
      }
    }
    return base.slice(0, 12);
  }, [photos, seed]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !displayPhotos.length) return;

    let cancelled = false;
    setIsRendering(true);

    Promise.all(displayPhotos.map((p) => loadImageElement(p.src).catch(() => null)))
      .then((loaded) => {
        if (cancelled) return;
        const imgs = loaded.filter(Boolean);
        renderCollageCanvas(canvas, imgs, { layout, themeKey, title, seed });
      })
      .finally(() => {
        if (!cancelled) setIsRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [displayPhotos, layout, themeKey, title, seed]);

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) {
      setErrorMsg('Please select one or more image files.');
      return;
    }
    setErrorMsg('');
    const created = [];
    for (let i = 0; i < files.length; i++) {
      try {
        const src = await readAndCompressImage(files[i], 960, 0.85);
        created.push({
          id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
          src,
        });
      } catch {
        // Skip unreadable image
      }
    }
    if (created.length) {
      onAddPhotos(created);
    }
  };

  const handleSurpriseFill = () => {
    const picks = shuffleArray(ALL_PHOTOS)
      .slice(0, 9)
      .map((src, i) => ({
        id: `surprise-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        src,
      }));
    onClearPhotos();
    onAddPhotos(picks);
    setSeed((s) => s + 1);
  };

  const handleDownloadCollage = () => {
    const canvas = canvasRef.current;
    if (!canvas || !displayPhotos.length) return;
    const link = document.createElement('a');
    link.download = `gonu-dream-collage-${layout}.png`;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <motion.section
      className="scene-stage"
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -18, filter: 'blur(10px)' }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      style={{ gap: '1.05rem' }}
    >
      <div className="scene-eyebrow">Chapter III • Dream Collage Studio</div>
      <h2 className="scene-title gradient-title glow-text">Make Your Dream Collage</h2>
      <p className="scene-subtitle">
        Every style seamlessly blends her photos together into one single cinematic artwork.
      </p>

      {/* Primary Action Bar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.55rem' }}>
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
        <button type="button" className="btn-ghost active" onClick={() => inputRef.current?.click()}>
          <ImagePlus size={15} />
          <span>{photos.length ? 'Add More Photos' : 'Upload Her Photos'}</span>
        </button>

        <button type="button" className="btn-ghost" onClick={handleSurpriseFill}>
          <Sparkles size={14} />
          <span>Surprise Mix</span>
        </button>

        {photos.length > 0 && (
          <>
            <button type="button" className="btn-ghost" onClick={() => setSeed((s) => s + 1)}>
              <Shuffle size={14} />
              <span>Remix</span>
            </button>

            <button type="button" className="btn-ghost active" onClick={handleDownloadCollage}>
              <Download size={14} />
              <span>Download Collage</span>
            </button>

            <button type="button" className="btn-ghost" onClick={onClearPhotos} title="Clear photos">
              <Trash2 size={14} />
            </button>
          </>
        )}
      </div>

      {/* Artistic Blended Style Picker */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.45rem' }}>
        {LAYOUTS.map((item) => {
          const Icon = item.icon;
          const active = layout === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`btn-ghost ${active ? 'active' : ''}`}
              onClick={() => setLayout(item.id)}
              style={{ fontSize: '0.78rem', padding: '0.48rem 0.92rem' }}
            >
              <Icon size={13} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Theme Picker */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.45rem' }}>
        {Object.entries(THEMES).map(([key, t]) => (
          <button
            key={key}
            type="button"
            className={`btn-ghost ${themeKey === key ? 'active' : ''}`}
            onClick={() => setThemeKey(key)}
            style={{ fontSize: '0.74rem', padding: '0.36rem 0.8rem' }}
          >
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {photos.length > 0 && (
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Write collage title..."
          aria-label="Collage title"
          style={{
            background: 'rgba(18, 9, 34, 0.56)',
            border: '1px solid rgba(216, 180, 254, 0.22)',
            borderRadius: '999px',
            color: '#fff5fb',
            fontFamily: 'var(--font-display)',
            fontStyle: 'italic',
            fontSize: '1rem',
            textAlign: 'center',
            outline: 'none',
            padding: '0.42rem 1.2rem',
            width: 'min(360px, 90vw)',
          }}
        />
      )}

      {errorMsg && <p style={{ fontSize: '0.82rem', color: '#fda4af' }}>{errorMsg}</p>}

      {/* Single Merged Artistic Collage Stage */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFiles(e.dataTransfer.files);
        }}
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '1080px',
          minHeight: displayPhotos.length ? 'auto' : '380px',
          borderRadius: '24px',
          border: `1px solid ${THEMES[themeKey].border}`,
          background: 'rgba(14, 6, 28, 0.72)',
          boxShadow: '0 30px 85px rgba(0,0,0,0.65), 0 0 55px rgba(192,132,252,0.14)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          padding: displayPhotos.length ? '0.6rem' : '2rem',
        }}
      >
        {displayPhotos.length === 0 ? (
          <motion.button
            type="button"
            onClick={() => inputRef.current?.click()}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.99 }}
            style={{
              background: 'none',
              border: '1.5px dashed rgba(249, 168, 212, 0.42)',
              borderRadius: '22px',
              padding: '2.8rem 2.2rem',
              maxWidth: '520px',
              width: '100%',
              color: '#ffeef8',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.85rem',
            }}
          >
            <Blend size={32} color="#f9a8d4" />
            <div className="font-display" style={{ fontSize: '1.65rem' }}>
              Upload multiple photos to blend into one dream collage
            </div>
            <div style={{ fontSize: '0.86rem', opacity: 0.72, lineHeight: 1.55 }}>
              Every style melts your photos seamlessly together — try <strong>Dreamy Mix</strong>, <strong>Double Exposure</strong>, <strong>Prism Slices</strong>, <strong>Cloud Drift</strong>, or <strong>Starlight Bloom</strong>.
            </div>
          </motion.button>
        ) : (
          <div style={{ position: 'relative', width: '100%' }}>
            <canvas
              ref={canvasRef}
              style={{
                width: '100%',
                height: 'auto',
                display: 'block',
                borderRadius: '18px',
                opacity: isRendering ? 0.7 : 1,
                transition: 'opacity 0.25s ease',
              }}
            />
          </div>
        )}
      </div>

      {/* Tiny removable thumbnail tray */}
      {photos.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '0.55rem',
            maxWidth: '900px',
          }}
        >
          {photos.slice(0, 12).map((p, idx) => (
            <div
              key={p.id}
              style={{
                position: 'relative',
                width: '52px',
                height: '52px',
                borderRadius: '10px',
                overflow: 'hidden',
                border: '1px solid rgba(249, 168, 212, 0.35)',
              }}
            >
              <img
                src={p.src}
                alt={`Selected ${idx + 1}`}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
              <button
                type="button"
                onClick={() => onRemovePhoto(p.id)}
                aria-label="Remove photo"
                style={{
                  position: 'absolute',
                  top: '2px',
                  right: '2px',
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  border: 'none',
                  background: 'rgba(10, 4, 20, 0.8)',
                  color: '#fff',
                  fontSize: '10px',
                  lineHeight: 1,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <button type="button" className="btn-celestial" style={{ marginTop: '0.6rem' }} onClick={onNext}>
        <span>Things I want you to remember</span>
        <ArrowRight size={16} />
      </button>
    </motion.section>
  );
}
