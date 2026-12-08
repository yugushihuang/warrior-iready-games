import { Heart, RotateCcw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdventureLevel, AdventureProgress, LangMode, RealmInfo } from '../../data/adventureData';
import { WarriorCat } from '../../types';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface ForestLeapGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  cat: WarriorCat;
  equipped: AdventureProgress['equippedAccessories'];
  lang: LangMode;
  onGoalReached: (starsEarned: number) => void;
  onEarnBonusCoins?: (coins: number) => void;
  onExit: () => void;
}

interface Pillar {
  x: number;
  gapY: number;
  gapH: number;
  passed: boolean;
  starCollected: boolean;
  starOffsetY: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

export function ForestLeapGame({
  level,
  realm,
  cat,
  onGoalReached,
  onEarnBonusCoins,
  onExit,
}: ForestLeapGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [started, setStarted] = useState(false);
  const [status, setStatus] = useState<'playing' | 'won'>('playing');

  const finishedRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);
  const stateRef = useRef({
    catY: 200,
    catVy: 0,
    wingPhase: 0,
    invuln: 0,
    scroll: 0,
    score: 0,
    hearts: 3,
    started: false,
    pillars: [] as Pillar[],
    particles: [] as Particle[],
    clouds: [
      { x: 120, y: 65, r: 34 },
      { x: 380, y: 48, r: 42 },
      { x: 670, y: 78, r: 30 },
    ],
  });

