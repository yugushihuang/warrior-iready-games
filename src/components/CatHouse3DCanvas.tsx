import { useEffect, useRef } from 'react';
import {
  AdventureProgress,
  CAT_PORTRAIT_IMAGES,
  CompanionKitItem,
} from '../data/adventureData';
import {
  BABY_KITTEN_IMG,
  CatHouseSlot,
  DecorPosition,
  DEFAULT_DECOR_POSITIONS,
  DEN_ITEM_IMAGES,
  DenEventKind,
  DenSceneId,
} from '../data/catHouseData';
import { WarriorCat } from '../types';

export interface PetActionTrigger {
  id: number;
  type: 'eat' | 'play' | 'brush' | 'nap' | 'pet' | 'bubbles' | 'mouse' | 'dance' | 'heal';
  color?: string;
}

interface CatHouse3DCanvasProps {
  themeImage: string;
  themeId: string;
  activeScene: DenSceneId;
  sceneCatSpot?: { x: number; y: number };
  isBabyKitten: boolean;
  placedDecor: Record<CatHouseSlot, string | null>;
  decorPositions: Record<CatHouseSlot, DecorPosition>;
  arrangeMode: boolean;
  featherWandMode: boolean;
  catGrowthScale: number;
  activeEventKind: DenEventKind | null;
  activeCat: WarriorCat;
  equipped: AdventureProgress['equippedAccessories'];
  activeKit: CompanionKitItem | null;
  guestCats: WarriorCat[];
  actionTrigger: PetActionTrigger | null;
  onPetCat: (cat: WarriorCat) => void;
  onMoveDecor: (slot: CatHouseSlot, pos: DecorPosition) => void;
  onInteractDecor?: (slot: CatHouseSlot, itemId: string) => void;
  onCatchReward?: (kind: 'bubble' | 'mouse' | 'firefly' | 'wand') => void;
  onTapActiveEvent?: () => void;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}

type CatPose = 'idle' | 'eat' | 'play' | 'sleep' | 'kitten';

const rawPortraitImages: Record<string, HTMLImageElement> = {};
let rawKittenImage: HTMLImageElement | null = null;
const rawItemImages: Record<string, HTMLImageElement> = {};
const processedSpriteCache = new Map<string, HTMLCanvasElement>();
const processedPropCache = new Map<string, HTMLCanvasElement>();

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
 * Shared pure-white studio background flood-fill removal + 3-pixel edge defringing.
 * Used for both our Pixar 3D cats and Pixar 3D Den furniture assets!
 */
