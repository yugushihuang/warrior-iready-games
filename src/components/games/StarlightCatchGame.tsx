import { ChevronLeft, ChevronRight, Clock, Heart, RotateCcw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdventureLevel,
  AdventureProgress,
  LangMode,
  RealmInfo,
} from '../../data/adventureData';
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

interface FallingItem {
  x: number;
  y: number;
  vy: number;
  swayPhase: number;
  kind: 'butterfly' | 'petal' | 'star' | 'burr';
  color: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

const CANVAS_W = 860;
const CANVAS_H = 440;
const CATCHER_Y = 368;
const ROUND_SECONDS = 60;

export function StarlightCatchGame({
  level,
  realm,
  cat,
  equipped,
  lang,
  onGoalReached,
  onExit,
}: StarlightCatchGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);

  const [phase, setPhase] = useState<'ready' | 'playing' | 'won' | 'retry'>('ready');
  const [caught, setCaught] = useState(0);
  const [streak, setStreak] = useState(0);
  const [hearts, setHearts] = useState(4);
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);

  const stateRef = useRef({
    catX: CANVAS_W / 2,
    targetX: CANVAS_W / 2,
    moveDir: 0,
    tick: 0,
    caught: 0,
    streak: 0,
    hearts: 4,
    spawnTimer: 16,
    items: [] as FallingItem[],
    sparks: [] as Spark[],
    running: false,
  });

  const hasCompletedRef = useRef(false);
  const goalTimeoutRef = useRef<number | null>(null);

  const finishRound = useCallback(
    (stars: number) => {
      if (hasCompletedRef.current) return;
      hasCompletedRef.current = true;
      stateRef.current.running = false;
      setPhase('won');
      playBattleSfx('victory');
      goalTimeoutRef.current = window.setTimeout(() => onGoalReached(stars), 800);
    },
    [onGoalReached]
  );

  useEffect(() => {
    return () => {
      if (goalTimeoutRef.current !== null) window.clearTimeout(goalTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const img = new Image();
    img.src = realm.image;
    bgImgRef.current = img;
  }, [realm.image]);

  const resetAndStart = useCallback(() => {
    if (goalTimeoutRef.current !== null) {
      window.clearTimeout(goalTimeoutRef.current);
      goalTimeoutRef.current = null;
    }
    hasCompletedRef.current = false;
    stateRef.current = {
      catX: CANVAS_W / 2,
      targetX: CANVAS_W / 2,
      moveDir: 0,
      tick: 0,
      caught: 0,
      streak: 0,
      hearts: 4,
      spawnTimer: 12,
      items: [],
      sparks: [],
      running: true,
    };
    setCaught(0);
    setStreak(0);
    setHearts(4);
    setSecondsLeft(ROUND_SECONDS);
    setPhase('playing');
    playBattleSfx('correct');
  }, []);

  // 1-minute max play cap so every round leads straight into the ~3-min Word Gate
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === 'playing' && secondsLeft === 0) {
      const s = stateRef.current;
      const ratio = s.caught / Math.max(1, level.targetCount);
      const stars = ratio >= 0.85 ? 3 : ratio >= 0.45 ? 2 : 1;
      finishRound(stars);
    }
  }, [phase, secondsLeft, level.targetCount, finishRound]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') stateRef.current.moveDir = -1;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') stateRef.current.moveDir = 1;
    };
    const up = (e: KeyboardEvent) => {
      if (
        e.code === 'ArrowLeft' ||
        e.code === 'KeyA' ||
        e.code === 'ArrowRight' ||
        e.code === 'KeyD'
      ) {
        stateRef.current.moveDir = 0;
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const handlePointer = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !stateRef.current.running) return;
    const rect = canvas.getBoundingClientRect();
    const scaledX = ((clientX - rect.left) / rect.width) * CANVAS_W;
    stateRef.current.targetX = Math.max(56, Math.min(CANVAS_W - 56, scaledX));
  };

  useEffect(() => {
    let rafId = 0;

    const addSparks = (x: number, y: number, color: string) => {
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI * 2 * i) / 10;
        stateRef.current.sparks.push({
          x,
          y,
          vx: Math.cos(a) * (1.8 + Math.random() * 2.4),
          vy: Math.sin(a) * (1.8 + Math.random() * 2.4) - 1,
          life: 24,
          color,
        });
      }
    };

    const drawFalling = (ctx: CanvasRenderingContext2D, it: FallingItem, tick: number) => {
      ctx.save();
      ctx.translate(it.x, it.y);
      if (it.kind === 'butterfly') {
        const flap = 0.65 + Math.abs(Math.sin(tick * 0.28 + it.swayPhase)) * 0.45;
        ctx.fillStyle = it.color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(-10 * flap, -4, 11 * flap, 8, -0.3, 0, Math.PI * 2);
        ctx.ellipse(10 * flap, -4, 11 * flap, 8, 0.3, 0, Math.PI * 2);
        ctx.ellipse(-8 * flap, 6, 8 * flap, 6, 0.25, 0, Math.PI * 2);
        ctx.ellipse(8 * flap, 6, 8 * flap, 6, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#3b241c';
        ctx.fillRect(-1.5, -9, 3, 18);
      } else if (it.kind === 'petal') {
        ctx.rotate(Math.sin(tick * 0.08 + it.swayPhase) * 0.6);
        ctx.fillStyle = it.color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 8, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (it.kind === 'star') {
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 15 : 6.5;
          const a = (Math.PI * i) / 5 - Math.PI / 2;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Grumpy dark burr to dodge
        ctx.fillStyle = '#3f2e3e';
        ctx.strokeStyle = '#1f1621';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
          const r = i % 2 === 0 ? 15 : 9;
          const a = (Math.PI * i) / 8;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawCatCatcher = (ctx: CanvasRenderingContext2D) => {
      const s = stateRef.current;
      ctx.save();
      ctx.translate(s.catX, CATCHER_Y);

      // Fever glow
      if (s.streak >= 5) {
        const g = ctx.createRadialGradient(0, -10, 12, 0, -10, 62);
        g.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
        g.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, -10, 62, 0, Math.PI * 2);
        ctx.fill();
      }

      // Woven Moss Basket held in front
      ctx.fillStyle = '#c89b63';
      ctx.strokeStyle = '#784e22';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-42, -16);
      ctx.lineTo(42, -16);
      ctx.lineTo(32, 16);
      ctx.lineTo(-32, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cute Cat Head peeking above basket
      ctx.fillStyle = cat.fur;
      ctx.strokeStyle = cat.dark;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -28, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Ears
      ctx.beginPath();
      ctx.moveTo(-18, -38);
      ctx.lineTo(-22, -56);
      ctx.lineTo(-5, -46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(18, -38);
      ctx.lineTo(22, -56);
      ctx.lineTo(5, -46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Eyes
      [-8, 8].forEach((ex) => {
        ctx.fillStyle = cat.eye;
        ctx.beginPath();
        ctx.arc(ex, -30, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1f1926';
        ctx.beginPath();
        ctx.arc(ex, -30, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 1.2, -31.5, 1.3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Nose
      ctx.fillStyle = '#d96b78';
      ctx.beginPath();
      ctx.arc(0, -24, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Head Accessory
      if (equipped.head === 'daisy_crown' || equipped.head === 'blossom_halo') {
        const col = equipped.head === 'daisy_crown' ? '#ffffff' : '#f9a8d4';
        [-10, 0, 10].forEach((fx, i) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(fx, -47 - (i === 1 ? 2 : 0), 4.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(fx, -47 - (i === 1 ? 2 : 0), 2, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (equipped.head === 'starlight_tiara') {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(-12, -46);
        ctx.lineTo(-6, -56);
        ctx.lineTo(0, -49);
        ctx.lineTo(6, -56);
        ctx.lineTo(12, -46);
        ctx.closePath();
        ctx.fill();
      }

      // Little Paws holding basket rim
      ctx.fillStyle = cat.muzzle;
      ctx.beginPath();
      ctx.ellipse(-26, -15, 7, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(26, -15, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const tickLoop = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const s = stateRef.current;

      if (s.running) {
        s.tick += 1;
        if (s.moveDir !== 0) {
          s.targetX = Math.max(56, Math.min(CANVAS_W - 56, s.targetX + s.moveDir * 9.5));
        }
        s.catX += (s.targetX - s.catX) * 0.24;

        // Spawn falling goodies & occasional thorn burrs
        s.spawnTimer -= 1;
        if (s.spawnTimer <= 0) {
          const isBurr = Math.random() < 0.21;
          const colors = ['#f472b6', '#fbbf24', '#38bdf8', '#c084fc'];
          const goodKinds: FallingItem['kind'][] = ['butterfly', 'petal', 'star'];
          s.items.push({
            x: 65 + Math.random() * (CANVAS_W - 130),
            y: -24,
            vy: (2.3 + Math.random() * 1.5) * level.speedScale,
            swayPhase: Math.random() * 6,
            kind: isBurr
              ? 'burr'
              : goodKinds[Math.floor(Math.random() * goodKinds.length)],
            color: colors[Math.floor(Math.random() * colors.length)],
          });
          s.spawnTimer = Math.max(22, Math.floor(38 / level.speedScale));
        }

        const remaining: FallingItem[] = [];
        for (const it of s.items) {
          it.y += it.vy;
          if (it.kind !== 'burr') {
            it.x += Math.sin(s.tick * 0.05 + it.swayPhase) * 0.9;
          }

          const hitX = Math.abs(it.x - s.catX) < 52;
          const hitY = it.y > CATCHER_Y - 46 && it.y < CATCHER_Y + 14;

          if (hitX && hitY) {
            if (it.kind === 'burr') {
              s.hearts = Math.max(0, s.hearts - 1);
              s.streak = 0;
              setHearts(s.hearts);
              setStreak(0);
              addSparks(it.x, it.y, '#f43f5e');
              playBattleSfx('hurt');
              if (s.hearts <= 0) {
                s.running = false;
                setPhase('retry');
              }
            } else {
              const pts = it.kind === 'star' || s.streak >= 5 ? 2 : 1;
              s.caught = Math.min(level.targetCount, s.caught + pts);
              s.streak += 1;
              setCaught(s.caught);
              setStreak(s.streak);
              addSparks(it.x, it.y, '#fde047');
              playBattleSfx('correct');

              if (s.caught >= level.targetCount) {
                const stars = s.hearts >= 4 ? 3 : s.hearts >= 2 ? 2 : 1;
                finishRound(stars);
              }
            }
          } else if (it.y < CANVAS_H + 30) {
            remaining.push(it);
          }
        }
        s.items = remaining;

        for (const sp of s.sparks) {
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.life -= 1;
        }
        s.sparks = s.sparks.filter((sp) => sp.life > 0);
      }

      // Draw painted realm background
      ctx.fillStyle = realm.skyTop;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      if (bgImgRef.current && bgImgRef.current.complete && bgImgRef.current.naturalWidth > 0) {
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.drawImage(bgImgRef.current, 0, 0, CANVAS_W, CANVAS_H);
        ctx.restore();
      }

      // Gentle meadow floor strip
      const meadowGrad = ctx.createLinearGradient(0, CANVAS_H - 95, 0, CANVAS_H);
      meadowGrad.addColorStop(0, 'rgba(41, 33, 48, 0)');
      meadowGrad.addColorStop(1, 'rgba(41, 33, 48, 0.55)');
      ctx.fillStyle = meadowGrad;
      ctx.fillRect(0, CANVAS_H - 95, CANVAS_W, 95);

      for (const it of s.items) drawFalling(ctx, it, s.tick);
      drawCatCatcher(ctx);

      for (const sp of s.sparks) {
        ctx.save();
        ctx.globalAlpha = sp.life / 24;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(tickLoop);
    };

    rafId = requestAnimationFrame(tickLoop);
    return () => cancelAnimationFrame(rafId);
  }, [cat, equipped, finishRound, level.speedScale, level.targetCount, realm]);

  return (
    <div className="flex w-full flex-1 flex-col">
      {/* HUD */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e6dccf] bg-white px-5 py-3">
        <div>
          <div className="text-xs font-medium text-[#7f748c]">
            Level {level.id} · {lang === 'bi' ? `${realm.name} / ${realm.zhName}` : realm.name}
          </div>
          <h2 className="font-display text-xl font-bold text-[#292130]">
            {lang === 'bi' ? `${level.title} · ${level.zhTitle}` : level.title}
          </h2>
        </div>

        <div className="flex items-center gap-5">
          <div
            className={`flex items-center gap-1.5 text-sm font-semibold ${
              secondsLeft <= 10 ? 'text-[#d94b75]' : 'text-[#5d5368]'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span className="font-num text-base font-bold">
              0:{String(secondsLeft).padStart(2, '0')}
            </span>
          </div>

          <div className="flex items-center gap-2 text-sm font-semibold text-[#292130]">
            <Sparkles className="h-4 w-4 text-[#c98617]" />
            <span className="font-num text-base">
              {caught}/{level.targetCount}
            </span>
            {streak >= 5 && (
              <span className="text-xs font-bold text-[#d94b75]">
                · {lang === 'bi' ? 'Fever ×2!' : 'Starlight Fever ×2!'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            {[0, 1, 2, 3].map((i) => (
              <Heart
                key={i}
                className={`h-5 w-5 ${
                  i < hearts
                    ? 'fill-[#d94b75] text-[#d94b75]'
                    : 'fill-transparent text-[#d6cbbd]'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={onExit}
            className="whitespace-nowrap rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-4 py-2 text-sm font-semibold text-[#5d5368] hover:bg-[#f3ece2]"
          >
            {lang === 'bi' ? 'Map · 返回地图' : 'Back to Map'}
          </button>
        </div>
      </div>

      {/* Canvas Stage — expands edge-to-edge across iPad */}
      <div className="relative flex min-h-[340px] flex-1 overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#292130] shadow-sm">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerMove={(e) => handlePointer(e.clientX)}
          onPointerDown={(e) => handlePointer(e.clientX)}
          className="block h-full w-full cursor-ew-resize touch-none select-none"
        />

        {phase === 'ready' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#292130]/55 p-6 backdrop-blur-[2px]">
            <div className="anim-pop-in w-full max-w-md rounded-3xl border border-[#e6dccf] bg-[#faf6f0] p-7 text-center shadow-lg">
              <div className="text-xs font-semibold text-[#6d4c9c]">
                {lang === 'bi' ? 'Starlight Catch · 星光捕梦' : 'Starlight Catch'}
              </div>
              <h3 className="font-display mt-1 text-2xl font-bold text-[#292130]">
                {lang === 'bi' ? level.zhGoalText : level.goalText}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#5d5368]">
                {lang === 'bi'
                  ? 'Slide your finger or mouse to guide your Warrior Cat! Catch butterflies, petals, and stars—dodge spiky dark burrs! 滑动屏幕接住蝴蝶和星星，避开黑色荆棘球！'
                  : 'Move your mouse, drag your finger, or use Arrow keys to catch falling butterflies, petals, and stars—while dodging spiky burrs!'}
              </p>
              <button
                type="button"
                onClick={resetAndStart}
                className="mt-5 inline-flex items-center justify-center whitespace-nowrap rounded-xl bg-[#d94b75] px-7 py-3 text-base font-bold text-white hover:bg-[#be3b62]"
              >
                {lang === 'bi' ? 'Start Catching · 开始收集' : 'Start Catching'}
              </button>
            </div>
          </div>
        )}

        {phase === 'retry' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#292130]/60 p-6 backdrop-blur-[2px]">
            <div className="anim-pop-in w-full max-w-md rounded-3xl border border-[#e6dccf] bg-[#faf6f0] p-7 text-center shadow-lg">
              <h3 className="font-display text-2xl font-bold text-[#292130]">
                {lang === 'bi' ? 'Too Many Burrs! · 碰到太多荆棘球啦！' : 'Too Many Burrs!'}
              </h3>
              <p className="mt-2 text-sm text-[#5d5368]">
                {lang === 'bi'
                  ? `${cat.name} shook out her moss basket—ready for another try!`
                  : `${cat.name} shook out her woven basket—let’s try again!`}
              </p>
              <button
                type="button"
                onClick={resetAndStart}
                className="mt-5 inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#d94b75] px-6 py-3 text-sm font-bold text-white hover:bg-[#be3b62]"
              >
                <RotateCcw className="h-4 w-4" />
                {lang === 'bi' ? 'Play Again · 再玩一次' : 'Play Again'}
              </button>
            </div>
          </div>
        )}

        {phase === 'won' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#292130]/50 p-6 backdrop-blur-[2px]">
            <div className="anim-pop-in w-full max-w-md rounded-3xl border border-[#e6dccf] bg-white p-7 text-center shadow-lg">
              <div className="text-xs font-semibold text-[#2c8a67]">
                {lang === 'bi' ? 'Starlight Jar Full! · 星光瓶装满啦！' : 'Starlight Jar Full!'}
              </div>
              <h3 className="font-display mt-1 text-2xl font-bold text-[#292130]">
                {lang === 'bi'
                  ? 'StarClan Word Gate Opens! · 星族单词门开启！'
                  : 'StarClan Word Gate Appears!'}
              </h3>
              <p className="mt-2 text-sm text-[#5d5368]">
                {lang === 'bi'
                  ? 'Now memorize the 3 words & pass the quiz to unlock the next level!'
                  : 'Opening the Moonstone Word Gate so you can unlock the next level…'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Touch Buttons for Easy Tablet/Desktop Steering */}
      <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-[#e6dccf] bg-white px-5 py-3">
        <div className="text-sm text-[#5d5368]">
          {lang === 'bi'
            ? 'Move mouse / drag on stage, or hold Left & Right · 移动鼠标或拖动'
            : 'Move mouse, drag anywhere on stage, or use Left / Right buttons'}
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onPointerDown={() => {
              stateRef.current.moveDir = -1;
            }}
            onPointerUp={() => {
              stateRef.current.moveDir = 0;
            }}
            onPointerLeave={() => {
              stateRef.current.moveDir = 0;
            }}
            className="inline-flex h-11 w-14 items-center justify-center rounded-xl border border-[#e6dccf] bg-[#faf6f0] text-[#292130] active:bg-[#f3ece2]"
            aria-label="Move Left"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => {
              stateRef.current.moveDir = 1;
            }}
            onPointerUp={() => {
              stateRef.current.moveDir = 0;
            }}
            onPointerLeave={() => {
              stateRef.current.moveDir = 0;
            }}
            className="inline-flex h-11 w-14 items-center justify-center rounded-xl border border-[#e6dccf] bg-[#faf6f0] text-[#292130] active:bg-[#f3ece2]"
            aria-label="Move Right"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
