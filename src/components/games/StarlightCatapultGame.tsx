import { ArrowLeft, RotateCcw, Sparkles, Star, Trophy } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdventureLevel, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface StarlightCatapultGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

type BlockKind = 'wood' | 'stone' | 'berry_bomb' | 'star_jar';

interface FortBlock {
  id: number;
  kind: BlockKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  broken: boolean;
}

interface YarnBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  active: boolean;
  settledTime: number;
  trail: { x: number; y: number }[];
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
}

interface ScorePop {
  text: string;
  x: number;
  y: number;
  life: number;
  color: string;
}

const CANVAS_W = 840;
const CANVAS_H = 460;
const GROUND_Y = 398;
const SLING_X = 148;
const SLING_Y = 308;
const MAX_PULL = 104;
const GRAVITY = 560;
const LAUNCH_MULT = 7.4;

function buildWave(waveIdx: number): FortBlock[] {
  let id = 1;
  const b = (kind: BlockKind, x: number, y: number, w: number, h: number): FortBlock => {
    const maxHp = kind === 'stone' ? 95 : kind === 'wood' ? 52 : kind === 'berry_bomb' ? 28 : 26;
    return { id: id++, kind, x, y, w, h, vx: 0, vy: 0, hp: maxHp, maxHp, broken: false };
  };

  if (waveIdx === 0) {
    // Fort 1: Twin Timber Arch + Berry Pop Barrel
    return [
      b('wood', 540, GROUND_Y - 76, 22, 76),
      b('wood', 640, GROUND_Y - 76, 22, 76),
      b('wood', 530, GROUND_Y - 98, 142, 22),
      b('berry_bomb', 586, GROUND_Y - 40, 34, 40),
      b('star_jar', 582, GROUND_Y - 138, 36, 40),
      b('wood', 694, GROUND_Y - 62, 24, 62),
      b('star_jar', 688, GROUND_Y - 102, 36, 40),
    ];
  }

  if (waveIdx === 1) {
    // Fort 2: Two-Story Clan Watchtower
    return [
      b('stone', 505, GROUND_Y - 76, 24, 76),
      b('wood', 605, GROUND_Y - 76, 22, 76),
      b('stone', 705, GROUND_Y - 76, 24, 76),
      b('wood', 498, GROUND_Y - 98, 134, 22),
      b('wood', 602, GROUND_Y - 98, 134, 22),
      b('berry_bomb', 548, GROUND_Y - 40, 34, 40),
      b('star_jar', 648, GROUND_Y - 40, 36, 40),
      b('wood', 540, GROUND_Y - 168, 20, 70),
      b('wood', 658, GROUND_Y - 168, 20, 70),
      b('wood', 532, GROUND_Y - 190, 154, 22),
      b('star_jar', 592, GROUND_Y - 138, 36, 40),
      b('star_jar', 592, GROUND_Y - 230, 36, 40),
    ];
  }

  // Fort 3: StarClan Berry Pyramid
  return [
    b('stone', 490, GROUND_Y - 70, 24, 70),
    b('wood', 575, GROUND_Y - 70, 22, 70),
    b('wood', 660, GROUND_Y - 70, 22, 70),
    b('stone', 745, GROUND_Y - 70, 24, 70),
    b('wood', 485, GROUND_Y - 92, 118, 22),
    b('wood', 572, GROUND_Y - 92, 116, 22),
    b('wood', 656, GROUND_Y - 92, 118, 22),
    b('star_jar', 526, GROUND_Y - 40, 36, 40),
    b('berry_bomb', 610, GROUND_Y - 40, 34, 40),
    b('star_jar', 694, GROUND_Y - 40, 36, 40),
    b('wood', 540, GROUND_Y - 162, 22, 70),
    b('wood', 688, GROUND_Y - 162, 22, 70),
    b('wood', 532, GROUND_Y - 184, 186, 22),
    b('berry_bomb', 610, GROUND_Y - 132, 34, 40),
    b('star_jar', 608, GROUND_Y - 224, 36, 40),
  ];
}

