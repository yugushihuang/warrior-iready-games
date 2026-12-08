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
  if (spec.hairStyle === 'long_straight') return OWNER_BASE_ART.hoodie_overalls;
  if (spec.hairStyle === 'twin_braids') return OWNER_BASE_ART.braids_sakura;
  return OWNER_BASE_ART.white_flare;
}

const COMP_W = 480;
const COMP_H = 640;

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
 * Removes only the exterior white background via border flood-fill so interior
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

    const isNearWhite = (pixelIdx: number) => {
      const o = pixelIdx * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      return r > 236 && g > 236 && b > 236 && Math.max(r, g, b) - Math.min(r, g, b) < 16;
    };

    const enqueue = (x: number, y: number) => {
      const idx = y * COMP_W + x;
      if (visited[idx]) return;
      if (!isNearWhite(idx)) return;
      visited[idx] = 1;
      queue[tail++] = idx;
    };

    // Seed all four edges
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

    // Gentle 1-pixel anti-alias softening on pixels touching transparent background
    for (let y = 1; y < COMP_H - 1; y++) {
      for (let x = 1; x < COMP_W - 1; x++) {
        const idx = y * COMP_W + x;
        const o = idx * 4;
        if (data[o + 3] === 0) continue;
        const touchesBg =
          visited[idx - 1] || visited[idx + 1] || visited[idx - COMP_W] || visited[idx + COMP_W];
        if (touchesBg) {
          const luma = (data[o] + data[o + 1] + data[o + 2]) / 3;
          if (luma > 215) {
            data[o + 3] = Math.round(data[o + 3] * Math.max(0.15, (255 - luma) / 45));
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

function getTopArtKey(topId: OwnerTopId, bottomId: OwnerBottomId): BaseArtKey {
  if (bottomId === 'denim_overalls' && topId === 'star_hoodie') {
    return 'hoodie_overalls';
  }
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
 * Re-tints the white tee / cardigan / denim flare regions in place with natural
 * colored-pencil luminosity preservation so every boutique item looks authentically drawn.
 */
function applyClothingRegionTint(
  data: Uint8ClampedArray,
  topId: OwnerTopId,
  bottomId: OwnerBottomId
) {
  const topTint: [number, number, number] | null =
    topId === 'mint_blouse'
      ? [155, 224, 198]
      : topId === 'star_hoodie' && bottomId !== 'denim_overalls'
        ? [186, 166, 238]
        : topId === 'starclan_jacket'
          ? [102, 114, 188]
          : null;

  const bottomTint: [number, number, number] | null =
    bottomId === 'cream_wide'
      ? [235, 222, 199]
      : bottomId === 'cargo_joggers'
        ? [132, 174, 146]
        : null;

  if (!topTint && !bottomTint) return;

  const yTopStart = Math.round(COMP_H * 0.275);
  const yWaist = Math.round(COMP_H * 0.565);
  const yShoeLine = Math.round(COMP_H * 0.905);

  for (let y = yTopStart; y < yShoeLine; y++) {
    for (let x = 0; x < COMP_W; x++) {
      const o = (y * COMP_W + x) * 4;
      const a = data[o + 3];
      if (a < 25) continue;

      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];

      // Top re-tinting (protecting warm peach skin on arms/neck)
      if (topTint && y < yWaist) {
        const isSkin = r > g + 14 && g > b + 8 && r > 145;
        if (!isSkin) {
          if (topId === 'starclan_jacket') {
            // Re-tint the pink cardigan knit into twilight indigo while leaving cream inner tee bright
            const isPinkKnit = r > g + 12 && r > 130 && b > 110;
            if (isPinkKnit) {
              const luma = (0.3 * r + 0.59 * g + 0.11 * b) / 220;
              data[o] = clampByte(topTint[0] * luma);
              data[o + 1] = clampByte(topTint[1] * luma);
              data[o + 2] = clampByte(topTint[2] * luma);
            }
          } else {
            // Re-tint the crisp white cotton tee (neutral bright pixels)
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

      // Bottom re-tinting (re-tinting blue denim flare into oat-cream or sage green)
      if (bottomTint && y >= yWaist) {
        const isDenimBlue = b > r + 10 && b > 85;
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
}

/**
 * Applies subtle, realistic colored-pencil hair color and skin tone grading
 * while strictly shielding the eyes & smile so her expression stays crisp.
 */
function applyHairAndSkinGrading(
  data: Uint8ClampedArray,
  hairColor: OwnerHairColorId,
  skinTone: OwnerSkinToneId
) {
  const hairTintMap: Record<OwnerHairColorId, [number, number, number] | null> = {
    espresso: null,
    chestnut: [122, 74, 52],
    honey_brown: [176, 118, 68],
    sakura_pink: [224, 126, 164],
    lavender_star: [148, 120, 214],
  };

  const skinDeltaMap: Record<OwnerSkinToneId, [number, number, number] | null> = {
    porcelain: null,
    warm_ivory: [-4, -9, -15],
    honey_tan: [-18, -32, -46],
    golden_caramel: [-42, -62, -78],
  };

  const hairTint = hairTintMap[hairColor];
  const skinDelta = skinDeltaMap[skinTone];
  if (!hairTint && !skinDelta) return;

  const yHairMax = Math.round(COMP_H * 0.42);
  // Protect eyes, eyebrows, nose, mouth center
  const eyeX1 = Math.round(COMP_W * 0.415);
  const eyeX2 = Math.round(COMP_W * 0.585);
  const eyeY1 = Math.round(COMP_H * 0.145);
  const eyeY2 = Math.round(COMP_H * 0.245);

  for (let y = 0; y < COMP_H; y++) {
    for (let x = 0; x < COMP_W; x++) {
      const o = (y * COMP_W + x) * 4;
      if (data[o + 3] < 25) continue;

      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;

      // Hair tint (upper portrait dark neutral-brown strands, outside eye/mouth zone)
      if (hairTint && y < yHairMax) {
        const inFaceFeatures = x >= eyeX1 && x <= eyeX2 && y >= eyeY1 && y <= eyeY2;
        const spread = Math.max(r, g, b) - Math.min(r, g, b);
        const isDarkHair = !inFaceFeatures && luma < 125 && spread < 36;
        if (isDarkHair) {
          const boost = 0.35 + (luma / 125) * 0.92;
          const mix = hairColor === 'chestnut' ? 0.58 : 0.78;
          data[o] = clampByte(r * (1 - mix) + hairTint[0] * boost * mix);
          data[o + 1] = clampByte(g * (1 - mix) + hairTint[1] * boost * mix);
          data[o + 2] = clampByte(b * (1 - mix) + hairTint[2] * boost * mix);
        }
      }

      // Skin warmth shift (face, neck, arms, legs — avoiding rosy lips & bright whites)
      if (skinDelta) {
        const isWarmSkin =
          r > 135 &&
          g > 95 &&
          b > 75 &&
          r > g + 8 &&
          g > b + 4 &&
          r - b < 95 &&
          !(y > COMP_H * 0.54 && y < COMP_H * 0.72 && r > 220 && b > 175); // avoid sakura tulle skirt
        if (isWarmSkin) {
          data[o] = clampByte(r + skinDelta[0]);
          data[o + 1] = clampByte(g + skinDelta[1]);
          data[o + 2] = clampByte(b + skinDelta[2]);
        }
      }
    }
  }
}

/**
 * Draws cute painterly Hair Accessories right onto her head in exact canvas coordinates,
 * plus optional StarClan crescent badge when wearing Starlight Cat Hoodie solo.
 */
function drawCanvasExtras(
  ctx: CanvasRenderingContext2D,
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

  ctx.save();
  ctx.shadowColor = 'rgba(41, 33, 48, 0.22)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;

  if (accessoryId === 'pink_bow') {
    ctx.translate(COMP_W * 0.635, COMP_H * 0.088);
    ctx.rotate(0.32);
    // Ribbon tails
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.moveTo(-4, 4);
    ctx.lineTo(-16, 28);
    ctx.lineTo(-4, 23);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4, 4);
    ctx.lineTo(16, 28);
    ctx.lineTo(4, 23);
    ctx.closePath();
    ctx.fill();
    // Bow loops
    ctx.fillStyle = '#f472b6';
    ctx.strokeStyle = '#be185d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-18, 0, 18, 12, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(18, 0, 18, 12, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Center knot
    ctx.fillStyle = '#f9a8d4';
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (accessoryId === 'daisy_clip') {
    const flowers: [number, number, number][] = [
      [COMP_W * 0.365, COMP_H * 0.112, 1],
      [COMP_W * 0.415, COMP_H * 0.092, 0.82],
    ];
    for (const [fx, fy, sc] of flowers) {
      ctx.save();
      ctx.translate(fx, fy);
      ctx.scale(sc, sc);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#e2d9ce';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.ellipse(0, -10, 5.2, 8.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (accessoryId === 'cat_ears') {
    // Plush headband arc
    ctx.strokeStyle = '#c83b66';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(COMP_W * 0.35, COMP_H * 0.11);
    ctx.quadraticCurveTo(COMP_W * 0.5, COMP_H * 0.042, COMP_W * 0.65, COMP_H * 0.11);
    ctx.stroke();

    const drawEar = (flip: number) => {
      ctx.save();
      ctx.translate(COMP_W * 0.5 + flip * COMP_W * 0.115, COMP_H * 0.072);
      ctx.rotate(flip * 0.25);
      ctx.fillStyle = '#d94b75';
      ctx.strokeStyle = '#9f264b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-18, 12);
      ctx.lineTo(0, -24);
      ctx.lineTo(18, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Soft pink inner ear
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.moveTo(-10, 8);
      ctx.lineTo(0, -13);
      ctx.lineTo(10, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawEar(-1);
    drawEar(1);
  } else if (accessoryId === 'star_beret') {
    ctx.save();
    ctx.translate(COMP_W * 0.505, COMP_H * 0.072);
    ctx.rotate(-0.07);
    ctx.fillStyle = '#6d4c9c';
    ctx.strokeStyle = '#4c3174';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-66, 20);
    ctx.bezierCurveTo(-74, -22, -26, -34, 18, -28);
    ctx.bezierCurveTo(64, -22, 82, 0, 68, 22);
    ctx.bezierCurveTo(32, 4, -26, 4, -66, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Beret stem
    ctx.beginPath();
    ctx.moveTo(4, -28);
    ctx.lineTo(9, -39);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Golden StarClan star badge
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    const cx = 34;
    const cy = 0;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 11 : 4.8;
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
  const cacheKey = `${spec.hairStyle}|${spec.hairColor}|${spec.skinTone}|${spec.topId}|${spec.bottomId}|${spec.accessoryId}|${realFacePhotoUrl.slice(-36)}`;
  const cached = composedResultCache.get(cacheKey);
  if (cached) return cached;

  const headKey = getHeadArtKey(spec.hairStyle, spec.topId);
  const topKey = getTopArtKey(spec.topId, spec.bottomId);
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

  const isSingleNative = headKey === topKey && topKey === bottomKey;

  if (isSingleNative) {
    ctx.drawImage(headCanvas, 0, 0);
  } else {
    const yNeck = Math.round(COMP_H * 0.282);
    const yWaist = Math.round(COMP_H * 0.56);

    // 1. Draw Bottoms (waist down, or full denim overalls bib+legs if wearing overalls)
    if (spec.bottomId === 'denim_overalls') {
      ctx.drawImage(bottomCanvas, 0, yNeck, COMP_W, COMP_H - yNeck, 0, yNeck, COMP_W, COMP_H - yNeck);
    } else {
      ctx.drawImage(
        bottomCanvas,
        0,
        yWaist - 8,
        COMP_W,
        COMP_H - (yWaist - 8),
        0,
        yWaist - 8,
        COMP_W,
        COMP_H - (yWaist - 8)
      );

      // 2. Draw Top (neck down to waist with gentle 10px bottom feather over waistband)
      const topStrip = document.createElement('canvas');
      topStrip.width = COMP_W;
      topStrip.height = COMP_H;
      const tCtx = topStrip.getContext('2d', { willReadFrequently: true });
      if (tCtx) {
        tCtx.drawImage(topCanvas, 0, yNeck - 6, COMP_W, yWaist - yNeck + 14, 0, yNeck - 6, COMP_W, yWaist - yNeck + 14);

        // If using braids_sakura sweater with a non-braid hairstyle, clean away the dark braid tips on the upper chest
        if (topKey === 'braids_sakura' && headKey !== 'braids_sakura') {
          const td = tCtx.getImageData(0, yNeck - 6, COMP_W, Math.round(COMP_H * 0.14));
          const px = td.data;
          for (let i = 0; i < px.length; i += 4) {
            if (px[i + 3] < 25) continue;
            const luma = 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2];
            if (luma < 145) {
              // Soft butter-yellow sweater fill
              px[i] = 244;
              px[i + 1] = 224;
              px[i + 2] = 138;
            }
          }
          tCtx.putImageData(td, 0, yNeck - 6);
        }

        // Gentle vertical fade at bottom edge of top so hem blends cleanly over skirt/pants
        tCtx.globalCompositeOperation = 'destination-in';
        const grad = tCtx.createLinearGradient(0, yNeck - 6, 0, yWaist + 8);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(0.92, 'rgba(0,0,0,1)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        tCtx.fillStyle = grad;
        tCtx.fillRect(0, yNeck - 6, COMP_W, yWaist - yNeck + 16);

        ctx.drawImage(topStrip, 0, 0);
      }
    }

    // 3. Draw Head & Hair cleanly above the collar (with smooth neck feather)
    const headStrip = document.createElement('canvas');
    headStrip.width = COMP_W;
    headStrip.height = COMP_H;
    const hCtx = headStrip.getContext('2d', { willReadFrequently: true });
    if (hCtx) {
      hCtx.drawImage(headCanvas, 0, 0, COMP_W, yNeck + 10, 0, 0, COMP_W, yNeck + 10);
      hCtx.globalCompositeOperation = 'destination-in';
      const hGrad = hCtx.createLinearGradient(0, yNeck - 12, 0, yNeck + 10);
      hGrad.addColorStop(0, 'rgba(0,0,0,1)');
      hGrad.addColorStop(1, 'rgba(0,0,0,0)');
      hCtx.fillStyle = hGrad;
      hCtx.fillRect(0, 0, COMP_W, yNeck + 10);
      ctx.drawImage(headStrip, 0, 0);
    }

    // 4. For long hair / twin braids, drape hanging dark hair strands naturally over the shoulders!
    if (headKey === 'hoodie_overalls' || headKey === 'braids_sakura') {
      const hSrcCtx = headCanvas.getContext('2d', { willReadFrequently: true });
      if (hSrcCtx) {
        const yDrapeStart = yNeck - 6;
        const yDrapeH = Math.round(COMP_H * 0.14);
        const hImg = hSrcCtx.getImageData(0, yDrapeStart, COMP_W, yDrapeH);
        const dstImg = ctx.getImageData(0, yDrapeStart, COMP_W, yDrapeH);
        const s = hImg.data;
        const d = dstImg.data;

        for (let i = 0; i < s.length; i += 4) {
          if (s[i + 3] < 40) continue;
          const r = s[i];
          const g = s[i + 1];
          const b = s[i + 2];
          const luma = 0.299 * r + 0.587 * g + 0.114 * b;
          const isDarkHair = luma < 118;
          const isPinkBraidBow =
            headKey === 'braids_sakura' && r > 185 && b > 140 && r > g + 22;

          if (isDarkHair || isPinkBraidBow) {
            const blend = isDarkHair ? Math.min(1, (124 - luma) / 30) : 0.92;
            d[i] = clampByte(d[i] * (1 - blend) + r * blend);
            d[i + 1] = clampByte(d[i + 1] * (1 - blend) + g * blend);
            d[i + 2] = clampByte(d[i + 2] * (1 - blend) + b * blend);
            d[i + 3] = Math.max(d[i + 3], s[i + 3]);
          }
        }
        ctx.putImageData(dstImg, 0, yDrapeStart);
      }
    }
  }

  // Apply selective clothing re-tinting (mint blouse, star hoodie, cream wide, sage joggers, starclan jacket)
  // AND hair color / skin tone grading!
  const finalImg = ctx.getImageData(0, 0, COMP_W, COMP_H);
  applyClothingRegionTint(finalImg.data, spec.topId, spec.bottomId);
  applyHairAndSkinGrading(finalImg.data, spec.hairColor, spec.skinTone);
  ctx.putImageData(finalImg, 0, 0);
  void realFacePhotoUrl;

  // Draw Hair Accessories & subtle outfit emblems directly onto the canvas
  drawCanvasExtras(ctx, spec.accessoryId, spec.topId, spec.bottomId);

  const fullUrl = comp.toDataURL('image/png');

  // Create a crisp, centered circular-ready headshot crop focusing on her smiling face & hairstyle!
  const port = document.createElement('canvas');
  port.width = 256;
  port.height = 256;
  const pCtx = port.getContext('2d');
  if (pCtx) {
    pCtx.drawImage(comp, 102, 4, 276, 276, 0, 0, 256, 256);
  }
  const portraitUrl = port.toDataURL('image/png');

  const result = { fullUrl, portraitUrl };
  composedResultCache.set(cacheKey, result);
  return result;
}