function stripWhiteStudioBackground(data: Uint8ClampedArray, size: number, strictShadow = true) {
  const total = size * size;
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isNeutralBackdrop = (idx: number) => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const chroma = max - min;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (strictShadow) {
      return (lum >= 224 && chroma <= 19) || (lum >= 208 && chroma <= 12);
    }
    return (lum >= 232 && chroma <= 18) || (lum >= 218 && chroma <= 10);
  };

  const enqueue = (idx: number) => {
    if (isBg[idx] || !isNeutralBackdrop(idx)) return;
    isBg[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < size; x++) {
    enqueue(x);
    enqueue((size - 1) * size + x);
  }
  for (let y = 0; y < size; y++) {
    enqueue(y * size);
    enqueue(y * size + (size - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % size;
    const y = (idx - x) / size;
    if (x > 0) enqueue(idx - 1);
    if (x < size - 1) enqueue(idx + 1);
    if (y > 0) enqueue(idx - size);
    if (y < size - 1) enqueue(idx + size);
  }

  for (let i = 0; i < total; i++) {
    if (isBg[i]) data[i * 4 + 3] = 0;
  }

  const edgeDist = new Uint8Array(total);
  for (let ring = 1; ring <= 3; ring++) {
    for (let y = 1; y < size - 1; y++) {
      const row = y * size;
      for (let x = 1; x < size - 1; x++) {
        const i = row + x;
        if (isBg[i] || edgeDist[i] > 0) continue;
        const hit =
          ring === 1
            ? isBg[i - 1] || isBg[i + 1] || isBg[i - size] || isBg[i + size]
            : edgeDist[i - 1] === ring - 1 ||
              edgeDist[i + 1] === ring - 1 ||
              edgeDist[i - size] === ring - 1 ||
              edgeDist[i + size] === ring - 1;
        if (hit) edgeDist[i] = ring;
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
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);

    if (d === 1 && lum > 188 && chroma < 42) {
      const factor = Math.max(0, Math.min(1, (226 - lum) / 42));
      data[p + 3] = Math.round(255 * factor);
    } else if (d === 2 && lum > 205 && chroma < 32) {
      const factor = Math.max(0.15, Math.min(1, (236 - lum) / 34));
      data[p + 3] = Math.round(255 * factor);
    } else if (d === 3 && lum > 222 && chroma < 20) {
      data[p + 3] = Math.round(data[p + 3] * 0.65);
    }
  }
}

/**
 * Clean border flood-fill alpha keying + 3-pixel halo/shadow cleanup so NO gray
 * or colored ghost shadow ever appears behind companion kits or guest cats!
 */
function buildTransparentPixarSprite(
  img: HTMLImageElement,
  pose: CatPose,
  coatKey: string,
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
  stripWhiteStudioBackground(data, size, true);

  // Special canon-accurate coat for Brightheart: snowy white fur with soft ginger patches & bright blue eyes!
  if (coatKey === 'brightheart') {
    const [er, eg, eb] = hexToRgb(eyeHex);
    const [eyeH, eyeS] = rgbToHsl(er, eg, eb);

    for (let i = 0; i < total; i++) {
      const p = i * 4;
      if (data[p + 3] < 210) continue;

      const x = i % size;
      const y = (i - x) / size;
      if (pose === 'eat' && x > size * 0.57 && y > size * 0.69) continue;
      if (pose === 'play' && x > size * 0.81 && y > size * 0.24 && y < size * 0.56) continue;

      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];

      // Luminous sky-blue eyes
      if (g > r + 14 && g > b + 12) {
        const [, srcS, srcL] = rgbToHsl(r, g, b);
        const [nr, ng, nb] = hslToRgb(eyeH, Math.min(0.95, Math.max(srcS, eyeS * 0.9)), srcL);
        data[p] = nr;
        data[p + 1] = ng;
        data[p + 2] = nb;
        continue;
      }

      // Protect pink nose & inner ears
      if (r > g + 18 && r > b + 12 && b >= g - 10 && r - b < 58 && y < size * 0.45) {
        continue;
      }

      const [srcH, srcS, srcL] = rgbToHsl(r, g, b);
      if (srcS < 0.08 && srcL > 0.78) continue;

      // Soft organic ginger patches on upper ear/crown, right shoulder/back, and tail tip!
      const nx = x / size;
      const ny = y / size;
      const inGingerPatch =
        Math.hypot((nx - 0.59) * 1.1, (ny - 0.21) * 1.3) < 0.14 ||
        Math.hypot((nx - 0.36) * 0.95, (ny - 0.52) * 1.1) < 0.16 ||
        Math.hypot((nx - 0.22) * 1.2, (ny - 0.38) * 1.1) < 0.11;

      if (inGingerPatch) {
        // Keep natural warm ginger-orange patch slightly brightened!
        const [nr, ng, nb] = hslToRgb(srcH, Math.min(0.85, srcS * 1.05), Math.min(0.88, srcL * 1.04));
        data[p] = nr;
        data[p + 1] = ng;
        data[p + 2] = nb;
      } else {
        // Soft luminous snowy-white fur with gentle warm shading!
        const outL = Math.min(0.97, 0.54 + srcL * 0.45);
        const [nr, ng, nb] = hslToRgb(0.08, srcS * 0.12, outL);
        data[p] = nr;
        data[p + 1] = ng;
        data[p + 2] = nb;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return canvas;
  }

  // Pass 3: Coat & Eye color-grading (ONLY on solid opaque fur pixels so edges stay 100% halo-free!)
  if (!keepNaturalGinger) {
    const [tr, tg, tb] = hexToRgb(furHex);
    const [targetH, targetS, targetL] = rgbToHsl(tr, tg, tb);
    const [er, eg, eb] = hexToRgb(eyeHex);
    const [eyeH, eyeS] = rgbToHsl(er, eg, eb);
    const isGrayOrWhite = targetS < 0.22;
    const isDarkCoat = targetL < 0.36;

    for (let i = 0; i < total; i++) {
      const p = i * 4;
      if (data[p + 3] < 210) continue;

      const x = i % size;
      const y = (i - x) / size;

      if (pose === 'eat' && x > size * 0.57 && y > size * 0.69) continue;
      if (pose === 'play' && x > size * 0.81 && y > size * 0.24 && y < size * 0.56) continue;

      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];

      if (g > r + 14 && g > b + 12) {
        const [, srcS, srcL] = rgbToHsl(r, g, b);
        const [nr, ng, nb] = hslToRgb(eyeH, Math.min(0.95, Math.max(srcS, eyeS * 0.85)), srcL);
        data[p] = nr;
        data[p + 1] = ng;
        data[p + 2] = nb;
        continue;
      }

      if (r > g + 18 && r > b + 12 && b >= g - 10 && r - b < 58 && y < size * 0.45) {
        continue;
      }

      const [srcH, srcS, srcL] = rgbToHsl(r, g, b);
      if (srcS < 0.08 && srcL > 0.78) continue;

      const isWarmFur = srcH <= 0.16 || srcH >= 0.94;
      if (!isWarmFur && srcS > 0.25) continue;

      const creamFactor = srcL > 0.82 && srcS < 0.35 ? 0.32 : 1.0;

      const outH = targetH;
      let outS = isGrayOrWhite
        ? srcS * 0.14 + targetS * 0.65
        : Math.min(0.86, srcS * 0.55 + targetS * 0.52);

      let outL = srcL;
      if (isDarkCoat) {
        outL = Math.max(0.08, srcL * (0.58 + targetL * 0.9));
      } else if (targetL > 0.72) {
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

/**
 * Extracts each unique Pixar 3D Den furniture illustration cleanly with pure-white
 * flood-fill transparency — zero shared templates or muddy tint clones!
 */
function getProcessedPropSprite(itemId: string): HTMLCanvasElement | null {
  const img = rawItemImages[itemId];
  if (!img) return null;
  const cacheKey = `prop_unique:${itemId}`;
  const cached = processedPropCache.get(cacheKey);
  if (cached) return cached;

  const size = 440;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, size, size);

  const imgData = ctx.getImageData(0, 0, size, size);
  stripWhiteStudioBackground(imgData.data, size, false);
  ctx.putImageData(imgData, 0, 0);
  processedPropCache.set(cacheKey, canvas);
  return canvas;
}

/**
 * Extracts each authentic home-page colored-pencil Warrior Cat portrait cleanly
 * with pure-white outer flood-fill removal so white fur chests & whiskers stay intact!
 */
function getProcessedPortraitSprite(catId: string): HTMLCanvasElement | null {
  const img = rawPortraitImages[catId];
  if (!img) return null;
  const cacheKey = `pencil_portrait_v1:${catId}`;
  const cached = processedSpriteCache.get(cacheKey);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, size, size);

  const imgData = ctx.getImageData(0, 0, size, size);
  stripWhiteStudioBackground(imgData.data, size, false);
  ctx.putImageData(imgData, 0, 0);
  processedSpriteCache.set(cacheKey, canvas);
  return canvas;
}

function getProcessedSprite(
  pose: CatPose,
  coatKey: string,
  furHex: string,
  eyeHex: string,
  keepNaturalGinger: boolean
): HTMLCanvasElement | null {
  // Authentic home-page colored-pencil Warrior Cat portraits for Apprentice / Young / Adult & Guests!
  if (pose !== 'kitten' && !coatKey.startsWith('kit_')) {
    const portrait = getProcessedPortraitSprite(coatKey);
    if (portrait) return portrait;
  }

  // Colored-pencil Baby Kitten (tinted gently per cat coat or natural warm ginger!)
  if (!rawKittenImage) return null;
  const cacheKey = `pencil_kit_v1:${coatKey}`;
  const cached = processedSpriteCache.get(cacheKey);
  if (cached) return cached;
  const built = buildTransparentPixarSprite(
    rawKittenImage,
    'kitten',
    coatKey,
    furHex,
    eyeHex,
    keepNaturalGinger
  );
  processedSpriteCache.set(cacheKey, built);
  return built;
}

const NATURAL_GINGER_IDS = new Set(['firestar', 'squirrelflight', 'leafpool']);

interface FloatingEffect {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: 'heart' | 'sparkle' | 'zzz' | 'ripple' | 'note';
  color: string;
  size: number;
  life: number;
  maxLife: number;
  rot: number;
}

interface FloatingBubble {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  vx: number;
  vy: number;
  r: number; // px radius
  phase: number;
  hue: number;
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

interface PropHitbox {
  slot: CatHouseSlot;
  itemId: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  anchorX: number;
  anchorY: number;
}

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

function clampDecorPos(slot: CatHouseSlot, x: number, y: number): DecorPosition {
  if (slot === 'lights') {
    return {
      x: Math.max(0.12, Math.min(0.88, x)),
      y: Math.max(0.14, Math.min(0.48, y)),
    };
  }
  return {
    x: Math.max(0.10, Math.min(0.90, x)),
    y: Math.max(0.60, Math.min(0.90, y)),
  };
}

/**
 * Rich painterly storybook woven floor rug with soft braided fringe, concentric
 * textile grain, warm floorboard ambient occlusion, and delicate woodland motifs.
 */
function drawStorybookRug(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  w: number,
  h: number,
  id: string,
  isDragging: boolean
) {
  const radX = Math.min(205, Math.max(115, w * 0.21));
  const radY = Math.min(52, Math.max(30, h * 0.092));

  ctx.save();
  ctx.translate(rx, ry);
  if (isDragging) {
    ctx.translate(0, -10);
    ctx.scale(1.05, 1.05);
  }

  // Soft warm ambient occlusion grounded onto the wooden Den floor
  const shadow = ctx.createRadialGradient(0, isDragging ? 14 : 5, radX * 0.35, 0, isDragging ? 14 : 5, radX * 1.12);
  shadow.addColorStop(0, isDragging ? 'rgba(34, 18, 10, 0.34)' : 'rgba(34, 18, 10, 0.26)');
  shadow.addColorStop(1, 'rgba(34, 18, 10, 0)');
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.ellipse(0, isDragging ? 14 : 5, radX * 1.12, radY * 1.18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hand-braided scalloped woven fringe around perimeter
  const fringeColor =
    id === 'daisy_rug' ? '#e8d5b3' : id === 'heart_petal_rug' ? '#f5bfd2' : '#d8b467';
  ctx.fillStyle = fringeColor;
  const fringeCount = 34;
  for (let i = 0; i < fringeCount; i++) {
    const a = (i / fringeCount) * Math.PI * 2;
    const fx = Math.cos(a) * (radX + 3.5);
    const fy = Math.sin(a) * (radY + 2.2);
    ctx.beginPath();
    ctx.ellipse(fx, fy, 7.5, 3.8, a * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  if (id === 'daisy_rug') {
    const base = ctx.createRadialGradient(-radX * 0.2, -radY * 0.3, 8, 0, 0, radX);
    base.addColorStop(0, '#fff9ee');
    base.addColorStop(0.65, '#f2e1c3');
    base.addColorStop(1, '#d8be92');
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.ellipse(0, 0, radX, radY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle concentric woven braid texture
    for (let r = 0.88; r >= 0.25; r -= 0.16) {
      ctx.strokeStyle = 'rgba(155, 118, 72, 0.22)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, radX * r, radY * r, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Embroidered woodland daisies & tiny sage leaves
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const dx = Math.cos(a) * radX * 0.74;
      const dy = Math.sin(a) * radY * 0.72;
      ctx.fillStyle = '#5c8c55';
      ctx.beginPath();
      ctx.ellipse(dx + 8, dy + 1, 6, 2.6, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffdf8';
      ctx.beginPath();
      ctx.ellipse(dx, dy, 8.5, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.ellipse(dx, dy, 3.4, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'heart_petal_rug') {
    const grad = ctx.createRadialGradient(-radX * 0.18, -radY * 0.3, 10, 0, 0, radX);
    grad.addColorStop(0, '#fde2ec');
    grad.addColorStop(0.55, '#f3a4c0');
    grad.addColorStop(1, '#c95c84');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, radX, radY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cream woven stitched rings
    ctx.strokeStyle = 'rgba(255, 245, 249, 0.75)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 0, radX * 0.84, radY * 0.82, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Soft embroidered rosebud hearts
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = 'rgba(255, 240, 245, 0.8)';
      drawHeartShape(ctx, Math.cos(a) * radX * 0.62, Math.sin(a) * radY * 0.58 - 3, 5.5);
      ctx.fill();
    }
  } else {
    // Silverpelt Velvet Constellation Rug
    const grad = ctx.createRadialGradient(-radX * 0.15, -radY * 0.25, 10, 0, 0, radX);
    grad.addColorStop(0, '#5a4a94');
    grad.addColorStop(0.65, '#352b63');
    grad.addColorStop(1, '#201942');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, radX, radY, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(245, 203, 92, 0.78)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, radX * 0.86, radY * 0.84, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Golden embroidered constellation lines & stars
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const sx = Math.cos(a) * radX * 0.62;
      const sy = Math.sin(a) * radY * 0.60;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      drawFourPointStar(ctx, Math.cos(a) * radX * 0.62, Math.sin(a) * radY * 0.60, 6.2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawArrangeRing(
  ctx: CanvasRenderingContext2D,
  hb: PropHitbox,
  isDragging: boolean,
  t: number
) {
  ctx.save();
  const pulse = 0.75 + Math.sin(t * 4.5) * 0.25;
  ctx.strokeStyle = isDragging
    ? 'rgba(250, 204, 21, 0.98)'
    : `rgba(255, 248, 220, ${0.72 * pulse})`;
  ctx.lineWidth = isDragging ? 3.2 : 2.2;
  ctx.setLineDash(isDragging ? [] : [7, 5]);
  ctx.beginPath();
  ctx.roundRect(hb.cx - hb.rx - 4, hb.cy - hb.ry - 4, (hb.rx + 4) * 2, (hb.ry + 4) * 2, 18);
  ctx.stroke();
  ctx.setLineDash([]);

  // Small crisp drag handle pill at top edge
  const label = isDragging ? 'Moving...' : 'Drag';
  ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
  const tw = ctx.measureText(label).width + 16;
  const px = hb.cx - tw / 2;
  const py = hb.cy - hb.ry - 24;
  ctx.fillStyle = isDragging ? '#d94b75' : 'rgba(41, 33, 48, 0.82)';
  ctx.beginPath();
  ctx.roundRect(px, py, tw, 20, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, hb.cx, py + 10.5);
  ctx.restore();
}

function drawBackAccessory(
  ctx: CanvasRenderingContext2D,
  backId: string | null,
  drawW: number,
  drawH: number,
  t: number
) {
  if (!backId) return;
  ctx.save();
  const bx = -drawW * 0.08;
  const by = -drawH * 0.5;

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
      ctx.ellipse(
        side * drawW * 0.13,
        -drawH * 0.06,
        drawW * 0.16,
        drawH * 0.085,
        side * -0.4,
        0,
        Math.PI * 2
      );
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

  const headX =
    pose === 'kitten' ? drawW * 0.015 : pose === 'idle' ? drawW * 0.075 : drawW * 0.19;
  const headY =
    pose === 'kitten'
      ? -drawH * 0.83
      : pose === 'idle'
        ? -drawH * 0.805
        : pose === 'eat'
          ? -drawH * 0.745
          : -drawH * 0.775;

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

  if ((pose === 'idle' || pose === 'kitten') && equipped.neck) {
    const nx = pose === 'kitten' ? drawW * 0.01 : drawW * 0.095;
    const ny = pose === 'kitten' ? -drawH * 0.45 : -drawH * 0.535;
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
  activeScene,
  sceneCatSpot,
  isBabyKitten,
  placedDecor,
  decorPositions,
  arrangeMode,
  featherWandMode,
  catGrowthScale,
  activeEventKind,
  activeCat,
  equipped,
  activeKit,
  guestCats,
  actionTrigger,
  onPetCat,
  onMoveDecor,
  onInteractDecor,
  onCatchReward,
  onTapActiveEvent,
  onCanvasReady,
}: CatHouse3DCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const propsRef = useRef({
    themeImage,
    themeId,
    activeScene,
    sceneCatSpot,
    isBabyKitten,
    placedDecor,
    decorPositions,
    arrangeMode,
    featherWandMode,
    catGrowthScale,
    activeEventKind,
    activeCat,
    equipped,
    activeKit,
    guestCats,
    onPetCat,
    onMoveDecor,
    onInteractDecor,
    onCatchReward,
    onTapActiveEvent,
  });
  propsRef.current = {
    themeImage,
    themeId,
    activeScene,
    sceneCatSpot,
    isBabyKitten,
    placedDecor,
    decorPositions,
    arrangeMode,
    featherWandMode,
    catGrowthScale,
    activeEventKind,
    activeCat,
    equipped,
    activeKit,
    guestCats,
    onPetCat,
    onMoveDecor,
    onInteractDecor,
    onCatchReward,
    onTapActiveEvent,
  };

  useEffect(() => {
    onCanvasReady?.(canvasRef.current);
    return () => onCanvasReady?.(null);
  }, [onCanvasReady]);

  const roomBgRef = useRef<{ src: string; img: HTMLImageElement | null }>({
    src: '',
    img: null,
  });

  const simRef = useRef({
    catX: 0.52,
    catY: 0.80,
    targetX: 0.52,
    targetY: 0.80,
    facing: 1,
    kitX: 0.36,
    kitY: 0.82,
    kitFacing: 1,
    actionMode: 'idle' as
      | 'idle'
      | 'eat'
      | 'play'
      | 'brush'
      | 'nap'
      | 'perch'
      | 'sniff'
      | 'knead'
      | 'firefly'
      | 'dance'
      | 'heal',
    actionUntil: 0,
    perchLift: 0,
    bounceTimer: 0,
    guestBounce: [0, 0],
    kitBounce: 0,
    nextWanderAt: 8.5,
    blinkTimer: 3.2,
    isRubbingCat: false,
    lastRubSpark: 0,
    drag: null as {
      slot: CatHouseSlot;
      itemId: string;
      startClientX: number;
      startClientY: number;
      offsetX: number;
      offsetY: number;
      curX: number;
      curY: number;
      moved: boolean;
      lastSparkAt: number;
    } | null,
    yarn: {
      active: false,
      x: 0.5,
      y: 0.55,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rot: 0,
    },
    wand: {
      active: false,
      x: 0.5,
      y: 0.52,
      lastBatAt: 0,
    },
    bubbles: [] as FloatingBubble[],
    toyMouse: {
      active: false,
      x: 0.2,
      y: 0.80,
      vx: 0.24,
      until: 0,
    },
    goldenFirefly: {
      active: false,
      x: 0.2,
      y: 0.45,
      vx: 0.055,
      phase: 0,
      nextSpawnAt: 14,
    },
    effects: [] as FloatingEffect[],
    motes: [] as AmbientMote[],
    hitboxes: [] as CatHitbox[],
    propHitboxes: [] as PropHitbox[],
  });

  // Preload all authentic home-page colored-pencil Warrior Cat portraits, colored-pencil baby kitten, AND Den furniture
  useEffect(() => {
    if (!rawKittenImage) {
      loadImage(BABY_KITTEN_IMG)
        .then((img) => {
          rawKittenImage = img;
        })
        .catch(() => {});
    }

    Object.entries(CAT_PORTRAIT_IMAGES).forEach(([catId, url]) => {
      if (!rawPortraitImages[catId]) {
        loadImage(url)
          .then((img) => {
            rawPortraitImages[catId] = img;
          })
          .catch(() => {});
      }
    });

    Object.entries(DEN_ITEM_IMAGES).forEach(([itemId, url]) => {
      if (!rawItemImages[itemId]) {
        loadImage(url)
          .then((img) => {
            rawItemImages[itemId] = img;
          })
          .catch(() => {});
      }
    });
  }, []);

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

  // When switching between Den and Town Outing Scenes, smoothly place the cat at the scene focal spot!
  useEffect(() => {
    const sim = simRef.current;
    sim.yarn.active = false;
    sim.toyMouse.active = false;
    sim.actionMode = 'idle';
    if (activeScene !== 'den' && sceneCatSpot) {
      sim.catX = sceneCatSpot.x;
      sim.catY = sceneCatSpot.y;
      sim.targetX = sceneCatSpot.x;
      sim.targetY = sceneCatSpot.y;
      sim.facing = 1;
    } else if (activeScene === 'den') {
      sim.targetX = 0.42;
      sim.targetY = 0.80;
    }
  }, [activeScene, sceneCatSpot]);

  const lastActionIdRef = useRef<number>(0);
  useEffect(() => {
    if (!actionTrigger || actionTrigger.id === lastActionIdRef.current) return;
    lastActionIdRef.current = actionTrigger.id;
    const sim = simRef.current;
    const nowSec = performance.now() / 1000;
    const isInDen = propsRef.current.activeScene === 'den';
    const spot = propsRef.current.sceneCatSpot;
    const positions = propsRef.current.decorPositions;
    const bedPos = positions.bed || DEFAULT_DECOR_POSITIONS.bed;
    const toyPos = positions.toy || DEFAULT_DECOR_POSITIONS.toy;

    if (actionTrigger.type === 'eat') {
      sim.actionMode = 'eat';
      sim.actionUntil = nowSec + 5.8;
      if (isInDen) {
        sim.targetX = Math.max(0.16, Math.min(0.84, toyPos.x - 0.11));
        sim.targetY = Math.max(0.66, Math.min(0.88, toyPos.y));
      } else if (spot) {
        sim.targetX = spot.x;
        sim.targetY = spot.y;
      }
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
      if (isInDen) {
        sim.targetX = Math.max(0.14, Math.min(0.86, bedPos.x));
        sim.targetY = Math.max(0.64, Math.min(0.88, bedPos.y));
      } else if (spot) {
        sim.targetX = spot.x;
        sim.targetY = spot.y;
      }
      sim.yarn.active = false;
    } else if (actionTrigger.type === 'bubbles') {
      sim.actionMode = 'play';
      sim.actionUntil = nowSec + 7.5;
      sim.yarn.active = false;
      const newBubbles: FloatingBubble[] = [];
      for (let i = 0; i < 12; i++) {
        newBubbles.push({
          x: 0.16 + Math.random() * 0.68,
          y: 0.72 + Math.random() * 0.16,
          vx: (Math.random() - 0.5) * 0.04,
          vy: -(0.045 + Math.random() * 0.045),
          r: 18 + Math.random() * 14,
          phase: Math.random() * Math.PI * 2,
          hue: Math.floor(Math.random() * 360),
        });
      }
      sim.bubbles = [...sim.bubbles.slice(-6), ...newBubbles];
    } else if (actionTrigger.type === 'mouse') {
      sim.actionMode = 'play';
      sim.actionUntil = nowSec + 8.5;
      sim.yarn.active = false;
      const startLeft = sim.catX > 0.5;
      sim.toyMouse = {
        active: true,
        x: startLeft ? 0.16 : 0.84,
        y: 0.78 + (Math.random() - 0.5) * 0.08,
        vx: startLeft ? 0.25 : -0.25,
        until: nowSec + 8.5,
      };
    } else if (actionTrigger.type === 'dance') {
      sim.actionMode = 'dance';
      sim.actionUntil = nowSec + 6.5;
      sim.yarn.active = false;
      sim.bounceTimer = 0.8;
      sim.guestBounce = [0.8, 0.8];
      sim.kitBounce = 0.8;
    } else if (actionTrigger.type === 'heal') {
      sim.actionMode = 'heal';
      sim.actionUntil = nowSec + 4.2;
      sim.bounceTimer = 0.85;
      sim.yarn.active = false;
    }
  }, [actionTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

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
        if (kind === 'ripple') {
          sim.effects.push({
            x,
            y,
            vx: 0,
            vy: 0,
            kind: 'ripple',
            color,
            size: 10,
            life: 0,
            maxLife: 0.55,
            rot: 0,
          });
          return;
        }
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
          maxLife: 1.2 + Math.random() * 0.5,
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

    const hitTestProp = (px: number, py: number): PropHitbox | null => {
      const list = simRef.current.propHitboxes;
      // Search top-most drawn prop first (excluding rug until last so props on top of rug grab first!)
      for (let i = list.length - 1; i >= 0; i--) {
        const hb = list[i];
        if (hb.slot === 'rug') continue;
        if (Math.abs(px - hb.cx) <= hb.rx && Math.abs(py - hb.cy) <= hb.ry) {
          return hb;
        }
      }
      for (let i = list.length - 1; i >= 0; i--) {
        const hb = list[i];
        if (hb.slot !== 'rug') continue;
        const dx = (px - hb.cx) / hb.rx;
        const dy = (py - hb.cy) / hb.ry;
        if (dx * dx + dy * dy <= 1.08) return hb;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const rx = px / rect.width;
      const ry = py / rect.height;
      const sim = simRef.current;
      const isArrange = propsRef.current.arrangeMode;
      const isWand = propsRef.current.featherWandMode;
      const nowSec = performance.now() / 1000;

      // 0A) Feather Wand Mode: wave the wand right where pointer touches!
      if (isWand) {
        sim.wand.active = true;
        sim.wand.x = rx;
        sim.wand.y = ry;
        sim.actionMode = 'play';
        sim.actionUntil = nowSec + 3.0;
        sim.targetX = Math.max(0.14, Math.min(0.86, rx));
        sim.targetY = Math.max(0.64, Math.min(0.88, Math.max(0.68, ry + 0.10)));
        spawnBurst(px, py, 'sparkle', 5, '#f472b6');
        return;
      }

      // 0B) In Arrange Mode, immediately grab any touched furniture piece!
      if (isArrange) {
        const propHit = hitTestProp(px, py);
        if (propHit) {
          sim.drag = {
            slot: propHit.slot,
            itemId: propHit.itemId,
            startClientX: e.clientX,
            startClientY: e.clientY,
            offsetX: propHit.anchorX - rx,
            offsetY: propHit.anchorY - ry,
            curX: propHit.anchorX,
            curY: propHit.anchorY,
            moved: true,
            lastSparkAt: performance.now(),
          };
          spawnBurst(px, py, 'sparkle', 5, '#facc15');
        }
        return;
      }

      // 0C) Tap floating Star Bubbles to pop them!
      for (let i = sim.bubbles.length - 1; i >= 0; i--) {
        const b = sim.bubbles[i];
        const bx = b.x * rect.width;
        const by = b.y * rect.height;
        if (Math.hypot(px - bx, py - by) <= b.r + 14) {
          sim.bubbles.splice(i, 1);
          spawnBurst(bx, by, 'sparkle', 7, '#7dd3fc');
          spawnBurst(bx, by, 'heart', 3, '#f472b6');
          sim.bounceTimer = 0.45;
          propsRef.current.onCatchReward?.('bubble');
          return;
        }
      }

      // 0D) Tap the scurrying Wind-Up Toy Mouse to catch it!
      if (sim.toyMouse.active) {
        const mx = sim.toyMouse.x * rect.width;
        const my = sim.toyMouse.y * rect.height;
        if (Math.hypot(px - mx, py - my) <= 44) {
          sim.toyMouse.active = false;
          sim.bounceTimer = 0.7;
          spawnBurst(mx, my - 10, 'sparkle', 10, '#facc15');
          spawnBurst(mx, my - 14, 'heart', 5, '#f43f5e');
          propsRef.current.onCatchReward?.('mouse');
          return;
        }
      }

      // 0E) Tap the glowing ambient Golden Firefly for bonus coins! (Den & Blossom Park only)
      const canHaveFirefly =
        propsRef.current.activeScene === 'den' || propsRef.current.activeScene === 'park';
      if (canHaveFirefly && sim.goldenFirefly.active) {
        const fx = sim.goldenFirefly.x * rect.width;
        const fy = (sim.goldenFirefly.y + Math.sin(nowSec * 3.2 + sim.goldenFirefly.phase) * 0.04) * rect.height;
        if (Math.hypot(px - fx, py - fy) <= 42) {
          sim.goldenFirefly.active = false;
          sim.goldenFirefly.nextSpawnAt = nowSec + 18 + Math.random() * 10;
          spawnBurst(fx, fy, 'sparkle', 12, '#fde047');
          propsRef.current.onCatchReward?.('firefly');
          return;
        }
      }

      // 0F) Tap active surprise Gift Parcel or Luna Moth in the Den!
      if (propsRef.current.activeScene === 'den' && propsRef.current.activeEventKind === 'gift') {
        const gx = rect.width * 0.52;
        const gy = rect.height * 0.85;
        if (Math.hypot(px - gx, py - gy) <= 46) {
          propsRef.current.onTapActiveEvent?.();
          return;
        }
      } else if (
        propsRef.current.activeScene === 'den' &&
        propsRef.current.activeEventKind === 'butterfly'
      ) {
        const bx = rect.width * (0.5 + Math.sin(nowSec * 1.4) * 0.16);
        const by = rect.height * (0.45 + Math.cos(nowSec * 2.1) * 0.08);
        if (Math.hypot(px - bx, py - by) <= 48) {
          propsRef.current.onTapActiveEvent?.();
          return;
        }
      }

      // 1) Normal Mode: Check tight cat torso hitboxes (petting & rubbing!)
      for (let i = sim.hitboxes.length - 1; i >= 0; i--) {
        const hb = sim.hitboxes[i];
        if (Math.hypot(px - hb.x, py - hb.y) <= hb.radius) {
          if (hb.isMain) {
            sim.bounceTimer = 0.65;
            sim.isRubbingCat = true;
            if (sim.actionMode === 'nap') sim.actionMode = 'idle';
          } else if (hb.guestIdx >= 0) {
            sim.guestBounce[hb.guestIdx] = 0.65;
          } else {
            sim.kitBounce = 0.65;
          }
          spawnBurst(hb.x, hb.y - hb.radius * 0.65, 'heart', 6, '#f43f5e');
          spawnBurst(hb.x, hb.y - hb.radius * 0.5, 'sparkle', 4, '#fbbf24');
          propsRef.current.onPetCat(hb.cat);
          return;
        }
      }

      // 2) Check ANY placed furniture piece: drag > 10px moves it anywhere; quick tap interacts!
      const propHit = hitTestProp(px, py);
      if (propHit) {
        sim.drag = {
          slot: propHit.slot,
          itemId: propHit.itemId,
          startClientX: e.clientX,
          startClientY: e.clientY,
          offsetX: propHit.anchorX - rx,
          offsetY: propHit.anchorY - ry,
          curX: propHit.anchorX,
          curY: propHit.anchorY,
          moved: false,
          lastSparkAt: performance.now(),
        };
        return;
      }

      // 3) Tap ANYWHERE on the room floor to call your cat smoothly
      const clampedX = Math.max(0.14, Math.min(0.86, rx));
      const clampedY = Math.max(0.64, Math.min(0.88, ry));
      sim.actionMode = 'idle';
      sim.yarn.active = false;
      sim.targetX = clampedX;
      sim.targetY = clampedY;
      sim.nextWanderAt = nowSec + 10;
      spawnBurst(clampedX * rect.width, clampedY * rect.height, 'ripple', 1, '#fef08a');
      spawnBurst(clampedX * rect.width, clampedY * rect.height, 'sparkle', 4, '#fbbf24');
    };

    const onPointerMove = (e: PointerEvent) => {
      const sim = simRef.current;
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      if (propsRef.current.featherWandMode) {
        const rx = Math.max(0.06, Math.min(0.94, px / rect.width));
        const ry = Math.max(0.18, Math.min(0.86, py / rect.height));
        sim.wand.active = true;
        sim.wand.x = rx;
        sim.wand.y = ry;
        const nowSec = performance.now() / 1000;
        sim.actionMode = 'play';
        sim.actionUntil = nowSec + 2.5;
        sim.targetX = Math.max(0.14, Math.min(0.86, rx));
        sim.targetY = Math.max(0.64, Math.min(0.88, Math.max(0.68, ry + 0.12)));

        if (Math.hypot(sim.catX - rx, sim.catY - Math.max(0.66, ry + 0.10)) < 0.10 && nowSec - sim.wand.lastBatAt > 1.3) {
          sim.wand.lastBatAt = nowSec;
          sim.bounceTimer = 0.65;
          spawnBurst(px, py, 'heart', 4, '#f472b6');
          spawnBurst(px, py, 'sparkle', 6, '#fde047');
          propsRef.current.onCatchReward?.('wand');
        }
        return;
      }

      if (sim.drag) {
        const dist = Math.hypot(e.clientX - sim.drag.startClientX, e.clientY - sim.drag.startClientY);
        if (!sim.drag.moved && dist > 10) {
          sim.drag.moved = true;
        }
        if (sim.drag.moved) {
          const rx = px / rect.width;
          const ry = py / rect.height;
          const next = clampDecorPos(sim.drag.slot, rx + sim.drag.offsetX, ry + sim.drag.offsetY);
          sim.drag.curX = next.x;
          sim.drag.curY = next.y;
          const now = performance.now();
          if (now - sim.drag.lastSparkAt > 120) {
            sim.drag.lastSparkAt = now;
            spawnBurst(next.x * rect.width, next.y * rect.height - 16, 'sparkle', 2, '#fde047');
          }
        }
        return;
      }

      if (!sim.isRubbingCat) return;
      const now = performance.now();
      if (now - sim.lastRubSpark > 140) {
        sim.lastRubSpark = now;
        sim.bounceTimer = Math.max(sim.bounceTimer, 0.35);
        spawnBurst(px, py - 10, 'heart', 2, '#f43f5e');
        spawnBurst(px, py, 'sparkle', 2, '#fde047');
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const sim = simRef.current;
      sim.isRubbingCat = false;

      if (!sim.drag) return;
      const drag = sim.drag;
      sim.drag = null;

      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      if (drag.moved) {
        // Save the newly arranged furniture position!
        propsRef.current.onMoveDecor(drag.slot, {
          x: Math.round(drag.curX * 1000) / 1000,
          y: Math.round(drag.curY * 1000) / 1000,
        });
        spawnBurst(drag.curX * rect.width, drag.curY * rect.height - 14, 'sparkle', 8, '#facc15');
      } else {
        // Quick tap on ANY furniture piece -> cat runs over and PLAYS with it!
        const nowSec = performance.now() / 1000;
        sim.yarn.active = false;
        if (drag.slot === 'bed') {
          sim.actionMode = 'nap';
          sim.actionUntil = nowSec + 8.5;
          sim.targetX = Math.max(0.14, Math.min(0.86, drag.curX));
          sim.targetY = Math.max(0.64, Math.min(0.88, drag.curY));
          spawnBurst(px, py, 'sparkle', 6, '#a78bfa');
        } else if (drag.slot === 'tower') {
          sim.actionMode = 'perch';
          sim.actionUntil = nowSec + 8.0;
          sim.targetX = Math.max(0.12, Math.min(0.88, drag.curX));
          sim.targetY = Math.max(0.62, Math.min(0.88, drag.curY + 0.01));
          spawnBurst(px, py - 40, 'sparkle', 8, '#fde047');
        } else if (drag.slot === 'plant') {
          sim.actionMode = 'sniff';
          sim.actionUntil = nowSec + 6.5;
          sim.targetX = Math.max(0.14, Math.min(0.86, drag.curX + (drag.curX > 0.5 ? -0.10 : 0.10)));
          sim.targetY = Math.max(0.64, Math.min(0.88, drag.curY + 0.01));
          spawnBurst(px, py - 24, 'sparkle', 8, drag.itemId === 'moonpool_fountain' ? '#7dd3fc' : '#4ade80');
        } else if (drag.slot === 'rug') {
          sim.actionMode = 'knead';
          sim.actionUntil = nowSec + 6.5;
          sim.targetX = Math.max(0.16, Math.min(0.84, drag.curX));
          sim.targetY = Math.max(0.66, Math.min(0.88, drag.curY));
          spawnBurst(px, py - 12, 'heart', 6, '#f472b6');
        } else if (drag.slot === 'lights') {
          sim.actionMode = 'firefly';
          sim.actionUntil = nowSec + 6.0;
          sim.targetX = Math.max(0.16, Math.min(0.84, drag.curX));
          sim.targetY = 0.72;
          spawnBurst(px, py + 12, 'sparkle', 10, '#fef08a');
        } else if (drag.slot === 'toy') {
          if (drag.itemId === 'milk_fish_bowl') {
            sim.actionMode = 'eat';
            sim.actionUntil = nowSec + 5.5;
            sim.targetX = Math.max(0.16, Math.min(0.84, drag.curX - 0.11));
            sim.targetY = Math.max(0.66, Math.min(0.88, drag.curY));
            sim.facing = 1;
          } else {
            sim.actionMode = 'play';
            sim.actionUntil = nowSec + 6.0;
            sim.yarn = {
              active: true,
              x: Math.max(0.2, Math.min(0.8, drag.curX)),
              y: Math.max(0.68, Math.min(0.84, drag.curY)),
              z: 120,
              vx: drag.curX > 0.5 ? -0.18 : 0.18,
              vy: 0.02,
              vz: 110,
              rot: 0,
            };
          }
          spawnBurst(px, py, 'sparkle', 6, '#f472b6');
        }
        propsRef.current.onInteractDecor?.(drag.slot, drag.itemId);
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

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
        activeScene: curScene,
        isBabyKitten: curIsBaby,
        placedDecor: curDecor,
        decorPositions: curPositions,
        arrangeMode: curArrangeMode,
        featherWandMode: curWandMode,
        catGrowthScale: curGrowthScale,
        activeEventKind: curEventKind,
        activeCat: curCat,
        equipped: curEquipped,
        activeKit: curKit,
        guestCats: curGuests,
      } = propsRef.current;
      const isInDen = curScene === 'den';
      const sim = simRef.current;

      const getSlotPos = (slot: CatHouseSlot): DecorPosition => {
        if (sim.drag && sim.drag.slot === slot && sim.drag.moved) {
          return { x: sim.drag.curX, y: sim.drag.curY };
        }
        return curPositions[slot] || DEFAULT_DECOR_POSITIONS[slot];
      };

      // 1. HAND-PAINTED 2D CLAN DEN OR TOWN OUTING BACKGROUND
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
          dy = (h - dh) * 0.55;
        } else {
          dw = h * imgAspect;
          dx = (w - dw) * 0.5;
        }
        ctx.drawImage(bgImg, dx, dy, dw, dh);
      } else {
        ctx.fillStyle = '#2d211b';
        ctx.fillRect(0, 0, w, h);
      }

      // 1B. PIXAR VOLUMETRIC ARCHWAY SUNBEAMS & LANTERN GLOW (Den only)
      if (isInDen) {
        const beamPulse = 0.85 + Math.sin(t * 0.85) * 0.15;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        if (curThemeId === 'oak_den') {
          // Warm golden forest god-rays streaming from the stone archway onto the cobblestones
          const sunGrad = ctx.createRadialGradient(
            w * 0.54,
            h * 0.30,
            10,
            w * 0.44,
            h * 0.62,
            Math.max(w, h) * 0.62
          );
          sunGrad.addColorStop(0, `rgba(255, 236, 175, ${0.22 * beamPulse})`);
          sunGrad.addColorStop(0.45, `rgba(255, 214, 130, ${0.11 * beamPulse})`);
          sunGrad.addColorStop(1, 'rgba(255, 200, 110, 0)');
          ctx.fillStyle = sunGrad;
          ctx.fillRect(0, 0, w, h);

          // Warm amber flicker halo around the right wall lantern sconce
          const lanternPulse = 0.88 + Math.sin(t * 4.3) * 0.12;
          const lanternGlow = ctx.createRadialGradient(
            w * 0.825,
            h * 0.41,
            4,
            w * 0.825,
            h * 0.41,
            Math.min(w, h) * 0.19
          );
          lanternGlow.addColorStop(0, `rgba(255, 210, 110, ${0.34 * lanternPulse})`);
          lanternGlow.addColorStop(0.55, `rgba(255, 165, 65, ${0.14 * lanternPulse})`);
          lanternGlow.addColorStop(1, 'rgba(255, 150, 50, 0)');
          ctx.fillStyle = lanternGlow;
          ctx.fillRect(0, 0, w, h);
        } else if (curThemeId === 'blossom_den') {
          const roseSun = ctx.createRadialGradient(
            w * 0.50,
            h * 0.34,
            10,
            w * 0.50,
            h * 0.62,
            Math.max(w, h) * 0.58
          );
          roseSun.addColorStop(0, `rgba(255, 224, 232, ${0.22 * beamPulse})`);
          roseSun.addColorStop(0.5, `rgba(255, 205, 195, ${0.10 * beamPulse})`);
          roseSun.addColorStop(1, 'rgba(255, 195, 210, 0)');
          ctx.fillStyle = roseSun;
          ctx.fillRect(0, 0, w, h);
        } else if (curThemeId === 'starclan_den') {
          const moonGlow = ctx.createRadialGradient(
            w * 0.64,
            h * 0.36,
            10,
            w * 0.56,
            h * 0.64,
            Math.max(w, h) * 0.56
          );
          moonGlow.addColorStop(0, `rgba(186, 220, 255, ${0.18 * beamPulse})`);
          moonGlow.addColorStop(0.5, `rgba(165, 180, 252, ${0.09 * beamPulse})`);
          moonGlow.addColorStop(1, 'rgba(130, 140, 240, 0)');
          ctx.fillStyle = moonGlow;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.restore();
      }

      sim.propHitboxes = [];

      // 2A. FLOOR RUG (Den only)
      if (isInDen && curDecor.rug) {
        const rPos = getSlotPos('rug');
        const rx = rPos.x * w;
        const ry = rPos.y * h;
        const isDragRug = Boolean(sim.drag?.slot === 'rug' && sim.drag.moved);
        drawStorybookRug(ctx, rx, ry, w, h, curDecor.rug, isDragRug);
        const radX = Math.min(205, Math.max(115, w * 0.21));
        const radY = Math.min(52, Math.max(30, h * 0.092));
        sim.propHitboxes.push({
          slot: 'rug',
          itemId: curDecor.rug,
          cx: rx,
          cy: ry,
          rx: radX,
          ry: radY,
          anchorX: rPos.x,
          anchorY: rPos.y,
        });
      }

      // 2B. WALL & LIGHTS (Den only)
      if (isInDen && curDecor.lights) {
        const lPos = getSlotPos('lights');
        const lx = lPos.x * w;
        const ly = lPos.y * h;
        const isDragLights = Boolean(sim.drag?.slot === 'lights' && sim.drag.moved);
        const propSize = Math.min(185, Math.max(118, w * 0.20));

        ctx.save();
        ctx.translate(lx, ly + (isDragLights ? -8 : 0));
        if (isDragLights) ctx.scale(1.06, 1.06);

        // Warm ambient fairy glow behind wall decor
        const glowR = propSize * 0.68;
        const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, glowR);
        glow.addColorStop(
          0,
          curDecor.lights === 'starlight_chandelier'
            ? 'rgba(221, 200, 255, 0.50)'
            : 'rgba(255, 236, 168, 0.45)'
        );
        glow.addColorStop(1, 'rgba(255, 236, 168, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, glowR, 0, Math.PI * 2);
        ctx.fill();

        const shelfSprite = getProcessedPropSprite(curDecor.lights);
        if (shelfSprite) {
          ctx.drawImage(shelfSprite, -propSize * 0.5, -propSize * 0.5, propSize, propSize);
        }

        // Animated twinkling fairy glints on the shelf / garland / chandelier!
        for (let i = 0; i < 4; i++) {
          const sx = (i - 1.5) * propSize * 0.22;
          const sy = Math.sin(t * 2.2 + i * 1.4) * 6 - propSize * 0.14;
          const pulse = 0.5 + 0.5 * Math.sin(t * 3.4 + i * 1.7);
          ctx.fillStyle = `rgba(255, 249, 200, ${0.45 + pulse * 0.55})`;
          drawFourPointStar(ctx, sx, sy, 4 + pulse * 4);
          ctx.fill();
        }
        ctx.restore();

        sim.propHitboxes.push({
          slot: 'lights',
          itemId: curDecor.lights,
          cx: lx,
          cy: ly,
          rx: propSize * 0.42,
          ry: propSize * 0.38,
          anchorX: lPos.x,
          anchorY: lPos.y,
        });
      }

      // 3. PET SIMULATION
      if (sim.actionMode !== 'idle' && t > sim.actionUntil) {
        sim.actionMode = 'idle';
        sim.yarn.active = false;
      }

      if (sim.bounceTimer > 0) sim.bounceTimer = Math.max(0, sim.bounceTimer - dt);
      if (sim.kitBounce > 0) sim.kitBounce = Math.max(0, sim.kitBounce - dt);
      sim.guestBounce[0] = Math.max(0, sim.guestBounce[0] - dt);
      sim.guestBounce[1] = Math.max(0, sim.guestBounce[1] - dt);

      sim.blinkTimer -= dt;
      if (sim.blinkTimer < -0.14) sim.blinkTimer = 2.8 + Math.random() * 2.6;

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
        if (yBall.y < 0.68 || yBall.y > 0.88) {
          yBall.vy *= -0.85;
          yBall.y = Math.max(0.68, Math.min(0.88, yBall.y));
        }
        sim.targetX = yBall.x;
        sim.targetY = Math.min(0.86, yBall.y + 0.01);
        const distToYarn = Math.hypot(sim.catX - yBall.x, sim.catY - yBall.y);
        if (distToYarn < 0.085 && yBall.z < 45) {
          yBall.vx = (sim.catX < 0.5 ? 1 : -1) * (0.28 + Math.random() * 0.14);
          yBall.vy = (Math.random() - 0.5) * 0.06;
          yBall.vz = 155 + Math.random() * 55;
          spawnBurst(yBall.x * w, yBall.y * h - 22, 'sparkle', 5, '#f472b6');
        }
      }

      if (sim.actionMode === 'idle' && t > sim.nextWanderAt && !curArrangeMode) {
        // Autonomous Neko-Atsume style play (furniture play when in Den; gentle exploring when out in town!)
        const activeSlots = isInDen
          ? (['tower', 'bed', 'plant', 'rug', 'toy'] as CatHouseSlot[]).filter((sl) =>
              Boolean(curDecor[sl])
            )
          : [];
        if (activeSlots.length > 0 && Math.random() < 0.55) {
          const pick = activeSlots[Math.floor(Math.random() * activeSlots.length)];
          const p = getSlotPos(pick);
          if (pick === 'tower') {
            sim.actionMode = 'perch';
            sim.actionUntil = t + 7.0;
            sim.targetX = Math.max(0.12, Math.min(0.88, p.x));
            sim.targetY = Math.max(0.62, Math.min(0.88, p.y + 0.01));
          } else if (pick === 'bed') {
            sim.actionMode = 'nap';
            sim.actionUntil = t + 7.5;
            sim.targetX = Math.max(0.14, Math.min(0.86, p.x));
            sim.targetY = Math.max(0.64, Math.min(0.88, p.y));
          } else if (pick === 'plant') {
            sim.actionMode = 'sniff';
            sim.actionUntil = t + 6.0;
            sim.targetX = Math.max(0.14, Math.min(0.86, p.x + (p.x > 0.5 ? -0.10 : 0.10)));
            sim.targetY = Math.max(0.64, Math.min(0.88, p.y + 0.01));
          } else if (pick === 'rug') {
            sim.actionMode = 'knead';
            sim.actionUntil = t + 6.0;
            sim.targetX = Math.max(0.16, Math.min(0.84, p.x));
            sim.targetY = Math.max(0.66, Math.min(0.88, p.y));
          } else {
            sim.actionMode = 'eat';
            sim.actionUntil = t + 5.2;
            sim.targetX = Math.max(0.16, Math.min(0.84, p.x - 0.11));
            sim.targetY = Math.max(0.66, Math.min(0.88, p.y));
          }
          sim.nextWanderAt = t + 11 + Math.random() * 5;
        } else {
          sim.targetX = 0.24 + Math.random() * 0.52;
          sim.targetY = 0.68 + Math.random() * 0.16;
          sim.nextWanderAt = t + 8 + Math.random() * 5;
        }
      }

      const dxNorm = sim.targetX - sim.catX;
      const dyNorm = sim.targetY - sim.catY;
      const distNorm = Math.hypot(dxNorm, dyNorm);
      const isWalking = distNorm > 0.008;

      if (isWalking) {
        const moveSpeed = sim.actionMode === 'play' ? 0.34 : 0.22;
        const step = Math.min(distNorm, moveSpeed * dt);
        sim.catX += (dxNorm / distNorm) * step;
        sim.catY += (dyNorm / distNorm) * step;
        if (Math.abs(dxNorm) > 0.004) sim.facing = dxNorm >= 0 ? 1 : -1;
      }

      // Smoothly lift cat onto the Cat Tower lookout perch when playing on the tower!
      const targetPerchLift =
        sim.actionMode === 'perch' && !isWalking ? Math.min(115, h * 0.20) : 0;
      sim.perchLift += (targetPerchLift - sim.perchLift) * Math.min(1, dt * 6.5);

      if (curKit) {
        const desiredKitX = Math.max(0.14, Math.min(0.86, sim.catX + (sim.catX > 0.55 ? -0.17 : 0.17)));
        const desiredKitY = Math.max(0.66, Math.min(0.87, sim.catY + 0.03));
        const kdx = desiredKitX - sim.kitX;
        const kdy = desiredKitY - sim.kitY;
        const kdist = Math.hypot(kdx, kdy);
        if (kdist > 0.015) {
          const kStep = Math.min(kdist, 0.16 * dt);
          sim.kitX += (kdx / kdist) * kStep;
          sim.kitY += (kdy / kdist) * kStep;
          if (Math.abs(kdx) > 0.005) sim.kitFacing = kdx >= 0 ? 1 : -1;
        }
      }

      // Update Star Bubbles (float upward, sway, and let cat swat low bubbles!)
      for (let i = sim.bubbles.length - 1; i >= 0; i--) {
        const b = sim.bubbles[i];
        b.x += (b.vx + Math.sin(t * 2.2 + b.phase) * 0.018) * dt;
        b.y += b.vy * dt;
        if (b.y < 0.08) {
          sim.bubbles.splice(i, 1);
          continue;
        }
        if (Math.hypot(sim.catX - b.x, sim.catY - 0.14 - b.y) < 0.075) {
          sim.bubbles.splice(i, 1);
          spawnBurst(b.x * w, b.y * h, 'sparkle', 6, '#7dd3fc');
          sim.bounceTimer = 0.4;
        }
      }
      if (sim.bubbles.length > 0 && sim.actionMode === 'play' && !sim.yarn.active && !curWandMode) {
        const lowBubble = sim.bubbles[0];
        sim.targetX = Math.max(0.16, Math.min(0.84, lowBubble.x));
        sim.targetY = Math.max(0.68, Math.min(0.86, Math.max(0.72, lowBubble.y + 0.12)));
      }

      // Update Scurrying Wind-Up Toy Mouse!
      if (sim.toyMouse.active) {
        const m = sim.toyMouse;
        m.x += m.vx * dt;
        if (m.x < 0.13) {
          m.x = 0.13;
          m.vx = Math.abs(m.vx);
        } else if (m.x > 0.87) {
          m.x = 0.87;
          m.vx = -Math.abs(m.vx);
        }
        sim.targetX = m.x;
        sim.targetY = m.y;
        if (Math.hypot(sim.catX - m.x, sim.catY - m.y) < 0.07) {
          m.active = false;
          sim.bounceTimer = 0.75;
          spawnBurst(m.x * w, m.y * h - 14, 'sparkle', 10, '#facc15');
          spawnBurst(m.x * w, m.y * h - 18, 'heart', 5, '#f43f5e');
          propsRef.current.onCatchReward?.('mouse');
        } else if (t > m.until) {
          m.active = false;
        }
      }

      // Ambient Golden StarClan Firefly spawns gently in Den & Blossom Park for kids to tap & catch!
      const allowFireflyScene = curScene === 'den' || curScene === 'park';
      if (!allowFireflyScene) {
        sim.goldenFirefly.active = false;
      } else if (!sim.goldenFirefly.active && t > sim.goldenFirefly.nextSpawnAt) {
        sim.goldenFirefly.active = true;
        sim.goldenFirefly.x = Math.random() < 0.5 ? 0.06 : 0.94;
        sim.goldenFirefly.y = 0.36 + Math.random() * 0.24;
        sim.goldenFirefly.vx = sim.goldenFirefly.x < 0.5 ? 0.055 : -0.055;
        sim.goldenFirefly.phase = Math.random() * Math.PI * 2;
      } else if (sim.goldenFirefly.active) {
        sim.goldenFirefly.x += sim.goldenFirefly.vx * dt;
        if (sim.goldenFirefly.x < 0.02 || sim.goldenFirefly.x > 0.98) {
          sim.goldenFirefly.active = false;
          sim.goldenFirefly.nextSpawnAt = t + 16 + Math.random() * 10;
        }
      }

      if (sim.actionMode === 'eat' && !isWalking && Math.random() < dt * 3.2) {
        spawnBurst(sim.catX * w + 28 * sim.facing, sim.catY * h - 65, 'sparkle', 1, '#fbbf24');
      } else if (sim.actionMode === 'brush' && Math.random() < dt * 4.5) {
        spawnBurst(sim.catX * w, sim.catY * h - 115, 'heart', 1, '#f472b6');
        spawnBurst(sim.catX * w, sim.catY * h - 95, 'sparkle', 1, '#fde047');
      } else if (sim.actionMode === 'nap' && !isWalking && Math.random() < dt * 1.4) {
        spawnBurst(sim.catX * w + 24, sim.catY * h - 74, 'zzz', 1, '#a78bfa');
      } else if (sim.actionMode === 'perch' && !isWalking && Math.random() < dt * 2.5) {
        spawnBurst(sim.catX * w, sim.catY * h - sim.perchLift - 115, 'sparkle', 1, '#fde047');
      } else if (sim.actionMode === 'sniff' && !isWalking && Math.random() < dt * 3.0) {
        spawnBurst(sim.catX * w + 18 * sim.facing, sim.catY * h - 85, 'sparkle', 1, '#4ade80');
      } else if (sim.actionMode === 'knead' && !isWalking && Math.random() < dt * 2.8) {
        spawnBurst(sim.catX * w, sim.catY * h - 95, 'heart', 1, '#f472b6');
      } else if (sim.actionMode === 'firefly' && !isWalking && Math.random() < dt * 4.2) {
        spawnBurst(sim.catX * w + (Math.random() - 0.5) * 60, sim.catY * h - 150, 'sparkle', 1, '#fef08a');
      } else if (sim.actionMode === 'dance' && Math.random() < dt * 5.2) {
        spawnBurst(sim.catX * w + (Math.random() - 0.5) * 80, sim.catY * h - 120, 'note', 1, '#d94b75');
        spawnBurst(sim.catX * w + (Math.random() - 0.5) * 80, sim.catY * h - 110, 'sparkle', 1, '#facc15');
      } else if (sim.actionMode === 'heal' && Math.random() < dt * 6.0) {
        spawnBurst(sim.catX * w + (Math.random() - 0.5) * 65, sim.catY * h - 105, 'sparkle', 1, '#34d399');
        spawnBurst(sim.catX * w + (Math.random() - 0.5) * 65, sim.catY * h - 115, 'heart', 1, '#f472b6');
      }

      // 4. Y-DEPTH SORTED FLOOR FURNITURE + PIXAR 3D CATS!
      sim.hitboxes = [];
      const baseCatHeight = Math.min(295, Math.max(190, h * 0.53));

      type DrawActor = { sortY: number; draw: () => void };
      const actors: DrawActor[] = [];

      // Floor furniture helper (Pixar 3D illustrated props with warm grounded shadows & drag lift!)
      const addFloorProp = (
        slot: 'bed' | 'tower' | 'plant' | 'toy',
        itemId: string | null,
        sizeRatio: number,
        bottomOffset: number,
        shadowRxRatio: number
      ) => {
        if (!itemId) return;
        const pos = getSlotPos(slot);
        const px = pos.x * w;
        const py = pos.y * h;
        const isDraggingThis = Boolean(sim.drag?.slot === slot && sim.drag.moved);
        const drawSize = Math.min(240, Math.max(108, h * sizeRatio));
        const sprite = getProcessedPropSprite(itemId);

        // Bed sits slightly underneath sleeping cat when at same Y!
        const sortBias = slot === 'bed' ? -14 : 0;

        sim.propHitboxes.push({
          slot,
          itemId,
          cx: px,
          cy: py - drawSize * (bottomOffset - 0.5),
          rx: drawSize * 0.36,
          ry: drawSize * 0.34,
          anchorX: pos.x,
          anchorY: pos.y,
        });

        actors.push({
          sortY: isDraggingThis ? 9999 : py + sortBias,
          draw: () => {
            ctx.save();
            // Grounded warm contact shadow
            const shScale = isDraggingThis ? 0.88 : 1;
            const shY = isDraggingThis ? py + 10 : py + 4;
            const grad = ctx.createRadialGradient(px, shY, 4, px, shY, drawSize * shadowRxRatio * shScale);
            grad.addColorStop(0, isDraggingThis ? 'rgba(34, 18, 10, 0.32)' : 'rgba(34, 18, 10, 0.25)');
            grad.addColorStop(1, 'rgba(34, 18, 10, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(
              px,
              shY,
              drawSize * shadowRxRatio * shScale,
              drawSize * shadowRxRatio * 0.26 * shScale,
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();

            ctx.translate(px, py - (isDraggingThis ? 14 : 0));
            if (isDraggingThis) ctx.scale(1.07, 1.07);

            if (sprite) {
              // Harmonize furniture lighting seamlessly with the active Den Hollow atmosphere!
              if (curThemeId === 'blossom_den') {
                ctx.filter = 'brightness(1.03) saturate(1.05) sepia(0.06) hue-rotate(-10deg)';
              } else if (curThemeId === 'starclan_den') {
                ctx.filter = 'brightness(0.90) saturate(0.96) hue-rotate(8deg)';
              } else {
                ctx.filter = 'brightness(1.01) saturate(1.03) sepia(0.05)';
              }
              ctx.drawImage(sprite, -drawSize * 0.5, -drawSize * bottomOffset, drawSize, drawSize);
              ctx.filter = 'none';
            }

            // Subtle living animations on special magical items
            if (itemId === 'starclan_hammock' || itemId === 'moonbeam_perch') {
              for (let i = 0; i < 3; i++) {
                const ang = t * 1.4 + i * 2.1;
                const sx = Math.cos(ang) * drawSize * 0.32;
                const sy = -drawSize * 0.48 + Math.sin(ang * 1.3) * 14;
                ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
                drawFourPointStar(ctx, sx, sy, 5.5);
                ctx.fill();
              }
            } else if (itemId === 'moonpool_fountain') {
              const rip = (t * 0.85) % 1;
              ctx.strokeStyle = `rgba(186, 230, 253, ${(1 - rip) * 0.85})`;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.ellipse(0, -drawSize * 0.36, 10 + rip * 26, 4 + rip * 9, 0, 0, Math.PI * 2);
              ctx.stroke();
            } else if (itemId === 'butterfly_music_box') {
              const bx = Math.sin(t * 2.4) * 18;
              const by = -drawSize * 0.62 + Math.cos(t * 3.6) * 7;
              const flap = Math.abs(Math.cos(t * 10)) * 8 + 3;
              ctx.fillStyle = '#fde047';
              ctx.beginPath();
              ctx.ellipse(bx - flap * 0.65, by, flap, 5, -0.3, 0, Math.PI * 2);
              ctx.ellipse(bx + flap * 0.65, by, flap, 5, 0.3, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          },
        });
      };

      if (isInDen) {
        addFloorProp('tower', curDecor.tower, 0.42, 0.90, 0.34);
        addFloorProp('plant', curDecor.plant, 0.27, 0.88, 0.36);
        addFloorProp('bed', curDecor.bed, 0.30, 0.78, 0.44);
        addFloorProp('toy', curDecor.toy, 0.27, 0.80, 0.42);
      }

      // Guest Clanmates (Den only)
      const guestSpots = [
        { x: 0.34, y: 0.72, facing: 1 },
        { x: 0.72, y: 0.73, facing: -1 },
      ];
      if (isInDen) {
        curGuests.forEach((guest, idx) => {
        const spot = guestSpots[idx] || guestSpots[0];
        const gx = spot.x * w;
        const gy = spot.y * h;
        const gSize = baseCatHeight * 0.76;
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
            const danceHop =
              sim.actionMode === 'dance' ? Math.abs(Math.sin(t * 7.5 + idx * 1.4)) * 16 : 0;
            const bounce =
              sim.guestBounce[idx] > 0 ? Math.sin(sim.guestBounce[idx] * Math.PI * 3.5) * 14 : 0;
            const breathe = Math.sin(t * 2.1 + idx * 1.7) * 0.018;
            ctx.fillStyle = 'rgba(38, 22, 12, 0.20)';
            ctx.beginPath();
            ctx.ellipse(gx, gy + 3, gSize * 0.27, gSize * 0.072, 0, 0, Math.PI * 2);
            ctx.fill();

            if (gSprite) {
              ctx.save();
              ctx.translate(gx, gy - Math.max(0, bounce) - danceHop);
              ctx.rotate(sim.actionMode === 'dance' ? Math.sin(t * 7.5 + idx) * 0.08 : 0);
              ctx.scale(spot.facing * (1 - breathe * 0.5), 1 + breathe);
              ctx.drawImage(gSprite, -gSize * 0.5, -gSize * 0.93, gSize, gSize);
              ctx.restore();
            }

            sim.hitboxes.push({
              cat: guest,
              x: gx,
              y: gy - gSize * 0.44,
              radius: gSize * 0.26,
              isMain: false,
              guestIdx: idx,
            });
          },
        });
      });
      }

      // Companion Kit (Den only)
      if (isInDen && curKit) {
        const kx = sim.kitX * w;
        const ky = sim.kitY * h;
        const kSize = baseCatHeight * 0.55;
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
            const hop = Math.abs(Math.sin(t * 2.6)) * 2.2;
            ctx.fillStyle = 'rgba(38, 22, 12, 0.18)';
            ctx.beginPath();
            ctx.ellipse(kx, ky + 2, kSize * 0.26, kSize * 0.068, 0, 0, Math.PI * 2);
            ctx.fill();
            if (kSprite) {
              ctx.save();
              ctx.translate(kx, ky - hop - Math.max(0, bounce));
              ctx.scale(sim.kitFacing, 1);
              ctx.drawImage(kSprite, -kSize * 0.5, -kSize * 0.93, kSize, kSize);
              ctx.restore();
            }
            sim.hitboxes.push({
              cat: kitAsCat,
              x: kx,
              y: ky - kSize * 0.42,
              radius: kSize * 0.26,
              isMain: false,
              guestIdx: -1,
            });
          },
        });
      }

      // Main Active Warrior Cat — Baby Kitten has its own adorable chubby kitten look vs Grown-Up Adult Cat!
      const mainX = sim.catX * w;
      const mainY = sim.catY * h;
      const activePose: CatPose =
        sim.actionMode === 'nap' && !isWalking
          ? 'sleep'
          : curIsBaby
            ? 'kitten'
            : sim.actionMode === 'eat' && !isWalking
              ? 'eat'
              : sim.actionMode === 'play' || (sim.actionMode === 'firefly' && !isWalking)
                ? 'play'
                : 'idle';

      const mainSprite = getProcessedSprite(
        activePose,
        curCat.id,
        curCat.fur,
        curCat.eye,
        NATURAL_GINGER_IDS.has(curCat.id)
      );

      actors.push({
        sortY: sim.perchLift > 8 ? mainY + 20 : mainY,
        draw: () => {
          const poseScale =
            activePose === 'sleep'
              ? 0.78
              : sim.perchLift > 8
                ? 0.84
                : activePose === 'eat'
                  ? 1.04
                  : activePose === 'play'
                    ? 1.04
                    : 1.0;
          const drawSize = baseCatHeight * poseScale * curGrowthScale;

          const isSickNow =
            curEventKind === 'cold' ||
            curEventKind === 'thorn' ||
            curEventKind === 'tummy' ||
            curEventKind === 'muddy';
          const sickShiverX = isSickNow && !isWalking ? Math.sin(t * 22) * 1.6 : 0;
          const danceBounce =
            sim.actionMode === 'dance' ? Math.abs(Math.sin(t * 8.2)) * 22 : 0;
          const danceTilt =
            sim.actionMode === 'dance' ? Math.sin(t * 8.2) * 0.12 : 0;
          const petBounce =
            sim.bounceTimer > 0 ? Math.abs(Math.sin(sim.bounceTimer * Math.PI * 3)) * 15 : 0;
          const walkHop = isWalking ? Math.abs(Math.sin(t * 13)) * 11 : 0;
          const playArc =
            activePose === 'play'
              ? 14 + Math.abs(Math.sin(t * 6.5)) * 20
              : sim.actionMode === 'sniff' && !isWalking
                ? Math.abs(Math.sin(t * 5.2)) * 9
                : sim.actionMode === 'knead' && !isWalking
                  ? Math.abs(Math.sin(t * 4.4)) * 5
                  : 0;
          const walkTilt = isWalking
            ? Math.sin(t * 13) * 0.05
            : sim.actionMode === 'knead' && !isWalking
              ? Math.sin(t * 4.4) * 0.06
              : 0;
          const eatBob = activePose === 'eat' ? Math.sin(t * 7.5) * 3.5 : 0;
          const brushSway = sim.actionMode === 'brush' ? Math.sin(t * 6) * 0.045 : 0;
          const breathe =
            activePose === 'sleep' ? Math.sin(t * 1.6) * 0.032 : Math.sin(t * 2.4) * 0.018;

          const isSwimScene = curScene === 'swim';
          const isDiveScene = curScene === 'dive';
          const isWalkScene = curScene === 'walk';

          const swimBob = isSwimScene ? Math.sin(t * 2.8) * 6 : 0;
          const diveLeap =
            isDiveScene && (sim.actionMode === 'play' || sim.actionMode === 'dance')
              ? Math.abs(Math.sin(t * 5.2)) * 42
              : isDiveScene
                ? Math.sin(t * 2.4) * 5
                : 0;
          const walkStrollBob = isWalkScene ? Math.abs(Math.sin(t * 5.6)) * 6 : 0;

          const liftY =
            petBounce +
            walkHop +
            playArc +
            danceBounce +
            sim.perchLift +
            diveLeap +
            walkStrollBob;
          const shadowShrink = Math.max(0.72, 1 - liftY / 160);

          // In "Cat Walk with Jessica" scene, draw a cute curved cat leash from Jessica's outstretched hand to her cat!
          if (isWalkScene) {
            const handX = w * 0.464;
            const handY = h * 0.562;
            const collarX = mainX - drawSize * 0.14;
            const collarY = mainY - liftY - drawSize * 0.44;
            const sagX = (handX + collarX) * 0.5;
            const sagY = Math.max(handY, collarY) + Math.min(36, h * 0.065) + Math.sin(t * 5.6) * 3;

            ctx.save();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.lineWidth = 5.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(handX, handY);
            ctx.quadraticCurveTo(sagX, sagY, collarX, collarY);
            ctx.stroke();

            ctx.strokeStyle = '#e15b86';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(handX, handY);
            ctx.quadraticCurveTo(sagX, sagY, collarX, collarY);
            ctx.stroke();

            // Little golden clasp where leash attaches to cat collar
            ctx.fillStyle = '#fbbf24';
            ctx.strokeStyle = '#92400e';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(collarX, collarY, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }

          // In "Swimming with Jessica" or "Diving with Jessica" scenes, draw animated sparkling water ripples!
          if (isSwimScene || isDiveScene) {
            ctx.save();
            const rippleBaseY = mainY + 4;
            for (let r = 0; r < 2; r++) {
              const phase = (t * 0.75 + r * 0.5) % 1;
              const rx = drawSize * (0.28 + phase * 0.34);
              const ry = drawSize * (0.07 + phase * 0.085);
              ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - phase) * 0.72})`;
              ctx.lineWidth = 2.6 - phase * 1.4;
              ctx.beginPath();
              ctx.ellipse(mainX, rippleBaseY, rx, ry, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.restore();
          } else {
            ctx.save();
            // Soft warm ambient occlusion + contact shadow grounded on floor/path
            const outerRx = drawSize * (activePose === 'sleep' ? 0.42 : 0.36) * shadowShrink;
            const outerRy = drawSize * 0.098 * shadowShrink;
            const shGrad = ctx.createRadialGradient(mainX, mainY + 4, 4, mainX, mainY + 4, outerRx);
            shGrad.addColorStop(0, 'rgba(28, 15, 8, 0.34)');
            shGrad.addColorStop(0.55, 'rgba(36, 19, 10, 0.18)');
            shGrad.addColorStop(1, 'rgba(36, 19, 10, 0)');
            ctx.fillStyle = shGrad;
            ctx.beginPath();
            ctx.ellipse(mainX, mainY + 4, outerRx, outerRy, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(24, 12, 6, 0.22)';
            ctx.beginPath();
            ctx.ellipse(
              mainX,
              mainY + 2,
              drawSize * (activePose === 'sleep' ? 0.26 : 0.22) * shadowShrink,
              drawSize * 0.052 * shadowShrink,
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();
            ctx.restore();
          }

          if (mainSprite) {
            ctx.save();
            ctx.translate(mainX + sickShiverX, mainY - liftY + eatBob + swimBob);
            ctx.rotate(
              walkTilt +
                brushSway +
                danceTilt +
                (isSwimScene ? Math.sin(t * 2.2) * 0.045 : 0) +
                (isWalkScene ? Math.sin(t * 5.6) * 0.035 : 0)
            );
            const sleepSquash = activePose === 'sleep' ? 0.88 : 1;
            const sx = sim.facing * (1 - breathe * 0.45 + (petBounce > 0 ? 0.04 : 0));
            const sy = (1 + breathe + (petBounce > 0 ? 0.03 : 0)) * sleepSquash;
            ctx.scale(sx, sy);

            if (activePose === 'idle') {
              drawBackAccessory(ctx, curEquipped.back, drawSize, drawSize, t);
            }

            // Subtle warm storybook lighting harmonization
            if (isInDen && curThemeId === 'oak_den') {
              ctx.filter = 'brightness(1.02) drop-shadow(0 6px 12px rgba(40, 22, 10, 0.18))';
            } else if (isInDen && curThemeId === 'blossom_den') {
              ctx.filter = 'brightness(1.03) drop-shadow(0 6px 12px rgba(80, 35, 55, 0.18))';
            } else if (isInDen && curThemeId === 'starclan_den') {
              ctx.filter = 'brightness(0.95) drop-shadow(0 6px 14px rgba(140, 175, 255, 0.26))';
            } else {
              ctx.filter = 'drop-shadow(0 5px 10px rgba(32, 22, 16, 0.22))';
            }

            const bottomRatio = isSwimScene ? 0.78 : 0.90;
            ctx.drawImage(mainSprite, -drawSize * 0.5, -drawSize * bottomRatio, drawSize, drawSize);
            ctx.filter = 'none';

            // Cute glossy food bowl right in front of the cat when eating!
            if (activePose === 'eat') {
              ctx.save();
              ctx.scale(sim.facing, 1);
              const bowlY = -drawSize * 0.04;
              ctx.fillStyle = '#fef3c7';
              ctx.strokeStyle = '#d97706';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.ellipse(drawSize * 0.16, bowlY, drawSize * 0.14, drawSize * 0.055, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#e07a3f';
              ctx.beginPath();
              ctx.ellipse(drawSize * 0.16, bowlY - 2, drawSize * 0.1, drawSize * 0.032, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }

            drawFrontAccessories(ctx, curEquipped, drawSize, drawSize, activePose);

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

            if (isSickNow) {
              // Cute floating illness status bubble right above the cat so kids spot it instantly!
              const iconY = -drawSize * 0.98 + Math.sin(t * 4.2) * 4;
              ctx.save();
              ctx.scale(sim.facing, 1); // Keep bubble unmirrored
              ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
              ctx.strokeStyle = curEventKind === 'cold' ? '#38bdf8' : curEventKind === 'thorn' ? '#f43f5e' : '#f59e0b';
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.arc(0, iconY, 17, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.font = '18px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              const evIcon =
                curEventKind === 'cold'
                  ? '🤧'
                  : curEventKind === 'thorn'
                    ? '🩹'
                    : curEventKind === 'tummy'
                      ? '🍵'
                      : '🫧';
              ctx.fillText(evIcon, 0, iconY + 1);
              ctx.restore();
            }

            ctx.restore();
          }

          sim.hitboxes.push({
            cat: curCat,
            x: mainX,
            y: mainY - drawSize * 0.46,
            radius: Math.max(46, drawSize * 0.28),
            isMain: true,
            guestIdx: -1,
          });
        },
      });

      actors.sort((a, b) => a.sortY - b.sortY);
      actors.forEach((a) => a.draw());

      // ARRANGE MODE VISUAL GUIDES (shows draggable dashed boxes on every placed piece!)
      if (curArrangeMode || (sim.drag && sim.drag.moved)) {
        sim.propHitboxes.forEach((hb) => {
          const isThisDrag = Boolean(sim.drag?.slot === hb.slot && sim.drag.moved);
          if (curArrangeMode || isThisDrag) {
            drawArrangeRing(ctx, hb, isThisDrag, t);
          }
        });
      }

      // 5. BOUNCING YARN BALL
      if (sim.yarn.active) {
        const bx = sim.yarn.x * w;
        const by = sim.yarn.y * h;
        const bz = sim.yarn.z;
        const ballR = Math.max(15, Math.min(22, w * 0.023));

        const sScale = Math.max(0.45, 1 - bz / 200);
        ctx.fillStyle = 'rgba(38, 22, 12, 0.26)';
        ctx.beginPath();
        ctx.ellipse(bx, by + 4, ballR * 1.15 * sScale, ballR * 0.38 * sScale, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, by - bz);
        ctx.quadraticCurveTo(bx - sim.yarn.vx * 120, by - bz + 16, bx - sim.yarn.vx * 210, by + 2);
        ctx.stroke();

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
        ctx.restore();
      }

      // 5B. FLOATING IRIDESCENT STAR BUBBLES
      sim.bubbles.forEach((b) => {
        const bx = b.x * w;
        const by = b.y * h;
        ctx.save();
        const grad = ctx.createRadialGradient(
          bx - b.r * 0.32,
          by - b.r * 0.32,
          2,
          bx,
          by,
          b.r
        );
        grad.addColorStop(0, 'rgba(255,255,255,0.85)');
        grad.addColorStop(0.45, `hsla(${b.hue}, 90%, 78%, 0.28)`);
        grad.addColorStop(0.85, `hsla(${(b.hue + 60) % 360}, 92%, 74%, 0.42)`);
        grad.addColorStop(1, 'rgba(255,255,255,0.75)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.72)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        // Gloss highlight
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.ellipse(bx - b.r * 0.34, by - b.r * 0.34, b.r * 0.22, b.r * 0.12, -0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // 5C. SCURRYING WIND-UP TOY MOUSE
      if (sim.toyMouse.active) {
        const mx = sim.toyMouse.x * w;
        const my = sim.toyMouse.y * h;
        const dir = sim.toyMouse.vx >= 0 ? 1 : -1;
        ctx.save();
        ctx.translate(mx, my);
        // Shadow
        ctx.fillStyle = 'rgba(38, 22, 12, 0.25)';
        ctx.beginPath();
        ctx.ellipse(0, 6, 22, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.scale(dir, 1);
        // Curled wire tail
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.quadraticCurveTo(-30, -8 + Math.sin(t * 18) * 4, -36, 2);
        ctx.stroke();
        // Spinning golden wind-up key on back
        ctx.save();
        ctx.translate(-2, -14);
        ctx.rotate(Math.sin(t * 16) * 0.35);
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(-5, -4, 5, 4, 0, 0, Math.PI * 2);
        ctx.ellipse(5, -4, 5, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        // Plush mouse body
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.ellipse(0, 0, 19, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        // Cute pink ear & nose
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(8, -10, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f9a8d4';
        ctx.beginPath();
        ctx.arc(8, -10, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(19, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(13, -3, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 5D. AMBIENT CATCHABLE GOLDEN FIREFLY (Den & Blossom Park only)
      if ((curScene === 'den' || curScene === 'park') && sim.goldenFirefly.active) {
        const fx = sim.goldenFirefly.x * w;
        const fy = (sim.goldenFirefly.y + Math.sin(t * 3.2 + sim.goldenFirefly.phase) * 0.04) * h;
        const pulse = 0.75 + 0.25 * Math.sin(t * 8);
        ctx.save();
        const fGlow = ctx.createRadialGradient(fx, fy, 2, fx, fy, 26 * pulse);
        fGlow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
        fGlow.addColorStop(0.5, 'rgba(250, 204, 21, 0.45)');
        fGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = fGlow;
        ctx.beginPath();
        ctx.arc(fx, fy, 26 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        drawFourPointStar(ctx, fx, fy, 8 * pulse);
        ctx.fill();
        ctx.restore();
      }

      // 5E. SPECIAL EVENT VISUALS RIGHT IN THE DEN (MOSS GIFT PARCEL / LUNA MOTH — Den only)
      if (isInDen && curEventKind === 'gift') {
        const gx = w * 0.52;
        const gy = h * 0.85;
        const bob = Math.sin(t * 4) * 3;
        ctx.save();
        ctx.translate(gx, gy + bob);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
        ctx.beginPath();
        ctx.arc(0, -14, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-22, -28, 44, 30, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(-5, -28, 10, 30);
        ctx.fillRect(-22, -17, 44, 8);
        ctx.font = '18px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🎀', 0, -24);
        ctx.restore();
      } else if (isInDen && curEventKind === 'butterfly') {
        const bx = w * (0.5 + Math.sin(t * 1.4) * 0.16);
        const by = h * (0.45 + Math.cos(t * 2.1) * 0.08);
        const flap = Math.abs(Math.cos(t * 9.5)) * 16 + 5;
        ctx.save();
        ctx.translate(bx, by);
        const mGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
        mGlow.addColorStop(0, 'rgba(167, 243, 208, 0.72)');
        mGlow.addColorStop(1, 'rgba(167, 243, 208, 0)');
        ctx.fillStyle = mGlow;
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6ee7b7';
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(-flap * 0.65, -2, flap, 10, -0.28, 0, Math.PI * 2);
        ctx.ellipse(flap * 0.65, -2, flap, 10, 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 5F. LIVE INTERACTIVE FEATHER TEASER WAND
      if (curWandMode) {
        const wx = (sim.wand.active ? sim.wand.x : 0.62) * w;
        const wy = (sim.wand.active ? sim.wand.y : 0.48) * h;
        const sway = Math.sin(t * 8) * 8;
        ctx.save();
        // Wooden wand stick extending to upper-right corner
        ctx.strokeStyle = '#a16207';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(wx + 120, wy - 110);
        ctx.lineTo(wx + 8, wy - 28);
        ctx.stroke();
        // Shimmering elastic string
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wx + 8, wy - 28);
        ctx.quadraticCurveTo(wx + sway * 0.5, wy - 12, wx + sway, wy + 12);
        ctx.stroke();
        // Colorful fluffy feathers + bell at the tip
        const fx = wx + sway;
        const fy = wy + 14;
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.ellipse(fx - 7, fy + 6, 13, 6, 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.ellipse(fx + 8, fy + 5, 13, 6, -0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(fx, fy - 2, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 6. AMBIENT MOTES (adapts to Den Hollow OR Blossom Park / Bubble Spa!)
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
        if (curScene === 'park' || (curScene === 'den' && curThemeId === 'blossom_den')) {
          ctx.fillStyle = `rgba(255, 198, 222, ${alpha + 0.25})`;
          ctx.translate(mx, my);
          ctx.rotate(t + m.phase);
          ctx.beginPath();
          ctx.ellipse(0, 0, m.size * 1.25, m.size * 0.6, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (curScene === 'spa') {
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha + 0.3})`;
          ctx.fillStyle = `rgba(186, 230, 253, ${alpha * 0.45})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(mx, my, m.size * 1.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (curScene === 'den' && curThemeId === 'starclan_den') {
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

      // 7. HEARTS, SPARKLES, MUSICAL NOTES, RIPPLES & ZZZ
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
        if (fx.kind === 'ripple') {
          ctx.strokeStyle = fx.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(0, 0, 12 + progress * 32, 5 + progress * 12, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (fx.kind === 'heart') {
          ctx.fillStyle = fx.color;
          drawHeartShape(ctx, 0, 0, fx.size);
          ctx.fill();
        } else if (fx.kind === 'sparkle') {
          ctx.fillStyle = fx.color;
          drawFourPointStar(ctx, 0, 0, fx.size);
          ctx.fill();
        } else if (fx.kind === 'note') {
          ctx.font = `700 ${Math.round(fx.size * 1.6)}px ui-rounded, system-ui, sans-serif`;
          ctx.fillStyle = fx.color;
          ctx.fillText(i % 2 === 0 ? '♪' : '♫', 0, 0);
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
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`block h-full w-full select-none touch-none ${
        arrangeMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
      }`}
    />
  );
}
