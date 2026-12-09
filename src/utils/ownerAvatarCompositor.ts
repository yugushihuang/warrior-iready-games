import girlBlackFlareImg from '../assets/images/owner_girl_black_flare_1796661189154.jpg';
import girlBraidsSakuraImg from '../assets/images/owner_girl_braids_sakura_1796661193684.jpg';
import girlCardiganPlaidImg from '../assets/images/owner_girl_cardigan_plaid_1796661191647.jpg';
import girlHoodieOverallsImg from '../assets/images/owner_girl_hoodie_overalls_1796661193432.jpg';
import girlStripeBlackFlareImg from '../assets/images/owner_girl_stripe_blackflare_1796661190144.jpg';
import girlWhiteFlareImg from '../assets/images/owner_girl_white_flare_1796661187635.jpg';
import jessicaAiPortraitImg from '../assets/images/jessica_ai_portrait_1796759613795.jpg';
import jessicaSalonBustImg from '../assets/images/jessica_salon_bust_1796759612454.jpg';
import {
  OwnerAccessoryId,
  OwnerBottomId,
  OwnerHairColorId,
  OwnerHairStyleId,
  OwnerProfile,
  OwnerSkinToneId,
  OwnerTopId,
} from '../data/ownerAvatarData';

export const DEFAULT_JESSICA_REAL_PHOTO = jessicaAiPortraitImg;
export const DEFAULT_JESSICA_SALON_PHOTO = jessicaSalonBustImg;

export type OwnerVisualSpec = Pick<
  OwnerProfile,
  'hairStyle' | 'hairColor' | 'skinTone' | 'topId' | 'bottomId' | 'accessoryId'
>;

export type BaseArtKey =
  | 'white_flare'
  | 'black_flare'
  | 'cardigan_plaid'
  | 'stripe_blackflare'
  | 'hoodie_overalls'
  | 'braids_sakura';

export const OWNER_BASE_ART: Record<BaseArtKey, string> = {
  white_flare: girlWhiteFlareImg,
  black_flare: girlBlackFlareImg,
  cardigan_plaid: girlCardiganPlaidImg,
  stripe_blackflare: girlStripeBlackFlareImg,
  hoodie_overalls: girlHoodieOverallsImg,
  braids_sakura: girlBraidsSakuraImg,
};

/**
 * Per-source vertical alignment shifts (in COMP_H=640 pixels) so every base artwork
 * shares the exact same neck, shoulder, waist, and shoe rig when mixing & matching.
 */
const SOURCE_SHIFT: Record<BaseArtKey, { headDy: number; topDy: number; bottomDy: number }> = {
  white_flare: { headDy: 0, topDy: 0, bottomDy: 0 },
  black_flare: { headDy: 0, topDy: 0, bottomDy: 0 },
  stripe_blackflare: { headDy: -4, topDy: -3, bottomDy: -4 },
  cardigan_plaid: { headDy: 9, topDy: 7, bottomDy: 4 },
  hoodie_overalls: { headDy: -6, topDy: -4, bottomDy: -2 },
  braids_sakura: { headDy: 2, topDy: 3, bottomDy: 4 },
};

/**
 * Picks the closest single native illustration URL for instant zero-flash preview
 * before the pixel-level canvas compositor finishes.
 */
export function getFallbackOwnerArtUrl(spec: OwnerVisualSpec): string {
  if (spec.bottomId === 'denim_overalls') return OWNER_BASE_ART.hoodie_overalls;
  if (spec.topId === 'pink_cardigan' || spec.bottomId === 'plaid_skirt') {
    return OWNER_BASE_ART.cardigan_plaid;
  }
  if (spec.topId === 'daisy_sweater' || spec.bottomId === 'sakura_skirt') {
    return OWNER_BASE_ART.braids_sakura;
  }
  if (spec.topId === 'sailor_stripe') {
    return OWNER_BASE_ART.stripe_blackflare;
  }
  if (spec.topId === 'black_tee') {
    return OWNER_BASE_ART.black_flare;
  }
  if (spec.hairStyle === 'ponytail') return OWNER_BASE_ART.cardigan_plaid;
  if (spec.hairStyle === 'twin_buns') return OWNER_BASE_ART.stripe_blackflare;
  if (spec.hairStyle === 'long_straight' || spec.hairStyle === 'wavy_curls') {
    return OWNER_BASE_ART.hoodie_overalls;
  }
  if (spec.hairStyle === 'twin_braids') return OWNER_BASE_ART.braids_sakura;
  return OWNER_BASE_ART.white_flare;
}

const COMP_W = 480;
const COMP_H = 640;
const NECK_Y = Math.round(COMP_H * 0.284);

const strippedCanvasCache = new Map<BaseArtKey, Promise<HTMLCanvasElement>>();
const composedResultCache = new Map<string, { fullUrl: string; portraitUrl: string }>();

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Pre-warms all 6 base art canvases so trying on items in Jessica's dressing room is instant.
 */
export function preloadOwnerBaseArt(): void {
  (Object.keys(OWNER_BASE_ART) as BaseArtKey[]).forEach((key) => {
    void loadStrippedBaseCanvas(key);
  });
}

/**
 * Removes only the exterior pure-white background via border flood-fill so interior
 * white clothes (Classic White T-Shirt, white socks & sneakers) remain 100% opaque white.
 */
