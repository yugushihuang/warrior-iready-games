import { useEffect, useRef } from 'react';
import pixarCatEatImg from '../assets/images/pixar_cat_eat_1796533536557.jpg';
import pixarCatIdleImg from '../assets/images/pixar_cat_idle_1796533536949.jpg';
import pixarCatPlayImg from '../assets/images/pixar_cat_play_1796533537767.jpg';
import pixarCatSleepImg from '../assets/images/pixar_cat_sleep_1796533538895.jpg';
import { AdventureProgress, CompanionKitItem } from '../data/adventureData';
import { CatHouseSlot } from '../data/catHouseData';
import { WarriorCat } from '../types';

export interface PetActionTrigger {
  id: number;
  type: 'eat' | 'play' | 'brush' | 'nap' | 'pet';
  color?: string;
}

interface CatHouse3DCanvasProps {
  themeImage: string;
  themeId: string;
  placedDecor: Record<CatHouseSlot, string | null>;
  activeCat: WarriorCat;
  equipped: AdventureProgress['equippedAccessories'];
  activeKit: CompanionKitItem | null;
  guestCats: WarriorCat[];
  actionTrigger: PetActionTrigger | null;
  onPetCat: (cat: WarriorCat) => void;
}

type CatPose = 'idle' | 'eat' | 'play' | 'sleep';

const POSE_URLS: Record<CatPose, string> = {
  idle: pixarCatIdleImg,
  eat: pixarCatEatImg,
  play: pixarCatPlayImg,
  sleep: pixarCatSleepImg,
};