export function StarlightCatapultGame({
  level,
  realm,
  onGoalReached,
  onExit,
}: StarlightCatapultGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  const [waveIdx, setWaveIdx] = useState(0);
  const [shotsLeft, setShotsLeft] = useState(5);
  const [totalShotsUsed, setTotalShotsUsed] = useState(0);
  const [jarsLeft, setJarsLeft] = useState(2);
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<'playing' | 'wave_clear' | 'won'>('playing');

  const simRef = useRef({
    waveIdx: 0,
    blocks: buildWave(0),
    ball: {
      x: SLING_X,
      y: SLING_Y,
      vx: 0,
      vy: 0,
      r: 17,
      active: false,
      settledTime: 0,
      trail: [],
    } as YarnBall,
    dragging: false,
    pullX: SLING_X,
    pullY: SLING_Y,
    shotsLeft: 5,
    totalShotsUsed: 0,
    particles: [] as BurstParticle[],
    pops: [] as ScorePop[],
    shake: 0,
    score: 0,
    waveClearTimer: 0,
  });

  const loadWave = useCallback((idx: number) => {
    const blocks = buildWave(idx);
    const s = simRef.current;
    s.waveIdx = idx;
    s.blocks = blocks;
    s.ball = {
      x: SLING_X,
      y: SLING_Y,
      vx: 0,
      vy: 0,
      r: 17,
      active: false,
      settledTime: 0,
      trail: [],
    };
    s.dragging = false;
    s.pullX = SLING_X;
    s.pullY = SLING_Y;
    s.shotsLeft = 5;
    s.waveClearTimer = 0;
    setWaveIdx(idx);
    setShotsLeft(5);
    setJarsLeft(blocks.filter((bl) => bl.kind === 'star_jar').length);
    setStatus('playing');
  }, []);

  const resetAll = useCallback(() => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    finishedRef.current = false;
    simRef.current.totalShotsUsed = 0;
    simRef.current.score = 0;
    simRef.current.particles = [];
    simRef.current.pops = [];
    setTotalShotsUsed(0);
    setScore(0);
    loadWave(0);
  }, [loadWave]);

  const giveExtraYarn = useCallback(() => {
    const s = simRef.current;
    s.shotsLeft = Math.max(s.shotsLeft, 3);
    s.ball.active = false;
    s.ball.x = SLING_X;
    s.ball.y = SLING_Y;
    s.ball.vx = 0;
    s.ball.vy = 0;
    s.ball.trail = [];
    setShotsLeft(s.shotsLeft);
    playBattleSfx('jump');
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (finishTimerRef.current !== null) window.clearTimeout(finishTimerRef.current);
    };
  }, []);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: SLING_X, y: SLING_Y };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = simRef.current;
    if (status !== 'playing' || s.ball.active || s.shotsLeft <= 0) return;
    const pt = getCanvasPoint(e);
    const dist = Math.hypot(pt.x - SLING_X, pt.y - SLING_Y);
    if (dist <= 76) {
      e.currentTarget.setPointerCapture(e.pointerId);
      s.dragging = true;
      s.pullX = pt.x;
      s.pullY = pt.y;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = simRef.current;
    if (!s.dragging) return;
    const pt = getCanvasPoint(e);
    const dx = pt.x - SLING_X;
    const dy = pt.y - SLING_Y;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_PULL) {
      s.pullX = SLING_X + (dx / dist) * MAX_PULL;
      s.pullY = SLING_Y + (dy / dist) * MAX_PULL;
    } else {
      s.pullX = pt.x;
      s.pullY = pt.y;
    }
    // Keep above ground
    s.pullY = Math.min(GROUND_Y - 22, s.pullY);
  };

  const releaseShot = () => {
    const s = simRef.current;
    if (!s.dragging) return;
    s.dragging = false;
    const dx = SLING_X - s.pullX;
    const dy = SLING_Y - s.pullY;
    const pullDist = Math.hypot(dx, dy);
    if (pullDist < 18) {
      s.pullX = SLING_X;
      s.pullY = SLING_Y;
      return;
    }
    s.ball = {
      x: s.pullX,
      y: s.pullY,
      vx: dx * LAUNCH_MULT,
      vy: dy * LAUNCH_MULT,
      r: 17,
      active: true,
      settledTime: 0,
      trail: [],
    };
    s.shotsLeft -= 1;
    s.totalShotsUsed += 1;
    setShotsLeft(s.shotsLeft);
    setTotalShotsUsed(s.totalShotsUsed);
    playBattleSfx('jump');
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastTs = performance.now();

    const spawnBurst = (x: number, y: number, color: string, count: number) => {
      const s = simRef.current;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 65 + Math.random() * 190;
        s.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          r: 3 + Math.random() * 5,
          color,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.4,
        });
      }
    };

    const damageBlock = (bl: FortBlock, amount: number, impulseX: number, impulseY: number) => {
      if (bl.broken) return;
      const s = simRef.current;
      bl.hp -= amount;
      bl.vx += impulseX;
      bl.vy += impulseY;

      if (bl.hp <= 0) {
        bl.broken = true;
        const cx = bl.x + bl.w / 2;
        const cy = bl.y + bl.h / 2;

        if (bl.kind === 'star_jar') {
          s.score += 150;
          setScore(s.score);
          playBattleSfx('correct');
          spawnBurst(cx, cy, '#fde047', 22);
          s.pops.push({ text: '+150 ★', x: cx, y: cy - 10, life: 1.0, color: '#fef08a' });
        } else if (bl.kind === 'berry_bomb') {
          s.score += 120;
          setScore(s.score);
          s.shake = 0.28;
          playBattleSfx('attack');
          spawnBurst(cx, cy, '#f43f5e', 28);
          spawnBurst(cx, cy, '#fde047', 14);
          s.pops.push({ text: 'BERRY BOOM!', x: cx, y: cy - 12, life: 1.1, color: '#fb7185' });
          // Chain-reaction radial blast!
          s.blocks.forEach((other) => {
            if (other.broken || other.id === bl.id) return;
            const ox = other.x + other.w / 2;
            const oy = other.y + other.h / 2;
            const dist = Math.hypot(ox - cx, oy - cy);
            if (dist < 145) {
              const force = (1 - dist / 145) * 260;
              const ang = Math.atan2(oy - cy, ox - cx);
              damageBlock(other, 85 * (1 - dist / 155), Math.cos(ang) * force, Math.sin(ang) * force - 80);
            }
          });
        } else {
          s.score += 40;
          setScore(s.score);
          spawnBurst(cx, cy, bl.kind === 'stone' ? '#94a3b8' : '#d97706', 10);
        }
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - lastTs) / 1000);
      lastTs = now;
      const s = simRef.current;
      if (s.shake > 0) s.shake = Math.max(0, s.shake - dt);

      // Update active yarn ball
      const ball = s.ball;
      if (ball.active) {
        ball.vy += GRAVITY * dt;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        if (ball.trail.length === 0 || Math.hypot(ball.x - ball.trail[ball.trail.length - 1].x, ball.y - ball.trail[ball.trail.length - 1].y) > 14) {
          ball.trail.push({ x: ball.x, y: ball.y });
          if (ball.trail.length > 26) ball.trail.shift();
        }

        // Ground bounce
        if (ball.y + ball.r > GROUND_Y) {
          ball.y = GROUND_Y - ball.r;
          ball.vy = -ball.vy * 0.45;
          ball.vx *= 0.78;
        }

        // Collisions with blocks
        for (const bl of s.blocks) {
          if (bl.broken) continue;
          const closestX = Math.max(bl.x, Math.min(ball.x, bl.x + bl.w));
          const closestY = Math.max(bl.y, Math.min(ball.y, bl.y + bl.h));
          const dx = ball.x - closestX;
          const dy = ball.y - closestY;
          const distSq = dx * dx + dy * dy;
          if (distSq < ball.r * ball.r) {
            const spd = Math.hypot(ball.vx, ball.vy);
            if (spd > 65) {
              damageBlock(bl, spd * 0.17, ball.vx * 0.42, ball.vy * 0.25 - 45);
              s.shake = Math.max(s.shake, 0.14);
              playBattleSfx('attack');
            }
            // Elastic deflect
            if (Math.abs(dx) > Math.abs(dy)) {
              ball.vx = -ball.vx * 0.48;
            } else {
              ball.vy = -ball.vy * 0.48;
            }
            ball.vx *= 0.85;
            ball.vy *= 0.85;
          }
        }

        const speed = Math.hypot(ball.vx, ball.vy);
        if (speed < 40 || ball.x > CANVAS_W + 40 || ball.x < -40) {
          ball.settledTime += dt;
        }
        if (ball.settledTime > 0.65 || ball.x > CANVAS_W + 60) {
          ball.active = false;
          ball.x = SLING_X;
          ball.y = SLING_Y;
          ball.vx = 0;
          ball.vy = 0;
          s.pullX = SLING_X;
          s.pullY = SLING_Y;
        }
      }

      // Simple crisp gravity + block stacking & falling impact
      const aliveBlocks = s.blocks.filter((bl) => !bl.broken);
      for (const bl of aliveBlocks) {
        bl.vy += GRAVITY * 0.85 * dt;
        bl.x += bl.vx * dt;
        bl.y += bl.vy * dt;
        bl.vx *= 0.92;

        // Ground collision
        if (bl.y + bl.h > GROUND_Y) {
          if (bl.vy > 140) {
            damageBlock(bl, bl.vy * 0.16, 0, 0);
          }
          bl.y = GROUND_Y - bl.h;
          bl.vy = 0;
        }

        // Rest on top of other blocks below
        for (const other of aliveBlocks) {
          if (other.id === bl.id || other.broken) continue;
          const overlapX = bl.x < other.x + other.w - 3 && bl.x + bl.w > other.x + 3;
          if (overlapX && bl.vy >= 0) {
            const prevBottom = bl.y + bl.h - bl.vy * dt;
            if (prevBottom <= other.y + 8 && bl.y + bl.h >= other.y) {
              if (bl.vy > 125) {
                damageBlock(bl, bl.vy * 0.15, 0, 0);
                damageBlock(other, bl.vy * 0.15, 0, 0);
              }
              bl.y = other.y - bl.h;
              bl.vy = 0;
            }
          }
        }
      }

      // Check remaining Star Jars
      const remainingJars = s.blocks.filter((bl) => !bl.broken && bl.kind === 'star_jar').length;
      setJarsLeft(remainingJars);
      if (remainingJars === 0 && s.waveClearTimer === 0 && !finishedRef.current) {
        s.waveClearTimer = 0.01;
        if (s.waveIdx < 2) {
          setStatus('wave_clear');
          playBattleSfx('victory');
        } else {
          finishedRef.current = true;
          setStatus('won');
          playBattleSfx('victory');
          const stars = s.totalShotsUsed <= 8 ? 3 : s.totalShotsUsed <= 12 ? 2 : 1;
          finishTimerRef.current = window.setTimeout(() => onGoalReached(stars), 1400);
        }
      }

      if (s.waveClearTimer > 0 && !finishedRef.current) {
        s.waveClearTimer += dt;
        if (s.waveClearTimer >= 1.25) {
          loadWave(s.waveIdx + 1);
        }
      }

      // Update particles & popups
      s.particles = s.particles.filter((p) => {
        p.life += dt;
        p.vy += 380 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        return p.life < p.maxLife;
      });
      s.pops = s.pops.filter((pop) => {
        pop.life -= dt;
        pop.y -= 32 * dt;
        return pop.life > 0;
      });

      // DRAW SCENE
      ctx.save();
      if (s.shake > 0) {
        ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
      }

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, '#7dd3fc');
      sky.addColorStop(0.65, '#bae6fd');
      sky.addColorStop(1, '#fef3c7');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Sun & rolling hills
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(745, 76, 36, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#86efac';
      ctx.beginPath();
      ctx.ellipse(220, GROUND_Y + 25, 290, 95, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.ellipse(650, GROUND_Y + 30, 320, 105, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      // Meadow ground
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(0, GROUND_Y, CANVAS_W, 14);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(0, GROUND_Y + 14, CANVAS_W, CANVAS_H - GROUND_Y);

      // Slingshot back fork
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(SLING_X, GROUND_Y);
      ctx.lineTo(SLING_X, SLING_Y + 28);
      ctx.lineTo(SLING_X + 12, SLING_Y - 6);
      ctx.stroke();

      // Dotted Aiming Trajectory Preview when dragging!
      if (s.dragging) {
        const vx0 = (SLING_X - s.pullX) * LAUNCH_MULT;
        const vy0 = (SLING_Y - s.pullY) * LAUNCH_MULT;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        for (let step = 1; step <= 14; step++) {
          const t = step * 0.065;
          const px = s.pullX + vx0 * t;
          const py = s.pullY + vy0 * t + 0.5 * GRAVITY * t * t;
          if (py > GROUND_Y) break;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(2.5, 6 - step * 0.25), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Active ball flight trail
      ball.trail.forEach((pt, idx) => {
        ctx.fillStyle = `rgba(253, 224, 71, ${(idx / ball.trail.length) * 0.65})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        ctx.fill();
      });

      // Elastic band (back)
      const pouchX = s.dragging ? s.pullX : ball.active ? SLING_X : SLING_X;
      const pouchY = s.dragging ? s.pullY : ball.active ? SLING_Y : SLING_Y;
      ctx.strokeStyle = '#be123c';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(SLING_X + 12, SLING_Y - 4);
      ctx.lineTo(pouchX, pouchY);
      ctx.stroke();

      // Draw Yarn Ball
      const bx = s.dragging ? s.pullX : ball.x;
      const by = s.dragging ? s.pullY : ball.y;
      if (s.shotsLeft > 0 || ball.active) {
        ctx.save();
        ctx.translate(bx, by);
        const yarnGrad = ctx.createRadialGradient(-5, -5, 3, 0, 0, ball.r);
        yarnGrad.addColorStop(0, '#f472b6');
        yarnGrad.addColorStop(0.65, '#db2777');
        yarnGrad.addColorStop(1, '#831843');
        ctx.fillStyle = yarnGrad;
        ctx.beginPath();
        ctx.arc(0, 0, ball.r, 0, Math.PI * 2);
        ctx.fill();
        // Yarn swirl stripes + gold star
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0.4, 2.5);
        ctx.moveTo(-10, -4);
        ctx.quadraticCurveTo(0, 6, 11, -3);
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★', 0, 5);
        ctx.restore();
      }

      // Slingshot front fork & front elastic
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(SLING_X, SLING_Y + 28);
      ctx.lineTo(SLING_X - 13, SLING_Y - 6);
      ctx.stroke();
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(SLING_X - 13, SLING_Y - 4);
      ctx.lineTo(pouchX, pouchY);
      ctx.stroke();

      // Draw Fort Blocks
      for (const bl of s.blocks) {
        if (bl.broken) continue;
        ctx.save();
        if (bl.kind === 'wood') {
          ctx.fillStyle = '#d97706';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(bl.x, bl.y, bl.w, bl.h, 4);
          ctx.fill();
          ctx.stroke();
        } else if (bl.kind === 'stone') {
          ctx.fillStyle = '#64748b';
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(bl.x, bl.y, bl.w, bl.h, 4);
          ctx.fill();
          ctx.stroke();
        } else if (bl.kind === 'berry_bomb') {
          ctx.fillStyle = '#e11d48';
          ctx.strokeStyle = '#881337';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(bl.x, bl.y, bl.w, bl.h, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.font = '800 12px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('POP!', bl.x + bl.w / 2, bl.y + bl.h / 2 + 4);
        } else if (bl.kind === 'star_jar') {
          // Glowing Golden Starlight Jar!
          ctx.fillStyle = 'rgba(254, 240, 138, 0.92)';
          ctx.strokeStyle = '#ca8a04';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(bl.x + 2, bl.y + 6, bl.w - 4, bl.h - 6, 9);
          ctx.fill();
          ctx.stroke();
          // Cork lid
          ctx.fillStyle = '#92400e';
          ctx.fillRect(bl.x + 8, bl.y, bl.w - 16, 7);
          ctx.fillStyle = '#d97706';
          ctx.font = 'bold 20px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('★', bl.x + bl.w / 2, bl.y + bl.h / 2 + 8);
        }
        ctx.restore();
      }

      // Particles & Score Pops
      s.particles.forEach((p) => {
        const a = 1 - p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      s.pops.forEach((pop) => {
        ctx.font = '800 16px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = pop.color;
        ctx.shadowColor = 'rgba(15,23,42,0.75)';
        ctx.shadowBlur = 5;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.shadowBlur = 0;
      });

      // Hint prompt when waiting for first shot
      if (!s.dragging && !ball.active && s.shotsLeft === 5 && s.waveIdx === 0) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.beginPath();
        ctx.roundRect(36, 198, 250, 38, 12);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('← Drag Yarn Ball Back & Release!', 161, 222);
      }

      ctx.restore();
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [loadWave, onGoalReached]);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e6dccf] bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-3 py-1.5 text-xs font-bold text-[#292130] hover:bg-[#efe7dc]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Map
          </button>
          <div>
            <div className="text-[11px] font-bold tracking-wide text-[#d94b75] uppercase">
              {realm.name} · Level {level.id}
            </div>
            <h2 className="font-display text-base font-bold text-[#292130]">{level.title}</h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="rounded-xl bg-[#fef3c7] px-3 py-1.5 text-[#b45309]">
            Fort {waveIdx + 1} / 3
          </span>
          <span className="inline-flex items-center gap-1 rounded-xl bg-[#fff7ed] px-3 py-1.5 text-[#c2410c]">
            <Star className="h-3.5 w-3.5 fill-[#f59e0b] text-[#d97706]" />
            {jarsLeft} Star Jars Left
          </span>
          <span className="inline-flex items-center gap-1 rounded-xl bg-[#fce7f3] px-3 py-1.5 text-[#be185d]">
            <Sparkles className="h-3.5 w-3.5" />
            {shotsLeft} Yarn Balls
          </span>
          <span className="font-num rounded-xl bg-[#f1f5f9] px-3 py-1.5 text-[#334155]">
            {score} pts
          </span>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1 rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-2.5 py-1.5 text-xs font-bold text-[#5d5368] hover:bg-[#efe7dc]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>
        </div>
      </div>

      {/* Slingshot Physics Canvas */}
      <div className="relative overflow-hidden rounded-3xl border-2 border-[#f472b6]/40 bg-[#7dd3fc] shadow-lg">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={releaseShot}
          onPointerCancel={releaseShot}
          className="block h-auto w-full cursor-grab select-none touch-none active:cursor-grabbing"
        />

        {status === 'wave_clear' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0f172a]/35">
            <div className="rounded-3xl border-2 border-[#fde047] bg-white px-7 py-4 text-center shadow-2xl">
              <div className="font-display text-2xl font-bold text-[#1e7844]">
                Fort {waveIdx + 1} Toppled! ★
              </div>
              <div className="text-xs font-bold text-[#5d5368]">Loading next Clan fort...</div>
            </div>
          </div>
        )}

        {shotsLeft === 0 && !simRef.current.ball.active && jarsLeft > 0 && status === 'playing' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0f172a]/55 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-3xl border border-[#e6dccf] bg-white p-5 text-center shadow-2xl">
              <h3 className="font-display text-xl font-bold text-[#292130]">
                Out of Star Yarn!
              </h3>
              <p className="mt-1 text-xs font-semibold text-[#5d5368]">
                Grab 3 extra bouncy Star-Yarn balls to finish toppling this fort!
              </p>
              <button
                type="button"
                onClick={giveExtraYarn}
                className="mt-4 w-full rounded-2xl bg-[#d94b75] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#be3b62]"
              >
                Grab +3 Extra Yarn Balls!
              </button>
            </div>
          </div>
        )}

        {status === 'won' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0f172a]/65 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-3xl border-2 border-[#fde047] bg-white p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fef3c7] text-[#d97706]">
                <Trophy className="h-8 w-8" />
              </div>
              <h3 className="font-display mt-3 text-2xl font-bold text-[#292130]">
                All 3 Forts Toppled!
              </h3>
              <p className="mt-1 text-sm font-semibold text-[#5d5368]">
                Cleared with <span className="font-num font-bold text-[#d94b75]">{totalShotsUsed}</span>{' '}
                shots · <span className="font-num font-bold text-[#292130]">{score} pts</span>
              </p>
              <div className="mt-3 text-2xl">
                {'★'.repeat(totalShotsUsed <= 8 ? 3 : totalShotsUsed <= 12 ? 2 : 1)}
                <span className="text-[#d6cbbd]">
                  {'★'.repeat(3 - (totalShotsUsed <= 8 ? 3 : totalShotsUsed <= 12 ? 2 : 1))}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Tip Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e6dccf] bg-[#faf6f0] px-4 py-2.5 text-xs font-semibold text-[#5d5368]">
        <span>
          Pull back the pink Star-Yarn ball to aim the dotted arc! Hit red{' '}
          <strong className="text-[#e11d48]">POP!</strong> Berry Barrels for chain-reaction booms!
        </span>
        <button
          type="button"
          onClick={() => loadWave(waveIdx)}
          className="rounded-xl border border-[#e6dccf] bg-white px-3 py-1.5 text-xs font-bold text-[#292130] hover:bg-[#efe7dc]"
        >
          Retry Fort {waveIdx + 1}
        </button>
      </div>
    </div>
  );
}