function loadStrippedBaseCanvas(key: BaseArtKey): Promise<HTMLCanvasElement> {
  const existing = strippedCanvasCache.get(key);
  if (existing) return existing;

  const promise = loadImage(OWNER_BASE_ART[key]).then((img) => {
    const canvas = document.createElement('canvas');
    canvas.width = COMP_W;
    canvas.height = COMP_H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return canvas;

    ctx.drawImage(img, 0, 0, COMP_W, COMP_H);
    const imgData = ctx.getImageData(0, 0, COMP_W, COMP_H);
    const data = imgData.data;

    const total = COMP_W * COMP_H;
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const isPureWhiteBg = (pixelIdx: number) => {
      const o = pixelIdx * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      return r > 248 && g > 248 && b > 248 && Math.max(r, g, b) - Math.min(r, g, b) < 8;
    };

    // Never allow exterior background flood-fill to enter Jessica's core torso/belly/face
    // (guarantees pure-white T-shirts can NEVER be eaten hollow even if a pencil outline is faint!)
    const isProtectedCore = (x: number, y: number) => {
      const inTorsoCore =
        x >= COMP_W * 0.39 &&
        x <= COMP_W * 0.61 &&
        y >= COMP_H * 0.29 &&
        y <= COMP_H * 0.565;
      const inHeadCore =
        x >= COMP_W * 0.41 &&
        x <= COMP_W * 0.59 &&
        y >= COMP_H * 0.11 &&
        y <= COMP_H * 0.265;
      return inTorsoCore || inHeadCore;
    };

    const enqueue = (x: number, y: number) => {
      if (isProtectedCore(x, y)) return;
      const idx = y * COMP_W + x;
      if (visited[idx]) return;
      if (!isPureWhiteBg(idx)) return;
      visited[idx] = 1;
      queue[tail++] = idx;
    };

    for (let x = 0; x < COMP_W; x++) {
      enqueue(x, 0);
      enqueue(x, COMP_H - 1);
    }
    for (let y = 0; y < COMP_H; y++) {
      enqueue(0, y);
      enqueue(COMP_W - 1, y);
    }

    while (head < tail) {
      const idx = queue[head++];
      data[idx * 4 + 3] = 0;

      const x = idx % COMP_W;
      const y = (idx - x) / COMP_W;

      if (x > 0) enqueue(x - 1, y);
      if (x < COMP_W - 1) enqueue(x + 1, y);
      if (y > 0) enqueue(x, y - 1);
      if (y < COMP_H - 1) enqueue(x, y + 1);
    }

    // Seal any accidental enclosed interior transparent gap inside her torso/belly silhouette
    const yTorsoTop = Math.round(COMP_H * 0.28);
    const yTorsoBot = Math.round(COMP_H * 0.58);
    const xCoreL = Math.round(COMP_W * 0.38);
    const xCoreR = Math.round(COMP_W * 0.62);
    for (let y = yTorsoTop; y <= yTorsoBot; y++) {
      let leftOpaque = -1;
      let rightOpaque = -1;
      for (let x = xCoreL; x <= xCoreR; x++) {
        if (data[(y * COMP_W + x) * 4 + 3] > 200) {
          leftOpaque = x;
          break;
        }
      }
      for (let x = xCoreR; x >= xCoreL; x--) {
        if (data[(y * COMP_W + x) * 4 + 3] > 200) {
          rightOpaque = x;
          break;
        }
      }
      if (leftOpaque !== -1 && rightOpaque > leftOpaque) {
        for (let x = leftOpaque + 1; x < rightOpaque; x++) {
          const o = (y * COMP_W + x) * 4;
          if (data[o + 3] < 255) {
            data[o + 3] = 255;
          }
        }
      }
    }

    // Gentle 1-pixel anti-alias softening on pixels directly touching exterior background
    for (let y = 1; y < COMP_H - 1; y++) {
      for (let x = 1; x < COMP_W - 1; x++) {
        const idx = y * COMP_W + x;
        const o = idx * 4;
        if (data[o + 3] === 0) continue;
        const touchesBg =
          visited[idx - 1] || visited[idx + 1] || visited[idx - COMP_W] || visited[idx + COMP_W];
        if (touchesBg) {
          const r = data[o];
          const g = data[o + 1];
          const b = data[o + 2];
          const spread = Math.max(r, g, b) - Math.min(r, g, b);
          const luma = (r + g + b) / 3;
          if (luma > 234 && spread < 12) {
            data[o + 3] = Math.round(data[o + 3] * Math.max(0.25, (255 - luma) / 24));
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return canvas;
  });

  strippedCanvasCache.set(key, promise);
  return promise;
}

function getHeadArtKey(hairStyle: OwnerHairStyleId, topId: OwnerTopId): BaseArtKey {
  switch (hairStyle) {
    case 'ponytail':
      return 'cardigan_plaid';
    case 'twin_buns':
      return 'stripe_blackflare';
    case 'long_straight':
    case 'wavy_curls':
      return 'hoodie_overalls';
    case 'twin_braids':
      return 'braids_sakura';
    case 'bob_bangs':
    default:
      return topId === 'black_tee' ? 'black_flare' : 'white_flare';
  }
}

function getTopArtKey(topId: OwnerTopId): BaseArtKey {
  switch (topId) {
    case 'black_tee':
      return 'black_flare';
    case 'pink_cardigan':
    case 'starclan_jacket':
      return 'cardigan_plaid';
    case 'sailor_stripe':
      return 'stripe_blackflare';
    case 'daisy_sweater':
      return 'braids_sakura';
    case 'white_tee':
    case 'mint_blouse':
    case 'star_hoodie':
    default:
      return 'white_flare';
  }
}

function getBottomArtKey(bottomId: OwnerBottomId): BaseArtKey {
  switch (bottomId) {
    case 'black_flare':
      return 'stripe_blackflare';
    case 'plaid_skirt':
      return 'cardigan_plaid';
    case 'sakura_skirt':
      return 'braids_sakura';
    case 'denim_overalls':
      return 'hoodie_overalls';
    case 'denim_flare':
    case 'cream_wide':
    case 'cargo_joggers':
    default:
      return 'white_flare';
  }
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * Builds the Bottom layer clipped strictly to the center waist-hips-legs-shoes silhouette
 * so left/right sleeves and hands from the bottom's source art NEVER bleed through!
 */
function buildBottomLayer(
  bottomCanvas: HTMLCanvasElement,
  bottomKey: BaseArtKey,
  bottomId: OwnerBottomId,
  topId: OwnerTopId
): HTMLCanvasElement {
  const layer = document.createElement('canvas');
  layer.width = COMP_W;
  layer.height = COMP_H;
  const ctx = layer.getContext('2d', { willReadFrequently: true });
  if (!ctx) return layer;

  const dy = SOURCE_SHIFT[bottomKey].bottomDy;
  const isSkirt = bottomId === 'plaid_skirt' || bottomId === 'sakura_skirt';
  const yStart = Math.round(COMP_H * (isSkirt ? 0.495 : 0.515));

  ctx.save();
  ctx.beginPath();
  // Narrow strictly inside the arms at waist/hips, then widen naturally for skirts, flares & shoes
  ctx.moveTo(COMP_W * 0.376, yStart);
  ctx.lineTo(COMP_W * 0.624, yStart);
  ctx.lineTo(COMP_W * 0.632, COMP_H * 0.575);
  ctx.lineTo(COMP_W * (isSkirt ? 0.668 : 0.642), COMP_H * 0.65);
  ctx.lineTo(COMP_W * 0.76, COMP_H * 0.73);
  ctx.lineTo(COMP_W * 0.84, COMP_H);
  ctx.lineTo(COMP_W * 0.16, COMP_H);
  ctx.lineTo(COMP_W * 0.24, COMP_H * 0.73);
  ctx.lineTo(COMP_W * (isSkirt ? 0.332 : 0.358), COMP_H * 0.65);
  ctx.lineTo(COMP_W * 0.368, COMP_H * 0.575);
  ctx.closePath();
  ctx.clip();

  ctx.drawImage(bottomCanvas, 0, dy);
  ctx.restore();

  const imgData = ctx.getImageData(0, 0, COMP_W, COMP_H);
  const data = imgData.data;

  // When pairing plaid_skirt with a non-cardigan top, strip stray pink cardigan edge trim at upper sides
  if (bottomId === 'plaid_skirt' && topId !== 'pink_cardigan' && topId !== 'starclan_jacket') {
    const yTrimMax = Math.round(COMP_H * 0.6);
    for (let y = yStart; y < yTrimMax; y++) {
      for (let x = 0; x < COMP_W; x++) {
        if (x > COMP_W * 0.42 && x < COMP_W * 0.58) continue;
        const o = (y * COMP_W + x) * 4;
        if (data[o + 3] < 20) continue;
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const isSolidPinkKnit = r > 180 && r > g + 16 && b > 135 && Math.abs(g - b) < 28;
        if (isSolidPinkKnit) {
          data[o + 3] = 0;
        }
      }
    }
  }

  // Re-tint blue denim flare cleanly from waistband all the way to hem (zero leftover blue waistband!)
  const bottomTint: [number, number, number] | null =
    bottomId === 'cream_wide'
      ? [235, 222, 199]
      : bottomId === 'cargo_joggers'
        ? [132, 174, 146]
        : null;

  if (bottomTint) {
    const yShoeLine = Math.round(COMP_H * 0.905);
    for (let y = yStart; y < yShoeLine; y++) {
      for (let x = 0; x < COMP_W; x++) {
        const o = (y * COMP_W + x) * 4;
        if (data[o + 3] < 25) continue;
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const isDenimBlue = b > r + 8 && b > 82;
        if (isDenimBlue) {
          const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 145;
          const factor = Math.min(1.16, Math.max(0.45, luma));
          data[o] = clampByte(bottomTint[0] * factor);
          data[o + 1] = clampByte(bottomTint[1] * factor);
          data[o + 2] = clampByte(bottomTint[2] * factor);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return layer;
}

/**
 * Builds the Top layer preserving FULL arms, sleeves, and hands down to y=0.675,
 * while tailoring the center torso hem to each garment's exact waistline so skirts/pants never clash.
 */
function buildTopLayer(
  topCanvas: HTMLCanvasElement,
  topKey: BaseArtKey,
  topId: OwnerTopId,
  bottomId: OwnerBottomId,
  headKey: BaseArtKey
): HTMLCanvasElement {
  const layer = document.createElement('canvas');
  layer.width = COMP_W;
  layer.height = COMP_H;
  const ctx = layer.getContext('2d', { willReadFrequently: true });
  if (!ctx) return layer;

  const dy = SOURCE_SHIFT[topKey].topDy;
  const isCardigan = topId === 'pink_cardigan' || topId === 'starclan_jacket';
  const centerHemY = Math.round(
    COMP_H *
      (topId === 'daisy_sweater'
        ? 0.562
        : isCardigan
          ? 0.592
          : 0.566)
  );
  const armBottomY = Math.round(COMP_H * 0.675);
  const yTopStart = NECK_Y - 10;

  // Clip: full width for arms down to fingertips (0.675), tailored hem across the center torso
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, yTopStart);
  ctx.lineTo(COMP_W, yTopStart);
  ctx.lineTo(COMP_W, armBottomY);
  ctx.lineTo(COMP_W * 0.625, armBottomY);
  ctx.lineTo(COMP_W * 0.625, centerHemY);
  ctx.lineTo(COMP_W * 0.375, centerHemY);
  ctx.lineTo(COMP_W * 0.375, armBottomY);
  ctx.lineTo(0, armBottomY);
  ctx.closePath();
  ctx.clip();

  ctx.drawImage(topCanvas, 0, dy);
  ctx.restore();

  const imgData = ctx.getImageData(0, 0, COMP_W, COMP_H);
  const data = imgData.data;

  // 0. For daisy_sweater (whose original source hem sits slightly high at y~0.525 above a pink skirt),
  // extend the butter-yellow ribbed sweater hem cleanly down to y=0.562 so it meets ALL pants & skirts!
  if (topId === 'daisy_sweater') {
    const ySrcBandTop = Math.round(COMP_H * 0.505);
    const ySrcBandBot = Math.round(COMP_H * 0.524);
    const yExtEnd = centerHemY;
    const xMin = Math.round(COMP_W * 0.376);
    const xMax = Math.round(COMP_W * 0.624);
    const bandH = Math.max(1, ySrcBandBot - ySrcBandTop);
    for (let y = ySrcBandBot; y < yExtEnd; y++) {
      const srcY = ySrcBandTop + ((y - ySrcBandBot) % bandH);
      const shade = 1 - ((y - ySrcBandBot) / Math.max(1, yExtEnd - ySrcBandBot)) * 0.08;
      for (let x = xMin; x <= xMax; x++) {
        const srcO = (srcY * COMP_W + x) * 4;
        const dstO = (y * COMP_W + x) * 4;
        if (data[srcO + 3] > 180) {
          data[dstO] = clampByte(data[srcO] * shade);
          data[dstO + 1] = clampByte(data[srcO + 1] * shade);
          data[dstO + 2] = clampByte(data[srcO + 2] * shade);
          data[dstO + 3] = 255;
        }
      }
    }
  }

  // 1. Soft 6px feather at the center torso hem so shirt lays smoothly over pants/skirt waistband
  const featherH = 6;
  const xCenterMin = Math.round(COMP_W * 0.375);
  const xCenterMax = Math.round(COMP_W * 0.625);
  for (let y = centerHemY - featherH; y < centerHemY; y++) {
    const t = (centerHemY - y) / featherH;
    for (let x = xCenterMin; x < xCenterMax; x++) {
      const o = (y * COMP_W + x) * 4;
      if (data[o + 3] > 0) {
        data[o + 3] = Math.round(data[o + 3] * t);
      }
    }
  }

  // 2. When wearing pink_cardigan / starclan_jacket over pants or another skirt,
  // replace the plaid-skirt wedge inside the open cardigan front with her clean solid cream inner tee
  // down to the waistband (y=0.562), and ONLY clear below 0.562 where the chosen bottom is solid!
  if (isCardigan && bottomId !== 'plaid_skirt') {
    const yVStart = Math.round(COMP_H * 0.478);
    const yWaistMeet = Math.round(COMP_H * 0.562);
    const yVEnd = centerHemY;
    for (let y = yVStart; y < yVEnd; y++) {
      const progress = (y - yVStart) / Math.max(1, yVEnd - yVStart);
      const xL = Math.round(COMP_W * (0.442 - progress * 0.016));
      const xR = Math.round(COMP_W * (0.558 + progress * 0.016));
      for (let x = xL; x <= xR; x++) {
        const o = (y * COMP_W + x) * 4;
        if (data[o + 3] < 20) continue;
        if (y <= yWaistMeet) {
          // Solid soft cream inner cotton tee meeting the jeans/skirt waistband cleanly (NEVER hollow!)
          const sideShade = 1 - Math.abs(x - COMP_W * 0.5) / (COMP_W * 0.42);
          data[o] = clampByte(247 * sideShade);
          data[o + 1] = clampByte(244 * sideShade);
          data[o + 2] = clampByte(238 * sideShade);
          data[o + 3] = 255;
        } else {
          // Below waistband: let the chosen solid pants/skirt show naturally between cardigan lapels
          data[o + 3] = 0;
        }
      }
    }
  }

  // 3. When pairing daisy_sweater (braids_sakura) with a non-braid hairstyle,
  // gently clean away the dark braid ends sitting on her upper yellow sweater shoulders
  if (topKey === 'braids_sakura' && headKey !== 'braids_sakura') {
    const yBraidStart = NECK_Y;
    const yBraidEnd = Math.round(COMP_H * 0.415);
    for (let y = yBraidStart; y < yBraidEnd; y++) {
      for (let x = Math.round(COMP_W * 0.36); x < Math.round(COMP_W * 0.64); x++) {
        // Leave center neck/collar area untouched
        if (x > COMP_W * 0.445 && x < COMP_W * 0.555) continue;
        const o = (y * COMP_W + x) * 4;
        if (data[o + 3] < 25) continue;
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        const isPinkRibbon = r > 185 && b > 140 && r > g + 22;
        if (luma < 142 || isPinkRibbon) {
          data[o] = 244;
          data[o + 1] = 224;
          data[o + 2] = 142;
        }
      }
    }
  }

  // 4. Selective top re-tinting isolated strictly to topLayer (zero bleed into pants/head!)
  const topTint: [number, number, number] | null =
    topId === 'mint_blouse'
      ? [155, 224, 198]
      : topId === 'star_hoodie'
        ? [186, 166, 238]
        : topId === 'starclan_jacket'
          ? [98, 112, 186]
          : null;

  if (topTint) {
    const yTintEnd = isCardigan ? Math.round(COMP_H * 0.61) : Math.round(COMP_H * 0.575);
    for (let y = yTopStart; y < yTintEnd; y++) {
      for (let x = 0; x < COMP_W; x++) {
        const o = (y * COMP_W + x) * 4;
        if (data[o + 3] < 25) continue;
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const isSkin = r > g + 14 && g > b + 8 && r > 145;
        if (isSkin) continue;

        if (topId === 'starclan_jacket') {
          const isPinkKnit = r > g + 10 && r > 125 && b > 105;
          if (isPinkKnit) {
            const luma = (0.3 * r + 0.59 * g + 0.11 * b) / 215;
            data[o] = clampByte(topTint[0] * luma);
            data[o + 1] = clampByte(topTint[1] * luma);
            data[o + 2] = clampByte(topTint[2] * luma);
          }
        } else {
          const spread = Math.max(r, g, b) - Math.min(r, g, b);
          const luma = (r + g + b) / 3;
          if (spread < 26 && luma > 135) {
            const shade = luma / 245;
            data[o] = clampByte(topTint[0] * shade);
            data[o + 1] = clampByte(topTint[1] * shade);
            data[o + 2] = clampByte(topTint[2] * shade);
          }
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return layer;
}

/**
 * Extracts ONLY the blue denim overalls bib, straps, brass hardware, flare legs & cream boots
 * so EVERY chosen top layers cleanly underneath the Denim Overalls!
 */
function buildDenimOverallsOverlay(overallsCanvas: HTMLCanvasElement): HTMLCanvasElement {
  const layer = document.createElement('canvas');
  layer.width = COMP_W;
  layer.height = COMP_H;
  const ctx = layer.getContext('2d', { willReadFrequently: true });
  if (!ctx) return layer;

  const dy = SOURCE_SHIFT.hoodie_overalls.bottomDy;
  ctx.drawImage(overallsCanvas, 0, dy);

  const imgData = ctx.getImageData(0, 0, COMP_W, COMP_H);
  const data = imgData.data;

  const yBibTop = Math.round(COMP_H * 0.295);
  const yWaist = Math.round(COMP_H * 0.545);
  const yHipsEnd = Math.round(COMP_H * 0.65);

  for (let y = 0; y < COMP_H; y++) {
    for (let x = 0; x < COMP_W; x++) {
      const o = (y * COMP_W + x) * 4;
      if (data[o + 3] === 0) continue;

      // Never draw above shoulder straps
      if (y < yBibTop) {
        data[o + 3] = 0;
        continue;
      }

      // Above the waist: keep ONLY denim-blue bib/straps & brass buckles inside the torso width
      if (y < yWaist) {
        const inTorso = x >= COMP_W * 0.378 && x <= COMP_W * 0.622;
        if (!inTorso) {
          data[o + 3] = 0;
          continue;
        }
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const isDenimBlue = b > r + 7 && b > 70;
        const isBrassHardware = r > 125 && g > 95 && b < 115 && r - b > 26;
        const isDarkSeam = r < 95 && g < 105 && b < 125 && b >= r - 6;
        if (!isDenimBlue && !isBrassHardware && !isDarkSeam) {
          data[o + 3] = 0;
        }
        continue;
      }

      // Waist-to-hips band: exclude arms/hands on the left & right sides
      if (y < yHipsEnd) {
        const progress = (y - yWaist) / Math.max(1, yHipsEnd - yWaist);
        const minX = COMP_W * (0.375 - progress * 0.025);
        const maxX = COMP_W * (0.625 + progress * 0.025);
        if (x < minX || x > maxX) {
          data[o + 3] = 0;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return layer;
}

/**
 * Builds the isolated Head + Full Uncut Flowing Hair layer (braids, long hair, wavy curls),
 * and applies Hair Color grading strictly inside this layer so dark shirts are NEVER tinted!
 */
function buildHeadLayer(
  headCanvas: HTMLCanvasElement,
  headKey: BaseArtKey,
  hairStyle: OwnerHairStyleId,
  hairColor: OwnerHairColorId
): HTMLCanvasElement {
  const layer = document.createElement('canvas');
  layer.width = COMP_W;
  layer.height = COMP_H;
  const ctx = layer.getContext('2d', { willReadFrequently: true });
  if (!ctx) return layer;

  const dy = SOURCE_SHIFT[headKey].headDy;

  // 1. Draw head & face cleanly down to the neck with a soft 10px feather
  ctx.drawImage(headCanvas, 0, dy);

  const imgData = ctx.getImageData(0, 0, COMP_W, COMP_H);
  const data = imgData.data;

  const hasLongDrape =
    hairStyle === 'long_straight' ||
    hairStyle === 'wavy_curls' ||
    hairStyle === 'twin_braids';
  const yFadeStart = NECK_Y - 6;
  const yFadeEnd = NECK_Y + 8;
  const yDrapeEnd = Math.round(COMP_H * (hasLongDrape ? 0.415 : 0.315));

  for (let y = yFadeStart; y < COMP_H; y++) {
    for (let x = 0; x < COMP_W; x++) {
      const o = (y * COMP_W + x) * 4;
      const a = data[o + 3];
      if (a === 0) continue;

      if (y >= yDrapeEnd) {
        data[o + 3] = 0;
        continue;
      }

      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const spread = Math.max(r, g, b) - Math.min(r, g, b);

      const inHairSides = x >= COMP_W * 0.31 && x <= COMP_W * 0.69;
      const isDarkHair = inHairSides && luma < 126 && spread < 38;
      const isPinkBraidBow =
        hairStyle === 'twin_braids' && inHairSides && r > 185 && b > 140 && r > g + 22;

      if (y >= yFadeEnd) {
        // Below neck: keep ONLY draping hair strands & braid ribbons!
        if (!isDarkHair && !isPinkBraidBow) {
          data[o + 3] = 0;
        }
      } else {
        // Smooth neck transition band: keep hair 100% solid, feather skin/collar gently
        if (!isDarkHair && !isPinkBraidBow) {
          const keep = Math.max(0, (yFadeEnd - y) / (yFadeEnd - yFadeStart));
          data[o + 3] = Math.round(a * keep);
        }
      }
    }
  }

  // 2. Apply Hair Color grading strictly to this isolated head+hair layer (protects eyes & clothes!)
  const hairTintMap: Record<OwnerHairColorId, [number, number, number] | null> = {
    espresso: null,
    chestnut: [122, 74, 52],
    honey_brown: [176, 118, 68],
    sakura_pink: [224, 126, 164],
    lavender_star: [148, 120, 214],
  };
  const hairTint = hairTintMap[hairColor];

  if (hairTint) {
    const eyeX1 = Math.round(COMP_W * 0.415);
    const eyeX2 = Math.round(COMP_W * 0.585);
    const eyeY1 = Math.round(COMP_H * 0.145);
    const eyeY2 = Math.round(COMP_H * 0.252);

    for (let y = 0; y < yDrapeEnd; y++) {
      for (let x = 0; x < COMP_W; x++) {
        const o = (y * COMP_W + x) * 4;
        if (data[o + 3] < 25) continue;
        if (x >= eyeX1 && x <= eyeX2 && y >= eyeY1 && y <= eyeY2) continue;

        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        const spread = Math.max(r, g, b) - Math.min(r, g, b);
        const isDarkHair = luma < 126 && spread < 38;
        if (isDarkHair) {
          const boost = 0.36 + (luma / 126) * 0.9;
          const mix = hairColor === 'chestnut' ? 0.58 : 0.78;
          data[o] = clampByte(r * (1 - mix) + hairTint[0] * boost * mix);
          data[o + 1] = clampByte(g * (1 - mix) + hairTint[1] * boost * mix);
          data[o + 2] = clampByte(b * (1 - mix) + hairTint[2] * boost * mix);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // 3. Add soft bouncy wave curls & sheen for `wavy_curls` so it visibly differs from `long_straight`
  if (hairStyle === 'wavy_curls') {
    const baseHex =
      hairColor === 'sakura_pink'
        ? '#d96b99'
        : hairColor === 'lavender_star'
          ? '#8b6ec9'
          : hairColor === 'honey_brown'
            ? '#9c6434'
            : hairColor === 'chestnut'
              ? '#6b3e28'
              : '#2b1e1a';
    const sheenHex =
      hairColor === 'sakura_pink'
        ? 'rgba(255, 224, 238, 0.52)'
        : hairColor === 'lavender_star'
          ? 'rgba(232, 222, 255, 0.5)'
          : 'rgba(255, 238, 220, 0.34)';

    ctx.save();
    for (const side of [-1, 1]) {
      const bx = COMP_W * 0.5 + side * COMP_W * 0.118;
      ctx.strokeStyle = baseHex;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, COMP_H * 0.255);
      ctx.bezierCurveTo(
        bx + side * 14,
        COMP_H * 0.295,
        bx - side * 8,
        COMP_H * 0.335,
        bx + side * 12,
        COMP_H * 0.375
      );
      ctx.quadraticCurveTo(bx + side * 18, COMP_H * 0.398, bx + side * 4, COMP_H * 0.405);
      ctx.stroke();

      ctx.strokeStyle = sheenHex;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(bx + side * 2, COMP_H * 0.265);
      ctx.bezierCurveTo(
        bx + side * 13,
        COMP_H * 0.298,
        bx - side * 6,
        COMP_H * 0.336,
        bx + side * 11,
        COMP_H * 0.372
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  return layer;
}

/**
 * Applies warm skin-tone grading cleanly across face, neck, bare arms, hands, and bare legs.
 */
function applySkinToneGrading(data: Uint8ClampedArray, skinTone: OwnerSkinToneId) {
  const skinDeltaMap: Record<OwnerSkinToneId, [number, number, number] | null> = {
    porcelain: null,
    warm_ivory: [-4, -9, -15],
    honey_tan: [-18, -32, -46],
    golden_caramel: [-42, -62, -78],
  };
  const skinDelta = skinDeltaMap[skinTone];
  if (!skinDelta) return;

  for (let y = 0; y < COMP_H; y++) {
    for (let x = 0; x < COMP_W; x++) {
      const o = (y * COMP_W + x) * 4;
      if (data[o + 3] < 25) continue;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const isWarmSkin =
        r > 135 &&
        g > 95 &&
        b > 75 &&
        r > g + 8 &&
        g > b + 4 &&
        r - b < 95 &&
        !(y > COMP_H * 0.5 && y < COMP_H * 0.74 && r > 215 && b > 170);
      if (isWarmSkin) {
        data[o] = clampByte(r + skinDelta[0]);
        data[o + 1] = clampByte(g + skinDelta[1]);
        data[o + 2] = clampByte(b + skinDelta[2]);
      }
    }
  }
}

interface AccessoryAnchors {
  bow: { x: number; y: number; rot: number; scale: number };
  daisy: [number, number, number][];
  earsY: number;
  earsSpread: number;
  beret: { x: number; y: number; rot: number; scale: number };
}

const HAIRSTYLE_ANCHORS: Record<OwnerHairStyleId, AccessoryAnchors> = {
  bob_bangs: {
    bow: { x: 0.625, y: 0.108, rot: 0.34, scale: 0.92 },
    daisy: [
      [0.37, 0.122, 0.96],
      [0.415, 0.104, 0.78],
    ],
    earsY: 0.082,
    earsSpread: 0.112,
    beret: { x: 0.505, y: 0.084, rot: -0.07, scale: 0.96 },
  },
  ponytail: {
    bow: { x: 0.5, y: 0.074, rot: 0, scale: 0.92 },
    daisy: [
      [0.375, 0.126, 0.92],
      [0.418, 0.108, 0.76],
    ],
    earsY: 0.092,
    earsSpread: 0.115,
    beret: { x: 0.485, y: 0.094, rot: -0.14, scale: 0.92 },
  },
  twin_buns: {
    bow: { x: 0.5, y: 0.1, rot: 0, scale: 0.84 },
    daisy: [
      [0.378, 0.132, 0.9],
      [0.42, 0.116, 0.74],
    ],
    earsY: 0.094,
    earsSpread: 0.085,
    beret: { x: 0.5, y: 0.09, rot: -0.05, scale: 0.88 },
  },
  long_straight: {
    bow: { x: 0.618, y: 0.112, rot: 0.32, scale: 0.9 },
    daisy: [
      [0.378, 0.126, 0.94],
      [0.422, 0.108, 0.78],
    ],
    earsY: 0.088,
    earsSpread: 0.108,
    beret: { x: 0.505, y: 0.088, rot: -0.07, scale: 0.94 },
  },
  wavy_curls: {
    bow: { x: 0.618, y: 0.112, rot: 0.32, scale: 0.9 },
    daisy: [
      [0.378, 0.126, 0.94],
      [0.422, 0.108, 0.78],
    ],
    earsY: 0.088,
    earsSpread: 0.108,
    beret: { x: 0.505, y: 0.088, rot: -0.07, scale: 0.94 },
  },
  twin_braids: {
    bow: { x: 0.62, y: 0.112, rot: 0.34, scale: 0.9 },
    daisy: [
      [0.374, 0.124, 0.94],
      [0.418, 0.106, 0.78],
    ],
    earsY: 0.084,
    earsSpread: 0.11,
    beret: { x: 0.505, y: 0.086, rot: -0.07, scale: 0.94 },
  },
};

/**
 * Draws cute painterly Hair Accessories calibrated per hairstyle so every bow, clip,
 * cat-ear headband, and StarClan beret fits snugly with zero floating or bun collisions.
 */
function drawCanvasExtras(
  ctx: CanvasRenderingContext2D,
  hairStyle: OwnerHairStyleId,
  accessoryId: OwnerAccessoryId,
  topId: OwnerTopId,
  bottomId: OwnerBottomId
) {
  // Golden StarClan crescent moon print when wearing Starlight Hoodie solo
  if (topId === 'star_hoodie' && bottomId !== 'denim_overalls') {
    ctx.save();
    ctx.translate(COMP_W * 0.5, COMP_H * 0.39);
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = '#d99b26';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0.3, Math.PI * 1.82, false);
    ctx.arc(5, -3, 12, Math.PI * 1.78, 0.35, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (accessoryId === 'none') return;

  const anchor = HAIRSTYLE_ANCHORS[hairStyle] || HAIRSTYLE_ANCHORS.bob_bangs;

  ctx.save();
  ctx.shadowColor = 'rgba(41, 33, 48, 0.22)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2.5;

  if (accessoryId === 'pink_bow') {
    ctx.translate(COMP_W * anchor.bow.x, COMP_H * anchor.bow.y);
    ctx.rotate(anchor.bow.rot);
    ctx.scale(anchor.bow.scale, anchor.bow.scale);
    // Ribbon tails
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.moveTo(-4, 4);
    ctx.lineTo(-15, 26);
    ctx.lineTo(-4, 21);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4, 4);
    ctx.lineTo(15, 26);
    ctx.lineTo(4, 21);
    ctx.closePath();
    ctx.fill();
    // Bow loops
    ctx.fillStyle = '#f472b6';
    ctx.strokeStyle = '#be185d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-17, 0, 17, 11.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(17, 0, 17, 11.5, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Center knot
    ctx.fillStyle = '#f9a8d4';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (accessoryId === 'daisy_clip') {
    for (const [fxFrac, fyFrac, sc] of anchor.daisy) {
      ctx.save();
      ctx.translate(COMP_W * fxFrac, COMP_H * fyFrac);
      ctx.scale(sc, sc);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#e2d9ce';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.ellipse(0, -9.5, 4.8, 7.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (accessoryId === 'cat_ears') {
    const ey = COMP_H * anchor.earsY;
    const spreadPx = COMP_W * anchor.earsSpread;
    // Plush headband arc hugging the crown
    ctx.strokeStyle = '#c83b66';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(COMP_W * 0.5 - spreadPx * 1.25, ey + 24);
    ctx.quadraticCurveTo(COMP_W * 0.5, ey - 16, COMP_W * 0.5 + spreadPx * 1.25, ey + 24);
    ctx.stroke();

    const drawEar = (flip: number) => {
      ctx.save();
      ctx.translate(COMP_W * 0.5 + flip * spreadPx, ey);
      ctx.rotate(flip * 0.24);
      ctx.fillStyle = '#d94b75';
      ctx.strokeStyle = '#9f264b';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(-16, 11);
      ctx.lineTo(0, -22);
      ctx.lineTo(16, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.moveTo(-9, 7);
      ctx.lineTo(0, -12);
      ctx.lineTo(9, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawEar(-1);
    drawEar(1);
  } else if (accessoryId === 'star_beret') {
    ctx.save();
    ctx.translate(COMP_W * anchor.beret.x, COMP_H * anchor.beret.y);
    ctx.rotate(anchor.beret.rot);
    ctx.scale(anchor.beret.scale, anchor.beret.scale);
    ctx.fillStyle = '#6d4c9c';
    ctx.strokeStyle = '#4c3174';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-64, 19);
    ctx.bezierCurveTo(-72, -20, -25, -32, 18, -26);
    ctx.bezierCurveTo(62, -20, 78, 0, 64, 21);
    ctx.bezierCurveTo(30, 4, -24, 4, -64, 19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Beret stem
    ctx.beginPath();
    ctx.moveTo(4, -26);
    ctx.lineTo(9, -37);
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Golden StarClan star badge
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    const cx = 32;
    const cy = 0;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 10.5 : 4.6;
      const ang = (i * Math.PI) / 5 - Math.PI / 2;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export async function composeOwnerAvatar(
  spec: OwnerVisualSpec,
  realFacePhotoUrl: string = DEFAULT_JESSICA_REAL_PHOTO
): Promise<{ fullUrl: string; portraitUrl: string }> {
  const cacheKey = `v3|${spec.hairStyle}|${spec.hairColor}|${spec.skinTone}|${spec.topId}|${spec.bottomId}|${spec.accessoryId}|${realFacePhotoUrl.slice(-24)}`;
  const cached = composedResultCache.get(cacheKey);
  if (cached) return cached;

  const headKey = getHeadArtKey(spec.hairStyle, spec.topId);
  const topKey = getTopArtKey(spec.topId);
  const bottomKey = getBottomArtKey(spec.bottomId);

  const [headCanvas, topCanvas, bottomCanvas] = await Promise.all([
    loadStrippedBaseCanvas(headKey),
    loadStrippedBaseCanvas(topKey),
    loadStrippedBaseCanvas(bottomKey),
  ]);

  const comp = document.createElement('canvas');
  comp.width = COMP_W;
  comp.height = COMP_H;
  const ctx = comp.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    const fallback = getFallbackOwnerArtUrl(spec);
    return { fullUrl: fallback, portraitUrl: fallback };
  }

  // Always compose through our calibrated rig so EVERY outfit & hairstyle shares identical
  // body alignment, zero ghost cuffs, zero skirt bleed, and isolated hair/clothing tinting!
  if (spec.bottomId === 'denim_overalls') {
    const topLayer = buildTopLayer(topCanvas, topKey, spec.topId, spec.bottomId, headKey);
    const overallsOverlay = buildDenimOverallsOverlay(bottomCanvas);
    ctx.drawImage(topLayer, 0, 0);
    ctx.drawImage(overallsOverlay, 0, 0);
  } else {
    const bottomLayer = buildBottomLayer(bottomCanvas, bottomKey, spec.bottomId, spec.topId);
    const topLayer = buildTopLayer(topCanvas, topKey, spec.topId, spec.bottomId, headKey);
    ctx.drawImage(bottomLayer, 0, 0);
    ctx.drawImage(topLayer, 0, 0);
  }

  const headLayer = buildHeadLayer(headCanvas, headKey, spec.hairStyle, spec.hairColor);
  ctx.drawImage(headLayer, 0, 0);

  // Skin tone grading across face, neck, arms, hands, and bare legs
  if (spec.skinTone !== 'porcelain') {
    const finalImg = ctx.getImageData(0, 0, COMP_W, COMP_H);
    applySkinToneGrading(finalImg.data, spec.skinTone);
    ctx.putImageData(finalImg, 0, 0);
  }
  void realFacePhotoUrl;

  // Hair accessories & hoodie emblem calibrated per hairstyle
  drawCanvasExtras(ctx, spec.hairStyle, spec.accessoryId, spec.topId, spec.bottomId);

  const fullUrl = comp.toDataURL('image/png');

  // Crisp, centered circular-ready headshot crop focusing on her smiling face & hairstyle
  const port = document.createElement('canvas');
  port.width = 256;
  port.height = 256;
  const pCtx = port.getContext('2d');
  let portraitUrl = fullUrl;
  if (pCtx) {
    pCtx.drawImage(
      comp,
      COMP_W * 0.24,
      COMP_H * 0.03,
      COMP_W * 0.52,
      COMP_W * 0.52,
      0,
      0,
      256,
      256
    );
    portraitUrl = port.toDataURL('image/png');
  }

  const result = { fullUrl, portraitUrl };
  composedResultCache.set(cacheKey, result);
  return result;
}
