import { RotateCcw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdventureLevel, AdventureProgress, RealmInfo } from '../../data/adventureData';
import { WarriorCat } from '../../types';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface CatBattleArenaGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  cat: WarriorCat;
  equipped: AdventureProgress['equippedAccessories'];
  onGoalReached: (starsEarned: number) => void;
  onEarnBonusCoins?: (coins: number) => void;
  onExit: () => void;
}

const BUBBLE_COLORS = [
  { fill: '#f43f5e', shine: '#fda4af' }, // Berry Rose
  { fill: '#38bdf8', shine: '#bae6fd' }, // Moonpool Blue
  { fill: '#facc15', shine: '#fef08a' }, // Sunlit Gold
  { fill: '#a855f7', shine: '#e9d5ff' }, // StarClan Violet
  { fill: '#22c55e', shine: '#bbf7d0' }, // Catmint Green
];

const COLS = 10;
const ROWS = 10;

interface PopParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  r: number;
  life: number;
}

function createInitialGrid(): (number | null)[][] {
  const grid: (number | null)[][] = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => null)
  );
  // 4 lush starting rows with friendly color clusters for satisfying chain pops!
  for (let r = 0; r < 4; r++) {
    const maxC = r % 2 === 1 ? COLS - 1 : COLS;
    for (let c = 0; c < maxC; c++) {
      if (c > 0 && Math.random() < 0.45 && grid[r][c - 1] !== null) {
        grid[r][c] = grid[r][c - 1];
      } else {
        grid[r][c] = Math.floor(Math.random() * BUBBLE_COLORS.length);
      }
    }
  }
  return grid;
}

function getNeighbors(r: number, c: number): [number, number][] {
  const odd = r % 2 === 1;
  const dirs = odd
    ? [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 0],
        [1, 1],
      ]
    : [
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 0],
        [1, -1],
        [1, 0],
      ];
  return dirs
    .map(([dr, dc]) => [r + dr, c + dc] as [number, number])
    .filter(([nr, nc]) => nr >= 0 && nr < ROWS && nc >= 0 && nc < (nr % 2 === 1 ? COLS - 1 : COLS));
}

