import { ArrowLeft, RotateCcw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdventureLevel, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface StarConstellationGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  shine: string;
  alive: boolean;
}

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

interface PowerUp {
  x: number;
  y: number;
  vy: number;
  kind: 'wide' | 'multi';
}

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

const ROW_COLORS = [
  { color: '#ec4899', shine: '#fbcfe8' },
  { color: '#a855f7', shine: '#e9d5ff' },
  { color: '#38bdf8', shine: '#bae6fd' },
  { color: '#34d399', shine: '#a7f3d0' },
  { color: '#facc15', shine: '#fef08a' },
];

export function StarConstellationGame({
  level,
  realm,
  onGoalReached,
  onExit,
}: StarConstellationGameProps) {
  const goalBricks = Math.max(20, level.targetCount);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [smashed, setSmashed] = useState(0);
  const [status, setStatus] = useState<'playing' | 'won'>('playing');

  const finishedRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);
  const simRef = useRef({
    paddleX: 0.5, // normalized 0..1
    paddleW: 118,
    wideTimer: 0,
    bricks: [] as Brick[],
    balls: [] as Ball[],
    powerUps: [] as PowerUp[],
    shards: [] as Shard[],
    smashed: 0,
    initialized: false,
  });

  useEffect(() => {
    return () => {
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, []);

  const finishRound = useCallback(
    (broken: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setStatus('won');
      playBattleSfx('victory');
      const stars =
        broken >= goalBricks ? 3 : broken >= Math.ceil(goalBricks * 0.55) ? 2 : 1;
      finishTimerRef.current = window.setTimeout(() => onGoalReached(stars), 850);
    },
    [goalBricks, onGoalReached]
  );

  const buildBricks = (w: number) => {
    const cols = 8;
    const rows = 5;
    const padX = Math.max(18, w * 0.06);
    const gap = 8;
    const bw = (w - padX * 2 - gap * (cols - 1)) / cols;
    const bh = 24;
    const list: Brick[] = [];
    for (let r = 0; r < rows; r++) {
      const palette = ROW_COLORS[r % ROW_COLORS.length];
      for (let c = 0; c < cols; c++) {
        list.push({
          x: padX + c * (bw + gap),
          y: 34 + r * (bh + gap),
          w: bw,
          h: bh,
          color: palette.color,
          shine: palette.shine,
          alive: true,
        });
      }
    }
    return list;
  };

  const resetGame = () => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    finishedRef.current = false;
    simRef.current.initialized = false;
    simRef.current.smashed = 0;
    simRef.current.wideTimer = 0;
    simRef.current.powerUps = [];
    simRef.current.shards = [];
    setSmashed(0);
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
      canvas.height = Math.max(360, Math.round(rect.height * dpr));
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const movePaddle = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      simRef.current.paddleX = Math.max(0.08, Math.min(0.92, nx));
    };

    canvas.addEventListener('pointerdown', movePaddle);
    canvas.addEventListener('pointermove', movePaddle);

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const s = simRef.current;

      const diffScale = Math.max(0.6, Math.min(1.35, level.speedScale));

      if (!s.initialized) {
        s.bricks = buildBricks(w);
        s.balls = [{ x: w / 2, y: h - 74, vx: 155 * diffScale, vy: -255 * diffScale, r: 10 }];
        s.initialized = true;
      }

      if (s.wideTimer > 0) s.wideTimer = Math.max(0, s.wideTimer - dt);
      const easyPaddleBonus = diffScale < 0.85 ? 24 : 0;
      s.paddleW =
        s.wideTimer > 0
          ? Math.min(205, w * 0.38)
          : Math.min(155, w * 0.27 + easyPaddleBonus);
      const paddleY = h - 34;
      const paddleLeft = s.paddleX * w - s.paddleW / 2;

      if (!finishedRef.current) {
        // Update balls
        for (let bi = s.balls.length - 1; bi >= 0; bi--) {
          const b = s.balls[bi];
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          // Wall bounces
          if (b.x - b.r < 0) {
            b.x = b.r;
            b.vx = Math.abs(b.vx);
          } else if (b.x + b.r > w) {
            b.x = w - b.r;
            b.vx = -Math.abs(b.vx);
          }
          if (b.y - b.r < 0) {
            b.y = b.r;
            b.vy = Math.abs(b.vy);
          }

          // Paddle bounce with controllable angle!
          if (
            b.vy > 0 &&
            b.y + b.r >= paddleY &&
            b.y - b.r <= paddleY + 18 &&
            b.x >= paddleLeft - 8 &&
            b.x <= paddleLeft + s.paddleW + 8
          ) {
            const hitRatio = (b.x - (paddleLeft + s.paddleW / 2)) / (s.paddleW / 2);
            const speed = Math.min(395 * diffScale, Math.hypot(b.vx, b.vy) * 1.01);
            const angle = hitRatio * 1.1 - Math.PI / 2;
            b.vx = Math.cos(angle) * speed;
            b.vy = -Math.abs(Math.sin(angle) * speed);
            b.y = paddleY - b.r - 1;
            playBattleSfx('jump');
          }

          // Brick shatter collisions!
          for (const br of s.bricks) {
            if (!br.alive) continue;
            if (
              b.x + b.r > br.x &&
              b.x - b.r < br.x + br.w &&
              b.y + b.r > br.y &&
              b.y - b.r < br.y + br.h
            ) {
              br.alive = false;
              const overlapX = Math.min(b.x + b.r - br.x, br.x + br.w - (b.x - b.r));
              const overlapY = Math.min(b.y + b.r - br.y, br.y + br.h - (b.y - b.r));
              if (overlapX < overlapY) b.vx *= -1;
              else b.vy *= -1;

              s.smashed += 1;
              setSmashed(s.smashed);
              playBattleSfx('correct');

              for (let k = 0; k < 8; k++) {
                const a = Math.random() * Math.PI * 2;
                s.shards.push({
                  x: br.x + br.w / 2,
                  y: br.y + br.h / 2,
                  vx: Math.cos(a) * (80 + Math.random() * 120),
                  vy: Math.sin(a) * (80 + Math.random() * 120),
                  color: k % 2 === 0 ? br.color : br.shine,
                  size: 4 + Math.random() * 4,
                  life: 0.5,
                });
              }

              // Drop fun power-ups!
              if (Math.random() < 0.22) {
                s.powerUps.push({
                  x: br.x + br.w / 2,
                  y: br.y + br.h / 2,
                  vy: 155,
                  kind: Math.random() < 0.5 ? 'multi' : 'wide',
                });
              }

              if (s.smashed >= goalBricks) {
                finishRound(s.smashed);
              }
              break;
            }
          }

          // Fell below paddle -> remove ball; if last ball, bounce right back from paddle so kids never stall!
          if (b.y - b.r > h + 20) {
            s.balls.splice(bi, 1);
            if (s.balls.length === 0) {
              playBattleSfx('hurt');
              s.balls.push({
                x: s.paddleX * w,
                y: paddleY - 18,
                vx: (Math.random() < 0.5 ? -1 : 1) * 185,
                vy: -310,
                r: 10,
              });
            }
          }
        }

        // Update falling power-ups
        for (let i = s.powerUps.length - 1; i >= 0; i--) {
          const pu = s.powerUps[i];
          pu.y += pu.vy * dt;
          if (
            pu.y >= paddleY - 12 &&
            pu.y <= paddleY + 22 &&
            pu.x >= paddleLeft - 10 &&
            pu.x <= paddleLeft + s.paddleW + 10
          ) {
            playBattleSfx('victory');
            if (pu.kind === 'wide') {
              s.wideTimer = 8.0;
            } else if (s.balls.length < 4) {
              const ref = s.balls[0];
              s.balls.push(
                { x: ref.x, y: ref.y, vx: -ref.vx, vy: -Math.abs(ref.vy), r: 10 },
                { x: ref.x, y: ref.y, vx: ref.vx * 0.7, vy: -Math.abs(ref.vy) * 1.05, r: 10 }
              );
            }
            s.powerUps.splice(i, 1);
          } else if (pu.y > h + 30) {
            s.powerUps.splice(i, 1);
          }
        }

        // Replenish bricks if all cleared early
        if (s.bricks.every((b) => !b.alive)) {
          s.bricks = buildBricks(w);
        }
      }

      for (let i = s.shards.length - 1; i >= 0; i--) {
        const sh = s.shards[i];
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        sh.life -= dt;
        if (sh.life <= 0) s.shards.splice(i, 1);
      }

      // RENDER STARLIGHT BRICK BREAKER
      ctx.save();
      ctx.scale(dpr, dpr);

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#18112e');
      bg.addColorStop(1, '#312059');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Bricks
      s.bricks.forEach((br) => {
        if (!br.alive) return;
        const grad = ctx.createLinearGradient(br.x, br.y, br.x, br.y + br.h);
        grad.addColorStop(0, br.shine);
        grad.addColorStop(0.35, br.color);
        grad.addColorStop(1, br.color);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(br.x, br.y, br.w, br.h, 7);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      // Power-ups
      s.powerUps.forEach((pu) => {
        ctx.fillStyle = pu.kind === 'multi' ? '#facc15' : '#38bdf8';
        ctx.beginPath();
        ctx.roundRect(pu.x - 24, pu.y - 11, 48, 22, 11);
        ctx.fill();
        ctx.fillStyle = '#1e1638';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pu.kind === 'multi' ? '×3' : 'WIDE', pu.x, pu.y + 1);
      });

      // Glowing Clan Paddle
      const pGrad = ctx.createLinearGradient(paddleLeft, paddleY, paddleLeft, paddleY + 16);
      pGrad.addColorStop(0, '#fde68a');
      pGrad.addColorStop(1, '#f59e0b');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.roundRect(paddleLeft, paddleY, s.paddleW, 16, 9);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Starlight Balls
      s.balls.forEach((b) => {
        const halo = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, b.r * 2);
        halo.addColorStop(0, 'rgba(255,255,255,0.95)');
        halo.addColorStop(0.5, 'rgba(250,204,21,0.55)');
        halo.addColorStop(1, 'rgba(250,204,21,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Shatter shards
      s.shards.forEach((sh) => {
        ctx.globalAlpha = Math.max(0, sh.life / 0.5);
        ctx.fillStyle = sh.color;
        ctx.fillRect(sh.x, sh.y, sh.size, sh.size);
      });
      ctx.globalAlpha = 1;

      ctx.restore();
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', movePaddle);
      canvas.removeEventListener('pointermove', movePaddle);
    };
  }, [finishRound, goalBricks]);

  return (
    <div className="flex w-full flex-1 flex-col gap-3">
      {/* Top HUD — Zero Timer */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e6dccf] bg-white px-5 py-3 shadow-xs">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#e6dccf] px-3.5 py-2 text-sm font-semibold text-[#5d5368] hover:bg-[#faf6f0]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Map
        </button>

        <div className="text-center">
          <div className="text-xs font-bold text-[#6d4c9c]">
            Level {level.id} · {realm.name}
          </div>
          <div className="font-display text-lg font-bold text-[#292130]">{level.title}</div>
        </div>

        <div className="flex items-center gap-3 text-sm font-bold">
          <span className="inline-flex items-center gap-1.5 text-[#6d4c9c]">
            <Sparkles className="h-4 w-4 text-[#c98617]" />
            <span className="font-num">
              {smashed}/{goalBricks} Bricks
            </span>
          </span>
          <button
            type="button"
            onClick={resetGame}
            aria-label="Restart"
            className="rounded-xl border border-[#e6dccf] bg-[#faf6f0] p-2 text-[#5d5368] hover:bg-[#f3ece2]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Brick Breaker Arena */}
      <div className="relative flex min-h-[450px] flex-1 overflow-hidden rounded-3xl border border-[#3c2d63] bg-[#18112e] shadow-sm touch-none">
        <canvas ref={canvasRef} className="block h-full w-full cursor-pointer select-none" />

        <div className="pointer-events-none absolute bottom-3 left-4 rounded-xl bg-black/45 px-3 py-1 text-xs font-medium text-white/95">
          Slide finger to move paddle · Catch WIDE and ×3 multi-ball power-ups!
        </div>

        {status === 'won' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40">
            <div className="rounded-3xl border border-[#e6dccf] bg-white px-8 py-5 text-center shadow-xl">
              <div className="font-display text-2xl font-bold text-[#6d4c9c]">
                Brick Breaker Champion!
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
