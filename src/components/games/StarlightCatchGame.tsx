import { RotateCcw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdventureLevel, AdventureProgress, LangMode, RealmInfo } from '../../data/adventureData';
import { WarriorCat } from '../../types';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface StarlightCatchGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  cat: WarriorCat;
  equipped: AdventureProgress['equippedAccessories'];
  lang: LangMode;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

interface FlyingFruit {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  vrot: number;
  kind: 'strawberry' | 'peach' | 'blueberry' | 'watermelon' | 'starfruit' | 'burr';
  color: string;
  innerColor: string;
  sliced: boolean;
}

interface FruitHalf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  vrot: number;
  color: string;
  innerColor: string;
  side: -1 | 1;
  life: number;
}

interface SlashPoint {
  x: number;
  y: number;
  life: number;
}

interface JuiceDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  r: number;
  life: number;
}

interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const FRUIT_CATALOG = [
  { kind: 'strawberry' as const, color: '#ef4444', innerColor: '#fca5a5', r: 30 },
  { kind: 'peach' as const, color: '#fb923c', innerColor: '#fed7aa', r: 32 },
  { kind: 'blueberry' as const, color: '#6366f1', innerColor: '#c7d2fe', r: 28 },
  { kind: 'watermelon' as const, color: '#16a34a', innerColor: '#fb7185', r: 36 },
  { kind: 'starfruit' as const, color: '#facc15', innerColor: '#fef9c3', r: 31 },
];