export function CatBattleArenaGame({
  level,
  realm,
  onGoalReached,
  onExit,
}: CatBattleArenaGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [popped, setPopped] = useState(0);
  const [status, setStatus] = useState<'playing' | 'won'>('playing');
  const finishedRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);

  const simRef = useRef({
    grid: createInitialGrid(),
    curColor: Math.floor(Math.random() * BUBBLE_COLORS.length),
    nextColor: Math.floor(Math.random() * BUBBLE_COLORS.length),
    aimAngle: -Math.PI / 2,
    shot: null as { x: number; y: number; vx: number; vy: number; color: number } | null,
    particles: [] as PopParticle[],
    popped: 0,
  });

  useEffect(() => {
    return () => {
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, []);

  const finishRound = useCallback(
    (finalPopped: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setStatus('won');
      playBattleSfx('victory');
      const stars =
        finalPopped >= level.targetCount
          ? 3
          : finalPopped >= Math.ceil(level.targetCount * 0.55)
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
      grid: createInitialGrid(),
      curColor: Math.floor(Math.random() * BUBBLE_COLORS.length),
      nextColor: Math.floor(Math.random() * BUBBLE_COLORS.length),
      aimAngle: -Math.PI / 2,
      shot: null,
      particles: [],
      popped: 0,
    };
    setPopped(0);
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

    const getMetrics = (w: number, h: number) => {
      const boardW = Math.min(w - 24, 480);
      const r = boardW / (COLS * 2);
      const left = (w - boardW) / 2;
      const top = 16;
      const rowH = r * 1.73;
      const shooterX = w / 2;
      const shooterY = h - 42;
      return { boardW, r, left, top, rowH, shooterX, shooterY };
    };

    const cellCenter = (row: number, col: number, m: ReturnType<typeof getMetrics>) => ({
      x: m.left + m.r + col * m.r * 2 + (row % 2 === 1 ? m.r : 0),
      y: m.top + m.r + row * m.rowH,
    });

    const spawnPop = (x: number, y: number, colorIdx: number) => {
      const col = BUBBLE_COLORS[colorIdx];
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
        simRef.current.particles.push({
          x,
          y,
          vx: Math.cos(a) * (70 + Math.random() * 90),
          vy: Math.sin(a) * (70 + Math.random() * 90),
          color: i % 2 === 0 ? col.fill : col.shine,
          r: 4 + Math.random() * 3,
          life: 0.5,
        });
      }
    };

    const pickRemainingColor = () => {
      const present = new Set<number>();
      for (const row of simRef.current.grid) {
        for (const v of row) if (v !== null) present.add(v);
      }
      const list = present.size > 0 ? Array.from(present) : [0, 1, 2, 3, 4];
      return list[Math.floor(Math.random() * list.length)];
    };

    const snapBubble = (sx: number, sy: number, color: number, m: ReturnType<typeof getMetrics>) => {
      const s = simRef.current;
      let bestR = 0;
      let bestC = 0;
      let bestD = Infinity;

      for (let r = 0; r < ROWS; r++) {
        const maxC = r % 2 === 1 ? COLS - 1 : COLS;
        for (let c = 0; c < maxC; c++) {
          if (s.grid[r][c] !== null) continue;
          const pos = cellCenter(r, c, m);
          const d = Math.hypot(pos.x - sx, pos.y - sy);
          if (d < bestD) {
            bestD = d;
            bestR = r;
            bestC = c;
          }
        }
      }

      s.grid[bestR][bestC] = color;

      // BFS match 3+ connected same-color bubbles
      const visited = new Set<string>([`${bestR},${bestC}`]);
      const cluster: [number, number][] = [[bestR, bestC]];
      let q = 0;
      while (q < cluster.length) {
        const [cr, cc] = cluster[q++];
        for (const [nr, nc] of getNeighbors(cr, cc)) {
          const key = `${nr},${nc}`;
          if (!visited.has(key) && s.grid[nr][nc] === color) {
            visited.add(key);
            cluster.push([nr, nc]);
          }
        }
      }

      let totalRemoved = 0;
      if (cluster.length >= 3) {
        cluster.forEach(([r, c]) => {
          const pos = cellCenter(r, c, m);
          spawnPop(pos.x, pos.y, color);
          s.grid[r][c] = null;
          totalRemoved += 1;
        });

        // Drop any floating bubbles disconnected from row 0!
        const anchored = new Set<string>();
        const queue: [number, number][] = [];
        for (let c = 0; c < COLS; c++) {
          if (s.grid[0][c] !== null) {
            anchored.add(`0,${c}`);
            queue.push([0, c]);
          }
        }
        let head = 0;
        while (head < queue.length) {
          const [cr, cc] = queue[head++];
          for (const [nr, nc] of getNeighbors(cr, cc)) {
            const key = `${nr},${nc}`;
            if (!anchored.has(key) && s.grid[nr][nc] !== null) {
              anchored.add(key);
              queue.push([nr, nc]);
            }
          }
        }
        for (let r = 0; r < ROWS; r++) {
          const maxC = r % 2 === 1 ? COLS - 1 : COLS;
          for (let c = 0; c < maxC; c++) {
            const v = s.grid[r][c];
            if (v !== null && !anchored.has(`${r},${c}`)) {
              const pos = cellCenter(r, c, m);
              spawnPop(pos.x, pos.y, v);
              s.grid[r][c] = null;
              totalRemoved += 1;
            }
          }
        }

        s.popped += totalRemoved;
        setPopped(s.popped);
        playBattleSfx('correct');

        if (s.popped >= level.targetCount) {
          finishRound(s.popped);
        }
      } else {
        playBattleSfx('jump');
      }

      // If board gets very low or nearly empty, replenish cleanly so fun never stalls!
      let remaining = 0;
      for (const row of s.grid) for (const v of row) if (v !== null) remaining++;
      if (remaining < 4 && !finishedRef.current) {
        s.grid = createInitialGrid();
      }
      // If bubbles reach bottom row, clear bottom 3 rows gently
      if (s.grid[ROWS - 1].some((v) => v !== null)) {
        for (let r = ROWS - 3; r < ROWS; r++) s.grid[r].fill(null);
      }

      s.curColor = s.nextColor;
      s.nextColor = pickRemainingColor();
    };

    const updateAimFromEvent = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const m = getMetrics(rect.width, rect.height);
      const raw = Math.atan2(py - m.shooterY, px - m.shooterX);
      simRef.current.aimAngle = Math.max(-Math.PI + 0.18, Math.min(-0.18, raw));
    };

    const fireShot = () => {
      const s = simRef.current;
      if (finishedRef.current || s.shot) return;
      const rect = canvas.getBoundingClientRect();
      const m = getMetrics(rect.width, rect.height);
      const speed = 720;
      s.shot = {
        x: m.shooterX,
        y: m.shooterY,
        vx: Math.cos(s.aimAngle) * speed,
        vy: Math.sin(s.aimAngle) * speed,
        color: s.curColor,
      };
      playBattleSfx('jump');
    };

    const onDown = (e: PointerEvent) => {
      updateAimFromEvent(e);
    };
    const onMove = (e: PointerEvent) => {
      if (e.buttons > 0 || e.pointerType === 'mouse') {
        updateAimFromEvent(e);
      }
    };
    const onUp = (e: PointerEvent) => {
      updateAimFromEvent(e);
      fireShot();
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);

    let rafId = 0;
    let last = performance.now();

    const drawOrb = (x: number, y: number, r: number, colorIdx: number) => {
      const c = BUBBLE_COLORS[colorIdx];
      const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      grad.addColorStop(0, c.shine);
      grad.addColorStop(0.55, c.fill);
      grad.addColorStop(1, '#1e1633');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r - 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(x - r * 0.3, y - r * 0.32, r * 0.25, r * 0.14, -0.5, 0, Math.PI * 2);
      ctx.fill();
    };

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.035, (now - last) / 1000);
      last = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const m = getMetrics(w, h);
      const s = simRef.current;

      // Move flying bubble
      if (s.shot) {
        const subSteps = 3;
        for (let step = 0; step < subSteps && s.shot; step++) {
          s.shot.x += (s.shot.vx * dt) / subSteps;
          s.shot.y += (s.shot.vy * dt) / subSteps;

          // Bounce off side walls!
          if (s.shot.x < m.left + m.r) {
            s.shot.x = m.left + m.r;
            s.shot.vx = Math.abs(s.shot.vx);
          } else if (s.shot.x > m.left + m.boardW - m.r) {
            s.shot.x = m.left + m.boardW - m.r;
            s.shot.vx = -Math.abs(s.shot.vx);
          }

          let collided = s.shot.y <= m.top + m.r;
          if (!collided) {
            outer: for (let r = 0; r < ROWS; r++) {
              const maxC = r % 2 === 1 ? COLS - 1 : COLS;
              for (let c = 0; c < maxC; c++) {
                if (s.grid[r][c] === null) continue;
                const pos = cellCenter(r, c, m);
                if (Math.hypot(pos.x - s.shot.x, pos.y - s.shot.y) <= m.r * 1.88) {
                  collided = true;
                  break outer;
                }
              }
            }
          }

          if (collided) {
            const { x, y, color } = s.shot;
            s.shot = null;
            snapBubble(x, y, color, m);
          }
        }
      }

      // Update particles
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) s.particles.splice(i, 1);
      }

      // -------------------------------------------------------------
      // RENDER STARCLAN BUBBLE SHOOTER
      // -------------------------------------------------------------
      ctx.save();
      ctx.scale(dpr, dpr);

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#1e1638');
      bg.addColorStop(1, '#37245e');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Playfield frame
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.roundRect(m.left - 4, m.top - 4, m.boardW + 8, h - m.top - 12, 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Dotted aim line with wall reflection preview!
      if (!s.shot) {
        let ax = m.shooterX;
        let ay = m.shooterY;
        let dx = Math.cos(s.aimAngle) * 18;
        let dy = Math.sin(s.aimAngle) * 18;
        ctx.fillStyle = 'rgba(255, 250, 210, 0.72)';
        for (let i = 0; i < 16; i++) {
          ax += dx;
          ay += dy;
          if (ax < m.left + m.r || ax > m.left + m.boardW - m.r) {
            dx *= -1;
            ax = Math.max(m.left + m.r, Math.min(m.left + m.boardW - m.r, ax));
          }
          if (ay < m.top + m.r) break;
          ctx.beginPath();
          ctx.arc(ax, ay, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Grid bubbles
      for (let r = 0; r < ROWS; r++) {
        const maxC = r % 2 === 1 ? COLS - 1 : COLS;
        for (let c = 0; c < maxC; c++) {
          const v = s.grid[r][c];
          if (v === null) continue;
          const pos = cellCenter(r, c, m);
          drawOrb(pos.x, pos.y, m.r, v);
        }
      }

      // Active projectile
      if (s.shot) {
        drawOrb(s.shot.x, s.shot.y, m.r, s.shot.color);
      }

      // Shooter base + current bubble + next bubble preview
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(m.shooterX, m.shooterY, m.r + 7, 0, Math.PI * 2);
      ctx.fill();
      drawOrb(m.shooterX, m.shooterY, m.r, s.curColor);
      drawOrb(m.shooterX + m.r * 2.4, m.shooterY + 6, m.r * 0.68, s.nextColor);

      // Pop particles
      s.particles.forEach((p) => {
        ctx.globalAlpha = Math.max(0, p.life / 0.5);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      ctx.restore();
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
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
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#6d4c9c]">
            <Sparkles className="h-4 w-4 text-[#c98617]" />
            <span className="font-num text-base">
              {popped}/{level.targetCount} Popped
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

      {/* Bubble Shooter Stage */}
      <div className="relative flex min-h-[450px] flex-1 overflow-hidden rounded-3xl border border-[#3c2d63] bg-[#1e1638] shadow-sm touch-none">
        <canvas ref={canvasRef} className="block h-full w-full cursor-crosshair select-none" />

        <div className="pointer-events-none absolute bottom-3 left-4 rounded-xl bg-black/45 px-3 py-1 text-xs font-medium text-white/95">
          Aim & release to launch · Match 3+ same-color orbs!
        </div>

        {status === 'won' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
            <div className="rounded-3xl border border-[#e6dccf] bg-white px-8 py-5 text-center shadow-xl">
              <div className="font-display text-2xl font-bold text-[#6d4c9c]">
                Bubble Pop Champion!
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
