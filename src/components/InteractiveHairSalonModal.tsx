import {
  Camera,
  Check,
  Droplets,
  RotateCcw,
  Scissors,
  Sparkles,
  Wand2,
  Wind,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PIXAR_CAT_HERO_IMG } from '../data/catHouseData';
import { OwnerProfile } from '../data/ownerAvatarData';
import { WarriorCat } from '../types';
import { playBattleSfx } from '../utils/audioAndIcon';
import { DEFAULT_JESSICA_SALON_PHOTO } from '../utils/ownerAvatarCompositor';

export type SalonSubject = 'jessica' | 'cat';

type SalonToolId =
  | 'scissors'
  | 'comb'
  | 'curler'
  | 'shampoo'
  | 'shower'
  | 'dryer'
  | 'dye'
  | 'grow'
  | 'clips';

interface InteractiveHairSalonModalProps {
  initialSubject?: SalonSubject;
  ownerProfile: OwnerProfile;
  activeCat: WarriorCat;
  onCompleteSession: (summary: {
    subject: SalonSubject;
    actionsCount: number;
    xpEarned: number;
  }) => void;
  onClose: () => void;
}

interface HairStrand {
  id: number;
  zone: 'left' | 'right' | 'bangs' | 'crown';
  anchorX: number; // normalized 0..1 on canvas
  anchorY: number;
  baseAngle: number; // radians from straight down (+Y)
  length: number; // px
  minLength: number;
  maxLength: number;
  thickness: number;
  color: string;
  curl: number; // 0 = straight, 1 = bouncy curls
  wetness: number; // 0..1
  foam: number; // 0..1
  sway: number;
  swayVel: number;
  layer: 'back' | 'front';
}

interface FallingLock {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  thickness: number;
  rot: number;
  vrot: number;
  color: string;
  life: number;
}

interface FoamBubble {
  x: number;
  y: number;
  r: number;
  alpha: number;
  strandId: number;
}

interface SalonParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  r: number;
  life: number;
  maxLife: number;
  kind: 'drop' | 'spark' | 'wind' | 'heart';
}

interface PlacedClip {
  x: number;
  y: number;
  kind: 'bow' | 'daisy' | 'star' | 'heart';
  rot: number;
}

const DYE_SWATCHES = [
  { id: 'espresso', label: 'Natural Dark', hex: '#231814' },
  { id: 'caramel', label: 'Honey Brown', hex: '#9b5c34' },
  { id: 'sakura', label: 'Sakura Pink', hex: '#f472b6' },
  { id: 'lavender', label: 'StarClan Lilac', hex: '#a78bfa' },
  { id: 'mint', label: 'Ocean Mint', hex: '#34d399' },
  { id: 'gold', label: 'Sunbeam Gold', hex: '#facc15' },
];

const CLIP_KINDS: { id: PlacedClip['kind']; emoji: string; label: string }[] = [
  { id: 'bow', emoji: '🎀', label: 'Pink Bow' },
  { id: 'daisy', emoji: '🌼', label: 'Daisy Clip' },
  { id: 'star', emoji: '⭐', label: 'Star Pin' },
  { id: 'heart', emoji: '💖', label: 'Heart Clip' },
];

const TOOLS: { id: SalonToolId; emoji: string; label: string; tip: string }[] = [
  { id: 'scissors', emoji: '✂️', label: 'Scissors', tip: 'Drag across hair strands to snip real locks off!' },
  { id: 'shampoo', emoji: '🧴', label: 'Shampoo', tip: 'Scrub in circles to build puffy foamy bubbles!' },
  { id: 'shower', emoji: '🚿', label: 'Shower', tip: 'Spray warm water to rinse every soap bubble away!' },
  { id: 'dryer', emoji: '💨', label: 'Blow Dry', tip: 'Blow warm air to dry wet hair fluffy & wavy!' },
  { id: 'comb', emoji: '🪮', label: 'Brush', tip: 'Brush downward to smooth & detangle strands!' },
  { id: 'curler', emoji: '🌀', label: 'Curler', tip: 'Hold & sweep over strands for bouncy salon curls!' },
  { id: 'dye', emoji: '🎨', label: 'Color Spray', tip: 'Pick a color below & spray highlights onto strands!' },
  { id: 'grow', emoji: '✨', label: 'Grow Tonic', tip: 'Spray short hair to magically grow it long again!' },
  { id: 'clips', emoji: '🎀', label: 'Hair Clips', tip: 'Tap anywhere on the hair to clip cute bows & pins!' },
];

