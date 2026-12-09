import { useEffect, useRef } from 'react';
import {
  AdventureProgress,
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
  PIXAR_CAT_EAT_IMG,
  PIXAR_CAT_HERO_IMG,
  PIXAR_CAT_IDLE_IMG,
  PIXAR_CAT_PLAY_IMG,
  PIXAR_CAT_SLEEP_IMG,
  REAL_JESSICA_PLAY_IMG,
  REAL_JESSICA_STAND_IMG,
} from '../data/catHouseData';
import { DEFAULT_OWNER_PROFILE, OwnerProfile } from '../data/ownerAvatarData';
import { WarriorCat } from '../types';
import { composeOwnerAvatar } from '../utils/ownerAvatarCompositor';

export interface PetActionTrigger {
  id: number;
  type:
    | 'eat'
    | 'play'
    | 'brush'
    | 'nap'
    | 'bubbles'
    | 'mouse'
    | 'dance'
    | 'heal';
  color?: string;
  actionId?: string;
}

interface FinaDiveSpec {
  id: string;
  code: string;
  name: string;
  dd: number;
  spins: number; // positive = forward somersaults, negative = back/inward
  peak: number;
  form: 'Tuck' | 'Pike';
}

const FINA_DIVES: Record<string, FinaDiveSpec> = {
  dive_201c: {
    id: 'dive_201c',
    code: '201C',
    name: 'Back Dive Tuck',
    dd: 1.5,
    spins: -0.75,
    peak: 0.31,
    form: 'Tuck',
  },
  dive_104c: {
    id: 'dive_104c',
    code: '104C',
    name: 'Fwd Double Somersault Tuck',
    dd: 2.2,
    spins: 2.0,
    peak: 0.38,
    form: 'Tuck',
  },
  dive_103c: {
    id: 'dive_103c',
    code: '103C',
    name: 'Fwd 1½ Somersaults Tuck',
    dd: 1.6,
    spins: 1.5,
    peak: 0.34,
    form: 'Tuck',
  },
  dive_401b: {
    id: 'dive_401b',
    code: '401B',
    name: 'Inward Dive Pike',
    dd: 1.5,
    spins: -1.0,
    peak: 0.33,
    form: 'Pike',
  },
};

const FINA_DIVE_ORDER = ['dive_201c', 'dive_104c', 'dive_103c', 'dive_401b'];

const PDST_SWIM_SETS: Record<string, { label: string; split: string; stroke: string }> = {
  pdst_50free: { label: '50m Freestyle Sprint', split: '29.42s', stroke: 'FREE' },
  pdst_50fly: { label: '50m Butterfly Set', split: '33.18s', stroke: 'FLY' },
  pdst_100im: { label: '100m IM Relay', split: '1:12.64', stroke: 'IM' },
};

export interface CatHouse3DCanvasProps {
  themeImage: string;
  themeId: string;
  activeScene?: DenSceneId;
  sceneCatSpot?: { x: number; y: number };
  isBabyKitten?: boolean;
  placedDecor: Record<CatHouseSlot, string | null>;
  decorPositions?: Record<CatHouseSlot, DecorPosition>;
  arrangeMode?: boolean;
  featherWandMode?: boolean;
  catGrowthScale?: number;
  activeEventKind?: DenEventKind | null;
  activeCat: WarriorCat;
  ownerProfile?: OwnerProfile;
  equipped: AdventureProgress['equippedAccessories'];
  activeKit: CompanionKitItem | null;
  guestCats: WarriorCat[];
  actionTrigger?: PetActionTrigger | null;
  onPetCat: (cat: WarriorCat) => void;
  onTapOwner?: () => void;
  onMoveDecor?: (slot: CatHouseSlot, pos: DecorPosition) => void;
  onInteractDecor?: (slot: CatHouseSlot, itemId: string) => void;
  onCatchReward?: (kind: 'bubble' | 'mouse' | 'firefly' | 'wand') => void;
  onTapActiveEvent?: () => void;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}

interface CutoutSprite {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'heart' | 'sparkle' | 'drop' | 'zzz' | 'petal' | 'crumb';
  rot: number;
  vrot: number;
}

interface FloatingBubble {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hue: number;
  wobble: number;
}

interface TapRipple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
}

interface Firefly {
  x: number;
  y: number;
  phase: number;
  speed: number;
  r: number;
}

const rawImageCache = new Map<string, HTMLImageElement>();
const cutoutCache = new Map<string, CutoutSprite>();
const cutoutPending = new Set<string>();

function getRawImage(src: string): HTMLImageElement | null {
  if (!src) return null;
  const cached = rawImageCache.get(src);
  if (cached) return cached.complete && cached.naturalWidth > 0 ? cached : null;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = src;
  rawImageCache.set(src, img);
  return null;
}

/**
 * Flood-fills exterior near-white background to alpha=0 and trims empty padding
 * so Pixar 3D character/cat/furniture sprites sit cleanly on their ground shadows.
 */
function buildCutoutFromImage(img: HTMLImageElement, maxDim = 440): CutoutSprite {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const scale = Math.min(1, maxDim / Math.max(iw, ih));
  const cw = Math.max(16, Math.round(iw * scale));
  const ch = Math.max(16, Math.round(ih * scale));

  const tmp = document.createElement('canvas');
  tmp.width = cw;
  tmp.height = ch;
  const ctx = tmp.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { canvas: tmp, w: cw, h: ch };

  ctx.drawImage(img, 0, 0, cw, ch);
  const imgData = ctx.getImageData(0, 0, cw, ch);
  const data = imgData.data;

  const total = cw * ch;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  // Strict pure-white studio background detector so Jessica's 3D white T-shirt,
  // white cat fur/paws, and white cloud beds NEVER get chewed hollow by flood-fill.
  const isExteriorBg = (idx: number) => {
    const o = idx * 4;
    if (data[o + 3] < 24) return true;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const spread = Math.max(r, g, b) - Math.min(r, g, b);
    return r > 249 && g > 249 && b > 249 && spread < 7;
  };

  const enqueue = (x: number, y: number) => {
    const idx = y * cw + x;
    if (visited[idx]) return;
    if (!isExteriorBg(idx)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < cw; x++) {
    enqueue(x, 0);
    enqueue(x, ch - 1);
  }
  for (let y = 0; y < ch; y++) {
    enqueue(0, y);
    enqueue(cw - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % cw;
    const y = (idx - x) / cw;
    if (x > 0) enqueue(x - 1, y);
    if (x < cw - 1) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y < ch - 1) enqueue(x, y + 1);
  }

  // Soft 1px anti-halo edge feathering + compute tight opaque bounding box
  let minX = cw;
  let minY = ch;
  let maxX = 0;
  let maxY = 0;

  for (let y = 1; y < ch - 1; y++) {
    for (let x = 1; x < cw - 1; x++) {
      const idx = y * cw + x;
      const o = idx * 4;
      const a = data[o + 3];
      if (a === 0) continue;
      const touchesBg =
        visited[idx - 1] || visited[idx + 1] || visited[idx - cw] || visited[idx + cw];
      if (touchesBg) {
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const spread = Math.max(r, g, b) - Math.min(r, g, b);
        const luma = (r + g + b) / 3;
        if (luma > 236 && spread < 12) {
          data[o + 3] = Math.round(a * Math.max(0.24, (255 - luma) / 22));
        }
      }
      if (data[o + 3] > 28) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    return { canvas: tmp, w: cw, h: ch };
  }

  const pad = 2;
  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const sw = Math.min(cw - sx, maxX - minX + 1 + pad * 2);
  const sh = Math.min(ch - sy, maxY - minY + 1 + pad * 2);

  const trimmed = document.createElement('canvas');
  trimmed.width = sw;
  trimmed.height = sh;
  const tCtx = trimmed.getContext('2d');
  if (tCtx) {
    tCtx.drawImage(tmp, sx, sy, sw, sh, 0, 0, sw, sh);
  }
  return { canvas: trimmed, w: sw, h: sh };
}

function getCutoutSprite(src: string, maxDim = 440): CutoutSprite | null {
  if (!src) return null;
  const key = `${src}::${maxDim}`;
  const existing = cutoutCache.get(key);
  if (existing) return existing;

  if (!cutoutPending.has(key)) {
    cutoutPending.add(key);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        cutoutCache.set(key, buildCutoutFromImage(img, maxDim));
      } catch {
        // Ignore tainted canvas errors
      } finally {
        cutoutPending.delete(key);
      }
    };
    img.onerror = () => {
      cutoutPending.delete(key);
    };
    img.src = src;
  }
  return null;
}

