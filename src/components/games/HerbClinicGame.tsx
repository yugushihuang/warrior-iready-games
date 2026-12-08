import { RotateCcw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdventureLevel, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface HerbClinicGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

// 8 adorable Suika Cat Merge tiers (tiny Berry -> Golden Firestar!)
const CAT_TIERS = [
  { name: 'Daisy', r: 17, bg: '#fef08a', ring: '#eab308', face: '#854d0e', pts: 6 },
  { name: 'Berry', r: 22, bg: '#fda4af', ring: '#e11d48', face: '#881337', pts: 12 },
  { name: 'Mintkit', r: 28, bg: '#86efac', ring: '#16a34a', face: '#14532d', pts: 20 },
  { name: 'Dewkit', r: 34, bg: '#93c5fd', ring: '#2563eb', face: '#1e3a8a', pts: 32 },
  { name: 'Blossom', r: 41, bg: '#f9a8d4', ring: '#db2777', face: '#831843', pts: 48 },
  { name: 'Mooncat', r: 49, bg: '#c4b5fd', ring: '#7c3aed', face: '#4c1d95', pts: 70 },
  { name: 'Leafstar', r: 58, bg: '#fdba74', ring: '#ea580c', face: '#7c2d12', pts: 100 },
  { name: 'Firestar', r: 68, bg: '#fde047', ring: '#ca8a04', face: '#713f12', pts: 150 },
];

interface CatBall {
  id: number;
  tier: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  merged?: boolean;
}

interface PopSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  r: number;
  life: number;
}