// Tactile synthesized salon sound effects (real snip, water spray, bubble pop, dryer hum!)
let salonAudioCtx: AudioContext | null = null;
function playSalonSfx(kind: 'snip' | 'bubble' | 'water' | 'dry' | 'grow' | 'clip' | 'brush') {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!salonAudioCtx) salonAudioCtx = new AudioCtx();
    if (salonAudioCtx.state === 'suspended') salonAudioCtx.resume();
    const ctx = salonAudioCtx;
    const now = ctx.currentTime;

    if (kind === 'snip') {
      // Crisp metallic scissor *snip!* (short filtered noise + high metallic click)
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.055), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.25));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(3400, now);
      filter.Q.setValueAtTime(3.2, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start(now);
    } else if (kind === 'bubble') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const base = 420 + Math.random() * 340;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.9, now + 0.07);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (kind === 'water' || kind === 'dry' || kind === 'brush') {
      const dur = kind === 'brush' ? 0.07 : 0.09;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(kind === 'dry' ? 920 : kind === 'water' ? 2100 : 1550, now);
      filter.Q.setValueAtTime(1.1, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start(now);
    } else if (kind === 'grow' || kind === 'clip') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(kind === 'grow' ? 660 : 540, now);
      osc.frequency.exponentialRampToValueAtTime(kind === 'grow' ? 1120 : 880, now + 0.14);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    }
  } catch {
    // Ignore audio context restrictions
  }
}

function buildInitialStrands(subject: SalonSubject, catColor: string): HairStrand[] {
  const strands: HairStrand[] = [];
  let id = 1;
  const baseColor = subject === 'jessica' ? '#231814' : catColor || '#e0863a';

  if (subject === 'jessica') {
    // Back & side hair curtain framing Jessica's REAL face photo!
    for (let i = 0; i < 16; i++) {
      const u = i / 15; // 0..1 across left side to right side
      const isLeft = u < 0.5;
      const sideU = isLeft ? u / 0.5 : (u - 0.5) / 0.5;
      const anchorX = isLeft ? 0.30 + sideU * 0.08 : 0.62 + sideU * 0.08;
      const anchorY = 0.25 + Math.abs(u - 0.5) * 0.08;
      strands.push({
        id: id++,
        zone: isLeft ? 'left' : 'right',
        anchorX,
        anchorY,
        baseAngle: isLeft ? 0.16 - sideU * 0.12 : -0.16 + sideU * 0.12,
        length: 165 + (i % 3) * 14,
        minLength: 36,
        maxLength: 235,
        thickness: 15 + (i % 3) * 2,
        color: baseColor,
        curl: 0.06,
        wetness: 0,
        foam: 0,
        sway: 0,
        swayVel: 0,
        layer: 'back',
      });
    }

    // Front face-framing side locks (left & right cheek sweep)
    for (let i = 0; i < 12; i++) {
      const isLeft = i < 6;
      const k = isLeft ? i : i - 6;
      const anchorX = isLeft ? 0.28 + k * 0.018 : 0.63 + k * 0.018;
      const anchorY = 0.23 + (k % 3) * 0.025;
      strands.push({
        id: id++,
        zone: isLeft ? 'left' : 'right',
        anchorX,
        anchorY,
        baseAngle: isLeft ? 0.09 - k * 0.014 : -0.09 + k * 0.014,
        length: 148 + (k % 3) * 10,
        minLength: 34,
        maxLength: 225,
        thickness: 13 + (k % 2) * 2,
        color: baseColor,
        curl: 0.05,
        wetness: 0,
        foam: 0,
        sway: 0,
        swayVel: 0,
        layer: 'front',
      });
    }

    // Signature straight wispy bangs right across forehead (snippable & stylable!)
    for (let i = 0; i < 12; i++) {
      const t = i / 11; // 0..1 across forehead
      const anchorX = 0.37 + t * 0.26;
      const anchorY = 0.22 + Math.abs(t - 0.5) * 0.03;
      strands.push({
        id: id++,
        zone: 'bangs',
        anchorX,
        anchorY,
        baseAngle: (0.5 - t) * 0.14,
        length: 62 + (i % 2) * 7,
        minLength: 22,
        maxLength: 108,
        thickness: 11,
        color: baseColor,
        curl: 0.03,
        wetness: 0,
        foam: 0,
        sway: 0,
        swayVel: 0,
        layer: 'front',
      });
    }
  } else {
    // Fluffy 3D Cat Crown Tufts & Outer Cheek/Neck Ruff (keeps emerald eyes & pink nose 100% clear!)
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      const anchorX = 0.39 + t * 0.22;
      const anchorY = 0.22 + Math.abs(t - 0.5) * 0.04;
      strands.push({
        id: id++,
        zone: 'crown',
        anchorX,
        anchorY,
        baseAngle: (t - 0.5) * 1.15,
        length: 34 + (i % 3) * 8,
        minLength: 14,
        maxLength: 74,
        thickness: 9,
        color: '#d97736',
        curl: 0.2,
        wetness: 0,
        foam: 0,
        sway: 0,
        swayVel: 0,
        layer: 'front',
      });
    }
    for (let i = 0; i < 16; i++) {
      const isLeft = i < 8;
      const k = isLeft ? i : i - 8;
      const anchorX = isLeft ? 0.28 + (k % 2) * 0.02 : 0.70 - (k % 2) * 0.02;
      const anchorY = 0.45 + k * 0.026;
      strands.push({
        id: id++,
        zone: isLeft ? 'left' : 'right',
        anchorX,
        anchorY,
        baseAngle: isLeft ? 0.58 + k * 0.05 : -0.58 - k * 0.05,
        length: 48 + (k % 3) * 10,
        minLength: 18,
        maxLength: 92,
        thickness: 11,
        color: k > 4 ? '#f5d0a9' : '#d97736',
        curl: 0.16,
        wetness: 0,
        foam: 0,
        sway: 0,
        swayVel: 0,
        layer: 'back',
      });
    }
  }

  return strands;
}

