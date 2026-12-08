import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdventureLevel, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface TreasureHuntGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

const GRID_W = 16;
const GRID_H = 12;

interface Point {
  x: number;
  y: number;
}

function randomFood(snake: Point[]): Point {
  for (let tries = 0; tries < 80; tries++) {
    const pt = {
      x: Math.floor(Math.random() * GRID_W),
      y: Math.floor(Math.random() * GRID_H),
    };
    if (!snake.some((s) => s.x === pt.x && s.y === pt.y)) return pt;
  }
  return { x: 2, y: 2 };
}

export function TreasureHuntGame({ level, realm, onGoalReached, onExit }: TreasureHuntGameProps) {
  const goalBerries = Math.max(10, level.targetCount);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [eaten, setEaten] = useState(0);
  const [status, setStatus] = useState<'playing' | 'won'>('playing');

  const finishedRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const simRef = useRef({
    snake: [
      { x: 7, y: 6 },
      { x: 6, y: 6 },
      { x: 5, y: 6 },
    ] as Point[],
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: { x: 11, y: 6 } as Point,
    goldenFood: null as Point | null,
    eaten: 0,
    stepAcc: 0,
  });

  useEffect(() => {
    return () => {
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, []);

  const finishRound = useCallback(
    (score: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setStatus('won');
      playBattleSfx('victory');
      const stars = score >= goalBerries ? 3 : score >= Math.ceil(goalBerries * 0.5) ? 2 : 1;
      finishTimerRef.current = window.setTimeout(() => onGoalReached(stars), 850);
    },
    [goalBerries, onGoalReached]
  );

  const setDirection = useCallback((dx: number, dy: number) => {
    const s = simRef.current;
    // Prevent 180-degree self-reversal
    if (s.dir.x === -dx && s.dir.y === -dy) return;
    s.nextDir = { x: dx, y: dy };
  }, []);

  const resetGame = () => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    finishedRef.current = false;
    const startSnake = [
      { x: 7, y: 6 },
      { x: 6, y: 6 },
      { x: 5, y: 6 },
    ];
    simRef.current = {
      snake: startSnake,
      dir: { x: 1, y: 0 },
      nextDir: { x: 1, y: 0 },
      food: randomFood(startSnake),
      goldenFood: null,
      eaten: 0,
      stepAcc: 0,
    };
    setEaten(0);
    setStatus('playing');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        setDirection(0, -1);
      } else if (e.key === 'ArrowDown' || e.key === 's') {
        e.preventDefault();
        setDirection(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a') {
        e.preventDefault();
        setDirection(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd') {
        e.preventDefault();
        setDirection(1, 0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setDirection]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(320, Math.round(rect.width * dpr));
      canvas.height = Math.max(260, Math.round(rect.height * dpr));
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const s = simRef.current;

      if (!finishedRef.current) {
        const diffScale = Math.max(0.55, Math.min(1.4, level.speedScale));
        const baseInterval = 0.285 / diffScale;
        const stepInterval = Math.max(0.145, baseInterval - s.eaten * 0.0025);
        s.stepAcc += dt;
        if (s.stepAcc >= stepInterval) {
          s.stepAcc -= stepInterval;
          s.dir = { ...s.nextDir };

          // Kid-friendly wrap-around meadow borders!
          const head = s.snake[0];
          const nx = (head.x + s.dir.x + GRID_W) % GRID_W;
          const ny = (head.y + s.dir.y + GRID_H) % GRID_H;
          const newHead = { x: nx, y: ny };

          // Gentle tail trim instead of harsh game-over if biting own tail
          const selfHitIdx = s.snake.findIndex((seg) => seg.x === nx && seg.y === ny);
          if (selfHitIdx > 0) {
            s.snake = s.snake.slice(0, selfHitIdx);
            playBattleSfx('hurt');
          }

          s.snake.unshift(newHead);

          if (nx === s.food.x && ny === s.food.y) {
            s.eaten += 1;
            setEaten(s.eaten);
            playBattleSfx('correct');
            s.food = randomFood(s.snake);
            if (s.eaten % 4 === 0 && !s.goldenFood) {
              s.goldenFood = randomFood(s.snake);
            }
            if (s.eaten >= goalBerries) {
              finishRound(s.eaten);
            }
          } else if (s.goldenFood && nx === s.goldenFood.x && ny === s.goldenFood.y) {
            s.eaten += 2;
            setEaten(s.eaten);
            playBattleSfx('victory');
            s.goldenFood = null;
            if (s.eaten >= goalBerries) {
              finishRound(s.eaten);
            }
          } else {
            s.snake.pop();
          }
        }
      }

      // RENDER SUNLIT MEADOW KITTEN PARADE SNAKE
      ctx.save();
      ctx.scale(dpr, dpr);

      const cell = Math.min((w - 20) / GRID_W, (h - 20) / GRID_H);
      const boardW = cell * GRID_W;
      const boardH = cell * GRID_H;
      const ox = (w - boardW) / 2;
      const oy = (h - boardH) / 2;

      ctx.fillStyle = '#3b6e44';
      ctx.fillRect(0, 0, w, h);

      // Checkerboard sunlit grass meadow
      for (let r = 0; r < GRID_H; r++) {
        for (let c = 0; c < GRID_W; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#86c67c' : '#78ba6e';
          ctx.fillRect(ox + c * cell, oy + r * cell, cell + 0.5, cell + 0.5);
        }
      }

      // Berry Food
      const fx = ox + (s.food.x + 0.5) * cell;
      const fy = oy + (s.food.y + 0.5) * cell;
      const pulse = 1 + Math.sin(now / 170) * 0.1;
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.arc(fx, fy, cell * 0.36 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(fx + 3, fy - cell * 0.32, cell * 0.18, cell * 0.09, -0.4, 0, Math.PI * 2);
      ctx.fill();

      // Bonus Golden Starfish (+2)
      if (s.goldenFood) {
        const gx = ox + (s.goldenFood.x + 0.5) * cell;
        const gy = oy + (s.goldenFood.y + 0.5) * cell;
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(gx, gy, cell * 0.4 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#78350f';
        ctx.font = `bold ${Math.round(cell * 0.45)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', gx, gy + 1);
      }

      // Trailing Kitten Parade (Tail -> Head)
      const kitColors = ['#f59e0b', '#fb923c', '#f472b6', '#a78bfa', '#38bdf8'];
      for (let i = s.snake.length - 1; i >= 0; i--) {
        const seg = s.snake[i];
        const sx = ox + (seg.x + 0.5) * cell;
        const sy = oy + (seg.y + 0.5) * cell;
        const r = i === 0 ? cell * 0.45 : cell * 0.37;

        ctx.fillStyle = i === 0 ? '#ea580c' : kitColors[i % kitColors.length];
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();

        // Cute cat ears on leader head!
        if (i === 0) {
          ctx.beginPath();
          ctx.moveTo(sx - r * 0.7, sy - r * 0.4);
          ctx.lineTo(sx - r * 0.85, sy - r * 1.15);
          ctx.lineTo(sx - r * 0.15, sy - r * 0.8);
          ctx.moveTo(sx + r * 0.7, sy - r * 0.4);
          ctx.lineTo(sx + r * 0.85, sy - r * 1.15);
          ctx.lineTo(sx + r * 0.15, sy - r * 0.8);
          ctx.fill();
          // Eyes
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(sx - r * 0.32, sy - r * 0.08, r * 0.22, 0, Math.PI * 2);
          ctx.arc(sx + r * 0.32, sy - r * 0.08, r * 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1f1626';
          ctx.beginPath();
          ctx.arc(sx - r * 0.32 + s.dir.x * 2, sy - r * 0.08 + s.dir.y * 2, r * 0.11, 0, Math.PI * 2);
          ctx.arc(sx + r * 0.32 + s.dir.x * 2, sy - r * 0.08 + s.dir.y * 2, r * 0.11, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [finishRound, goalBerries]);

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
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#2c8a67]">
            <Sparkles className="h-4 w-4 text-[#c98617]" />
            <span className="font-num text-base">
              {eaten}/{goalBerries} Berries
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

      {/* Snake Meadow + Tactile D-Pad */}
      <div className="relative flex flex-1 flex-col items-center gap-4 rounded-3xl border border-[#e6dccf] bg-[#3b6e44] p-4 shadow-sm lg:flex-row">
        <div
          onPointerDown={(e) => {
            swipeStartRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e) => {
            if (!swipeStartRef.current) return;
            const dx = e.clientX - swipeStartRef.current.x;
            const dy = e.clientY - swipeStartRef.current.y;
            swipeStartRef.current = null;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
            if (Math.abs(dx) > Math.abs(dy)) setDirection(dx > 0 ? 1 : -1, 0);
            else setDirection(0, dy > 0 ? 1 : -1);
          }}
          className="relative min-h-[340px] w-full flex-1 overflow-hidden rounded-2xl touch-none"
        >
          <canvas ref={canvasRef} className="block h-full w-full select-none" />
        </div>

        {/* Big Touch-Friendly D-Pad */}
        <div className="flex shrink-0 flex-col items-center gap-2 rounded-2xl bg-black/20 p-3 text-white">
          <div className="text-xs font-semibold text-white/90">Swipe or Tap Arrows</div>
          <button
            type="button"
            onPointerDown={() => setDirection(0, -1)}
            aria-label="Up"
            className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#292130] shadow-md active:scale-95"
          >
            <ArrowUp className="h-6 w-6" />
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onPointerDown={() => setDirection(-1, 0)}
              aria-label="Left"
              className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#292130] shadow-md active:scale-95"
            >
              <ArrowLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              onPointerDown={() => setDirection(0, 1)}
              aria-label="Down"
              className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#292130] shadow-md active:scale-95"
            >
              <ArrowDown className="h-6 w-6" />
            </button>
            <button
              type="button"
              onPointerDown={() => setDirection(1, 0)}
              aria-label="Right"
              className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#292130] shadow-md active:scale-95"
            >
              <ArrowRight className="h-6 w-6" />
            </button>
          </div>
        </div>

        {status === 'won' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
            <div className="rounded-3xl border border-[#e6dccf] bg-white px-8 py-5 text-center shadow-xl">
              <div className="font-display text-2xl font-bold text-[#2c8a67]">
                Kitten Parade Champion!
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