export function HerbClinicGame({ level, realm, onGoalReached, onExit }: HerbClinicGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [nextTier, setNextTier] = useState(0);
  const [status, setStatus] = useState<'playing' | 'won'>('playing');

  const finishedRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);
  const simRef = useRef({
    balls: [] as CatBall[],
    sparks: [] as PopSpark[],
    aimX: 0.5, // normalized inside box 0..1
    curTier: 0,
    nextTier: 1,
    cooldown: 0,
    score: 0,
    nextId: 1,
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
          : finalScore >= Math.ceil(level.targetCount * 0.55)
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
      balls: [],
      sparks: [],
      aimX: 0.5,
      curTier: 0,
      nextTier: 1,
      cooldown: 0,
      score: 0,
      nextId: 1,
    };
    setScore(0);
    setNextTier(1);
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
      canvas.height = Math.max(380, Math.round(rect.height * dpr));
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const getBox = (w: number, h: number) => {
      const boxW = Math.min(390, w - 32);
      const left = (w - boxW) / 2;
      const top = 66;
      const bottom = h - 18;
      return { boxW, left, right: left + boxW, top, bottom };
    };

    const updateAim = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const box = getBox(rect.width, rect.height);
      const px = e.clientX - rect.left;
      simRef.current.aimX = Math.max(0.06, Math.min(0.94, (px - box.left) / box.boxW));
    };

    const dropBall = (e: PointerEvent) => {
      if (finishedRef.current) return;
      updateAim(e);
      const s = simRef.current;
      if (s.cooldown > 0) return;

      const rect = canvas.getBoundingClientRect();
      const box = getBox(rect.width, rect.height);
      const spec = CAT_TIERS[s.curTier];
      const dropX = Math.max(
        box.left + spec.r + 4,
        Math.min(box.right - spec.r - 4, box.left + s.aimX * box.boxW)
      );

      s.balls.push({
        id: s.nextId++,
        tier: s.curTier,
        x: dropX,
        y: box.top - 10,
        vx: (Math.random() - 0.5) * 14,
        vy: 30,
        r: spec.r,
      });
      s.cooldown = 0.34;
      s.curTier = s.nextTier;
      s.nextTier = Math.floor(Math.random() * 4);
      setNextTier(s.nextTier);
      playBattleSfx('jump');
    };

    canvas.addEventListener('pointermove', updateAim);
    canvas.addEventListener('pointerdown', updateAim);
    canvas.addEventListener('pointerup', dropBall);

    const drawCuteCatBall = (x: number, y: number, tierIdx: number) => {
      const spec = CAT_TIERS[tierIdx];
      const r = spec.r;
      ctx.save();
      ctx.translate(x, y);

      // Cute cat ears on top of the round plush ball!
      ctx.fillStyle = spec.ring;
      ctx.beginPath();
      ctx.moveTo(-r * 0.68, -r * 0.52);
      ctx.lineTo(-r * 0.82, -r * 1.12);
      ctx.lineTo(-r * 0.22, -r * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(r * 0.68, -r * 0.52);
      ctx.lineTo(r * 0.82, -r * 1.12);
      ctx.lineTo(r * 0.22, -r * 0.85);
      ctx.closePath();
      ctx.fill();

      // Main plush sphere
      const grad = ctx.createRadialGradient(-r * 0.28, -r * 0.32, r * 0.1, 0, 0, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.28, spec.bg);
      grad.addColorStop(1, spec.ring);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Adorable kawaii cat eyes, rosy cheeks & ":3" smile
      ctx.fillStyle = spec.face;
      ctx.beginPath();
      ctx.arc(-r * 0.32, -r * 0.08, Math.max(2.4, r * 0.11), 0, Math.PI * 2);
      ctx.arc(r * 0.32, -r * 0.08, Math.max(2.4, r * 0.11), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-r * 0.36, -r * 0.13, Math.max(1.1, r * 0.045), 0, Math.PI * 2);
      ctx.arc(r * 0.28, -r * 0.13, Math.max(1.1, r * 0.045), 0, Math.PI * 2);
      ctx.fill();

      // Rosy cheeks
      ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.48, r * 0.12, r * 0.14, r * 0.08, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.48, r * 0.12, r * 0.14, r * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tiny cat nose & mouth
      ctx.strokeStyle = spec.face;
      ctx.lineWidth = Math.max(1.5, r * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-r * 0.1, r * 0.15, r * 0.1, 0, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.1, r * 0.15, r * 0.1, 0, Math.PI);
      ctx.stroke();

      ctx.restore();
    };

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const box = getBox(w, h);
      const s = simRef.current;

      if (s.cooldown > 0) s.cooldown = Math.max(0, s.cooldown - dt);

      // 2D Circle Physics & Suika Merging (4 sub-iterations for rock-solid stacking!)
      const subSteps = 4;
      const subDt = dt / subSteps;
      const newlySpawned: CatBall[] = [];

      for (let iter = 0; iter < subSteps; iter++) {
        for (const b of s.balls) {
          if (b.merged) continue;
          b.vy += 860 * subDt;
          b.x += b.vx * subDt;
          b.y += b.vy * subDt;
          b.vx *= 0.996;
          b.vy *= 0.996;

          // Wall & wooden basket floor bounce
          if (b.x - b.r < box.left) {
            b.x = box.left + b.r;
            b.vx = Math.abs(b.vx) * 0.45;
          } else if (b.x + b.r > box.right) {
            b.x = box.right - b.r;
            b.vx = -Math.abs(b.vx) * 0.45;
          }
          if (b.y + b.r > box.bottom) {
            b.y = box.bottom - b.r;
            b.vy = -Math.abs(b.vy) * 0.25;
            b.vx *= 0.92;
          }
        }

        // Pairwise circle collisions & matching-tier MERGE!
        for (let i = 0; i < s.balls.length; i++) {
          const a = s.balls[i];
          if (a.merged) continue;
          for (let j = i + 1; j < s.balls.length; j++) {
            const b = s.balls[j];
            if (b.merged) continue;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.hypot(dx, dy);
            const minDist = a.r + b.r;

            if (dist < minDist) {
              // SAME TIER -> POP & MERGE INTO BIGGER CAT!!
              if (a.tier === b.tier && a.tier < CAT_TIERS.length - 1) {
                a.merged = true;
                b.merged = true;
                const nextT = a.tier + 1;
                const spec = CAT_TIERS[nextT];
                const mx = (a.x + b.x) / 2;
                const my = (a.y + b.y) / 2;
                newlySpawned.push({
                  id: s.nextId++,
                  tier: nextT,
                  x: Math.max(box.left + spec.r, Math.min(box.right - spec.r, mx)),
                  y: Math.min(box.bottom - spec.r, my),
                  vx: (a.vx + b.vx) * 0.35,
                  vy: -130,
                  r: spec.r,
                });
                s.score += spec.pts;
                setScore(s.score);
                playBattleSfx('correct');

                for (let k = 0; k < 12; k++) {
                  const ang = (Math.PI * 2 * k) / 12;
                  s.sparks.push({
                    x: mx,
                    y: my,
                    vx: Math.cos(ang) * (90 + Math.random() * 90),
                    vy: Math.sin(ang) * (90 + Math.random() * 90),
                    color: k % 2 === 0 ? spec.bg : spec.ring,
                    r: 4 + Math.random() * 4,
                    life: 0.55,
                  });
                }

                if (s.score >= level.targetCount) {
                  finishRound(s.score);
                }
                continue;
              }

              // Elastic separation
              const nx = dist > 0.001 ? dx / dist : 1;
              const ny = dist > 0.001 ? dy / dist : 0;
              const overlap = minDist - dist;
              const totalMass = a.r * a.r + b.r * b.r;
              const ratioA = (b.r * b.r) / totalMass;
              const ratioB = (a.r * a.r) / totalMass;

              a.x -= nx * overlap * ratioA;
              a.y -= ny * overlap * ratioA;
              b.x += nx * overlap * ratioB;
              b.y += ny * overlap * ratioB;

              const rvx = b.vx - a.vx;
              const rvy = b.vy - a.vy;
              const velAlongNormal = rvx * nx + rvy * ny;
              if (velAlongNormal < 0) {
                const impulse = -1.18 * velAlongNormal;
                a.vx -= impulse * nx * ratioA;
                a.vy -= impulse * ny * ratioA;
                b.vx += impulse * nx * ratioB;
                b.vy += impulse * ny * ratioB;
              }
            }
          }
        }
      }

      if (newlySpawned.length > 0) {
        s.balls = s.balls.filter((b) => !b.merged).concat(newlySpawned);
      }

      // Gentle overflow helper: if stacked way past top, clear smallest balls so kids keep having fun!
      const overflowing = s.balls.filter((b) => b.y - b.r < box.top - 10 && Math.abs(b.vy) < 20);
      if (overflowing.length >= 2) {
        s.balls = s.balls.filter((b) => b.tier >= 2);
      }

      // Sparks
      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) s.sparks.splice(i, 1);
      }

      // -------------------------------------------------------------
      // RENDER COZY WOODEN SUIKA BASKET
      // -------------------------------------------------------------
      ctx.save();
      ctx.scale(dpr, dpr);

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#fff7ed');
      bg.addColorStop(1, '#fce7f3');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Wooden container basket
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.roundRect(box.left, box.top, box.boxW, box.bottom - box.top, 18);
      ctx.fill();
      ctx.strokeStyle = '#c49a6c';
      ctx.lineWidth = 6;
      ctx.stroke();

      // Aim drop guide line & held cat ball
      const curSpec = CAT_TIERS[s.curTier];
      const holdX = Math.max(
        box.left + curSpec.r + 4,
        Math.min(box.right - curSpec.r - 4, box.left + s.aimX * box.boxW)
      );
      ctx.strokeStyle = 'rgba(217, 75, 117, 0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(holdX, box.top - 14);
      ctx.lineTo(holdX, box.bottom);
      ctx.stroke();
      ctx.setLineDash([]);

      if (s.cooldown <= 0) {
        drawCuteCatBall(holdX, box.top - 26, s.curTier);
      }

      // Dropped balls
      s.balls.forEach((b) => drawCuteCatBall(b.x, b.y, b.tier));

      // Merge confetti sparks
      s.sparks.forEach((sp) => {
        ctx.globalAlpha = Math.max(0, sp.life / 0.55);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      ctx.restore();
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointermove', updateAim);
      canvas.removeEventListener('pointerdown', updateAim);
      canvas.removeEventListener('pointerup', dropBall);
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
          <div className="hidden items-center gap-1.5 text-xs font-semibold text-[#5d5368] sm:flex">
            <span>Next:</span>
            <span
              className="inline-block h-4 w-4 rounded-full border-2"
              style={{
                backgroundColor: CAT_TIERS[nextTier].bg,
                borderColor: CAT_TIERS[nextTier].ring,
              }}
            />
            <span>{CAT_TIERS[nextTier].name}</span>
          </div>

          <div className="flex items-center gap-1.5 text-sm font-bold text-[#d94b75]">
            <Sparkles className="h-4 w-4 text-[#c98617]" />
            <span className="font-num text-base">
              {score}/{level.targetCount}
            </span>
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

      {/* Suika Cat Merge Stage */}
      <div className="relative flex min-h-[460px] flex-1 overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#fff7ed] shadow-sm touch-none">
        <canvas ref={canvasRef} className="block h-full w-full cursor-pointer select-none" />

        <div className="pointer-events-none absolute bottom-3 left-4 rounded-xl bg-[#292130]/75 px-3 py-1 text-xs font-medium text-white">
          Tap or slide to drop · Touch matching cats to merge bigger ones!
        </div>

        {status === 'won' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#292130]/30">
            <div className="rounded-3xl border border-[#e6dccf] bg-white px-8 py-5 text-center shadow-xl">
              <div className="font-display text-2xl font-bold text-[#d94b75]">
                Mega Cat Merge Complete!
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