  useEffect(() => {
    return () => {
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, []);

  const finishRound = useCallback(
    (finalScore: number, finalHearts: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setStatus('won');
      playBattleSfx('victory');
      const stars =
        finalScore >= level.targetCount && finalHearts >= 2
          ? 3
          : finalScore >= Math.ceil(level.targetCount * 0.6)
            ? 2
            : 1;
      finishTimerRef.current = window.setTimeout(() => onGoalReached(stars), 850);
    },
    [level.targetCount, onGoalReached]
  );

  const spawnBurst = (x: number, y: number, color: string, count = 10) => {
    const s = stateRef.current;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 70 + Math.random() * 140;
      s.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        size: 4 + Math.random() * 4,
        life: 0.65,
      });
    }
  };

  const resetGame = useCallback(() => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    finishedRef.current = false;
    stateRef.current = {
      catY: 200,
      catVy: 0,
      wingPhase: 0,
      invuln: 0,
      scroll: 0,
      score: 0,
      hearts: 3,
      started: false,
      pillars: [],
      particles: [],
      clouds: [
        { x: 120, y: 65, r: 34 },
        { x: 380, y: 48, r: 42 },
        { x: 670, y: 78, r: 30 },
      ],
    };
    setScore(0);
    setHearts(3);
    setStarted(false);
    setStatus('playing');
  }, []);

  const flap = useCallback(() => {
    if (finishedRef.current) return;
    const s = stateRef.current;
    if (!s.started) {
      s.started = true;
      setStarted(true);
    }
    s.catVy = -335;
    s.wingPhase = 1;
    playBattleSfx('jump');
    spawnBurst(150, s.catY + 14, '#fef08a', 5);
  }, []);

  // Keyboard support (Space / Up Arrow) alongside touch/click
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        flap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flap]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(320, Math.round(rect.width * dpr));
      canvas.height = Math.max(280, Math.round(rect.height * dpr));
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const groundH = 54;
      const catX = Math.min(180, w * 0.24);
      const catR = 23;
      const s = stateRef.current;

      // Update physics
      if (!s.started) {
        s.catY = (h - groundH) * 0.46 + Math.sin(now / 260) * 10;
      } else if (!finishedRef.current) {
        const diffScale = Math.max(0.6, Math.min(1.35, level.speedScale));
        s.catVy += (660 + 180 * diffScale) * dt;
        s.catVy = Math.min(370, s.catVy);
        s.catY += s.catVy * dt;
        s.wingPhase = Math.max(0, s.wingPhase - dt * 3.8);
        if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);

        const speed = 152 * diffScale;
        s.scroll += speed * dt;

        // Soft ceiling & bouncy meadow floor
        if (s.catY < catR + 8) {
          s.catY = catR + 8;
          s.catVy = 30;
        }
        if (s.catY > h - groundH - catR) {
          s.catY = h - groundH - catR;
          s.catVy = -250;
          playBattleSfx('jump');
        }

        // Spawn kid-friendly generous mossy pillars
        const spacing = Math.round(290 / Math.max(0.85, Math.min(1.15, diffScale)));
        const lastPillar = s.pillars[s.pillars.length - 1];
        if (!lastPillar || w - lastPillar.x >= spacing) {
          const extraEasyGap = diffScale < 0.85 ? 24 : 0;
          const gapH = Math.max(168, Math.min(205, (h - groundH) * 0.45 + extraEasyGap));
          const minY = gapH / 2 + 42;
          const maxY = h - groundH - gapH / 2 - 42;
          const gapY = minY + Math.random() * Math.max(20, maxY - minY);
          s.pillars.push({
            x: w + 60,
            gapY,
            gapH,
            passed: false,
            starCollected: false,
            starOffsetY: (Math.random() - 0.5) * (gapH * 0.34),
          });
        }

        // Update pillars & collisions
        const pillarW = 62;
        for (let i = s.pillars.length - 1; i >= 0; i--) {
          const p = s.pillars[i];
          p.x -= speed * dt;

          // Collect floating golden star inside pillar gap!
          if (!p.starCollected) {
            const starX = p.x + pillarW / 2;
            const starY = p.gapY + p.starOffsetY;
            if (Math.hypot(catX - starX, s.catY - starY) < catR + 20) {
              p.starCollected = true;
              playBattleSfx('correct');
              spawnBurst(starX, starY, '#fbbf24', 10);
              onEarnBonusCoins?.(2);
            }
          }

          // Pass pillar = +1 point
          if (!p.passed && p.x + pillarW < catX - catR) {
            p.passed = true;
            s.score += 1;
            setScore(s.score);
            playBattleSfx('correct');
            spawnBurst(catX + 12, s.catY - 12, '#34d399', 8);
            if (s.score >= level.targetCount) {
              finishRound(s.score, s.hearts);
            }
          }

          // Check pillar collision (forgiving inner hitbox + bouncy StarClan shield!)
          if (s.invuln <= 0 && catX + catR - 6 > p.x && catX - catR + 6 < p.x + pillarW) {
            const topBottom = p.gapY - p.gapH / 2;
            const botTop = p.gapY + p.gapH / 2;
            if (s.catY - catR + 6 < topBottom || s.catY + catR - 6 > botTop) {
              s.invuln = 1.4;
              s.catY = p.gapY;
              s.catVy = -190;
              s.hearts = Math.max(1, s.hearts - 1);
              setHearts(s.hearts);
              playBattleSfx('hurt');
              spawnBurst(catX, s.catY, '#f43f5e', 14);
            }
          }

          if (p.x + pillarW < -40) {
            s.pillars.splice(i, 1);
          }
        }
      }

      // Update clouds & particles
      s.clouds.forEach((c) => {
        c.x -= 22 * dt;
        if (c.x < -80) c.x = w + 80;
      });
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      // -------------------------------------------------------------
      // RENDER
      // -------------------------------------------------------------
      ctx.save();
      ctx.scale(dpr, dpr);

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h - groundH);
      sky.addColorStop(0, realm.skyTop);
      sky.addColorStop(1, realm.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Soft puffy clouds
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      s.clouds.forEach((c) => {
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.arc(c.x + c.r * 0.75, c.y + 4, c.r * 0.72, 0, Math.PI * 2);
        ctx.arc(c.x - c.r * 0.7, c.y + 6, c.r * 0.65, 0, Math.PI * 2);
        ctx.fill();
      });

      // Rolling distant forest hills
      ctx.fillStyle = 'rgba(63, 125, 77, 0.25)';
      ctx.beginPath();
      ctx.moveTo(0, h - groundH);
      for (let x = 0; x <= w + 40; x += 40) {
        const hy = h - groundH - 36 - Math.sin((x + s.scroll * 0.25) * 0.012) * 24;
        ctx.lineTo(x, hy);
      }
      ctx.lineTo(w, h - groundH);
      ctx.closePath();
      ctx.fill();

      // Mossy Oak Pillars & Floating Stars
      const pillarW = 62;
      s.pillars.forEach((p) => {
        const topH = p.gapY - p.gapH / 2;
        const botY = p.gapY + p.gapH / 2;
        const botH = h - groundH - botY;

        const drawTrunk = (x: number, y: number, pw: number, ph: number, capAtBottom: boolean) => {
          if (ph <= 0) return;
          const grad = ctx.createLinearGradient(x, 0, x + pw, 0);
          grad.addColorStop(0, '#6e472b');
          grad.addColorStop(0.35, '#9b673e');
          grad.addColorStop(1, '#583720');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(x, y, pw, ph, 10);
          ctx.fill();

          // Lush moss cap
          const capY = capAtBottom ? y + ph - 18 : y;
          ctx.fillStyle = '#3f8f4e';
          ctx.beginPath();
          ctx.roundRect(x - 5, capY, pw + 10, 18, 8);
          ctx.fill();
          ctx.fillStyle = '#65b86e';
          ctx.beginPath();
          ctx.roundRect(x - 2, capY + 2, pw + 4, 6, 4);
          ctx.fill();
        };

        drawTrunk(p.x, -10, pillarW, topH + 10, true);
        drawTrunk(p.x, botY, pillarW, botH + 10, false);

        if (!p.starCollected) {
          const sx = p.x + pillarW / 2;
          const sy = p.gapY + p.starOffsetY + Math.sin(now / 180) * 5;
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const r = i % 2 === 0 ? 15 : 7;
            const a = (i * Math.PI) / 5 - Math.PI / 2;
            const px = sx + Math.cos(a) * r;
            const py = sy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      });

      // Meadow ground strip
      ctx.fillStyle = '#488c4b';
      ctx.fillRect(0, h - groundH, w, groundH);
      ctx.fillStyle = '#68b365';
      ctx.fillRect(0, h - groundH, w, 12);

      // Flying Warrior Cat with flapping StarClan Wings!
      ctx.save();
      ctx.translate(catX, s.catY);
      const tilt = Math.max(-0.42, Math.min(0.45, s.catVy * 0.0011));
      ctx.rotate(tilt);
      if (s.invuln > 0 && Math.floor(now / 80) % 2 === 0) {
        ctx.globalAlpha = 0.55;
      }

      // Flapping starry wing behind cat
      const wingAngle = -0.35 - Math.sin(s.wingPhase * Math.PI) * 0.95;
      ctx.save();
      ctx.translate(-8, -4);
      ctx.rotate(wingAngle);
      ctx.fillStyle = 'rgba(255, 250, 220, 0.92)';
      ctx.strokeStyle = '#c4b5fd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-10, -10, 20, 10, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Trailing bushy tail
      ctx.strokeStyle = cat.fur;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, 4);
      ctx.quadraticCurveTo(-34, Math.sin(now / 120) * 8, -40, -6);
      ctx.stroke();

      // Plump cat body & head
      ctx.fillStyle = cat.fur;
      ctx.beginPath();
      ctx.ellipse(-2, 4, 22, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      // Ears
      ctx.beginPath();
      ctx.moveTo(4, -14);
      ctx.lineTo(10, -30);
      ctx.lineTo(18, -14);
      ctx.moveTo(14, -14);
      ctx.lineTo(22, -29);
      ctx.lineTo(26, -12);
      ctx.fill();
      // Head
      ctx.beginPath();
      ctx.arc(14, -5, 16, 0, Math.PI * 2);
      ctx.fill();
      // Muzzle
      ctx.fillStyle = cat.muzzle || '#fff7ed';
      ctx.beginPath();
      ctx.ellipse(21, 0, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Bright eyes
      ctx.fillStyle = cat.eye;
      ctx.beginPath();
      ctx.arc(20, -8, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f1626';
      ctx.beginPath();
      ctx.arc(21.2, -8, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(19.2, -9.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
      // Pink nose
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(27, -1, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Particles
      s.particles.forEach((pt) => {
        ctx.globalAlpha = Math.max(0, pt.life / 0.65);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      ctx.restore();
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [cat, finishRound, level.speedScale, level.targetCount, onEarnBonusCoins, realm]);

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
          <div className="flex items-center gap-1 text-[#d94b75]">
            {Array.from({ length: 3 }).map((_, i) => (
              <Heart
                key={i}
                className={`h-4 w-4 ${i < hearts ? 'fill-current' : 'text-[#e6dccf]'}`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-sm font-bold text-[#292130]">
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

      {/* Interactive Flappy Cat Stage */}
      <div
        onPointerDown={flap}
        className="relative flex min-h-[420px] flex-1 cursor-pointer select-none overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#e9f5e9] shadow-sm touch-none"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />

        {!started && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#292130]/20">
            <div className="rounded-3xl border border-[#e6dccf] bg-white/95 px-7 py-5 text-center shadow-lg">
              <div className="font-display text-2xl font-bold text-[#292130]">
                Tap Anywhere to Fly!
              </div>
              <p className="mt-1 text-sm text-[#5d5368]">
                Guide {cat.name} through the mossy pillars and grab golden stars.
              </p>
            </div>
          </div>
        )}

        {status === 'won' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#292130]/30">
            <div className="rounded-3xl border border-[#e6dccf] bg-white px-8 py-5 text-center shadow-xl">
              <div className="font-display text-2xl font-bold text-[#2c8a67]">
                Sky Wing Dash Clear!
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