// Raw loaded Image elements
const rawPoseImages: Partial<Record<CatPose, HTMLImageElement>> = {};
// Processed alpha-keyed & coat-graded sprite canvases cached by `${pose}:${coatKey}`
const processedSpriteCache = new Map<string, HTMLCanvasElement>();

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, tInput: number) => {
    let t = tInput;
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

/**
 * Removes pure #FFFFFF studio background cleanly using border flood-fill BFS +
 * 2-pixel soft edge defringing (preserving white paws, cream chest, whiskers, and eyes!),
 * then optionally color-grades the Pixar 3D fur to match each Warrior Cat's coat & eye color.
 */
function buildTransparentPixarSprite(
  img: HTMLImageElement,
  pose: CatPose,
  furHex: string,
  eyeHex: string,
  keepNaturalGinger: boolean
): HTMLCanvasElement {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, size, size);

  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;
  const total = size * size;
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isNearWhiteBg = (idx: number) => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    // Strict near-white neutral check so cream paws & pink bowl are never eaten
    return r >= 232 && g >= 232 && b >= 232 && max - min <= 20;
  };

  const enqueue = (idx: number) => {
    if (isBg[idx]) return;
    if (!isNearWhiteBg(idx)) return;
    isBg[idx] = 1;
    queue[tail++] = idx;
  };

  // Seed all 4 border edges
  for (let x = 0; x < size; x++) {
    enqueue(x);
    enqueue((size - 1) * size + x);
  }
  for (let y = 0; y < size; y++) {
    enqueue(y * size);
    enqueue(y * size + (size - 1));
  }

  // 4-connected flood-fill BFS
  while (head < tail) {
    const idx = queue[head++];
    const x = idx % size;
    const y = (idx - x) / size;
    if (x > 0) enqueue(idx - 1);
    if (x < size - 1) enqueue(idx + 1);
    if (y > 0) enqueue(idx - size);
    if (y < size - 1) enqueue(idx + size);
  }

  // Zero alpha on background pixels
  for (let i = 0; i < total; i++) {
    if (isBg[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  // Pass 2: Soft edge feathering & white-halo defringing within 2px of background
  const edgeDist = new Uint8Array(total);
  for (let y = 1; y < size - 1; y++) {
    const row = y * size;
    for (let x = 1; x < size - 1; x++) {
      const i = row + x;
      if (isBg[i]) continue;
      if (
        isBg[i - 1] ||
        isBg[i + 1] ||
        isBg[i - size] ||
        isBg[i + size]
      ) {
        edgeDist[i] = 1;
      }
    }
  }
  for (let y = 1; y < size - 1; y++) {
    const row = y * size;
    for (let x = 1; x < size - 1; x++) {
      const i = row + x;
      if (isBg[i] || edgeDist[i] === 1) continue;
      if (
        edgeDist[i - 1] === 1 ||
        edgeDist[i + 1] === 1 ||
        edgeDist[i - size] === 1 ||
        edgeDist[i + size] === 1
      ) {
        edgeDist[i] = 2;
      }
    }
  }

  for (let i = 0; i < total; i++) {
    const d = edgeDist[i];
    if (!d) continue;
    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const chroma = max - min;

    if (d === 1 && lum > 205 && chroma < 48) {
      // Smoothly feather bright anti-aliased white border halo
      const factor = Math.max(0, Math.min(1, (242 - lum) / 42));
      data[p + 3] = Math.round(255 * factor);
      // Warm de-halo so edge pixels don't glow chalk-white against dark rooms
      data[p] = Math.max(0, Math.round(r - (1 - factor) * 32));
      data[p + 1] = Math.max(0, Math.round(g - (1 - factor) * 36));
      data[p + 2] = Math.max(0, Math.round(b - (1 - factor) * 42));
    } else if (d === 2 && lum > 228 && chroma < 28) {
      const factor = Math.max(0.25, Math.min(1, (248 - lum) / 26));
      data[p + 3] = Math.round(255 * factor);
    }
  }

  // Pass 3: Smart Warrior Cat coat & eye color-grading (preserves Pixar subsurface fur shading!)
  if (!keepNaturalGinger) {
    const [tr, tg, tb] = hexToRgb(furHex);
    const [targetH, targetS, targetL] = rgbToHsl(tr, tg, tb);
    const [er, eg, eb] = hexToRgb(eyeHex);
    const [eyeH, eyeS] = rgbToHsl(er, eg, eb);
    const isGrayOrWhite = targetS < 0.22;
    const isDarkCoat = targetL < 0.36;

    for (let i = 0; i < total; i++) {
      const p = i * 4;
      if (data[p + 3] === 0) continue;

      const x = i % size;
      const y = (i - x) / size;

      // Protect pink salmon bowl in eat pose
      if (pose === 'eat' && x > size * 0.57 && y > size * 0.69) continue;
      // Protect rainbow feather toy in play pose
      if (pose === 'play' && x > size * 0.81 && y > size * 0.24 && y < size * 0.56) continue;

      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];

      // Luminous green iris detection -> gently match Warrior Cat eye color!
      if (g > r + 14 && g > b + 12) {
        const [, srcS, srcL] = rgbToHsl(r, g, b);
        const [nr, ng, nb] = hslToRgb(eyeH, Math.min(0.95, Math.max(srcS, eyeS * 0.85)), srcL);
        data[p] = nr;
        data[p + 1] = ng;
        data[p + 2] = nb;
        continue;
      }

      // Protect rosy pink nose, inner ears, paw pads
      if (r > g + 18 && r > b + 12 && b >= g - 10 && r - b < 58 && y < size * 0.45) {
        continue;
      }

      const [srcH, srcS, srcL] = rgbToHsl(r, g, b);
      // Only recolor warm orange/golden/brown fur pixels (srcH roughly 0.01..0.16)
      const isWarmFur = srcH <= 0.16 || srcH >= 0.94;
      if (!isWarmFur && srcS > 0.25) continue;

      // Keep snowy white paws & creamy muzzle highlights softer so the cat keeps depth
      const creamFactor = srcL > 0.82 && srcS < 0.35 ? 0.35 : 1.0;

      let outH = targetH;
      let outS = isGrayOrWhite
        ? srcS * 0.14 + targetS * 0.65
        : Math.min(0.88, srcS * 0.55 + targetS * 0.55);

      // Preserve Pixar tabby stripe contrast & rim light while shifting overall coat lightness
      let outL = srcL;
      if (isDarkCoat) {
        outL = Math.max(0.08, srcL * (0.58 + targetL * 0.9));
      } else if (targetL > 0.72) {
        // Snowy / pastel / silver cats (Blackstar, Silverstream, Blossomkit, Dewkit, Starlightkit)
        outL = Math.min(0.95, srcL * 0.65 + targetL * 0.42);
      } else {
        outL = Math.max(0.12, Math.min(0.92, srcL * 0.78 + (targetL - 0.52) * 0.45));
      }

      if (creamFactor < 1) {
        outS = srcS * (1 - creamFactor) + outS * creamFactor;
        outL = srcL * (1 - creamFactor) + outL * creamFactor;
      }

      const [nr, ng, nb] = hslToRgb(outH, outS, outL);
      data[p] = nr;
      data[p + 1] = ng;
      data[p + 2] = nb;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function getProcessedSprite(
  pose: CatPose,
  coatKey: string,
  furHex: string,
  eyeHex: string,
  keepNaturalGinger: boolean
): HTMLCanvasElement | null {
  const img = rawPoseImages[pose];
  if (!img) return null;
  const cacheKey = `${pose}:${coatKey}`;
  const cached = processedSpriteCache.get(cacheKey);
  if (cached) return cached;
  const built = buildTransparentPixarSprite(img, pose, furHex, eyeHex, keepNaturalGinger);
  processedSpriteCache.set(cacheKey, built);
  return built;
}

// Cats that naturally match the warm Pixar golden-ginger coat
const NATURAL_GINGER_IDS = new Set(['firestar', 'squirrelflight']);

interface FloatingEffect {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: 'heart' | 'sparkle' | 'zzz' | 'petal';
  color: string;
  size: number;
  life: number;
  maxLife: number;
  rot: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
}

interface CatHitbox {
  cat: WarriorCat;
  x: number;
  y: number;
  radius: number;
  isMain: boolean;
  guestIdx: number;
}

// =========================================================================
// STORYBOOK FURNITURE RENDERING ON THE 2D PAINTED ROOM
// =========================================================================

function drawHeartShape(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.35);
  ctx.bezierCurveTo(x - r, y - r * 0.45, x - r * 1.1, y + r * 0.6, x, y + r * 1.15);
  ctx.bezierCurveTo(x + r * 1.1, y + r * 0.6, x + r, y - r * 0.45, x, y + r * 0.35);
  ctx.closePath();
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.36;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawPlacedLights(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  id: string | null,
  t: number
) {
  if (!id) return;
  ctx.save();
  if (id === 'firefly_garland') {
    // Graceful forest ivy garland draped across upper wall
    ctx.strokeStyle = '#3f6b3d';
    ctx.lineWidth = Math.max(3, w * 0.004);
    ctx.beginPath();
    ctx.moveTo(w * 0.06, h * 0.05);
    ctx.quadraticCurveTo(w * 0.5, h * 0.19, w * 0.94, h * 0.05);
    ctx.stroke();

    const bulbs = 11;
    for (let i = 1; i < bulbs; i++) {
      const u = i / bulbs;
      const bx = (1 - u) * (1 - u) * (w * 0.06) + 2 * (1 - u) * u * (w * 0.5) + u * u * (w * 0.94);
      const by = (1 - u) * (1 - u) * (h * 0.05) + 2 * (1 - u) * u * (h * 0.19) + u * u * (h * 0.05);

      // Tiny leaf beside bulb
      ctx.fillStyle = '#4e8a48';
      ctx.beginPath();
      ctx.ellipse(bx - 6, by + 3, 6, 3, -0.5, 0, Math.PI * 2);
      ctx.fill();

      const pulse = 0.72 + Math.sin(t * 2.8 + i * 0.9) * 0.28;
      const glow = ctx.createRadialGradient(bx, by + 4, 1, bx, by + 4, 22 * pulse);
      glow.addColorStop(0, 'rgba(255, 240, 168, 0.95)');
      glow.addColorStop(0.4, 'rgba(255, 206, 92, 0.45)');
      glow.addColorStop(1, 'rgba(255, 206, 92, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bx, by + 4, 22 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff9d6';
      ctx.beginPath();
      ctx.arc(bx, by + 4, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'herb_shelf') {
    const sx = w * 0.16;
    const sy = h * 0.24;
    const sw = Math.min(180, w * 0.22);
    // Warm carved oak shelf
    ctx.fillStyle = 'rgba(42,24,14,0.28)';
    ctx.beginPath();
    ctx.roundRect(sx - sw / 2 + 4, sy + 6, sw, 14, 6);
    ctx.fill();
    ctx.fillStyle = '#8b5733';
    ctx.beginPath();
    ctx.roundRect(sx - sw / 2, sy, sw, 13, 5);
    ctx.fill();
    // Little apothecary jars & herbs
    const jars = [
      { dx: -0.32, color: '#a78bfa', h: 24 },
      { dx: -0.08, color: '#fbbf24', h: 20 },
      { dx: 0.14, color: '#34d399', h: 26 },
      { dx: 0.34, color: '#f472b6', h: 18 },
    ];
    jars.forEach((j) => {
      const jx = sx + sw * j.dx;
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.roundRect(jx - 9, sy - j.h, 18, j.h, 5);
      ctx.fill();
      ctx.fillStyle = j.color;
      ctx.beginPath();
      ctx.roundRect(jx - 7, sy - j.h * 0.65, 14, j.h * 0.62, 3);
      ctx.fill();
      ctx.fillStyle = '#b47a49';
      ctx.fillRect(jx - 6, sy - j.h - 4, 12, 5);
    });
  } else if (id === 'starlight_chandelier') {
    const cx = w * 0.5;
    const sway = Math.sin(t * 1.4) * 5;
    ctx.strokeStyle = '#e5b84b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx + sway, h * 0.14);
    ctx.stroke();

    const gx = cx + sway;
    const gy = h * 0.16;
    const halo = ctx.createRadialGradient(gx, gy, 4, gx, gy, 65);
    halo.addColorStop(0, 'rgba(255, 244, 194, 0.72)');
    halo.addColorStop(0.5, 'rgba(221, 182, 255, 0.28)');
    halo.addColorStop(1, 'rgba(221, 182, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(gx, gy, 65, 0, Math.PI * 2);
    ctx.fill();

    // Golden crescent moon
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(gx, gy, 18, 0.35, Math.PI * 1.75);
    ctx.arc(gx + 7, gy - 3, 14, Math.PI * 1.7, 0.4, true);
    ctx.closePath();
    ctx.fill();

    // Dangling crystal stars
    [-26, 0, 26].forEach((ox, idx) => {
      const sy = gy + 24 + (idx === 1 ? 10 : 0);
      ctx.strokeStyle = 'rgba(255,235,170,0.7)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(gx + ox * 0.55, gy + 8);
      ctx.lineTo(gx + ox, sy);
      ctx.stroke();
      ctx.fillStyle = '#fff9db';
      drawFourPointStar(ctx, gx + ox, sy, 7);
      ctx.fill();
    });
  }
  ctx.restore();
}

function drawPlacedRug(ctx: CanvasRenderingContext2D, w: number, h: number, id: string | null) {
  if (!id) return;
  const rx = w * 0.5;
  const ry = h * 0.81;
  const radX = Math.min(220, w * 0.25);
  const radY = Math.min(54, h * 0.105);

  ctx.save();
  // Soft rug floor contact shadow
  ctx.fillStyle = 'rgba(40, 22, 12, 0.18)';
  ctx.beginPath();
  ctx.ellipse(rx, ry + 5, radX * 1.02, radY * 1.04, 0, 0, Math.PI * 2);
  ctx.fill();

  if (id === 'daisy_rug') {
    ctx.fillStyle = '#f8eedc';
    ctx.beginPath();
    ctx.ellipse(rx, ry, radX, radY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e2c99d';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Inner stitch ring + tiny daisies
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const dx = rx + Math.cos(ang) * radX * 0.78;
      const dy = ry + Math.sin(ang) * radY * 0.75;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(dx, dy, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5b82e';
      ctx.beginPath();
      ctx.ellipse(dx, dy, 3.2, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'heart_petal_rug') {
    const grad = ctx.createRadialGradient(rx, ry - 4, 8, rx, ry, radX);
    grad.addColorStop(0, '#f9a8c4');
    grad.addColorStop(1, '#db5c89');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(rx, ry, radX, radY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde2ec';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (id === 'silverpelt_rug') {
    const grad = ctx.createRadialGradient(rx, ry, 10, rx, ry, radX);
    grad.addColorStop(0, '#433878');
    grad.addColorStop(1, '#261f4d');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(rx, ry, radX, radY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f5cb5c';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Embroidered golden stars
    ctx.fillStyle = '#fde68a';
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.2;
      drawFourPointStar(
        ctx,
        rx + Math.cos(ang) * radX * 0.65,
        ry + Math.sin(ang) * radY * 0.62,
        6
      );
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPlacedTower(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  id: string | null,
  t: number
) {
  if (!id) return;
  const x = w * 0.13;
  const baseY = h * 0.72;
  const scale = Math.min(1, w / 860);
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(38, 22, 12, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 8, 62, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  const baseColor =
    id === 'birch_scratcher' ? '#d9c3a5' : id === 'blossom_tower' ? '#f3c1d2' : '#52447a';
  const postColor =
    id === 'birch_scratcher' ? '#c99f6b' : id === 'blossom_tower' ? '#d6a477' : '#8577b3';

  // Base plinth
  ctx.fillStyle = baseColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, 56, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Twine scratching pillar
  ctx.fillStyle = postColor;
  ctx.beginPath();
  ctx.roundRect(-14, -120, 28, 120, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(92,58,28,0.28)';
  ctx.lineWidth = 2;
  for (let y = -110; y < -8; y += 9) {
    ctx.beginPath();
    ctx.moveTo(-13, y);
    ctx.lineTo(13, y + 3);
    ctx.stroke();
  }

  // Top cozy lookout perch
  ctx.fillStyle = baseColor;
  ctx.beginPath();
  ctx.ellipse(0, -124, 52, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = id === 'moonbeam_perch' ? '#e9d5ff' : '#fff7ed';
  ctx.beginPath();
  ctx.ellipse(0, -126, 40, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dangling toy swaying softly
  const swing = Math.sin(t * 2.2) * 8;
  ctx.strokeStyle = '#c89b6e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(34, -120);
  ctx.lineTo(38 + swing, -84);
  ctx.stroke();
  ctx.fillStyle =
    id === 'birch_scratcher' ? '#3c9a68' : id === 'blossom_tower' ? '#f472b6' : '#facc15';
  ctx.beginPath();
  ctx.arc(38 + swing, -80, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPlacedPlant(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  id: string | null,
  t: number
) {
  if (!id) return;
  const x = w * 0.87;
  const baseY = h * 0.72;
  const scale = Math.min(1, w / 860);
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(38, 22, 12, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 46, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  if (id === 'catmint_pot') {
    // Painted terracotta pot
    ctx.fillStyle = '#c96f4b';
    ctx.beginPath();
    ctx.moveTo(-28, -42);
    ctx.lineTo(28, -42);
    ctx.lineTo(21, 2);
    ctx.lineTo(-21, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc815b';
    ctx.beginPath();
    ctx.roundRect(-33, -50, 66, 12, 5);
    ctx.fill();

    // Lush catmint leaves + golden marigolds
    const leaves = [-24, -12, 0, 12, 24];
    leaves.forEach((lx, i) => {
      const sway = Math.sin(t * 1.8 + i) * 3;
      ctx.fillStyle = i % 2 === 0 ? '#3a8c58' : '#53a66c';
      ctx.beginPath();
      ctx.ellipse(lx + sway, -68 - (i === 2 ? 12 : 0), 14, 24, lx * 0.015, 0, Math.PI * 2);
      ctx.fill();
    });
    [
      [-16, -86],
      [2, -96],
      [18, -82],
    ].forEach(([fx, fy]) => {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(fx, fy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(fx, fy, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (id === 'moonpool_fountain') {
    // Glowing silver stone basin
    ctx.fillStyle = '#8b9ab5';
    ctx.beginPath();
    ctx.ellipse(0, -14, 42, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Rippling Moonpool water
    const waterGlow = ctx.createRadialGradient(0, -16, 2, 0, -16, 36);
    waterGlow.addColorStop(0, '#e0f2fe');
    waterGlow.addColorStop(0.6, '#7dd3fc');
    waterGlow.addColorStop(1, '#3b82f6');
    ctx.fillStyle = waterGlow;
    ctx.beginPath();
    ctx.ellipse(0, -16, 34, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Shimmering crystal spire
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(-10, -18);
    ctx.lineTo(0, -76);
    ctx.lineTo(10, -18);
    ctx.closePath();
    ctx.fill();
    // Animated water sparkle ring
    const ripple = (t * 0.9) % 1;
    ctx.strokeStyle = `rgba(255,255,255,${1 - ripple})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -16, 10 + ripple * 22, 4 + ripple * 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlacedBed(ctx: CanvasRenderingContext2D, w: number, h: number, id: string | null) {
  if (!id) return;
  const x = w * 0.24;
  const y = h * 0.81;
  const scale = Math.min(1, w / 820);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Soft floor shadow
  ctx.fillStyle = 'rgba(38, 22, 12, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 84, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  if (id === 'moss_nest') {
    ctx.fillStyle = '#4e7c44';
    ctx.beginPath();
    ctx.ellipse(0, 0, 78, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6da058';
    ctx.beginPath();
    ctx.ellipse(0, -4, 68, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dfd8c0';
    ctx.beginPath();
    ctx.ellipse(0, -3, 52, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'marigold_cushion') {
    const grad = ctx.createRadialGradient(0, -8, 6, 0, 0, 78);
    grad.addColorStop(0, '#fde68a');
    grad.addColorStop(1, '#e8951c');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, -2, 78, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff5d6';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (id === 'rose_canopy_bed') {
    // Arching blush canopy behind cushion
    ctx.strokeStyle = '#e58aa8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -4, 76, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 224, 236, 0.42)';
    ctx.beginPath();
    ctx.arc(0, -4, 74, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ec7ba3';
    ctx.beginPath();
    ctx.ellipse(0, 0, 78, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fce7f3';
    ctx.beginPath();
    ctx.ellipse(0, -3, 60, 17, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'starclan_hammock') {
    // Fluffy StarClan cloud cushion
    ctx.fillStyle = '#e9e4fa';
    [-46, -20, 10, 38, 0].forEach((cx, idx) => {
      ctx.beginPath();
      ctx.ellipse(cx, idx === 4 ? -6 : 0, 32, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#fde68a';
    drawFourPointStar(ctx, -56, -12, 7);
    ctx.fill();
    drawFourPointStar(ctx, 56, -10, 6);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlacedToy(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  id: string | null,
  t: number
) {
  if (!id) return;
  const x = w * 0.81;
  const y = h * 0.83;
  const scale = Math.min(1, w / 840);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(38, 22, 12, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 8, 46, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  if (id === 'yarn_feather_toy') {
    ctx.fillStyle = '#e05382';
    ctx.beginPath();
    ctx.arc(-14, -8, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff9bb8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-14, -8, 12, 0.4, 2.7);
    ctx.stroke();
    // Feather wand
    ctx.strokeStyle = '#b47b4a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(4, 2);
    ctx.lineTo(36, -26);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(38, -28, 12, 5, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'milk_fish_bowl') {
    // Ceramic pastel bowl with warm milk
    ctx.fillStyle = '#f48fb1';
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-30, -12, 60, 12);
    ctx.fillStyle = '#fff9f2';
    ctx.beginPath();
    ctx.ellipse(0, -12, 28, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'butterfly_music_box') {
    ctx.fillStyle = '#a8647f';
    ctx.beginPath();
    ctx.roundRect(-26, -22, 52, 26, 6);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Fluttering golden butterfly above box
    const by = -42 + Math.sin(t * 4) * 5;
    const flap = Math.abs(Math.cos(t * 9)) * 10 + 3;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(-flap * 0.7, by, flap, 6, -0.3, 0, Math.PI * 2);
    ctx.ellipse(flap * 0.7, by, flap, 6, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// =========================================================================
// LIVE CAT STUDIO ACCESSORIES (ANCHORED TO PIXAR-3D CAT)
// =========================================================================

function drawBackAccessory(
  ctx: CanvasRenderingContext2D,
  backId: string | null,
  drawW: number,
  drawH: number,
  t: number
) {
  if (!backId) return;
  ctx.save();
  // Anchored behind shoulders of idle Pixar sprite (sprite origin is bottom-center)
  const bx = -drawW * 0.08;
  const by = -drawH * 0.50;

  if (backId === 'crystal_wings') {
    const flap = Math.sin(t * 4.5) * 0.14;
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(bx + side * drawW * 0.06, by);
      ctx.rotate(side * (0.32 + flap));
      const grad = ctx.createRadialGradient(0, -drawH * 0.06, 4, 0, -drawH * 0.06, drawW * 0.24);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      grad.addColorStop(0.5, 'rgba(196, 181, 253, 0.65)');
      grad.addColorStop(1, 'rgba(244, 114, 182, 0.45)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(side * drawW * 0.13, -drawH * 0.06, drawW * 0.16, drawH * 0.085, side * -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    });
  } else if (backId === 'lavender_cape') {
    const grad = ctx.createLinearGradient(bx - drawW * 0.24, by, bx + drawW * 0.08, by + drawH * 0.28);
    grad.addColorStop(0, '#8b5cf6');
    grad.addColorStop(1, '#5b21b6');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx + drawW * 0.08, by - drawH * 0.04);
    ctx.quadraticCurveTo(bx - drawW * 0.26, by + drawH * 0.04, bx - drawW * 0.28, by + drawH * 0.28);
    ctx.quadraticCurveTo(bx - drawW * 0.06, by + drawH * 0.34, bx + drawW * 0.06, by + drawH * 0.22);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawFrontAccessories(
  ctx: CanvasRenderingContext2D,
  equipped: AdventureProgress['equippedAccessories'],
  drawW: number,
  drawH: number,
  pose: CatPose
) {
  if (pose === 'sleep') return;
  ctx.save();

  // Head coordinates relative to bottom-center of sprite
  const headX = pose === 'idle' ? drawW * 0.075 : pose === 'eat' ? drawW * 0.19 : drawW * 0.19;
  const headY = pose === 'idle' ? -drawH * 0.805 : pose === 'eat' ? -drawH * 0.745 : -drawH * 0.775;

  if (equipped.head === 'daisy_crown') {
    const petals = [-0.07, -0.025, 0.025, 0.07];
    ctx.strokeStyle = '#3f8a4c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(headX, headY + drawH * 0.03, drawW * 0.095, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    petals.forEach((ox, idx) => {
      const px = headX + drawW * ox;
      const py = headY + (idx === 0 || idx === 3 ? drawH * 0.014 : 0);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, drawW * 0.024, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(px, py, drawW * 0.011, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (equipped.head === 'blossom_halo') {
    const blossoms = [-0.075, -0.025, 0.025, 0.075];
    blossoms.forEach((ox, idx) => {
      const px = headX + drawW * ox;
      const py = headY + (idx === 0 || idx === 3 ? drawH * 0.014 : -drawH * 0.004);
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(px, py, drawW * 0.026, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(px, py, drawW * 0.01, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (equipped.head === 'starlight_tiara') {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(headX - drawW * 0.075, headY + drawH * 0.015);
    ctx.lineTo(headX - drawW * 0.045, headY - drawH * 0.035);
    ctx.lineTo(headX, headY - drawH * 0.06);
    ctx.lineTo(headX + drawW * 0.045, headY - drawH * 0.035);
    ctx.lineTo(headX + drawW * 0.075, headY + drawH * 0.015);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    drawFourPointStar(ctx, headX, headY - drawH * 0.022, drawW * 0.018);
    ctx.fill();
  }

  // Neck accessories anchored neatly on chest in idle pose
  if (pose === 'idle' && equipped.neck) {
    const nx = drawW * 0.095;
    const ny = -drawH * 0.535;
    if (equipped.neck === 'bell_collar') {
      ctx.strokeStyle = '#d94b75';
      ctx.lineWidth = Math.max(4, drawW * 0.024);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(nx, ny - drawH * 0.055, drawW * 0.095, Math.PI * 0.24, Math.PI * 0.78);
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(nx + drawW * 0.01, ny + drawH * 0.042, drawW * 0.026, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (equipped.neck === 'butterfly_bow') {
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.ellipse(nx - drawW * 0.032, ny + drawH * 0.03, drawW * 0.036, drawH * 0.022, -0.25, 0, Math.PI * 2);
      ctx.ellipse(nx + drawW * 0.038, ny + drawH * 0.03, drawW * 0.036, drawH * 0.022, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#be185d';
      ctx.beginPath();
      ctx.arc(nx + drawW * 0.003, ny + drawH * 0.03, drawW * 0.015, 0, Math.PI * 2);
      ctx.fill();
    } else if (equipped.neck === 'moonstone_pendant') {
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(nx, ny - drawH * 0.045, drawW * 0.09, Math.PI * 0.24, Math.PI * 0.78);
      ctx.stroke();
      const gemGlow = ctx.createRadialGradient(nx, ny + drawH * 0.045, 1, nx, ny + drawH * 0.045, drawW * 0.048);
      gemGlow.addColorStop(0, '#ffffff');
      gemGlow.addColorStop(0.5, '#38bdf8');
      gemGlow.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = gemGlow;
      ctx.beginPath();
      ctx.arc(nx, ny + drawH * 0.045, drawW * 0.048, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function CatHouse3DCanvas({
  themeImage,
  themeId,
  placedDecor,
  activeCat,
  equipped,
  activeKit,
  guestCats,
  actionTrigger,
  onPetCat,
}: CatHouse3DCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Keep latest props in a ref so the 60fps requestAnimationFrame loop never restarts or stutters
  const propsRef = useRef({
    themeImage,
    themeId,
    placedDecor,
    activeCat,
    equipped,
    activeKit,
    guestCats,
    onPetCat,
  });
  propsRef.current = {
    themeImage,
    themeId,
    placedDecor,
    activeCat,
    equipped,
    activeKit,
    guestCats,
    onPetCat,
  };

  // Room background image cache
  const roomBgRef = useRef<{ src: string; img: HTMLImageElement | null }>({
    src: '',
    img: null,
  });

  // Live pet simulation state (normalized 0..1 room coordinates for responsiveness across all iPad orientations!)
  const simRef = useRef({
    catX: 0.5,
    catY: 0.84,
    targetX: 0.5,
    targetY: 0.84,
    facing: 1, // 1 = right, -1 = left
    actionMode: 'idle' as 'idle' | 'eat' | 'play' | 'brush' | 'nap',
    actionUntil: 0,
    bounceTimer: 0,
    guestBounce: [0, 0],
    kitBounce: 0,
    nextWanderAt: 7.5,
    blinkTimer: 3.2,
    yarn: {
      active: false,
      x: 0.5,
      y: 0.55,
      z: 0, // height above floor
      vx: 0,
      vy: 0,
      vz: 0,
      rot: 0,
    },
    effects: [] as FloatingEffect[],
    motes: [] as AmbientMote[],
    hitboxes: [] as CatHitbox[],
    readyPoses: false,
  });

  // Preload all 4 Pixar-3D cat pose images once
  useEffect(() => {
    let alive = true;
    const poses: CatPose[] = ['idle', 'eat', 'play', 'sleep'];
    Promise.all(
      poses.map((pose) =>
        rawPoseImages[pose]
          ? Promise.resolve(rawPoseImages[pose]!)
          : loadImage(POSE_URLS[pose]).then((img) => {
              rawPoseImages[pose] = img;
              return img;
            })
      )
    )
      .then(() => {
        if (alive) {
          simRef.current.readyPoses = true;
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Load room background whenever themeImage changes
  useEffect(() => {
    if (roomBgRef.current.src === themeImage && roomBgRef.current.img) return;
    let alive = true;
    roomBgRef.current.src = themeImage;
    loadImage(themeImage)
      .then((img) => {
        if (alive && roomBgRef.current.src === themeImage) {
          roomBgRef.current.img = img;
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [themeImage]);

  // Handle incoming Pet Care Action buttons (Feed, Toss Yarn, Brush, Nap)
  const lastActionIdRef = useRef<number>(0);
  useEffect(() => {
    if (!actionTrigger || actionTrigger.id === lastActionIdRef.current) return;
    lastActionIdRef.current = actionTrigger.id;
    const sim = simRef.current;
    const nowSec = performance.now() / 1000;

    if (actionTrigger.type === 'eat') {
      sim.actionMode = 'eat';
      sim.actionUntil = nowSec + 5.8;
      sim.targetX = 0.56;
      sim.targetY = 0.84;
      sim.facing = 1;
      sim.yarn.active = false;
    } else if (actionTrigger.type === 'play') {
      sim.actionMode = 'play';
      sim.actionUntil = nowSec + 6.4;
      sim.yarn = {
        active: true,
        x: sim.catX < 0.5 ? 0.72 : 0.28,
        y: 0.78,
        z: 140,
        vx: (sim.catX < 0.5 ? -0.14 : 0.14) + (Math.random() - 0.5) * 0.08,
        vy: (Math.random() - 0.5) * 0.04,
        vz: 110,
        rot: 0,
      };
      sim.targetX = sim.yarn.x;
      sim.targetY = sim.yarn.y;
    } else if (actionTrigger.type === 'brush') {
      sim.actionMode = 'brush';
      sim.actionUntil = nowSec + 4.8;
      sim.targetX = sim.catX;
      sim.targetY = sim.catY;
      sim.bounceTimer = 0.75;
      sim.yarn.active = false;
    } else if (actionTrigger.type === 'nap') {
      sim.actionMode = 'nap';
      sim.actionUntil = nowSec + 9.0;
      // Walk to the Cozy Nest on the left!
      sim.targetX = 0.24;
      sim.targetY = 0.81;
      sim.yarn.active = false;
    }
  }, [actionTrigger]);

  // Main 60fps interactive Pixar-3D Pet Stage loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Seed gentle floating ambient dust motes / cherry petals / stardust
    if (simRef.current.motes.length === 0) {
      for (let i = 0; i < 20; i++) {
        simRef.current.motes.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.35) * 0.015,
          vy: 0.008 + Math.random() * 0.015,
          size: 2.5 + Math.random() * 4.5,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    let rafId = 0;
    let lastTime = performance.now();

    const spawnBurst = (
      x: number,
      y: number,
      kind: FloatingEffect['kind'],
      count: number,
      color: string
    ) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
        const speed = 42 + Math.random() * 68;
        sim.effects.push({
          x: x + (Math.random() - 0.5) * 34,
          y: y + (Math.random() - 0.5) * 18,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 20,
          kind,
          color,
          size: kind === 'zzz' ? 16 + Math.random() * 6 : 8 + Math.random() * 6,
          life: 0,
          maxLife: 1.25 + Math.random() * 0.55,
          rot: (Math.random() - 0.5) * 0.4,
        });
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(320, Math.round(rect.width * dpr));
      const nextH = Math.max(240, Math.round(rect.height * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const sim = simRef.current;

      // 1) Check if user tapped any cat (main cat, kit, or guest cat)
      for (let i = sim.hitboxes.length - 1; i >= 0; i--) {
        const hb = sim.hitboxes[i];
        const dist = Math.hypot(px - hb.x, py - hb.y);
        if (dist <= hb.radius) {
          if (hb.isMain) {
            sim.bounceTimer = 0.65;
            // Wake gently from nap if tapped
            if (sim.actionMode === 'nap') {
              sim.actionMode = 'idle';
            }
          } else if (hb.guestIdx >= 0) {
            sim.guestBounce[hb.guestIdx] = 0.65;
          } else {
            sim.kitBounce = 0.65;
          }
          spawnBurst(hb.x, hb.y - hb.radius * 0.45, 'heart', 6, '#f43f5e');
          spawnBurst(hb.x, hb.y - hb.radius * 0.4, 'sparkle', 4, '#fbbf24');
          propsRef.current.onPetCat(hb.cat);
          return;
        }
      }

      // 2) Otherwise tap anywhere on the wooden floor (y > 54%) to call your cat there!
      const nx = Math.max(0.14, Math.min(0.86, px / rect.width));
      const ny = Math.max(0.68, Math.min(0.90, py / rect.height));
      if (py / rect.height >= 0.52) {
        sim.actionMode = 'idle';
        sim.yarn.active = false;
        sim.targetX = nx;
        sim.targetY = ny;
        spawnBurst(px, py, 'sparkle', 4, '#f59e0b');
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);

    const frame = (now: number) => {
      rafId = window.requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now / 1000;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      ctx.save();
      ctx.scale(dpr, dpr);

      const {
        themeId: curThemeId,
        placedDecor: curDecor,
        activeCat: curCat,
        equipped: curEquipped,
        activeKit: curKit,
        guestCats: curGuests,
      } = propsRef.current;
      const sim = simRef.current;

      // -------------------------------------------------------------
      // 1. HAND-PAINTED 2D STORYBOOK ROOM BACKGROUND (object-cover)
      // -------------------------------------------------------------
      const bgImg = roomBgRef.current.img;
      if (bgImg) {
        const imgAspect = bgImg.width / bgImg.height;
        const viewAspect = w / h;
        let dw = w;
        let dh = h;
        let dx = 0;
        let dy = 0;
        if (viewAspect > imgAspect) {
          dh = w / imgAspect;
          dy = (h - dh) * 0.55; // Bias slightly toward floor so wooden planks stay generous
        } else {
          dw = h * imgAspect;
          dx = (w - dw) * 0.5;
        }
        ctx.drawImage(bgImg, dx, dy, dw, dh);
      } else {
        ctx.fillStyle = '#f3e7d4';
        ctx.fillRect(0, 0, w, h);
      }

      // -------------------------------------------------------------
      // 2. PLACED STORYBOOK FURNITURE PROPS
      // -------------------------------------------------------------
      drawPlacedLights(ctx, w, h, curDecor.lights, t);
      drawPlacedTower(ctx, w, h, curDecor.tower, t);
      drawPlacedPlant(ctx, w, h, curDecor.plant, t);
      drawPlacedRug(ctx, w, h, curDecor.rug);
      drawPlacedBed(ctx, w, h, curDecor.bed);
      drawPlacedToy(ctx, w, h, curDecor.toy, t);

      // -------------------------------------------------------------
      // 3. UPDATE PET CARE & AUTONOMOUS MOVEMENT SIMULATION
      // -------------------------------------------------------------
      if (sim.actionMode !== 'idle' && t > sim.actionUntil) {
        sim.actionMode = 'idle';
        sim.yarn.active = false;
      }

      if (sim.bounceTimer > 0) sim.bounceTimer = Math.max(0, sim.bounceTimer - dt);
      if (sim.kitBounce > 0) sim.kitBounce = Math.max(0, sim.kitBounce - dt);
      sim.guestBounce[0] = Math.max(0, sim.guestBounce[0] - dt);
      sim.guestBounce[1] = Math.max(0, sim.guestBounce[1] - dt);

      // Blink timer (natural cute blinking every 3-5 seconds)
      sim.blinkTimer -= dt;
      if (sim.blinkTimer < -0.14) {
        sim.blinkTimer = 2.8 + Math.random() * 2.6;
      }
      const isBlinking = sim.blinkTimer < 0;

      // Bouncing Yarn Ball physics during Toss Yarn
      if (sim.yarn.active) {
        const yBall = sim.yarn;
        yBall.x += yBall.vx * dt;
        yBall.y += yBall.vy * dt;
        yBall.vz -= 520 * dt;
        yBall.z += yBall.vz * dt;
        yBall.rot += yBall.vx * dt * 28;
        if (yBall.z < 0) {
          yBall.z = 0;
          yBall.vz = Math.abs(yBall.vz) * 0.64;
          yBall.vx *= 0.88;
          yBall.vy *= 0.88;
          if (yBall.vz < 28) yBall.vz = 0;
        }
        if (yBall.x < 0.14 || yBall.x > 0.86) {
          yBall.vx *= -0.85;
          yBall.x = Math.max(0.14, Math.min(0.86, yBall.x));
        }
        if (yBall.y < 0.71 || yBall.y > 0.89) {
          yBall.vy *= -0.85;
          yBall.y = Math.max(0.71, Math.min(0.89, yBall.y));
        }
        // Main cat chases the yarn ball playfully!
        sim.targetX = yBall.x;
        sim.targetY = Math.min(0.87, yBall.y + 0.01);
        const distToYarn = Math.hypot(sim.catX - yBall.x, sim.catY - yBall.y);
        if (distToYarn < 0.085 && yBall.z < 45) {
          // Bat the yarn ball across the wooden floor!
          yBall.vx = (sim.catX < 0.5 ? 1 : -1) * (0.28 + Math.random() * 0.14);
          yBall.vy = (Math.random() - 0.5) * 0.06;
          yBall.vz = 155 + Math.random() * 55;
          spawnBurst(yBall.x * w, yBall.y * h - 22, 'sparkle', 5, '#f472b6');
        }
      }

      // Gentle autonomous idle strolling every 7-11s
      if (sim.actionMode === 'idle' && t > sim.nextWanderAt) {
        sim.targetX = 0.28 + Math.random() * 0.44;
        sim.targetY = 0.76 + Math.random() * 0.11;
        sim.nextWanderAt = t + 7 + Math.random() * 5;
      }

      const dxNorm = sim.targetX - sim.catX;
      const dyNorm = sim.targetY - sim.catY;
      const distNorm = Math.hypot(dxNorm, dyNorm);
      const isWalking = distNorm > 0.008;

      if (isWalking) {
        const moveSpeed = sim.actionMode === 'play' ? 0.34 : 0.18;
        const step = Math.min(distNorm, moveSpeed * dt);
        sim.catX += (dxNorm / distNorm) * step;
        sim.catY += (dyNorm / distNorm) * step;
        if (Math.abs(dxNorm) > 0.004) {
          sim.facing = dxNorm >= 0 ? 1 : -1;
        }
      }

      // Periodic action particles (crumbs while eating, hearts while brushing, Zzz while napping)
      if (sim.actionMode === 'eat' && !isWalking && Math.random() < dt * 3.2) {
        spawnBurst(sim.catX * w + 28 * sim.facing, sim.catY * h - 65, 'sparkle', 1, '#fbbf24');
      } else if (sim.actionMode === 'brush' && Math.random() < dt * 4.5) {
        spawnBurst(sim.catX * w, sim.catY * h - 115, 'heart', 1, '#f472b6');
        spawnBurst(sim.catX * w, sim.catY * h - 95, 'sparkle', 1, '#fde047');
      } else if (sim.actionMode === 'nap' && !isWalking && Math.random() < dt * 1.4) {
        spawnBurst(sim.catX * w + 24, sim.catY * h - 74, 'zzz', 1, '#a78bfa');
      }

      // -------------------------------------------------------------
      // 4. RENDER PIXAR-3D CATS (DEPTH-SORTED BY FLOOR Y)
      // -------------------------------------------------------------
      sim.hitboxes = [];
      const baseCatHeight = Math.min(280, Math.max(178, h * 0.54));

      type DrawActor = {
        sortY: number;
        draw: () => void;
      };
      const actors: DrawActor[] = [];

      // Guest Clanmates (up to 2)
      const guestSpots = [
        { x: 0.34, y: 0.74, facing: 1 },
        { x: 0.71, y: 0.75, facing: -1 },
      ];
      curGuests.forEach((guest, idx) => {
        const spot = guestSpots[idx] || guestSpots[0];
        const gx = spot.x * w;
        const gy = spot.y * h;
        const gSize = baseCatHeight * 0.78;
        const gSprite = getProcessedSprite(
          'idle',
          guest.id,
          guest.fur,
          guest.eye,
          NATURAL_GINGER_IDS.has(guest.id)
        );
        actors.push({
          sortY: gy,
          draw: () => {
            const bounce = sim.guestBounce[idx] > 0 ? Math.sin(sim.guestBounce[idx] * Math.PI * 3) * 10 : 0;
            const breathe = Math.sin(t * 2.1 + idx * 1.7) * 0.016;
            // Soft grounded floor shadow
            ctx.fillStyle = 'rgba(38, 22, 12, 0.25)';
            ctx.beginPath();
            ctx.ellipse(gx, gy + 4, gSize * 0.34, gSize * 0.09, 0, 0, Math.PI * 2);
            ctx.fill();

            if (gSprite) {
              ctx.save();
              ctx.translate(gx, gy - Math.max(0, bounce));
              ctx.scale(spot.facing * (1 - breathe * 0.4), 1 + breathe);
              ctx.drawImage(gSprite, -gSize * 0.5, -gSize * 0.93, gSize, gSize);
              ctx.restore();
            }
            sim.hitboxes.push({
              cat: guest,
              x: gx,
              y: gy - gSize * 0.44,
              radius: gSize * 0.36,
              isMain: false,
              guestIdx: idx,
            });
          },
        });
      });

      // Companion Kit (sitting adorably right next to main cat)
      if (curKit) {
        const kx = Math.max(0.14, Math.min(0.86, sim.catX - 0.14 * sim.facing)) * w;
        const ky = Math.min(0.91, sim.catY + 0.025) * h;
        const kSize = baseCatHeight * 0.52;
        const kSprite = getProcessedSprite('idle', `kit_${curKit.id}`, curKit.fur, curKit.eye, false);
        const kitAsCat: WarriorCat = {
          ...curCat,
          id: curKit.id,
          name: curKit.name,
          fur: curKit.fur,
          eye: curKit.eye,
        };
        actors.push({
          sortY: ky,
          draw: () => {
            const bounce = sim.kitBounce > 0 ? Math.sin(sim.kitBounce * Math.PI * 3.2) * 11 : 0;
            const hop = Math.abs(Math.sin(t * 2.6)) * 2.5;
            ctx.fillStyle = 'rgba(38, 22, 12, 0.24)';
            ctx.beginPath();
            ctx.ellipse(kx, ky + 3, kSize * 0.33, kSize * 0.09, 0, 0, Math.PI * 2);
            ctx.fill();
            if (kSprite) {
              ctx.save();
              ctx.translate(kx, ky - hop - Math.max(0, bounce));
              ctx.scale(sim.facing, 1);
              ctx.drawImage(kSprite, -kSize * 0.5, -kSize * 0.93, kSize, kSize);
              ctx.restore();
            }
            sim.hitboxes.push({
              cat: kitAsCat,
              x: kx,
              y: ky - kSize * 0.42,
              radius: kSize * 0.38,
              isMain: false,
              guestIdx: -1,
            });
          },
        });
      }

      // Main Warrior Cat (4 full Pixar-3D poses!)
      const mainX = sim.catX * w;
      const mainY = sim.catY * h;
      const activePose: CatPose =
        sim.actionMode === 'eat' && !isWalking
          ? 'eat'
          : sim.actionMode === 'play'
            ? 'play'
            : sim.actionMode === 'nap' && !isWalking
              ? 'sleep'
              : 'idle';

      const mainSprite = getProcessedSprite(
        activePose,
        curCat.id,
        curCat.fur,
        curCat.eye,
        NATURAL_GINGER_IDS.has(curCat.id)
      );

      actors.push({
        sortY: mainY,
        draw: () => {
          const poseScale =
            activePose === 'sleep' ? 0.80 : activePose === 'eat' ? 1.05 : activePose === 'play' ? 1.04 : 1.0;
          const drawSize = baseCatHeight * poseScale;

          // Alive physical squash, stretch, trotting hop, munching bob, or pounce arc
          const petBounce =
            sim.bounceTimer > 0 ? Math.abs(Math.sin(sim.bounceTimer * Math.PI * 3)) * 16 : 0;
          const walkHop = isWalking ? Math.abs(Math.sin(t * 13)) * 12 : 0;
          const walkTilt = isWalking ? Math.sin(t * 13) * 0.055 : 0;
          const playArc = activePose === 'play' ? 14 + Math.abs(Math.sin(t * 6.5)) * 22 : 0;
          const eatBob = activePose === 'eat' ? Math.sin(t * 7.5) * 3.5 : 0;
          const brushSway = sim.actionMode === 'brush' ? Math.sin(t * 6) * 0.045 : 0;
          const breathe =
            activePose === 'sleep'
              ? Math.sin(t * 1.6) * 0.032
              : Math.sin(t * 2.4) * 0.018;

          const liftY = petBounce + walkHop + playArc;
          const shadowShrink = Math.max(0.72, 1 - liftY / 160);

          // Grounded soft floor shadow directly under paws
          ctx.save();
          ctx.fillStyle = 'rgba(36, 20, 10, 0.30)';
          ctx.beginPath();
          ctx.ellipse(
            mainX,
            mainY + 5,
            drawSize * (activePose === 'sleep' ? 0.42 : 0.36) * shadowShrink,
            drawSize * 0.095 * shadowShrink,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
          ctx.restore();

          if (mainSprite) {
            ctx.save();
            ctx.translate(mainX, mainY - liftY + eatBob);
            ctx.rotate(walkTilt + brushSway);
            const sx = sim.facing * (1 - breathe * 0.45 + (petBounce > 0 ? 0.04 : 0));
            const sy = 1 + breathe + (petBounce > 0 ? 0.03 : 0);
            ctx.scale(sx, sy);

            // Back accessories (StarClan Fairy Wings / Lavender Cloak)
            if (activePose === 'idle') {
              drawBackAccessory(ctx, curEquipped.back, drawSize, drawSize, t);
            }

            // Bottom anchor offset per pose so paws sit flush on wooden planks
            const bottomRatio =
              activePose === 'eat' ? 0.87 : activePose === 'sleep' ? 0.88 : activePose === 'play' ? 0.86 : 0.935;
            ctx.drawImage(mainSprite, -drawSize * 0.5, -drawSize * bottomRatio, drawSize, drawSize);

            // Natural blinking eyelid softness during idle pose
            if (activePose === 'idle' && isBlinking) {
              ctx.fillStyle = curCat.fur;
              ctx.globalAlpha = 0.88;
              ctx.beginPath();
              ctx.ellipse(drawSize * 0.025, -drawSize * 0.652, drawSize * 0.034, drawSize * 0.028, 0, 0, Math.PI * 2);
              ctx.ellipse(drawSize * 0.142, -drawSize * 0.655, drawSize * 0.033, drawSize * 0.028, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.globalAlpha = 1;
            }

            // Front Cat Studio accessories (crowns, tiaras, collars, pendants)
            drawFrontAccessories(ctx, curEquipped, drawSize, drawSize, activePose);

            // Animated shimmering brush highlight sweeping across coat during Brush Fur
            if (sim.actionMode === 'brush') {
              const sweep = Math.sin(t * 5.2) * drawSize * 0.16;
              const sheen = ctx.createRadialGradient(
                sweep,
                -drawSize * 0.48,
                4,
                sweep,
                -drawSize * 0.48,
                drawSize * 0.22
              );
              sheen.addColorStop(0, 'rgba(255, 250, 220, 0.55)');
              sheen.addColorStop(1, 'rgba(255, 250, 220, 0)');
              ctx.fillStyle = sheen;
              ctx.beginPath();
              ctx.arc(sweep, -drawSize * 0.48, drawSize * 0.22, 0, Math.PI * 2);
              ctx.fill();
            }

            ctx.restore();
          }

          sim.hitboxes.push({
            cat: curCat,
            x: mainX,
            y: mainY - drawSize * 0.45,
            radius: drawSize * 0.40,
            isMain: true,
            guestIdx: -1,
          });
        },
      });

      // Depth sort all cats front-to-back by their floor Y coordinate
      actors.sort((a, b) => a.sortY - b.sortY);
      actors.forEach((a) => a.draw());

      // -------------------------------------------------------------
      // 5. BOUNCING YARN BALL (DURING TOSS YARN)
      // -------------------------------------------------------------
      if (sim.yarn.active) {
        const bx = sim.yarn.x * w;
        const by = sim.yarn.y * h;
        const bz = sim.yarn.z;
        const ballR = Math.max(15, Math.min(22, w * 0.023));

        // Shadow on wooden planks
        const sScale = Math.max(0.45, 1 - bz / 200);
        ctx.fillStyle = 'rgba(38, 22, 12, 0.28)';
        ctx.beginPath();
        ctx.ellipse(bx, by + 4, ballR * 1.15 * sScale, ballR * 0.38 * sScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Trailing yarn tail
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, by - bz);
        ctx.quadraticCurveTo(bx - sim.yarn.vx * 120, by - bz + 16, bx - sim.yarn.vx * 210, by + 2);
        ctx.stroke();

        // Plush yarn ball sphere
        ctx.save();
        ctx.translate(bx, by - bz - ballR * 0.6);
        ctx.rotate(sim.yarn.rot);
        const yGrad = ctx.createRadialGradient(-ballR * 0.3, -ballR * 0.3, 2, 0, 0, ballR);
        yGrad.addColorStop(0, '#fda4af');
        yGrad.addColorStop(0.6, '#e11d48');
        yGrad.addColorStop(1, '#9f1239');
        ctx.fillStyle = yGrad;
        ctx.beginPath();
        ctx.arc(0, 0, ballR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,228,236,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, ballR * 0.65, -0.5, 2.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, ballR * 0.45, 1.5, 4.4);
        ctx.stroke();
        ctx.restore();
      }

      // -------------------------------------------------------------
      // 6. AMBIENT ROOM ATMOSPHERE (SUNLIGHT / BLOSSOMS / STARDUST)
      // -------------------------------------------------------------
      sim.motes.forEach((m) => {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y > 1.04) {
          m.y = -0.04;
          m.x = Math.random();
        }
        if (m.x < -0.04) m.x = 1.04;
        if (m.x > 1.04) m.x = -0.04;

        const mx = m.x * w + Math.sin(t * 1.2 + m.phase) * 10;
        const my = m.y * h;
        const alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2 + m.phase));
        ctx.save();
        if (curThemeId === 'blossom_den') {
          ctx.fillStyle = `rgba(255, 198, 222, ${alpha + 0.2})`;
          ctx.translate(mx, my);
          ctx.rotate(t + m.phase);
          ctx.beginPath();
          ctx.ellipse(0, 0, m.size * 1.15, m.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (curThemeId === 'starclan_den') {
          ctx.fillStyle = `rgba(232, 220, 255, ${alpha + 0.25})`;
          drawFourPointStar(ctx, mx, my, m.size * 0.9);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(255, 245, 200, ${alpha})`;
          ctx.beginPath();
          ctx.arc(mx, my, m.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // -------------------------------------------------------------
      // 7. INTERACTIVE HEARTS, SPARKLES & SLEEPY ZZZ PARTICLES
      // -------------------------------------------------------------
      for (let i = sim.effects.length - 1; i >= 0; i--) {
        const fx = sim.effects[i];
        fx.life += dt;
        if (fx.life >= fx.maxLife) {
          sim.effects.splice(i, 1);
          continue;
        }
        fx.x += fx.vx * dt;
        fx.y += fx.vy * dt;
        fx.vx *= 0.96;
        const progress = fx.life / fx.maxLife;
        const alpha = progress < 0.2 ? progress / 0.2 : 1 - (progress - 0.2) / 0.8;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.translate(fx.x, fx.y);
        ctx.rotate(fx.rot);
        if (fx.kind === 'heart') {
          ctx.fillStyle = fx.color;
          drawHeartShape(ctx, 0, 0, fx.size);
          ctx.fill();
        } else if (fx.kind === 'sparkle') {
          ctx.fillStyle = fx.color;
          drawFourPointStar(ctx, 0, 0, fx.size);
          ctx.fill();
        } else if (fx.kind === 'zzz') {
          ctx.font = `700 ${Math.round(fx.size)}px ui-rounded, system-ui, sans-serif`;
          ctx.fillStyle = fx.color;
          ctx.fillText('Z', 0, 0);
        }
        ctx.restore();
      }

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="block h-[390px] w-full cursor-pointer select-none touch-none sm:h-[440px] lg:h-[470px]"
    />
  );
}