function drawCoverBackground(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  px: number,
  py: number
) {
  const overshoot = 1.055;
  const targetW = w * overshoot;
  const targetH = h * overshoot;
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = targetW / targetH;
  let drawW = targetW;
  let drawH = targetH;
  if (imgRatio > boxRatio) {
    drawW = targetH * imgRatio;
  } else {
    drawH = targetW / imgRatio;
  }
  const dx = (w - drawW) / 2 + px;
  const dy = (h - drawH) / 2 + py;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function drawWovenRug(
  ctx: CanvasRenderingContext2D,
  itemId: string,
  cx: number,
  cy: number,
  rx: number,
  ry: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Soft floor contact shadow
  ctx.fillStyle = 'rgba(26, 15, 9, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 5, rx * 1.03, ry * 1.04, 0, 0, Math.PI * 2);
  ctx.fill();

  if (itemId === 'daisy_rug') {
    ctx.fillStyle = '#f6e8cf';
    ctx.strokeStyle = '#cca772';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#dfc598';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.76, ry * 0.74, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const fx = Math.cos(a) * rx * 0.68;
      const fy = Math.sin(a) * ry * 0.66;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(fx, fy, Math.max(4, rx * 0.065), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(fx, fy, Math.max(2, rx * 0.028), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (itemId === 'heart_petal_rug') {
    ctx.fillStyle = '#f9b3cb';
    ctx.strokeStyle = '#d4638c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#fff0f6';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.8, ry * 0.78, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Center heart
    const s = Math.min(rx, ry) * 0.52;
    ctx.fillStyle = '#fff0f6';
    ctx.beginPath();
    ctx.moveTo(0, s * 0.75);
    ctx.bezierCurveTo(-s * 1.1, s * 0.1, -s * 0.9, -s * 0.85, 0, -s * 0.25);
    ctx.bezierCurveTo(s * 0.9, -s * 0.85, s * 1.1, s * 0.1, 0, s * 0.75);
    ctx.fill();
  } else {
    // StarClan constellation rug
    ctx.fillStyle = '#332961';
    ctx.strokeStyle = '#f3c65f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    const stars = [
      [-0.45, 0.0],
      [-0.15, -0.32],
      [0.2, 0.24],
      [0.46, -0.14],
      [0.0, 0.36],
    ];
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    stars.forEach(([sx, sy], idx) => {
      if (idx === 0) ctx.moveTo(sx * rx, sy * ry);
      else ctx.lineTo(sx * rx, sy * ry);
    });
    ctx.stroke();
    stars.forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx * rx, sy * ry, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
}

function drawCatAccessories(
  ctx: CanvasRenderingContext2D,
  equipped: AdventureProgress['equippedAccessories'],
  cx: number,
  topY: number,
  drawW: number,
  drawH: number
) {
  const s = Math.max(0.62, Math.min(1.15, drawW / 160));
  // Head accessory — sits snugly between the fluffy 3D cat's ears
  if (equipped.head) {
    ctx.save();
    ctx.translate(cx, topY + drawH * 0.11);
    ctx.scale(s, s);
    if (equipped.head.includes('crown') || equipped.head.includes('tiara')) {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-20, 6);
      ctx.lineTo(-24, -10);
      ctx.lineTo(-10, -2);
      ctx.lineTo(0, -16);
      ctx.lineTo(10, -2);
      ctx.lineTo(24, -10);
      ctx.lineTo(20, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(0, -1, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (equipped.head.includes('flower') || equipped.head.includes('blossom')) {
      const colors = ['#f472b6', '#fde047', '#ffffff', '#fb7185', '#c084fc'];
      colors.forEach((col, i) => {
        const fx = -20 + i * 10;
        const fy = Math.abs(i - 2) * 2.5;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(fx, fy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      // Cute pink bow
      ctx.fillStyle = '#f472b6';
      ctx.strokeStyle = '#be185d';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(-10, 0, 10, 6, -0.2, 0, Math.PI * 2);
      ctx.ellipse(10, 0, 10, 6, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Neck accessory — curves cleanly over the fluffy neck ruff
  if (equipped.neck) {
    ctx.save();
    ctx.translate(cx, topY + drawH * 0.52);
    ctx.scale(s, s);
    ctx.strokeStyle = equipped.neck.includes('leaf')
      ? '#22c55e'
      : equipped.neck.includes('star')
        ? '#7c3aed'
        : '#f43f5e';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -8, 28, 0.28 * Math.PI, 0.72 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 20, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function isClassicOwnerLook(profile: OwnerProfile): boolean {
  return (
    profile.topId === 'white_tee' &&
    profile.bottomId === 'denim_flare' &&
    profile.hairStyle === 'bob_bangs' &&
    profile.hairColor === 'espresso' &&
    profile.accessoryId === 'none' &&
    (profile.skinTone === 'porcelain' || profile.skinTone === 'warm_ivory')
  );
}

const DECOR_SIZE_RATIO: Record<CatHouseSlot, number> = {
  tower: 0.34,
  bed: 0.22,
  plant: 0.24,
  rug: 0.25,
  lights: 0.26,
  toy: 0.17,
};

export function CatHouse3DCanvas({
  themeImage,
  themeId,
  activeScene = 'den',
  sceneCatSpot,
  isBabyKitten = false,
  placedDecor,
  decorPositions,
  arrangeMode = false,
  featherWandMode = false,
  catGrowthScale = 1,
  activeEventKind = null,
  activeCat,
  ownerProfile = DEFAULT_OWNER_PROFILE,
  equipped,
  activeKit,
  guestCats,
  actionTrigger,
  onPetCat,
  onTapOwner,
  onMoveDecor,
  onInteractDecor,
  onCatchReward,
  onTapActiveEvent,
  onCanvasReady,
}: CatHouse3DCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const customOwnerUrlRef = useRef<string | null>(null);

  // Keep latest props available inside animation loop without restarting RAF
  const propsRef = useRef({
    themeImage,
    themeId,
    activeScene,
    sceneCatSpot,
    isBabyKitten,
    placedDecor,
    decorPositions: decorPositions || DEFAULT_DECOR_POSITIONS,
    arrangeMode,
    featherWandMode,
    catGrowthScale,
    activeEventKind,
    activeCat,
    ownerProfile,
    equipped,
    activeKit,
    guestCats,
    onPetCat,
    onTapOwner,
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
    decorPositions: decorPositions || DEFAULT_DECOR_POSITIONS,
    arrangeMode,
    featherWandMode,
    catGrowthScale,
    activeEventKind,
    activeCat,
    ownerProfile,
    equipped,
    activeKit,
    guestCats,
    onPetCat,
    onTapOwner,
    onMoveDecor,
    onInteractDecor,
    onCatchReward,
    onTapActiveEvent,
  };

  // Pre-compose custom Boutique outfit if Jessica changed away from her default classic Pixar look
  const ownerSpecKey = `${ownerProfile.hairStyle}|${ownerProfile.hairColor}|${ownerProfile.skinTone}|${ownerProfile.topId}|${ownerProfile.bottomId}|${ownerProfile.accessoryId}`;
  useEffect(() => {
    if (isClassicOwnerLook(ownerProfile)) {
      customOwnerUrlRef.current = null;
      return;
    }
    let alive = true;
    composeOwnerAvatar(ownerProfile)
      .then((res) => {
        if (alive) {
          customOwnerUrlRef.current = res.fullUrl;
          getRawImage(res.fullUrl);
        }
      })
      .catch(() => {
        if (alive) customOwnerUrlRef.current = null;
      });
    return () => {
      alive = false;
    };
  }, [ownerSpecKey, ownerProfile]);

  // Persistent interactive simulation state
  const simRef = useRef({
    catX: 0.56,
    catY: 0.78,
    catTargetX: 0.56,
    catTargetY: 0.78,
    catFacing: 1,
    catBounce: 0,
    catAction: 'idle' as 'idle' | 'eat' | 'play' | 'brush' | 'nap' | 'dance' | 'heal' | 'dive',
    catActionUntil: 0,
    foodColor: '#f59e0b',
    diveProgress: 0,
    diveSpec: FINA_DIVES.dive_201c,
    diveCycleIdx: 0,
    diveScorecard: null as null | {
      spec: FinaDiveSpec;
      judges: [number, number, number];
      total: number;
      until: number;
    },
    pdstSplitCard: null as null | {
      label: string;
      split: string;
      stroke: string;
      until: number;
    },
    swimLapUntil: 0,
    ownerX: 0.34,
    ownerY: 0.79,
    ownerTargetX: 0.34,
    ownerTargetY: 0.79,
    ownerPlayUntil: 0,
    ownerBounce: 0,
    parallaxX: 0,
    parallaxY: 0,
    targetParallaxX: 0,
    targetParallaxY: 0,
    wandX: 0.5,
    wandY: 0.45,
    wandTipX: 0.5,
    wandTipY: 0.52,
    wandActive: false,
    lastWandRewardAt: 0,
    dragSlot: null as CatHouseSlot | null,
    dragX: 0,
    dragY: 0,
    yarn: { active: false, x: 0.52, y: 0.82, vx: 0.14, vy: -0.1, rot: 0, until: 0 },
    mouse: { active: false, x: 0.2, y: 0.82, vx: 0.22, dir: 1, until: 0 },
    bubbles: [] as FloatingBubble[],
    particles: [] as Particle[],
    ripples: [] as TapRipple[],
    fireflies: Array.from({ length: 6 }, (_, i) => ({
      x: 0.16 + i * 0.14,
      y: 0.28 + (i % 3) * 0.14,
      phase: i * 1.15,
      speed: 0.6 + (i % 3) * 0.25,
      r: 5 + (i % 2) * 2,
    })) as Firefly[],
    nextBubbleId: 1,
  });

  // Reset positions cleanly whenever activeScene changes
  useEffect(() => {
    const sim = simRef.current;
    if (activeScene === 'den') {
      sim.catX = 0.56;
      sim.catY = 0.79;
      sim.catTargetX = 0.56;
      sim.catTargetY = 0.79;
      sim.ownerX = 0.35;
      sim.ownerY = 0.80;
      sim.ownerTargetX = 0.35;
      sim.ownerTargetY = 0.80;
    } else {
      const spot = sceneCatSpot || { x: 0.68, y: 0.79 };
      sim.catX = spot.x;
      sim.catY = spot.y;
      sim.catTargetX = spot.x;
      sim.catTargetY = spot.y;
      sim.ownerX = Math.max(0.24, spot.x - 0.24);
      sim.ownerY = Math.min(0.84, spot.y + 0.02);
      sim.ownerTargetX = sim.ownerX;
      sim.ownerTargetY = sim.ownerY;
    }
    sim.bubbles = [];
    sim.mouse.active = false;
    sim.yarn.active = false;
    sim.catAction = 'idle';
    sim.catActionUntil = 0;
    sim.diveScorecard = null;
    sim.pdstSplitCard = null;
    sim.swimLapUntil = 0;

    // Seed gentle bubbles for Bubble Spa only (keep PDST racing pool crisp & realistic!)
    if (activeScene === 'spa') {
      for (let i = 0; i < 6; i++) {
        sim.bubbles.push({
          id: sim.nextBubbleId++,
          x: 0.2 + Math.random() * 0.65,
          y: 0.3 + Math.random() * 0.5,
          vx: (Math.random() - 0.5) * 0.02,
          vy: -0.045 - Math.random() * 0.035,
          r: 14 + Math.random() * 14,
          hue: 185 + Math.random() * 110,
          wobble: Math.random() * Math.PI * 2,
        });
      }
    }
  }, [activeScene, sceneCatSpot]);

  // Respond to Care & Outing action triggers!
  useEffect(() => {
    if (!actionTrigger) return;
    const sim = simRef.current;
    const now = performance.now() / 1000;
    const isDiveScene = propsRef.current.activeScene === 'dive';
    const isSwimScene = propsRef.current.activeScene === 'swim';

    sim.ownerPlayUntil = now + 4.2;
    sim.catBounce = 1.0;

    // Official Alpha Diving FINA Dive Trigger (201C, 104C, 103C, 401B)
    if (isDiveScene) {
      const spec =
        (actionTrigger.actionId && FINA_DIVES[actionTrigger.actionId]) ||
        FINA_DIVES[FINA_DIVE_ORDER[sim.diveCycleIdx % FINA_DIVE_ORDER.length]];
      sim.diveCycleIdx += 1;
      sim.diveSpec = spec;
      sim.catAction = 'dive';
      sim.diveProgress = 0;
      sim.catActionUntil = now + 2.4;
      sim.diveScorecard = null;
      return;
    }

    // Official PDST Swim Team Competitive Lap Set Trigger
    if (isSwimScene && actionTrigger.actionId && PDST_SWIM_SETS[actionTrigger.actionId]) {
      const setInfo = PDST_SWIM_SETS[actionTrigger.actionId];
      sim.catAction = 'play';
      sim.catActionUntil = now + 4.5;
      sim.swimLapUntil = now + 4.2;
      sim.pdstSplitCard = {
        ...setInfo,
        until: now + 6.0,
      };
      return;
    }

    if (actionTrigger.type === 'eat') {
      sim.catAction = 'eat';
      sim.catActionUntil = now + 4.5;
      sim.foodColor = actionTrigger.color || '#f59e0b';
      for (let i = 0; i < 12; i++) {
        sim.particles.push({
          x: sim.catX,
          y: sim.catY - 0.06,
          vx: (Math.random() - 0.5) * 0.18,
          vy: -0.14 - Math.random() * 0.14,
          size: 12 + Math.random() * 8,
          color: i % 2 === 0 ? '#f472b6' : '#fbbf24',
          alpha: 1,
          life: 0,
          maxLife: 1.2 + Math.random() * 0.6,
          kind: i % 2 === 0 ? 'heart' : 'crumb',
          rot: Math.random() * 6,
          vrot: (Math.random() - 0.5) * 5,
        });
      }
    } else if (actionTrigger.type === 'brush') {
      sim.catAction = 'brush';
      sim.catActionUntil = now + 4.5;
      for (let i = 0; i < 16; i++) {
        sim.particles.push({
          x: sim.catX + (Math.random() - 0.5) * 0.12,
          y: sim.catY - 0.08 + (Math.random() - 0.5) * 0.1,
          vx: (Math.random() - 0.5) * 0.08,
          vy: -0.09 - Math.random() * 0.08,
          size: 10 + Math.random() * 8,
          color: i % 2 === 0 ? '#fde047' : '#f9a8d4',
          alpha: 1,
          life: 0,
          maxLife: 1.4,
          kind: 'sparkle',
          rot: 0,
          vrot: 3,
        });
      }
    } else if (actionTrigger.type === 'nap') {
      sim.catAction = 'nap';
      sim.catActionUntil = now + 6.0;
    } else if (actionTrigger.type === 'bubbles') {
      if (isDiveScene) {
        sim.catAction = 'dive';
        sim.diveProgress = 0;
        sim.catActionUntil = now + 2.2;
      } else {
        sim.catAction = 'play';
        sim.catActionUntil = now + 4.5;
      }
      for (let i = 0; i < 14; i++) {
        sim.bubbles.push({
          id: sim.nextBubbleId++,
          x: 0.15 + Math.random() * 0.72,
          y: 0.78 + Math.random() * 0.16,
          vx: (Math.random() - 0.5) * 0.03,
          vy: -0.06 - Math.random() * 0.05,
          r: 14 + Math.random() * 16,
          hue: Math.random() * 360,
          wobble: Math.random() * Math.PI * 2,
        });
      }
    } else if (actionTrigger.type === 'mouse') {
      sim.catAction = 'play';
      sim.catActionUntil = now + 7.5;
      sim.mouse = {
        active: true,
        x: sim.catX > 0.5 ? 0.18 : 0.82,
        y: 0.82,
        vx: sim.catX > 0.5 ? 0.24 : -0.24,
        dir: sim.catX > 0.5 ? 1 : -1,
        until: now + 9.0,
      };
    } else if (actionTrigger.type === 'play') {
      if (isDiveScene) {
        sim.catAction = 'dive';
        sim.diveProgress = 0;
        sim.catActionUntil = now + 2.2;
      } else {
        sim.catAction = 'play';
        sim.catActionUntil = now + 5.5;
        sim.yarn = {
          active: true,
          x: sim.catX + 0.06,
          y: sim.catY - 0.02,
          vx: (Math.random() > 0.5 ? 1 : -1) * 0.26,
          vy: -0.22,
          rot: 0,
          until: now + 6.5,
        };
      }
    } else if (actionTrigger.type === 'dance' || actionTrigger.type === 'heal') {
      if (isDiveScene && actionTrigger.type === 'dance') {
        sim.catAction = 'dive';
        sim.diveProgress = 0;
        sim.catActionUntil = now + 2.2;
      } else {
        sim.catAction = actionTrigger.type;
        sim.catActionUntil = now + 4.5;
      }
      for (let i = 0; i < 18; i++) {
        sim.particles.push({
          x: sim.catX + (Math.random() - 0.5) * 0.18,
          y: sim.catY - 0.08,
          vx: (Math.random() - 0.5) * 0.22,
          vy: -0.18 - Math.random() * 0.16,
          size: 12 + Math.random() * 8,
          color: actionTrigger.type === 'heal' ? '#4ade80' : i % 2 === 0 ? '#f472b6' : '#fde047',
          alpha: 1,
          life: 0,
          maxLife: 1.5,
          kind: i % 2 === 0 ? 'heart' : 'sparkle',
          rot: 0,
          vrot: 4,
        });
      }
    }
  }, [actionTrigger]);

  // Main 60fps Pixar 2.5D Stage loop + Pointer interactions
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onCanvasReady?.(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = parent.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(240, Math.round(rect.height));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const spawnBurst = (
      nx: number,
      ny: number,
      kind: Particle['kind'],
      color: string,
      count = 10
    ) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 0.08 + Math.random() * 0.16;
        sim.particles.push({
          x: nx,
          y: ny,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.12,
          size: kind === 'drop' ? 6 + Math.random() * 6 : 11 + Math.random() * 7,
          color,
          alpha: 1,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.55,
          kind,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 5,
        });
      }
    };

    const getNormPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        nx: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
        ny: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
        w: rect.width,
        h: rect.height,
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      const p = propsRef.current;
      const sim = simRef.current;
      const { nx, ny, w, h } = getNormPointer(e);
      const now = performance.now() / 1000;

      // 1. Arrange Mode: pick up Den furniture to drag smoothly
      if (p.activeScene === 'den' && p.arrangeMode) {
        const slots: CatHouseSlot[] = ['toy', 'bed', 'plant', 'tower', 'lights', 'rug'];
        for (const slot of slots) {
          if (!p.placedDecor[slot]) continue;
          const pos = p.decorPositions[slot] || DEFAULT_DECOR_POSITIONS[slot];
          if (Math.hypot(nx - pos.x, ny - pos.y) < 0.095) {
            sim.dragSlot = slot;
            sim.dragX = nx;
            sim.dragY = ny;
            canvas.setPointerCapture(e.pointerId);
            return;
          }
        }
        return;
      }

      // 2. Feather Wand Mode
      if (p.activeScene === 'den' && p.featherWandMode) {
        sim.wandActive = true;
        sim.wandX = nx;
        sim.wandY = ny;
        return;
      }

      // 3. Pop floating Rainbow Bubbles!
      for (let i = sim.bubbles.length - 1; i >= 0; i--) {
        const b = sim.bubbles[i];
        const dx = (nx - b.x) * w;
        const dy = (ny - b.y) * h;
        if (Math.hypot(dx, dy) <= b.r + 18) {
          sim.bubbles.splice(i, 1);
          spawnBurst(b.x, b.y, 'sparkle', `hsl(${b.hue}, 88%, 72%)`, 10);
          sim.ripples.push({ x: b.x, y: b.y, r: 8, maxR: 46, alpha: 0.9, color: '#ffffff' });
          p.onCatchReward?.('bubble');
          return;
        }
      }

      // 4. Catch Wind-Up Mouse!
      if (sim.mouse.active && Math.hypot(nx - sim.mouse.x, ny - sim.mouse.y) < 0.08) {
        sim.mouse.active = false;
        sim.catTargetX = sim.mouse.x;
        sim.catTargetY = sim.mouse.y;
        sim.catBounce = 1.0;
        spawnBurst(sim.mouse.x, sim.mouse.y, 'sparkle', '#fde047', 14);
        p.onCatchReward?.('mouse');
        return;
      }

      // 5. Catch Glowing StarClan Firefly (Den / Park)!
      if (p.activeScene === 'den' || p.activeScene === 'park') {
        for (const ff of sim.fireflies) {
          if (Math.hypot(nx - ff.x, ny - ff.y) < 0.055) {
            spawnBurst(ff.x, ff.y, 'sparkle', '#fef08a', 12);
            ff.x = 0.15 + Math.random() * 0.7;
            ff.y = 0.22 + Math.random() * 0.35;
            p.onCatchReward?.('firefly');
            return;
          }
        }
      }

      // 6. Tap Racing Lane in PDST Swim -> Launch Quick Streamline Sprint!
      if (p.activeScene === 'swim' && ny > 0.52 && nx > 0.45) {
        sim.catTargetX = Math.max(0.55, Math.min(0.88, nx));
        sim.catTargetY = Math.max(0.62, Math.min(0.86, ny));
        sim.swimLapUntil = now + 2.4;
        spawnBurst(nx, ny, 'drop', '#bae6fd', 12);
        sim.ripples.push({ x: nx, y: ny, r: 10, maxR: 65, alpha: 0.85, color: '#e0f2fe' });
        return;
      }

      // 7. Tap Active Cat -> Cuddle / Pet / Heal Event!
      if (Math.hypot(nx - sim.catX, ny - (sim.catY - 0.09)) < 0.11) {
        sim.catBounce = 1.0;
        sim.ownerPlayUntil = now + 3.2;
        spawnBurst(sim.catX, sim.catY - 0.14, 'heart', '#f472b6', 10);
        if (p.activeEventKind && p.activeEventKind !== 'gift' && p.activeEventKind !== 'butterfly') {
          p.onTapActiveEvent?.();
        } else {
          p.onPetCat(p.activeCat);
        }
        return;
      }

      // 8. Tap Active Event (Gift box or Butterfly)
      if (
        p.activeEventKind &&
        Math.hypot(nx - (sim.catX + 0.14), ny - (sim.catY - 0.12)) < 0.085
      ) {
        spawnBurst(sim.catX + 0.14, sim.catY - 0.12, 'sparkle', '#fde047', 12);
        p.onTapActiveEvent?.();
        return;
      }

      // 9. Tap Jessica (either foreground sprite OR in-scene Pixar Jessica for swim/dive/walk!)
      const jessicaInBg =
        p.activeScene === 'swim' || p.activeScene === 'dive' || p.activeScene === 'walk';
      const jHitX =
        p.activeScene === 'swim'
          ? 0.35
          : p.activeScene === 'dive'
            ? 0.5
            : p.activeScene === 'walk'
              ? 0.36
              : sim.ownerX;
      const jHitY =
        p.activeScene === 'swim'
          ? 0.55
          : p.activeScene === 'dive'
            ? 0.48
            : p.activeScene === 'walk'
              ? 0.52
              : sim.ownerY - 0.16;

      if (Math.hypot(nx - jHitX, ny - jHitY) < (jessicaInBg ? 0.14 : 0.11)) {
        sim.ownerBounce = 1.0;
        sim.ownerPlayUntil = now + 3.5;
        spawnBurst(jHitX, jHitY - 0.06, 'heart', '#f472b6', 10);
        p.onTapOwner?.();
        return;
      }

      // 10. Tap Guest Cats (in Den)
      if (p.activeScene === 'den') {
        const guestSpots = [
          { x: 0.18, y: 0.8 },
          { x: 0.82, y: 0.8 },
        ];
        for (let i = 0; i < Math.min(2, p.guestCats.length); i++) {
          const gs = guestSpots[i];
          if (Math.hypot(nx - gs.x, ny - (gs.y - 0.08)) < 0.09) {
            spawnBurst(gs.x, gs.y - 0.12, 'heart', '#fb7185', 8);
            p.onPetCat(p.guestCats[i]);
            return;
          }
        }

        // 11. Tap Placed Den Furniture -> Cat hops right over to play with it!
        const interactSlots: CatHouseSlot[] = ['toy', 'bed', 'plant', 'tower', 'lights', 'rug'];
        for (const slot of interactSlots) {
          const itemId = p.placedDecor[slot];
          if (!itemId) continue;
          const pos = p.decorPositions[slot] || DEFAULT_DECOR_POSITIONS[slot];
          if (Math.hypot(nx - pos.x, ny - pos.y) < 0.09) {
            sim.catTargetX = Math.max(0.18, Math.min(0.84, pos.x));
            sim.catTargetY = Math.max(0.66, Math.min(0.86, pos.y + 0.04));
            sim.catBounce = 1.0;
            spawnBurst(pos.x, pos.y - 0.05, 'sparkle', '#fde047', 10);
            p.onInteractDecor?.(slot, itemId);
            return;
          }
        }
      }

      // 12. Tap Diving Well in Alpha Diving Scene -> Launch Next Official FINA Dive!
      if (p.activeScene === 'dive' && ny > 0.42) {
        const nextKey = FINA_DIVE_ORDER[sim.diveCycleIdx % FINA_DIVE_ORDER.length];
        sim.diveCycleIdx += 1;
        sim.diveSpec = FINA_DIVES[nextKey];
        sim.catAction = 'dive';
        sim.diveProgress = 0;
        sim.catActionUntil = now + 2.4;
        sim.diveScorecard = null;
        sim.catTargetX = Math.max(0.58, Math.min(0.86, nx));
        sim.catTargetY = Math.max(0.66, Math.min(0.84, ny));
        sim.ripples.push({ x: nx, y: ny, r: 8, maxR: 72, alpha: 0.9, color: '#bae6fd' });
        return;
      }

      // 13. Tap anywhere on the walkable floor / pool / path -> Walk / Swim right there!
      const minFloorY =
        p.activeScene === 'swim'
          ? 0.58
          : p.activeScene === 'walk'
            ? 0.7
            : 0.64;
      const clampedX = Math.max(0.14, Math.min(0.86, nx));
      const clampedY = Math.max(minFloorY, Math.min(0.87, ny));
      sim.catTargetX = clampedX;
      sim.catTargetY = clampedY;
      sim.catBounce = 0.65;
      if (!jessicaInBg) {
        const sideOffset = clampedX > 0.5 ? -0.19 : 0.19;
        sim.ownerTargetX = Math.max(0.16, Math.min(0.84, clampedX + sideOffset));
        sim.ownerTargetY = Math.max(0.68, Math.min(0.86, clampedY + 0.01));
      }
      sim.ripples.push({
        x: clampedX,
        y: clampedY,
        r: 6,
        maxR: 48,
        alpha: 0.85,
        color: p.activeScene === 'swim' ? '#bae6fd' : '#fde68a',
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      const p = propsRef.current;
      const sim = simRef.current;
      const { nx, ny } = getNormPointer(e);

      // Subtle cinematic 2.5D parallax tilt following pointer
      sim.targetParallaxX = (0.5 - nx) * 18;
      sim.targetParallaxY = (0.5 - ny) * 10;

      if (sim.dragSlot && p.arrangeMode) {
        sim.dragX = Math.max(0.1, Math.min(0.9, nx));
        sim.dragY =
          sim.dragSlot === 'lights'
            ? Math.max(0.14, Math.min(0.42, ny))
            : Math.max(0.54, Math.min(0.88, ny));
        return;
      }

      if (p.activeScene === 'den' && p.featherWandMode) {
        sim.wandActive = true;
        sim.wandX = nx;
        sim.wandY = ny;
        sim.catTargetX = Math.max(0.16, Math.min(0.84, nx));
        sim.catTargetY = Math.max(0.66, Math.min(0.86, ny + 0.14));

        const now = performance.now() / 1000;
        if (
          Math.hypot(sim.wandTipX - sim.catX, sim.wandTipY - (sim.catY - 0.1)) < 0.11 &&
          now - sim.lastWandRewardAt > 1.35
        ) {
          sim.lastWandRewardAt = now;
          sim.catBounce = 1.0;
          spawnBurst(sim.wandTipX, sim.wandTipY, 'sparkle', '#f472b6', 10);
          p.onCatchReward?.('wand');
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const p = propsRef.current;
      const sim = simRef.current;
      if (sim.dragSlot) {
        p.onMoveDecor?.(sim.dragSlot, {
          x: Number(sim.dragX.toFixed(3)),
          y: Number(sim.dragY.toFixed(3)),
        });
        sim.dragSlot = null;
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore if not captured
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    const drawFrame = (ts: number) => {
      rafId = requestAnimationFrame(drawFrame);
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const t = ts / 1000;

      const p = propsRef.current;
      const sim = simRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Smooth 2.5D parallax easing
      sim.parallaxX += (sim.targetParallaxX - sim.parallaxX) * Math.min(1, dt * 4.5);
      sim.parallaxY += (sim.targetParallaxY - sim.parallaxY) * Math.min(1, dt * 4.5);

      // 1. FULL-BLEED PIXAR 3D BACKGROUND
      const bgImg = getRawImage(p.themeImage);
      if (bgImg) {
        drawCoverBackground(ctx, bgImg, w, h, sim.parallaxX, sim.parallaxY);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#3a2a24');
        grad.addColorStop(1, '#1f1612');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // Soft warm sunbeam glow overlay for cozy Pixar depth
      const sunGrad = ctx.createRadialGradient(w * 0.5, h * 0.16, 10, w * 0.5, h * 0.25, w * 0.65);
      sunGrad.addColorStop(0, 'rgba(255, 246, 214, 0.14)');
      sunGrad.addColorStop(1, 'rgba(255, 246, 214, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, w, h);

      // Update Cat locomotion & bounce
      if (sim.mouse.active && t < sim.mouse.until) {
        sim.mouse.x += sim.mouse.vx * dt;
        if (sim.mouse.x < 0.14 || sim.mouse.x > 0.86) {
          sim.mouse.vx *= -1;
          sim.mouse.dir *= -1;
        }
        sim.catTargetX = sim.mouse.x - sim.mouse.dir * 0.09;
        sim.catTargetY = sim.mouse.y;
      } else if (sim.mouse.active) {
        sim.mouse.active = false;
      }

      const cdx = sim.catTargetX - sim.catX;
      const cdy = sim.catTargetY - sim.catY;
      const cDist = Math.hypot(cdx, cdy);
      const isCatWalking = cDist > 0.008 && sim.catAction !== 'dive';
      if (isCatWalking) {
        const step = Math.min(cDist, dt * 0.34);
        sim.catX += (cdx / cDist) * step;
        sim.catY += (cdy / cDist) * step;
        if (Math.abs(cdx) > 0.004) sim.catFacing = cdx >= 0 ? 1 : -1;
      }
      sim.catBounce = Math.max(0, sim.catBounce - dt * 1.9);
      sim.ownerBounce = Math.max(0, sim.ownerBounce - dt * 1.9);

      // Update Official FINA Dive Arc + Tight Vertical RIP Entry + 3-Judge Scorecard!
      let diveArcLift = 0;
      let diveRot = 0;
      let diveTuckScale = 1;
      if (sim.catAction === 'dive') {
        const prev = sim.diveProgress;
        const spec = sim.diveSpec;
        sim.diveProgress = Math.min(1, sim.diveProgress + dt * 0.68);
        const u = sim.diveProgress;
        // Parabolic springboard peak + crisp open-out before vertical rip entry
        diveArcLift = Math.sin(u * Math.PI) * h * spec.peak;
        if (u < 0.78) {
          const spinU = u / 0.78;
          diveRot = spinU * spec.spins * Math.PI * 2;
          diveTuckScale = spec.form === 'Tuck' ? 0.84 : 0.9;
        } else {
          // Open out straight vertical for clean head-first RIP entry!
          const openU = (u - 0.78) / 0.22;
          const endAngle = spec.spins * Math.PI * 2;
          const targetVertical = Math.round(endAngle / Math.PI) * Math.PI;
          diveRot = endAngle + (targetVertical - endAngle) * openU;
          diveTuckScale = 0.86 + 0.14 * openU;
        }

        // Draw subtle sparkling FINA trajectory trail
        if (u > 0.05 && u < 0.92 && Math.random() < 0.45) {
          sim.particles.push({
            x: sim.catX,
            y: sim.catY - diveArcLift / h - 0.09,
            vx: (Math.random() - 0.5) * 0.02,
            vy: 0.01,
            size: 8,
            color: '#fde047',
            alpha: 0.85,
            life: 0,
            maxLife: 0.55,
            kind: 'sparkle',
            rot: 0,
            vrot: 3,
          });
        }

        if (prev < 0.92 && u >= 0.92) {
          // Tight vertical RIP ENTRY sparkle & bubble plume!
          for (let i = 0; i < 18; i++) {
            sim.particles.push({
              x: sim.catX + (Math.random() - 0.5) * 0.035,
              y: sim.catY - 0.01,
              vx: (Math.random() - 0.5) * 0.07,
              vy: -0.22 - Math.random() * 0.22,
              size: 6 + Math.random() * 5,
              color: i % 3 === 0 ? '#ffffff' : '#7dd3fc',
              alpha: 1,
              life: 0,
              maxLife: 0.9 + Math.random() * 0.35,
              kind: 'drop',
              rot: 0,
              vrot: 0,
            });
          }
          sim.ripples.push({
            x: sim.catX,
            y: sim.catY + 0.01,
            r: 8,
            maxR: 88,
            alpha: 0.95,
            color: '#e0f2fe',
          });
          // Flash Official 3-Judge FINA Scorecard!
          const pool = [8.5, 9.0, 9.0, 9.5];
          const j1 = pool[Math.floor(Math.random() * pool.length)];
          const j2 = pool[Math.floor(Math.random() * pool.length)];
          const j3 = pool[Math.floor(Math.random() * pool.length)];
          const total = Number(((j1 + j2 + j3) * spec.dd).toFixed(2));
          sim.diveScorecard = {
            spec,
            judges: [j1, j2, j3],
            total,
            until: t + 5.8,
          };
        }
        if (u >= 1) {
          sim.catAction = 'idle';
        }
      } else if (sim.catAction !== 'idle' && t > sim.catActionUntil) {
        sim.catAction = 'idle';
      }

      // PDST Swim Team smooth competitive lap sprint across the racing lane!
      if (p.activeScene === 'swim' && t < sim.swimLapUntil) {
        const lapWave = Math.sin(t * 2.2);
        sim.catTargetX = 0.74 + lapWave * 0.13;
        sim.catTargetY = 0.78 + Math.cos(t * 1.8) * 0.03;
        if (Math.random() < 0.4) {
          sim.particles.push({
            x: sim.catX - (lapWave >= 0 ? 0.05 : -0.05),
            y: sim.catY - 0.02,
            vx: (Math.random() - 0.5) * 0.06,
            vy: -0.05 - Math.random() * 0.05,
            size: 5 + Math.random() * 4,
            color: '#e0f2fe',
            alpha: 0.9,
            life: 0,
            maxLife: 0.65,
            kind: 'drop',
            rot: 0,
            vrot: 0,
          });
        }
      }

      // Update Jessica gentle walking in Den / Hospital / Shop / Park / Spa
      const odx = sim.ownerTargetX - sim.ownerX;
      const ody = sim.ownerTargetY - sim.ownerY;
      const oDist = Math.hypot(odx, ody);
      if (oDist > 0.008) {
        const step = Math.min(oDist, dt * 0.28);
        sim.ownerX += (odx / oDist) * step;
        sim.ownerY += (ody / oDist) * step;
      }

      // 2. DEN RUG + HANGING LIGHTS (Den only)
      if (p.activeScene === 'den') {
        const rugId = p.placedDecor.rug;
        if (rugId) {
          const rPos =
            sim.dragSlot === 'rug'
              ? { x: sim.dragX, y: sim.dragY }
              : p.decorPositions.rug || DEFAULT_DECOR_POSITIONS.rug;
          const rx = Math.min(w * 0.16, 155);
          const ry = rx * 0.36;
          drawWovenRug(
            ctx,
            rugId,
            rPos.x * w + sim.parallaxX * 0.35,
            rPos.y * h + sim.parallaxY * 0.35,
            rx,
            ry
          );
        }

        const lightsId = p.placedDecor.lights;
        if (lightsId && DEN_ITEM_IMAGES[lightsId]) {
          const lPos =
            sim.dragSlot === 'lights'
              ? { x: sim.dragX, y: sim.dragY }
              : p.decorPositions.lights || DEFAULT_DECOR_POSITIONS.lights;
          const spr = getCutoutSprite(DEN_ITEM_IMAGES[lightsId], 360);
          if (spr) {
            const lh = h * DECOR_SIZE_RATIO.lights;
            const lw = (spr.w / spr.h) * lh;
            const lx = lPos.x * w + sim.parallaxX * 0.5;
            const ly = lPos.y * h + sim.parallaxY * 0.4 + Math.sin(t * 2.1) * 3;
            // Warm lantern halo
            const halo = ctx.createRadialGradient(lx, ly, 4, lx, ly, lw * 0.65);
            halo.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
            halo.addColorStop(1, 'rgba(254, 240, 138, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(lx, ly, lw * 0.65, 0, Math.PI * 2);
            ctx.fill();
            ctx.drawImage(spr.canvas, lx - lw / 2, ly - lh / 2, lw, lh);
          }
        }
      }

      // 3. TAP & WATER RIPPLES
      for (let i = sim.ripples.length - 1; i >= 0; i--) {
        const rp = sim.ripples[i];
        rp.r += dt * 115;
        rp.alpha -= dt * 1.15;
        if (rp.alpha <= 0 || rp.r >= rp.maxR) {
          sim.ripples.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = Math.max(0, rp.alpha);
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(rp.x * w, rp.y * h, rp.r, rp.r * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 4. DEPTH-SORTED FOREGROUND ACTORS & DEN FURNITURE
      type Renderable = { y: number; draw: () => void };
      const drawList: Renderable[] = [];

      // 4a. Standing Den Furniture (tower, bed, plant, toy)
      if (p.activeScene === 'den') {
        const standSlots: CatHouseSlot[] = ['tower', 'bed', 'plant', 'toy'];
        for (const slot of standSlots) {
          const itemId = p.placedDecor[slot];
          if (!itemId || !DEN_ITEM_IMAGES[itemId]) continue;
          const pos =
            sim.dragSlot === slot
              ? { x: sim.dragX, y: sim.dragY }
              : p.decorPositions[slot] || DEFAULT_DECOR_POSITIONS[slot];
          drawList.push({
            y: pos.y,
            draw: () => {
              const spr = getCutoutSprite(DEN_ITEM_IMAGES[itemId], 380);
              if (!spr) return;
              const dh = h * DECOR_SIZE_RATIO[slot];
              const dw = (spr.w / spr.h) * dh;
              const cx = pos.x * w + sim.parallaxX * 0.25;
              const by = pos.y * h + sim.parallaxY * 0.25;
              // Soft ground shadow
              ctx.fillStyle = 'rgba(24, 14, 9, 0.26)';
              ctx.beginPath();
              ctx.ellipse(cx, by - 4, dw * 0.42, Math.max(7, dw * 0.11), 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.drawImage(spr.canvas, cx - dw / 2, by - dh, dw, dh);
            },
          });
        }
      }

      // 4b. Pixar-3D Jessica (drawn in Den, Hospital, Shop, Park, Spa — swim/dive/walk already star Jessica inside the Pixar 3D scene!)
      const jessicaAlreadyInScene =
        p.activeScene === 'swim' || p.activeScene === 'dive' || p.activeScene === 'walk';
      if (!jessicaAlreadyInScene) {
        drawList.push({
          y: sim.ownerY,
          draw: () => {
            const isPlayingPose = t < sim.ownerPlayUntil;
            const customUrl = customOwnerUrlRef.current;
            const spriteSrc = customUrl
              ? customUrl
              : isPlayingPose
                ? REAL_JESSICA_PLAY_IMG
                : REAL_JESSICA_STAND_IMG;
            const spr = customUrl
              ? (() => {
                  const im = getRawImage(customUrl);
                  if (!im) return null;
                  const c = document.createElement('canvas');
                  c.width = im.naturalWidth;
                  c.height = im.naturalHeight;
                  const cc = c.getContext('2d');
                  cc?.drawImage(im, 0, 0);
                  return { canvas: c, w: c.width, h: c.height };
                })()
              : getCutoutSprite(spriteSrc, 480);
            if (!spr) return;

            const baseH = h * (isPlayingPose && !customUrl ? 0.38 : 0.46);
            const breathe = 1 + Math.sin(t * 2.2) * 0.012;
            const hop = sim.ownerBounce > 0 ? Math.sin(sim.ownerBounce * Math.PI) * 18 : 0;
            const dh = baseH * breathe;
            const dw = (spr.w / spr.h) * dh;
            const cx = sim.ownerX * w - sim.parallaxX * 0.25;
            const by = sim.ownerY * h - sim.parallaxY * 0.2;

            // Ground shadow
            ctx.fillStyle = 'rgba(24, 14, 9, 0.28)';
            ctx.beginPath();
            ctx.ellipse(cx, by - 4, dw * 0.34, 11, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.save();
            ctx.translate(cx, by - hop);
            const walkTilt = oDist > 0.01 ? Math.sin(t * 11) * 0.04 : Math.sin(t * 1.6) * 0.012;
            ctx.rotate(walkTilt);
            ctx.drawImage(spr.canvas, -dw / 2, -dh, dw, dh);
            ctx.restore();
          },
        });
      }

      // 4c. Main Active Warrior Cat (Realistic 3D-Fur Pixar Cat & Baby Kitten!)
      drawList.push({
        y: sim.catY,
        draw: () => {
          const isEatingPose = sim.catAction === 'eat';
          const isSleepingPose = sim.catAction === 'nap';
          const isPlayPose =
            sim.catAction === 'play' ||
            sim.catAction === 'dance' ||
            sim.catAction === 'dive';

          const catSrc = isEatingPose
            ? PIXAR_CAT_EAT_IMG
            : isSleepingPose
              ? PIXAR_CAT_SLEEP_IMG
              : isPlayPose
                ? PIXAR_CAT_PLAY_IMG
                : p.isBabyKitten
                  ? BABY_KITTEN_IMG
                  : sim.catBounce > 0.05
                    ? PIXAR_CAT_HERO_IMG
                    : PIXAR_CAT_IDLE_IMG;

          const spr = getCutoutSprite(catSrc, 460);
          if (!spr) return;

          const growthMult = p.isBabyKitten ? 0.78 : Math.max(0.8, Math.min(1.12, p.catGrowthScale));
          const poseScale = isSleepingPose ? 0.76 : isEatingPose ? 0.92 : isPlayPose ? 1.04 : 1;
          const baseH = h * 0.29 * growthMult * poseScale;
          const isSwimming = p.activeScene === 'swim' || (p.activeScene === 'dive' && sim.catAction !== 'dive');
          const walkHop = isCatWalking ? Math.abs(Math.sin(t * 12)) * 10 : 0;
          const danceHop = sim.catAction === 'dance' ? Math.abs(Math.sin(t * 9)) * 22 : 0;
          const playHop = sim.catBounce > 0 ? Math.sin(sim.catBounce * Math.PI) * 24 : 0;
          const swimBob = isSwimming ? Math.sin(t * 3.1) * 6 : 0;
          const totalLift = walkHop + danceHop + playHop + diveArcLift - swimBob;

          const squashY = isSleepingPose
            ? 0.96 + Math.sin(t * 1.8) * 0.025
            : 1 + Math.sin(t * 3.2) * 0.02 + (playHop > 8 ? 0.05 : 0);
          const squashX = 2 - squashY;

          const dh = baseH * squashY;
          const dw = (spr.w / spr.h) * baseH * squashX;
          const cx = sim.catX * w - sim.parallaxX * 0.35;
          const by = sim.catY * h - sim.parallaxY * 0.25;

          // Contact shadow OR crisp competitive aquatic water ripples (no kiddie float ring!)
          if (isSwimming) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.ellipse(
              cx,
              by - 10,
              dw * (0.56 + Math.sin(t * 2.8) * 0.07),
              14,
              0,
              0,
              Math.PI * 2
            );
            ctx.stroke();
            ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(
              cx,
              by - 10,
              dw * (0.76 + Math.cos(t * 2.4) * 0.06),
              20,
              0,
              0,
              Math.PI * 2
            );
            ctx.stroke();
          } else {
            const shadowScale = Math.max(0.45, 1 - totalLift / 220);
            ctx.fillStyle = 'rgba(24, 14, 9, 0.26)';
            ctx.beginPath();
            ctx.ellipse(cx, by - 4, dw * 0.36 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.save();
          ctx.translate(cx, by - totalLift);
          if (diveRot !== 0) {
            ctx.translate(0, -dh * 0.5);
            ctx.rotate(diveRot);
            ctx.scale(diveTuckScale, diveTuckScale);
            ctx.translate(0, dh * 0.5);
          } else if (sim.catAction === 'dance') {
            ctx.rotate(Math.sin(t * 9) * 0.1);
          } else if (isCatWalking) {
            ctx.rotate(Math.sin(t * 12) * 0.05);
          } else if (isEatingPose) {
            ctx.rotate(Math.sin(t * 8) * 0.03);
          }

          // Flip cleanly when walking/playing left vs right
          if ((isCatWalking || isPlayPose) && sim.catFacing < 0 && diveRot === 0) {
            ctx.scale(-1, 1);
          }

          ctx.drawImage(spr.canvas, -dw / 2, -dh, dw, dh);

          // Only attach upright head/neck accessories on upright sitting poses
          if (!isEatingPose && !isSleepingPose && !isPlayPose) {
            drawCatAccessories(ctx, p.equipped, 0, -dh, dw, dh);
          }
          ctx.restore();

          // Subtle turquoise water shimmer across lower paws when in PDST pool or Alpha diving well
          if (isSwimming) {
            ctx.save();
            const wg = ctx.createLinearGradient(cx - dw * 0.6, by - 26, cx + dw * 0.6, by + 4);
            wg.addColorStop(0, 'rgba(56, 189, 248, 0.0)');
            wg.addColorStop(0.5, 'rgba(56, 189, 248, 0.34)');
            wg.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
            ctx.fillStyle = wg;
            ctx.beginPath();
            ctx.ellipse(cx, by - 8, dw * 0.52, 13, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Sleeping Zzz
          if (sim.catAction === 'nap' && Math.floor(t * 2) !== Math.floor((t - dt) * 2)) {
            sim.particles.push({
              x: sim.catX + 0.04,
              y: sim.catY - 0.18,
              vx: 0.02,
              vy: -0.06,
              size: 16,
              color: '#e0e7ff',
              alpha: 1,
              life: 0,
              maxLife: 1.8,
              kind: 'zzz',
              rot: 0,
              vrot: 0,
            });
          }

          // Gentle Care Event indicator beside cat
          if (p.activeEventKind) {
            const ex = cx + dw * 0.56;
            const ey = by - dh * 0.65 + Math.sin(t * 4) * 6;
            ctx.save();
            ctx.fillStyle = 'rgba(255, 249, 242, 0.94)';
            ctx.strokeStyle =
              p.activeEventKind === 'gift' || p.activeEventKind === 'butterfly'
                ? '#facc15'
                : '#f43f5e';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(ex, ey, 20, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.font = '20px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const icon =
              p.activeEventKind === 'cold'
                ? '🤧'
                : p.activeEventKind === 'thorn'
                  ? '🩹'
                  : p.activeEventKind === 'tummy'
                    ? '🌿'
                    : p.activeEventKind === 'muddy'
                      ? '🛁'
                      : p.activeEventKind === 'butterfly'
                        ? '🦋'
                        : '🎁';
            ctx.fillText(icon, ex, ey + 1);
            ctx.restore();
          }
        },
      });

      // 4d. Companion Kit
      if (p.activeKit && p.activeScene !== 'dive') {
        const kx = Math.min(0.9, sim.catX + 0.14);
        const ky = Math.min(0.88, sim.catY + 0.03);
        drawList.push({
          y: ky,
          draw: () => {
            const spr = getCutoutSprite(BABY_KITTEN_IMG, 260);
            if (!spr) return;
            const dh = h * 0.145;
            const dw = (spr.w / spr.h) * dh;
            const cx = kx * w - sim.parallaxX * 0.35;
            const by = ky * h - sim.parallaxY * 0.25;
            const hop = Math.abs(Math.sin(t * 4.2 + 1)) * 5;
            ctx.fillStyle = 'rgba(24, 14, 9, 0.22)';
            ctx.beginPath();
            ctx.ellipse(cx, by - 2, dw * 0.35, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.drawImage(spr.canvas, cx - dw / 2, by - dh - hop, dw, dh);
          },
        });
      }

      // 4e. Visiting Guest Clanmates (Den only — realistic 3D Pixar sprites!)
      if (p.activeScene === 'den') {
        const guestSpots = [
          { x: 0.17, y: 0.8 },
          { x: 0.83, y: 0.8 },
        ];
        p.guestCats.slice(0, 2).forEach((_gCat, idx) => {
          const gs = guestSpots[idx];
          drawList.push({
            y: gs.y,
            draw: () => {
              const gSrc = idx === 0 ? PIXAR_CAT_HERO_IMG : PIXAR_CAT_IDLE_IMG;
              const spr = getCutoutSprite(gSrc, 320);
              if (!spr) return;
              const dh = h * 0.22;
              const dw = (spr.w / spr.h) * dh;
              const cx = gs.x * w - sim.parallaxX * 0.3;
              const by = gs.y * h - sim.parallaxY * 0.2;
              const bounce =
                sim.catAction === 'dance' ? Math.abs(Math.sin(t * 8 + idx)) * 18 : Math.sin(t * 2.5 + idx) * 2;
              ctx.fillStyle = 'rgba(24, 14, 9, 0.22)';
              ctx.beginPath();
              ctx.ellipse(cx, by - 3, dw * 0.34, 8, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.save();
              ctx.translate(cx, by - Math.max(0, bounce));
              if (idx === 1) ctx.scale(-1, 1);
              ctx.drawImage(spr.canvas, -dw / 2, -dh, dw, dh);
              ctx.restore();
            },
          });
        });
      }

      drawList.sort((a, b) => a.y - b.y);
      drawList.forEach((item) => item.draw());

      // 5. INTERACTIVE TOYS (Yarn Ball, Wind-Up Mouse, Pool Beach Ball, Feather Wand)
      if (sim.yarn.active && t < sim.yarn.until) {
        sim.yarn.vy += 0.72 * dt;
        sim.yarn.x += sim.yarn.vx * dt;
        sim.yarn.y += sim.yarn.vy * dt;
        sim.yarn.rot += sim.yarn.vx * 14 * dt;
        if (sim.yarn.y > 0.84) {
          sim.yarn.y = 0.84;
          sim.yarn.vy = -Math.abs(sim.yarn.vy) * 0.68;
          sim.yarn.vx *= 0.94;
        }
        if (sim.yarn.x < 0.12 || sim.yarn.x > 0.88) sim.yarn.vx *= -0.88;
        ctx.save();
        ctx.translate(sim.yarn.x * w, sim.yarn.y * h);
        ctx.rotate(sim.yarn.rot);
        ctx.fillStyle = '#ec4899';
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fbcfe8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(-4, -3, 12, -0.4, 2.2);
        ctx.moveTo(-12, 6);
        ctx.quadraticCurveTo(0, -6, 12, 4);
        ctx.stroke();
        ctx.restore();
      } else {
        sim.yarn.active = false;
      }

      if (sim.mouse.active) {
        const mx = sim.mouse.x * w;
        const my = sim.mouse.y * h;
        ctx.save();
        ctx.translate(mx, my);
        ctx.scale(sim.mouse.dir, 1);
        ctx.fillStyle = 'rgba(24,14,9,0.22)';
        ctx.beginPath();
        ctx.ellipse(0, 8, 18, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#9ca3af';
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f9a8d4';
        ctx.beginPath();
        ctx.arc(10, -8, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1f2937';
        ctx.beginPath();
        ctx.arc(13, -2, 2.2, 0, Math.PI * 2);
        ctx.fill();
        // Spinning brass wind-up key
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-4, -10);
        ctx.lineTo(-4, -19);
        ctx.ellipse(-4, -21, 7 * Math.abs(Math.cos(t * 14)), 4, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // ALPHA DIVING LIVE FINA 3-JUDGE SCORECARD HUD
      if (p.activeScene === 'dive' && sim.diveScorecard && t < sim.diveScorecard.until) {
        const sc = sim.diveScorecard;
        const cardW = Math.min(315, w - 32);
        const cardH = 88;
        const cardX = w - cardW - 20;
        const cardY = 82;
        ctx.save();
        ctx.fillStyle = 'rgba(15, 29, 48, 0.92)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cardX, cardY, cardW, cardH, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#7dd3fc';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('ALPHA DIVING · OFFICIAL FINA SCOREBOARD', cardX + 14, cardY + 20);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText(`${sc.spec.code} · ${sc.spec.name}`, cardX + 14, cardY + 41);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '600 12px sans-serif';
        ctx.fillText(
          `DD ${sc.spec.dd.toFixed(1)}  ·  Judges: ${sc.judges.map((j) => j.toFixed(1)).join('  ')}`,
          cardX + 14,
          cardY + 62
        );

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`${sc.total.toFixed(2)} pts`, cardX + cardW - 14, cardY + 75);
        ctx.restore();
      }

      // PDST SWIM TEAM LIVE DIGITAL PACE CLOCK / SPLIT CARD
      if (p.activeScene === 'swim' && sim.pdstSplitCard && t < sim.pdstSplitCard.until) {
        const sp = sim.pdstSplitCard;
        const cardW = Math.min(280, w - 32);
        const cardH = 74;
        const cardX = w - cardW - 20;
        const cardY = 82;
        ctx.save();
        ctx.fillStyle = 'rgba(14, 24, 52, 0.92)';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cardX, cardY, cardW, cardH, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fca5a5';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`PDST SWIM TEAM · ${sp.stroke} SPLIT`, cardX + 14, cardY + 21);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText(sp.label, cardX + 14, cardY + 43);

        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(sp.split, cardX + cardW - 14, cardY + 56);
        ctx.restore();
      }

      // Feather Wand cursor
      if (p.activeScene === 'den' && p.featherWandMode) {
        sim.wandTipX += (sim.wandX - sim.wandTipX) * Math.min(1, dt * 11);
        sim.wandTipY += (sim.wandY + 0.09 - sim.wandTipY) * Math.min(1, dt * 11);
        const hx = sim.wandX * w;
        const hy = sim.wandY * h;
        const tx = sim.wandTipX * w;
        const ty = sim.wandTipY * h;
        ctx.save();
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(hx + 75, hy + 80);
        ctx.lineTo(hx, hy);
        ctx.stroke();
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.quadraticCurveTo((hx + tx) / 2, (hy + ty) / 2 + 18, tx, ty);
        ctx.stroke();
        // Colorful feathers
        ['#ec4899', '#facc15', '#38bdf8'].forEach((col, i) => {
          ctx.save();
          ctx.translate(tx, ty);
          ctx.rotate(-0.4 + i * 0.4 + Math.sin(t * 10 + i) * 0.2);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(0, 14, 6, 15, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
        ctx.restore();
      }

      // 6. POPPABLE RAINBOW BUBBLES
      for (let i = sim.bubbles.length - 1; i >= 0; i--) {
        const b = sim.bubbles[i];
        b.wobble += dt * 3;
        b.x += (b.vx + Math.sin(b.wobble) * 0.015) * dt;
        b.y += b.vy * dt;
        if (b.y < -0.06) {
          if (p.activeScene === 'swim' || p.activeScene === 'spa') {
            b.y = 0.92;
            b.x = 0.16 + Math.random() * 0.68;
          } else {
            sim.bubbles.splice(i, 1);
            continue;
          }
        }
        const bx = b.x * w;
        const by = b.y * h;
        ctx.save();
        const bg = ctx.createRadialGradient(bx - b.r * 0.3, by - b.r * 0.3, 2, bx, by, b.r);
        bg.addColorStop(0, 'rgba(255,255,255,0.85)');
        bg.addColorStop(0.55, `hsla(${b.hue}, 85%, 78%, 0.24)`);
        bg.addColorStop(1, `hsla(${(b.hue + 60) % 360}, 90%, 72%, 0.58)`);
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      // 7. AMBIENT STARCLAN FIREFLIES (Den / Park) OR SAKURA PETALS (Walk / Blossom)
      if (p.activeScene === 'den' || p.activeScene === 'park') {
        for (const ff of sim.fireflies) {
          ff.phase += dt * ff.speed;
          const fx = (ff.x + Math.sin(ff.phase) * 0.03) * w;
          const fy = (ff.y + Math.cos(ff.phase * 1.3) * 0.025) * h;
          const glow = 0.45 + 0.55 * Math.sin(ff.phase * 2.4);
          const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, ff.r * 3.2);
          fg.addColorStop(0, `rgba(254, 249, 195, ${glow})`);
          fg.addColorStop(1, 'rgba(254, 249, 195, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(fx, fy, ff.r * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (
        (p.activeScene === 'walk' || p.activeScene === 'park' || p.themeId === 'blossom_den') &&
        Math.random() < 0.14
      ) {
        sim.particles.push({
          x: Math.random(),
          y: -0.02,
          vx: 0.03 + Math.random() * 0.03,
          vy: 0.06 + Math.random() * 0.04,
          size: 7 + Math.random() * 5,
          color: Math.random() > 0.4 ? '#fbcfe8' : '#f9a8d4',
          alpha: 0.9,
          life: 0,
          maxLife: 5.5,
          kind: 'petal',
          rot: Math.random() * 6,
          vrot: (Math.random() - 0.5) * 3,
        });
      }

      // 8. ARRANGE MODE HANDLES
      if (p.activeScene === 'den' && p.arrangeMode) {
        const allSlots: CatHouseSlot[] = ['tower', 'bed', 'plant', 'rug', 'lights', 'toy'];
        for (const slot of allSlots) {
          if (!p.placedDecor[slot]) continue;
          const pos =
            sim.dragSlot === slot
              ? { x: sim.dragX, y: sim.dragY }
              : p.decorPositions[slot] || DEFAULT_DECOR_POSITIONS[slot];
          const hx = pos.x * w;
          const hy = pos.y * h - (slot === 'rug' || slot === 'lights' ? 0 : 48);
          ctx.save();
          ctx.strokeStyle = sim.dragSlot === slot ? '#facc15' : '#ffffff';
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.arc(hx, hy, 26 + Math.sin(t * 5) * 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(41, 33, 48, 0.85)';
          ctx.beginPath();
          ctx.arc(hx, hy, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✥', hx, hy + 1);
          ctx.restore();
        }
      }

      // 9. PARTICLES (Hearts, Sparkles, Water Drops, Zzz, Petals)
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const pt = sim.particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          sim.particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === 'drop' || pt.kind === 'crumb') pt.vy += 0.45 * dt;
        pt.rot += pt.vrot * dt;
        const fade = Math.max(0, 1 - pt.life / pt.maxLife);

        ctx.save();
        ctx.globalAlpha = pt.alpha * fade;
        ctx.translate(pt.x * w, pt.y * h);
        ctx.rotate(pt.rot);
        if (pt.kind === 'heart') {
          ctx.fillStyle = pt.color;
          const s = pt.size * 0.55;
          ctx.beginPath();
          ctx.moveTo(0, s);
          ctx.bezierCurveTo(-s * 1.4, 0, -s * 1.1, -s * 1.2, 0, -s * 0.35);
          ctx.bezierCurveTo(s * 1.1, -s * 1.2, s * 1.4, 0, 0, s);
          ctx.fill();
        } else if (pt.kind === 'sparkle') {
          ctx.fillStyle = pt.color;
          const s = pt.size * 0.6;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s * 0.3, -s * 0.3);
          ctx.lineTo(s, 0);
          ctx.lineTo(s * 0.3, s * 0.3);
          ctx.lineTo(0, s);
          ctx.lineTo(-s * 0.3, s * 0.3);
          ctx.lineTo(-s, 0);
          ctx.lineTo(-s * 0.3, -s * 0.3);
          ctx.closePath();
          ctx.fill();
        } else if (pt.kind === 'zzz') {
          ctx.fillStyle = pt.color;
          ctx.font = `bold ${Math.round(pt.size)}px sans-serif`;
          ctx.fillText('Z', 0, 0);
        } else if (pt.kind === 'petal') {
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size * 0.65, pt.size * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(0, 0, pt.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.restore();
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      onCanvasReady?.(null);
    };
  }, [onCanvasReady]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Interactive Pixar Clan Den and Outings stage"
      className={`h-full w-full touch-none select-none ${
        arrangeMode ? 'cursor-grab active:cursor-grabbing' : featherWandMode ? 'cursor-none' : 'cursor-pointer'
      }`}
    />
  );
}