export function StarlightCatchGame({
  level,
  realm,
  onGoalReached,
  onExit,
}: StarlightCatchGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [slicedCount, setSlicedCount] = useState(0);
  const [comboText, setComboText] = useState<string | null>(null);
  const [status, setStatus] = useState<'playing' | 'won'>('playing');

  const finishedRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);
  const pointerDownRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);

  const simRef = useRef({
    fruits: [] as FlyingFruit[],
    halves: [] as FruitHalf[],
    trail: [] as SlashPoint[],
    drops: [] as JuiceDrop[],
    popups: [] as FloatingPopup[],
    slicedCount: 0,
    spawnTimer: 0.4,
    nextId: 1,
    swipeSlices: 0,
    swipeWindow: 0,
  });

  useEffect(() => {
    return () => {
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, []);

  const finishRound = useCallback(
    (finalScore: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setStatus('won');
      playBattleSfx('victory');
      const stars =
        finalScore >= level.targetCount
          ? 3
          : finalScore >= Math.ceil(level.targetCount * 0.6)
            ? 2
            : 1;
      finishTimerRef.current = window.setTimeout(() => onGoalReached(stars), 850);
    },
    [level.targetCount, onGoalReached]
  );

  const resetGame = () => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    finishedRef.current = false;
    simRef.current = {
      fruits: [],
      halves: [],
      trail: [],
      drops: [],
      popups: [],
      slicedCount: 0,
      spawnTimer: 0.3,
      nextId: 1,
      swipeSlices: 0,
      swipeWindow: 0,
    };
    setSlicedCount(0);
    setComboText(null);
    setStatus('playing');
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(320, Math.round(rect.width * dpr));
      canvas.height = Math.max(320, Math.round(rect.height * dpr));
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const sliceAt = (x1: number, y1: number, x2: number, y2: number) => {
      if (finishedRef.current) return;
      const s = simRef.current;
      const distSeg = (px: number, py: number) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len2 = dx * dx + dy * dy;
        if (len2 === 0) return Math.hypot(px - x1, py - y1);
        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
        return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
      };

      let hitThisMove = 0;
      for (const f of s.fruits) {
        if (f.sliced) continue;
        if (distSeg(f.x, f.y) <= f.r + 14) {
          f.sliced = true;
          if (f.kind === 'burr') {
            playBattleSfx('hurt');
            s.popups.push({ x: f.x, y: f.y, text: 'Ouch! Burr!', color: '#f43f5e', life: 0.9 });
            for (let k = 0; k < 12; k++) {
              const a = Math.random() * Math.PI * 2;
              s.drops.push({
                x: f.x,
                y: f.y,
                vx: Math.cos(a) * 140,
                vy: Math.sin(a) * 140,
                color: '#78350f',
                r: 4,
                life: 0.55,
              });
            }
          } else {
            hitThisMove += 1;
            const bonus = f.kind === 'starfruit' ? 2 : 1;
            s.slicedCount += bonus;
            setSlicedCount(s.slicedCount);
            playBattleSfx('correct');

            // Split into 2 spinning fruit halves!
            ([-1, 1] as const).forEach((side) => {
              s.halves.push({
                x: f.x + side * 8,
                y: f.y,
                vx: f.vx + side * (95 + Math.random() * 55),
                vy: f.vy - 65,
                r: f.r,
                rot: f.rot,
                vrot: side * 4.5,
                color: f.color,
                innerColor: f.innerColor,
                side,
                life: 1.1,
              });
            });

            // Juicy splash droplets!
            for (let k = 0; k < 14; k++) {
              const a = Math.random() * Math.PI * 2;
              const spd = 80 + Math.random() * 190;
              s.drops.push({
                x: f.x,
                y: f.y,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd - 40,
                color: k % 2 === 0 ? f.color : f.innerColor,
                r: 3 + Math.random() * 5,
                life: 0.65,
              });
            }

            s.popups.push({
              x: f.x,
              y: f.y - 12,
              text: bonus === 2 ? '+2 Star!' : '+1',
              color: bonus === 2 ? '#facc15' : '#ffffff',
              life: 0.75,
            });

            if (s.slicedCount >= level.targetCount) {
              finishRound(s.slicedCount);
            }
          }
        }
      }

      if (hitThisMove > 0) {
        s.swipeSlices += hitThisMove;
        s.swipeWindow = 0.22;
        if (s.swipeSlices >= 3) {
          setComboText(`${s.swipeSlices}x Ninja Combo!`);
          s.popups.push({
            x: x2,
            y: y2 - 28,
            text: `${s.swipeSlices}x COMBO!`,
            color: '#fde047',
            life: 1.0,
          });
        }
      }
    };

    const getLocalPos = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const onDown = (e: PointerEvent) => {
      pointerDownRef.current = true;
      const pt = getLocalPos(e);
      lastPosRef.current = pt;
      simRef.current.trail.push({ x: pt.x, y: pt.y, life: 0.22 });
      // Also allow quick tap-slicing on iPad!
      sliceAt(pt.x - 6, pt.y - 6, pt.x + 6, pt.y + 6);
    };

    const onMove = (e: PointerEvent) => {
      if (!pointerDownRef.current) return;
      const pt = getLocalPos(e);
      const prev = lastPosRef.current || pt;
      simRef.current.trail.push({ x: pt.x, y: pt.y, life: 0.22 });
      sliceAt(prev.x, prev.y, pt.x, pt.y);
      lastPosRef.current = pt;
    };

    const onUp = () => {
      pointerDownRef.current = false;
      lastPosRef.current = null;
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const s = simRef.current;

      if (s.swipeWindow > 0) {
        s.swipeWindow -= dt;
        if (s.swipeWindow <= 0) {
          s.swipeSlices = 0;
          setComboText(null);
        }
      }

      // Spawn juicy waves of 2-3 fruits launching upward in smooth arcs!
      const diffScale = Math.max(0.62, Math.min(1.35, level.speedScale));
      const fruitGravity = 470 * diffScale;
      if (!finishedRef.current) {
        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          const waveCount = 2 + (Math.random() < 0.45 ? 1 : 0);
          for (let k = 0; k < waveCount; k++) {
            const isBurr = k === waveCount - 1 && Math.random() < (diffScale < 0.85 ? 0.08 : 0.15);
            const x = w * (0.18 + Math.random() * 0.64);
            const towardCenter = (w * 0.5 - x) * (0.38 + Math.random() * 0.35);
            const peakVy = -(Math.sqrt(2 * fruitGravity * (h * (0.64 + Math.random() * 0.2))));
            if (isBurr) {
              s.fruits.push({
                id: s.nextId++,
                x,
                y: h + 35,
                vx: towardCenter,
                vy: peakVy,
                r: 25,
                rot: 0,
                vrot: (Math.random() - 0.5) * 3,
                kind: 'burr',
                color: '#78350f',
                innerColor: '#451a03',
                sliced: false,
              });
            } else {
              const spec = FRUIT_CATALOG[Math.floor(Math.random() * FRUIT_CATALOG.length)];
              s.fruits.push({
                id: s.nextId++,
                x,
                y: h + 35,
                vx: towardCenter,
                vy: peakVy,
                r: spec.r + (diffScale < 0.85 ? 4 : 0),
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 2.8,
                kind: spec.kind,
                color: spec.color,
                innerColor: spec.innerColor,
                sliced: false,
              });
            }
          }
          s.spawnTimer = (1.35 + Math.random() * 0.55) / Math.max(0.75, diffScale);
        }
      }

      // Update fruits, halves, droplets, trail, popups
      for (let i = s.fruits.length - 1; i >= 0; i--) {
        const f = s.fruits[i];
        f.x += f.vx * dt;
        f.vy += fruitGravity * dt;
        f.y += f.vy * dt;
        f.rot += f.vrot * dt;
        if (f.sliced || f.y > h + 90) s.fruits.splice(i, 1);
      }
      for (let i = s.halves.length - 1; i >= 0; i--) {
        const hf = s.halves[i];
        hf.x += hf.vx * dt;
        hf.vy += 680 * dt;
        hf.y += hf.vy * dt;
        hf.rot += hf.vrot * dt;
        hf.life -= dt;
        if (hf.life <= 0 || hf.y > h + 90) s.halves.splice(i, 1);
      }
      for (let i = s.drops.length - 1; i >= 0; i--) {
        const d = s.drops[i];
        d.x += d.vx * dt;
        d.vy += 420 * dt;
        d.y += d.vy * dt;
        d.life -= dt;
        if (d.life <= 0) s.drops.splice(i, 1);
      }
      for (let i = s.trail.length - 1; i >= 0; i--) {
        s.trail[i].life -= dt;
        if (s.trail[i].life <= 0) s.trail.splice(i, 1);
      }
      for (let i = s.popups.length - 1; i >= 0; i--) {
        const p = s.popups[i];
        p.y -= 44 * dt;
        p.life -= dt;
        if (p.life <= 0) s.popups.splice(i, 1);
      }

      // -------------------------------------------------------------
      // RENDER WOODEN DOJO FRUIT-NINJA BOARD
      // -------------------------------------------------------------
      ctx.save();
      ctx.scale(dpr, dpr);

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#4a2e1f');
      bg.addColorStop(0.5, '#633e29');
      bg.addColorStop(1, '#3d2417');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle wooden dojo planks
      ctx.strokeStyle = 'rgba(255, 224, 180, 0.08)';
      ctx.lineWidth = 2;
      for (let y = 52; y < h; y += 56) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Draw splash droplets
      s.drops.forEach((d) => {
        ctx.globalAlpha = Math.max(0, d.life / 0.65);
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Draw sliced fruit halves
      s.halves.forEach((hf) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, hf.life));
        ctx.translate(hf.x, hf.y);
        ctx.rotate(hf.rot);
        ctx.beginPath();
        ctx.arc(0, 0, hf.r, hf.side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5, hf.side === -1 ? Math.PI * 1.5 : Math.PI * 0.5);
        ctx.closePath();
        ctx.fillStyle = hf.color;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, hf.r * 0.78, hf.side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5, hf.side === -1 ? Math.PI * 1.5 : Math.PI * 0.5);
        ctx.closePath();
        ctx.fillStyle = hf.innerColor;
        ctx.fill();
        ctx.restore();
      });

      // Draw whole flying fruits
      s.fruits.forEach((f) => {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);

        if (f.kind === 'burr') {
          // Prickly pine burr (avoid!)
          ctx.fillStyle = '#5c2d16';
          ctx.beginPath();
          for (let i = 0; i < 16; i++) {
            const rad = i % 2 === 0 ? f.r + 6 : f.r - 4;
            const a = (i * Math.PI) / 8;
            const px = Math.cos(a) * rad;
            const py = Math.sin(a) * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#f43f5e';
          ctx.font = 'bold 16px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✕', 0, 1);
        } else {
          // Glossy shaded fruit body
          const grad = ctx.createRadialGradient(-f.r * 0.3, -f.r * 0.3, 4, 0, 0, f.r);
          grad.addColorStop(0, f.innerColor);
          grad.addColorStop(0.55, f.color);
          grad.addColorStop(1, '#1f1626');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, f.r, 0, Math.PI * 2);
          ctx.fill();
          // Cute green leaf on top
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.ellipse(4, -f.r + 2, 10, 5, -0.45, 0, Math.PI * 2);
          ctx.fill();
          // Glossy shine
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.ellipse(-f.r * 0.32, -f.r * 0.3, f.r * 0.22, f.r * 0.12, -0.5, 0, Math.PI * 2);
          ctx.fill();
          if (f.kind === 'starfruit') {
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 18px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('★', 0, 1);
          }
        }
        ctx.restore();
      });

      // Glowing Silver-Gold Claw Slash Blade Trail!
      if (s.trail.length >= 2) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < s.trail.length; i++) {
          const p0 = s.trail[i - 1];
          const p1 = s.trail[i];
          const alpha = Math.max(0, p1.life / 0.22);
          ctx.strokeStyle = `rgba(255, 251, 214, ${alpha})`;
          ctx.lineWidth = 4 + alpha * 12;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }

      // Score popups
      s.popups.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
        ctx.font = '800 22px ui-rounded, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      });

      ctx.restore();
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [finishRound, level.targetCount]);

  return (
    <div className="flex w-full flex-1 flex-col">
      {/* Top HUD — Zero Timer */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e6dccf] bg-white px-5 py-3">
        <div>
          <div className="text-xs font-medium text-[#7f748c]">
            Level {level.id} · {realm.name}
          </div>
          <h2 className="font-display text-xl font-bold text-[#292130]">{level.title}</h2>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#292130]">
            <Sparkles className="h-4 w-4 text-[#c98617]" />
            <span className="font-num text-base">
              {slicedCount}/{level.targetCount}
            </span>
            {comboText && (
              <span className="ml-1 text-xs font-bold text-[#d94b75]">· {comboText}</span>
            )}
          </div>

          <button
            type="button"
            onClick={resetGame}
            aria-label="Restart"
            className="rounded-xl border border-[#e6dccf] bg-[#faf6f0] p-2 text-[#5d5368] hover:bg-[#f3ece2]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onExit}
            className="whitespace-nowrap rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-4 py-2 text-sm font-semibold text-[#5d5368] hover:bg-[#f3ece2]"
          >
            Back to Map
          </button>
        </div>
      </div>

      {/* Swipe Fruit-Ninja Stage */}
      <div className="relative flex min-h-[430px] flex-1 overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#4a2e1f] shadow-sm touch-none">
        <canvas ref={canvasRef} className="block h-full w-full cursor-crosshair select-none" />

        <div className="pointer-events-none absolute bottom-3 left-4 rounded-xl bg-black/45 px-3 py-1 text-xs font-medium text-white/95">
          Swipe across flying berries to slice them · Dodge brown burrs!
        </div>

        {status === 'won' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
            <div className="rounded-3xl border border-[#e6dccf] bg-white px-8 py-5 text-center shadow-xl">
              <div className="font-display text-2xl font-bold text-[#2c8a67]">
                Berry Ninja Master!
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