export function InteractiveHairSalonModal({
  initialSubject = 'jessica',
  ownerProfile,
  activeCat,
  onCompleteSession,
  onClose,
}: InteractiveHairSalonModalProps) {
  const ownerName = ownerProfile.name || 'Jessica';
  const [subject, setSubject] = useState<SalonSubject>(initialSubject);
  const [tool, setTool] = useState<SalonToolId>('scissors');
  const [dyeColor, setDyeColor] = useState<string>(DYE_SWATCHES[2].hex);
  const [clipKind, setClipKind] = useState<PlacedClip['kind']>('bow');
  const [actionsDone, setActionsDone] = useState(0);
  const [reactionText, setReactionText] = useState<string>(
    initialSubject === 'jessica'
      ? `Welcome to ${ownerName}'s Real Hair Salon! Pick scissors, shampoo, dryer, or dye and drag right on the hair!`
      : `Time for ${activeCat.name}'s fluffy fur trim & bubble spa! Try shampoo, shower, dryer, and scissors!`
  );
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const faceImgRef = useRef<HTMLImageElement | null>(null);
  const toolRef = useRef<SalonToolId>(tool);
  const dyeRef = useRef<string>(dyeColor);
  const clipKindRef = useRef<PlacedClip['kind']>(clipKind);
  toolRef.current = tool;
  dyeRef.current = dyeColor;
  clipKindRef.current = clipKind;

  const simRef = useRef({
    strands: buildInitialStrands(initialSubject, activeCat.fur),
    falling: [] as FallingLock[],
    bubbles: [] as FoamBubble[],
    particles: [] as SalonParticle[],
    clips: [] as PlacedClip[],
    pointer: { down: false, x: 0, y: 0, prevX: 0, prevY: 0, visible: false },
    scissorSnap: 0,
    lastSfxAt: 0,
    actionsCount: 0,
  });

  // Load softly AI-stylized Jessica salon bust (or custom uploaded photo / activeCat portrait!)
  useEffect(() => {
    let cancelled = false;
    const src =
      subject === 'jessica'
        ? ownerProfile.customPhotoUrl || DEFAULT_JESSICA_SALON_PHOTO
        : PIXAR_CAT_HERO_IMG;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) {
        faceImgRef.current = img;
      }
    };
    img.src = src;

    // Reset strands for selected subject
    simRef.current.strands = buildInitialStrands(subject, activeCat.fur);
    simRef.current.falling = [];
    simRef.current.bubbles = [];
    simRef.current.clips = [];
    return () => {
      cancelled = true;
    };
  }, [subject, ownerProfile.customPhotoUrl, activeCat.id, activeCat.fur]);

  const handleResetHair = () => {
    playSalonSfx('grow');
    simRef.current.strands = buildInitialStrands(subject, activeCat.fur);
    simRef.current.falling = [];
    simRef.current.bubbles = [];
    simRef.current.clips = [];
    setReactionText('Fresh new salon hair ready! Snip, wash, curl, or dye it any way you like!');
  };

  const handleSnapSalonPhoto = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    playBattleSfx('victory');
    setSnapshotUrl(canvas.toDataURL('image/png'));
  };

  const handleFinishSession = () => {
    const count = simRef.current.actionsCount;
    const xpEarned = count > 0 ? Math.min(18, 6 + Math.floor(count / 2)) : 0;
    if (count > 0) {
      playBattleSfx('victory');
    }
    onCompleteSession({ subject, actionsCount: count, xpEarned });
    onClose();
  };

  // Interactive HTML5 Canvas Physics & Tactile Tool Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(360, Math.round(r.width * dpr));
      canvas.height = Math.max(380, Math.round(r.height * dpr));
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const recordAction = (msg?: string) => {
      simRef.current.actionsCount += 1;
      setActionsDone(simRef.current.actionsCount);
      if (msg) setReactionText(msg);
    };

    const getCanvasCoords = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
    };

    const applyToolInteraction = (px: number, py: number, w: number, h: number, isClick = false) => {
      const sim = simRef.current;
      const activeTool = toolRef.current;
      const now = performance.now();

      if (activeTool === 'clips') {
        if (!isClick) return;
        sim.clips.push({
          x: px / w,
          y: py / h,
          kind: clipKindRef.current,
          rot: (Math.random() - 0.5) * 0.45,
        });
        playSalonSfx('clip');
        for (let k = 0; k < 8; k++) {
          const a = (Math.PI * 2 * k) / 8;
          sim.particles.push({
            x: px,
            y: py,
            vx: Math.cos(a) * 80,
            vy: Math.sin(a) * 80,
            color: '#facc15',
            r: 4,
            life: 0,
            maxLife: 0.45,
            kind: 'spark',
          });
        }
        recordAction('Ooh, so stylish! Tap more hair clips or snap a photo!');
        return;
      }

      const scaleFactor = Math.min(w, h) / 480;
      let touchedAny = false;

      for (const st of sim.strands) {
        const ax = st.anchorX * w;
        const ay = st.anchorY * h;
        const lenPx = st.length * scaleFactor;
        const ang = st.baseAngle + st.sway;
        const dx = Math.sin(ang);
        const dy = Math.cos(ang);

        // Closest point along strand segment to pointer
        const toPx = px - ax;
        const toPy = py - ay;
        const proj = Math.max(0, Math.min(lenPx, toPx * dx + toPy * dy));
        const cx = ax + dx * proj;
        const cy = ay + dy * proj;
        const dist = Math.hypot(px - cx, py - cy);

        const hitRadius = activeTool === 'scissors' ? 24 : activeTool === 'dryer' ? 68 : 42;
        if (dist > hitRadius) continue;

        touchedAny = true;
        const vxPointer = px - sim.pointer.prevX;

        if (activeTool === 'scissors') {
          // Real cut right where the scissor blades cross the strand!
          const cutLen = Math.max(st.minLength, proj / scaleFactor);
          if (st.length - cutLen > 9) {
            const cutAmount = st.length - cutLen;
            st.length = cutLen;
            st.swayVel += (Math.random() - 0.5) * 2.4;
            sim.scissorSnap = 1.0;

            // Spawn real falling severed hair lock with gravity!
            sim.falling.push({
              x: cx,
              y: cy,
              vx: (Math.random() - 0.5) * 90 + vxPointer * 1.4,
              vy: -30 + Math.random() * 45,
              len: Math.min(95, cutAmount * scaleFactor),
              thickness: st.thickness * scaleFactor,
              rot: ang,
              vrot: (Math.random() - 0.5) * 7,
              color: st.color,
              life: 1.8,
            });
            if (now - sim.lastSfxAt > 85) {
              sim.lastSfxAt = now;
              playSalonSfx('snip');
              recordAction('Snip, snip! Look at those real hair locks falling!');
            }
          }
        } else if (activeTool === 'shampoo') {
          st.foam = Math.min(1, st.foam + 0.14);
          st.wetness = Math.min(1, st.wetness + 0.06);
          st.swayVel += vxPointer * 0.015;
          if (sim.bubbles.length < 85 && Math.random() < 0.45) {
            sim.bubbles.push({
              x: cx + (Math.random() - 0.5) * 22,
              y: cy + (Math.random() - 0.5) * 22,
              r: 8 + Math.random() * 14,
              alpha: 0.92,
              strandId: st.id,
            });
          }
          if (now - sim.lastSfxAt > 140) {
            sim.lastSfxAt = now;
            playSalonSfx('bubble');
            recordAction('Scrub-a-dub! Puffy lavender shampoo foam everywhere!');
          }
        } else if (activeTool === 'shower') {
          st.foam = Math.max(0, st.foam - 0.22);
          st.wetness = Math.min(1, st.wetness + 0.16);
          st.curl = Math.max(0.02, st.curl - 0.06);
          st.swayVel += (Math.random() - 0.5) * 0.4;
          // Wash away nearby foam bubbles!
          for (let bi = sim.bubbles.length - 1; bi >= 0; bi--) {
            const b = sim.bubbles[bi];
            if (Math.hypot(b.x - px, b.y - py) < 52) {
              b.alpha -= 0.35;
              b.y += 4;
              if (b.alpha <= 0.08) sim.bubbles.splice(bi, 1);
            }
          }
          if (now - sim.lastSfxAt > 110) {
            sim.lastSfxAt = now;
            playSalonSfx('water');
            recordAction('Splish splash! Warm water rinses the shampoo super clean!');
          }
        } else if (activeTool === 'dryer') {
          // Real blow-dryer physics pushes hair dramatically away from nozzle & dries wetness!
          const pushDir = cx >= px ? -1 : 1;
          st.swayVel += pushDir * 0.55;
          st.wetness = Math.max(0, st.wetness - 0.14);
          if (now - sim.lastSfxAt > 120) {
            sim.lastSfxAt = now;
            playSalonSfx('dry');
            recordAction('Whoooosh! Warm air makes the hair super fluffy and bouncy!');
          }
        } else if (activeTool === 'comb') {
          st.curl = Math.max(0.02, st.curl - 0.12);
          st.swayVel += vxPointer * 0.02;
          if (now - sim.lastSfxAt > 130) {
            sim.lastSfxAt = now;
            playSalonSfx('brush');
            recordAction('Smooth, silky brushing! Zero tangles left!');
          }
        } else if (activeTool === 'curler') {
          st.curl = Math.min(1, st.curl + 0.14);
          st.wetness = Math.max(0, st.wetness - 0.08);
          st.swayVel += (Math.random() - 0.5) * 0.5;
          if (now - sim.lastSfxAt > 160) {
            sim.lastSfxAt = now;
            playSalonSfx('clip');
            recordAction('Boing! Bouncy princess curls looking adorable!');
          }
        } else if (activeTool === 'dye') {
          st.color = dyeRef.current;
          if (now - sim.lastSfxAt > 120) {
            sim.lastSfxAt = now;
            playSalonSfx('bubble');
            recordAction('Oooh! Gorgeous colorful salon highlights!');
          }
        } else if (activeTool === 'grow') {
          st.length = Math.min(st.maxLength, st.length + 14);
          if (now - sim.lastSfxAt > 130) {
            sim.lastSfxAt = now;
            playSalonSfx('grow');
            recordAction('Sparkle! Magic Grow Tonic makes the hair grow super long!');
          }
        }
      }

      // Emit visual tool stream particles (water drops, wind streaks, dye mist, grow stars!)
      if (activeTool === 'shower') {
        for (let k = 0; k < 4; k++) {
          sim.particles.push({
            x: px + (Math.random() - 0.5) * 26,
            y: py + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 45,
            vy: 150 + Math.random() * 110,
            color: '#7dd3fc',
            r: 3.5 + Math.random() * 2.5,
            life: 0,
            maxLife: 0.45,
            kind: 'drop',
          });
        }
      } else if (activeTool === 'dryer') {
        for (let k = 0; k < 3; k++) {
          sim.particles.push({
            x: px + (Math.random() - 0.5) * 16,
            y: py + (Math.random() - 0.5) * 16,
            vx: (Math.random() - 0.5) * 180,
            vy: -20 + (Math.random() - 0.5) * 60,
            color: 'rgba(255,255,255,0.85)',
            r: 3,
            life: 0,
            maxLife: 0.32,
            kind: 'wind',
          });
        }
      } else if (activeTool === 'dye' || activeTool === 'grow' || (touchedAny && activeTool === 'curler')) {
        for (let k = 0; k < 3; k++) {
          sim.particles.push({
            x: px + (Math.random() - 0.5) * 24,
            y: py + (Math.random() - 0.5) * 24,
            vx: (Math.random() - 0.5) * 55,
            vy: -30 - Math.random() * 45,
            color:
              activeTool === 'dye'
                ? dyeRef.current
                : activeTool === 'grow'
                  ? '#facc15'
                  : '#f472b6',
            r: 4 + Math.random() * 2.5,
            life: 0,
            maxLife: 0.5,
            kind: activeTool === 'curler' ? 'heart' : 'spark',
          });
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const { x, y, w, h } = getCanvasCoords(e);
      const sim = simRef.current;
      sim.pointer = { down: true, x, y, prevX: x, prevY: y, visible: true };
      applyToolInteraction(x, y, w, h, true);
    };

    const onPointerMove = (e: PointerEvent) => {
      const { x, y, w, h } = getCanvasCoords(e);
      const sim = simRef.current;
      sim.pointer.prevX = sim.pointer.x;
      sim.pointer.prevY = sim.pointer.y;
      sim.pointer.x = x;
      sim.pointer.y = y;
      sim.pointer.visible = true;
      if (sim.pointer.down) {
        applyToolInteraction(x, y, w, h, false);
      }
    };

    const onPointerUp = () => {
      simRef.current.pointer.down = false;
    };

    const onPointerLeave = () => {
      simRef.current.pointer.visible = false;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    const drawStrand = (st: HairStrand, w: number, h: number, scaleFactor: number) => {
      const ax = st.anchorX * w;
      const ay = st.anchorY * h;
      const len = st.length * scaleFactor;
      const thick = st.thickness * scaleFactor * (1 - st.wetness * 0.18);
      const ang = st.baseAngle + st.sway;

      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(-ang);

      ctx.lineCap = 'round';
      ctx.lineWidth = thick;
      ctx.strokeStyle = st.color;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      const segs = 10;
      const curlAmp = st.curl * 16 * scaleFactor;
      for (let i = 1; i <= segs; i++) {
        const u = i / segs;
        const sy = u * len;
        const wave = Math.sin(u * Math.PI * 3.4 + st.id * 0.7) * curlAmp * u;
        ctx.lineTo(wave, sy);
      }
      ctx.stroke();

      // Glossy specular highlight (extra bright when wet or freshly brushed!)
      ctx.lineWidth = Math.max(2, thick * 0.28);
      ctx.strokeStyle =
        st.wetness > 0.35
          ? `rgba(210, 240, 255, ${0.35 + st.wetness * 0.35})`
          : 'rgba(255, 255, 255, 0.18)';
      ctx.beginPath();
      ctx.moveTo(-thick * 0.15, len * 0.12);
      ctx.lineTo(-thick * 0.15, len * 0.65);
      ctx.stroke();

      ctx.restore();
    };

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const scaleFactor = Math.min(w, h) / 480;
      const sim = simRef.current;

      if (sim.scissorSnap > 0) sim.scissorSnap = Math.max(0, sim.scissorSnap - dt * 6);

      // Update spring-damper physics on every hair strand!
      for (const st of sim.strands) {
        const springK = 22;
        const damping = 5.4;
        const accel = -springK * st.sway - damping * st.swayVel;
        st.swayVel += accel * dt;
        st.sway += st.swayVel * dt;
        st.sway = Math.max(-1.05, Math.min(1.05, st.sway));
      }

      // Update falling snipped hair locks
      for (let i = sim.falling.length - 1; i >= 0; i--) {
        const fl = sim.falling[i];
        fl.vy += 580 * dt;
        fl.x += fl.vx * dt;
        fl.y += fl.vy * dt;
        fl.rot += fl.vrot * dt;
        fl.life -= dt;
        if (fl.life <= 0 || fl.y > h + 80) sim.falling.splice(i, 1);
      }

      // Update particles
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const p = sim.particles[i];
        p.life += dt;
        if (p.kind === 'drop') p.vy += 320 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life >= p.maxLife) sim.particles.splice(i, 1);
      }

      // ============================================================
      // RENDER BRIGHT SUNLIT HAIR SALON MIRROR STUDIO
      // ============================================================
      ctx.save();
      ctx.scale(dpr, dpr);

      // Cozy pastel salon mirror background with warm vanity bulbs!
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#fff4f8');
      bg.addColorStop(0.65, '#fde8f0');
      bg.addColorStop(1, '#f4dce6');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Arched Vanity Mirror Frame
      ctx.fillStyle = '#fffdf9';
      ctx.strokeStyle = '#e7c6d4';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(w * 0.08, h * 0.05, w * 0.84, h * 0.88, 42);
      ctx.fill();
      ctx.stroke();

      // Salon Cape draped over shoulders
      const capeGrad = ctx.createLinearGradient(w * 0.25, h * 0.72, w * 0.75, h);
      capeGrad.addColorStop(0, '#f472b6');
      capeGrad.addColorStop(1, '#db2777');
      ctx.fillStyle = capeGrad;
      ctx.beginPath();
      ctx.moveTo(w * 0.34, h * 0.74);
      ctx.quadraticCurveTo(w * 0.5, h * 0.70, w * 0.66, h * 0.74);
      ctx.lineTo(w * 0.82, h);
      ctx.lineTo(w * 0.18, h);
      ctx.closePath();
      ctx.fill();

      // 1. Back layer hair strands
      sim.strands.filter((s) => s.layer === 'back').forEach((s) => drawStrand(s, w, h, scaleFactor));

      // 2. Jessica's REAL Face Photo (or Active Cat Portrait!) cleanly centered inside the salon mirror!
      const img = faceImgRef.current;
      const cx = w * 0.5;
      const cy = h * 0.47;
      const headRx = 112 * scaleFactor;
      const headRy = 128 * scaleFactor;

      if (img) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, cy, headRx, headRy, 0, 0, Math.PI * 2);
        ctx.clip();

        const iw = img.naturalWidth || img.width;
        const ih = img.naturalHeight || img.height;
        if (subject === 'jessica') {
          // Frame softly AI-stylized Jessica cleanly so live physics hair strands wrap naturally around her head!
          ctx.drawImage(
            img,
            iw * 0.14,
            ih * 0.12,
            iw * 0.72,
            ih * 0.78,
            cx - headRx * 1.06,
            cy - headRy * 1.04,
            headRx * 2.12,
            headRy * 2.08
          );
        } else {
          // Focus cleanly on the 3D fluffy cat's face & chest ruff with natural proportions
          ctx.drawImage(
            img,
            iw * 0.12,
            ih * 0.02,
            iw * 0.76,
            ih * 0.76,
            cx - headRx * 1.12,
            cy - headRy * 0.98,
            headRx * 2.24,
            headRy * 2.02
          );
        }
        ctx.restore();
      }

      // 3. Front layer hair strands (bangs & cheek-framing locks!)
      sim.strands.filter((s) => s.layer === 'front').forEach((s) => drawStrand(s, w, h, scaleFactor));

      // 4. Puffy Foamy Shampoo Bubbles sitting right on the hair!
      for (const b of sim.bubbles) {
        const bgGrad = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, 1, b.x, b.y, b.r);
        bgGrad.addColorStop(0, `rgba(255,255,255,${b.alpha})`);
        bgGrad.addColorStop(0.7, `rgba(243,232,255,${b.alpha * 0.88})`);
        bgGrad.addColorStop(1, `rgba(236,72,153,${b.alpha * 0.25})`);
        ctx.fillStyle = bgGrad;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(255,255,255,${b.alpha * 0.9})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // 5. Placed Cute Hair Clips & Bows!
      for (const cl of sim.clips) {
        const px = cl.x * w;
        const py = cl.y * h;
        const emoji = CLIP_KINDS.find((k) => k.id === cl.kind)?.emoji || '🎀';
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(cl.rot);
        ctx.font = `${Math.round(32 * scaleFactor)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(emoji, 0, 0);
        ctx.restore();
      }

      // 6. Tumbling Falling Snipped Hair Locks!
      for (const fl of sim.falling) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, fl.life));
        ctx.translate(fl.x, fl.y);
        ctx.rotate(fl.rot);
        ctx.strokeStyle = fl.color;
        ctx.lineWidth = fl.thickness;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -fl.len / 2);
        ctx.lineTo(0, fl.len / 2);
        ctx.stroke();
        ctx.restore();
      }

      // 7. Water droplets, wind streaks, dye mist, sparkles
      for (const p of sim.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (p.kind === 'wind') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.08, p.y - p.vy * 0.08);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 8. Live Animated Tool Cursor following finger/mouse!
      if (sim.pointer.visible) {
        const toolMeta = TOOLS.find((t) => t.id === toolRef.current);
        if (toolMeta) {
          ctx.save();
          ctx.translate(sim.pointer.x, sim.pointer.y);
          if (toolRef.current === 'scissors' && sim.scissorSnap > 0) {
            ctx.rotate(-0.35 * sim.scissorSnap);
            ctx.scale(1.12, 1.12);
          }
          ctx.font = '32px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(toolMeta.emoji, 0, 0);
          ctx.restore();
        }
      }

      ctx.restore();
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [subject]);

  const activeToolMeta = TOOLS.find((t) => t.id === tool)!;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1b1224]/75 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Interactive Hair and Fur Salon"
    >
      <div className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#ead8e2] bg-[#fff9fc] text-[#292130] shadow-2xl">
        {/* Top Salon Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0dfe8] bg-white px-5 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#fde7f3] text-[#d94b75]">
              <Scissors className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#292130]">
                {subject === 'jessica' ? `${ownerName}’s Real Hair Salon` : `${activeCat.name}’s Fluffy Fur Spa`}
              </h2>
              <p className="text-xs font-medium text-[#6f5e7a]">{activeToolMeta.tip}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Switch between Jessica & Cat in 1 tap! */}
            <div className="inline-flex rounded-xl bg-[#f5eaf0] p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setSubject('jessica')}
                className={`rounded-lg px-3 py-1.5 transition-colors ${
                  subject === 'jessica' ? 'bg-white text-[#d94b75] shadow-2xs' : 'text-[#6f5e7a]'
                }`}
              >
                Style {ownerName}
              </button>
              <button
                type="button"
                onClick={() => setSubject('cat')}
                className={`rounded-lg px-3 py-1.5 transition-colors ${
                  subject === 'cat' ? 'bg-white text-[#6d4c9c] shadow-2xs' : 'text-[#6f5e7a]'
                }`}
              >
                Groom {activeCat.name}
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetHair}
              title="Grow & Reset Hair"
              className="rounded-xl border border-[#ead8e2] bg-[#fff5fa] p-2 text-[#6f5e7a] hover:bg-[#fde8f3]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleSnapSalonPhoto}
              title="Take Salon Mirror Photo"
              className="inline-flex items-center gap-1 rounded-xl border border-[#ead8e2] bg-white px-3 py-2 text-xs font-bold text-[#6d4c9c] hover:bg-[#f7f2ff]"
            >
              <Camera className="h-4 w-4" />
              Photo
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close salon"
              className="rounded-xl border border-[#ead8e2] bg-white p-2 text-[#5d5368] hover:bg-[#faf6f0]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Interactive Hair Physics Stage + Right Tool Tray */}
        <div className="grid flex-1 grid-cols-1 overflow-hidden md:grid-cols-[1fr_280px]">
          {/* Left Interactive Mirror Stage */}
          <div className="relative min-h-[370px] flex-1 bg-[#fff4f8] touch-none">
            <canvas
              ref={canvasRef}
              className="block h-full w-full cursor-none select-none"
            />
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-2xl border border-[#f2d6e4] bg-white/95 px-4 py-1.5 text-center text-xs font-bold text-[#292130] shadow-md">
              {reactionText}
            </div>
          </div>

          {/* Right Realistic Salon Tools Shelf */}
          <div className="flex flex-col justify-between gap-3 overflow-y-auto border-t border-[#f0dfe8] bg-white p-4 md:border-t-0 md:border-l">
            <div>
              <div className="mb-2 text-xs font-bold text-[#6d4c9c]">Pick a Salon Tool &amp; Drag on Hair</div>
              <div className="grid grid-cols-3 gap-2">
                {TOOLS.map((t) => {
                  const active = tool === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTool(t.id);
                        setReactionText(t.tip);
                      }}
                      className={`flex flex-col items-center rounded-2xl border-2 px-2 py-2.5 text-center transition-all active:scale-95 ${
                        active
                          ? 'border-[#d94b75] bg-[#fff0f6] shadow-xs'
                          : 'border-[#f1e4ec] bg-[#fffafd] hover:border-[#e3bfd2]'
                      }`}
                    >
                      <span className="text-2xl">{t.emoji}</span>
                      <span className="mt-1 text-[11px] font-bold text-[#292130]">{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Sub-Options for Color Spray or Hair Clips */}
              {tool === 'dye' && (
                <div className="mt-3 rounded-2xl border border-[#f0dfe8] bg-[#fff8fb] p-3">
                  <div className="mb-2 text-xs font-bold text-[#d94b75]">Choose Spray Dye Color</div>
                  <div className="grid grid-cols-3 gap-2">
                    {DYE_SWATCHES.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => setDyeColor(sw.hex)}
                        className={`flex flex-col items-center rounded-xl border-2 p-1.5 text-[10px] font-bold ${
                          dyeColor === sw.hex ? 'border-[#292130] bg-white' : 'border-transparent'
                        }`}
                      >
                        <span
                          className="h-6 w-6 rounded-full border border-black/15"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span className="mt-1 leading-tight">{sw.label.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {tool === 'clips' && (
                <div className="mt-3 rounded-2xl border border-[#f0dfe8] bg-[#fff8fb] p-3">
                  <div className="mb-2 text-xs font-bold text-[#d94b75]">Pick Clip &amp; Tap Hair</div>
                  <div className="grid grid-cols-2 gap-2">
                    {CLIP_KINDS.map((ck) => (
                      <button
                        key={ck.id}
                        type="button"
                        onClick={() => setClipKind(ck.id)}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border-2 py-2 text-xs font-bold ${
                          clipKind === ck.id
                            ? 'border-[#d94b75] bg-white text-[#d94b75]'
                            : 'border-[#f0dfe8] bg-white/70 text-[#5d5368]'
                        }`}
                      >
                        <span className="text-base">{ck.emoji}</span>
                        <span>{ck.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Salon Steps Helper */}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-medium text-[#756482]">
                <span className="inline-flex items-center gap-1">
                  <Droplets className="h-3.5 w-3.5 text-[#38bdf8]" /> Wash &amp; Rinse
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Wind className="h-3.5 w-3.5 text-[#f472b6]" /> Blow Dry
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Wand2 className="h-3.5 w-3.5 text-[#c98617]" /> Cut &amp; Grow
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleFinishSession}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#d94b75] px-4 py-3 text-sm font-bold text-white shadow-md transition-transform hover:bg-[#be3b62] active:scale-95"
            >
              <Check className="h-4 w-4" />
              Finish Makeover! {actionsDone > 0 ? `(+${Math.min(18, 6 + Math.floor(actionsDone / 2))} XP)` : ''}
              <Sparkles className="h-4 w-4 text-[#fde68a]" />
            </button>
          </div>
        </div>

        {/* Instant Salon Mirror Photo Card */}
        {snapshotUrl && (
          <div
            onClick={() => setSnapshotUrl(null)}
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-white bg-white p-4 text-center shadow-2xl"
            >
              <img
                src={snapshotUrl}
                alt="Salon Makeover Snapshot"
                className="w-full rounded-2xl border border-[#f0dfe8]"
              />
              <div className="mt-3 flex items-center justify-center gap-2">
                <a
                  href={snapshotUrl}
                  download={`${subject}-salon-look.png`}
                  className="rounded-xl bg-[#d94b75] px-4 py-2 text-xs font-bold text-white hover:bg-[#be3b62]"
                >
                  Save Photo
                </a>
                <button
                  type="button"
                  onClick={() => setSnapshotUrl(null)}
                  className="rounded-xl border border-[#e6dccf] px-4 py-2 text-xs font-bold text-[#5d5368]"
                >
                  Keep Styling
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
