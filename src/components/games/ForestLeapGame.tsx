import { Clock, Heart, RotateCcw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdventureLevel,
  AdventureProgress,
  LangMode,
  RealmInfo,
} from '../../data/adventureData';
import { WarriorCat } from '../../types';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface ForestLeapGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  cat: WarriorCat;
  equipped: AdventureProgress['equippedAccessories'];
  lang: LangMode;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

interface Collectible {
  x: number;
  y: number;
  r: number;
  collected: boolean;
  bobOffset: number;
  kind: 'bloom' | 'star';
}

interface Obstacle {
  x: number;
  w: number;
  h: number;
  hit: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

const CANVAS_W = 860;
const CANVAS_H = 420;
const GROUND_Y = 344;
const CAT_X = 148;
const CAT_R = 26;
const GRAVITY = 0.62;
const JUMP_VY = -12.6;
const ROUND_SECONDS = 60;

export function ForestLeapGame({
  level,
  realm,
  cat,
  equipped,
  lang,
  onGoalReached,
  onExit,
}: ForestLeapGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);

  const [phase, setPhase] = useState<'ready' | 'playing' | 'won' | 'retry'>('ready');
  const [collected, setCollected] = useState(0);
  const [hearts, setHearts] = useState(4);
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);

  const stateRef = useRef({
    catY: GROUND_Y - CAT_R,
    vy: 0,
    jumpsLeft: 2,
    invulnFrames: 0,
    runTick: 0,
    scrollX: 0,
    collected: 0,
    hearts: 4,
    spawnTimer: 0,
    obstacleTimer: 70,
    collectibles: [] as Collectible[],
    obstacles: [] as Obstacle[],
    particles: [] as Particle[],
    running: false,
  });

  useEffect(() => {
    const img = new Image();
    img.src = realm.image;
    bgImgRef.current = img;
  }, [realm.image]);

  const spawnBurst = (x: number, y: number, color: string, count = 10) => {
    const s = stateRef.current;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.6 + Math.random() * 3.2;
      s.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.2,
        life: 26 + Math.random() * 14,
        maxLife: 40,
        color,
        size: 3 + Math.random() * 3.5,
      });
    }
  };

  const resetAndStart = useCallback(() => {
    stateRef.current = {
      catY: GROUND_Y - CAT_R,
      vy: 0,
      jumpsLeft: 2,
      invulnFrames: 0,
      runTick: 0,
      scrollX: 0,
      collected: 0,
      hearts: 4,
      spawnTimer: 18,
      obstacleTimer: 95,
      collectibles: [
        { x: 420, y: GROUND_Y - 56, r: 16, collected: false, bobOffset: 0, kind: 'bloom' },
        { x: 560, y: GROUND_Y - 122, r: 16, collected: false, bobOffset: 1.2, kind: 'star' },
        { x: 700, y: GROUND_Y - 62, r: 16, collected: false, bobOffset: 2.4, kind: 'bloom' },
      ],
      obstacles: [],
      particles: [],
      running: true,
    };
    setCollected(0);
    setHearts(4);
    setSecondsLeft(ROUND_SECONDS);
    setPhase('playing');
    playBattleSfx('correct');
  }, []);

  // 1-minute max play cap so every short game round transitions into a ~3-min Word Gate
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          const s = stateRef.current;
          if (s.running) {
            s.running = false;
            playBattleSfx('victory');
            setPhase('won');
            const ratio = s.collected / Math.max(1, level.targetCount);
            const stars = ratio >= 0.85 ? 3 : ratio >= 0.45 ? 2 : 1;
            setTimeout(() => onGoalReached(stars), 800);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, level.targetCount, onGoalReached]);

  const triggerJump = useCallback(() => {
    const s = stateRef.current;
    if (!s.running) return;
    if (s.jumpsLeft > 0) {
      s.vy = s.jumpsLeft === 2 ? JUMP_VY : JUMP_VY * 0.9;
      s.jumpsLeft -= 1;
      spawnBurst(
        CAT_X,
        s.catY + CAT_R - 4,
        s.jumpsLeft === 0 ? '#fde047' : '#ffffff',
        s.jumpsLeft === 0 ? 12 : 6
      );
      playBattleSfx('correct');
    }
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (phase === 'ready' || phase === 'retry') {
          resetAndStart();
        } else if (phase === 'playing') {
          triggerJump();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [phase, resetAndStart, triggerJump]);

  useEffect(() => {
    let rafId = 0;

    const drawCat = (ctx: CanvasRenderingContext2D) => {
      const s = stateRef.current;
      const x = CAT_X;
      const y = s.catY;
      const onGround = y >= GROUND_Y - CAT_R - 1;
      const bob = onGround ? Math.sin(s.runTick * 0.32) * 3 : 0;

      if (s.invulnFrames > 0 && Math.floor(s.invulnFrames / 4) % 2 === 0) {
        ctx.globalAlpha = 0.55;
      }

      ctx.save();
      ctx.translate(x, y + bob);

      // Optional Fairy Wings behind cat
      if (equipped.back === 'crystal_wings') {
        const flap = Math.sin(s.runTick * 0.45) * 0.25;
        ctx.save();
        ctx.translate(-8, -8);
        ctx.rotate(-0.4 + flap);
        ctx.fillStyle = 'rgba(249, 168, 212, 0.78)';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(-10, -10, 18, 9, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Optional Lavender Cloak
      if (equipped.back === 'lavender_cape') {
        ctx.fillStyle = '#8b6cc1';
        ctx.beginPath();
        ctx.moveTo(-4, -6);
        ctx.quadraticCurveTo(-34, -2 + Math.sin(s.runTick * 0.25) * 4, -36, 14);
        ctx.lineTo(-4, 10);
        ctx.closePath();
        ctx.fill();
      }

      // Animated Fluffy Tail
      ctx.strokeStyle = cat.fur;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-22, 6);
      ctx.quadraticCurveTo(
        -42,
        -6 + Math.sin(s.runTick * 0.22) * 7,
        -38,
        -22 + Math.cos(s.runTick * 0.2) * 5
      );
      ctx.stroke();

      // Animated Running Paws
      const stride = onGround ? Math.sin(s.runTick * 0.36) * 8 : 5;
      ctx.fillStyle = cat.muzzle;
      ctx.beginPath();
      ctx.ellipse(-12 + stride, 21, 7, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(12 - stride, 21, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Body
      ctx.fillStyle = cat.fur;
      ctx.strokeStyle = cat.dark;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(-2, 8, 24, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Chest tuft
      ctx.fillStyle = cat.muzzle;
      ctx.beginPath();
      ctx.ellipse(13, 10, 9, 10, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Neck Accessory
      if (equipped.neck === 'bell_collar') {
        ctx.strokeStyle = '#d94b75';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(18, 6);
        ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(16, 8, 4.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (equipped.neck === 'moonstone_pendant') {
        ctx.fillStyle = '#7dd3fc';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(16, 2);
        ctx.lineTo(20, 8);
        ctx.lineTo(16, 14);
        ctx.lineTo(12, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Head
      ctx.fillStyle = cat.fur;
      ctx.strokeStyle = cat.dark;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(16, -9, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Ears
      ctx.fillStyle = cat.fur;
      ctx.beginPath();
      ctx.moveTo(4, -20);
      ctx.lineTo(6, -34);
      ctx.lineTo(15, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(18, -24);
      ctx.lineTo(27, -34);
      ctx.lineTo(29, -19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cute Muzzle & Bright Eye
      ctx.fillStyle = cat.muzzle;
      ctx.beginPath();
      ctx.ellipse(24, -5, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = cat.eye;
      ctx.beginPath();
      ctx.arc(21, -12, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f1926';
      ctx.beginPath();
      ctx.arc(22, -12, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(20.6, -13.4, 1.3, 0, Math.PI * 2);
      ctx.fill();

      // Nose
      ctx.fillStyle = '#d96b78';
      ctx.beginPath();
      ctx.arc(29, -7, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Head Accessories
      if (equipped.head === 'daisy_crown') {
        [10, 17, 24].forEach((fx, i) => {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(fx, -24 - (i === 1 ? 2 : 0), 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(fx, -24 - (i === 1 ? 2 : 0), 2, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (equipped.head === 'blossom_halo') {
        [10, 17, 24].forEach((fx, i) => {
          ctx.fillStyle = '#f9a8d4';
          ctx.beginPath();
          ctx.arc(fx, -25 - (i === 1 ? 2 : 0), 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(fx, -25 - (i === 1 ? 2 : 0), 1.8, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (equipped.head === 'starlight_tiara') {
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(9, -23);
        ctx.lineTo(13, -32);
        ctx.lineTo(17, -27);
        ctx.lineTo(20, -35);
        ctx.lineTo(24, -23);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
      ctx.globalAlpha = 1;
    };

    const drawCollectible = (ctx: CanvasRenderingContext2D, c: Collectible, tick: number) => {
      const y = c.y + Math.sin(tick * 0.08 + c.bobOffset) * 6;
      ctx.save();
      ctx.translate(c.x, y);

      // Soft aura
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, c.r + 10);
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
      grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, c.r + 10, 0, Math.PI * 2);
      ctx.fill();

      if (c.kind === 'bloom') {
        const petalColor =
          realm.id === 'blossom_stream'
            ? '#f9a8d4'
            : realm.id === 'moonpool_meadow'
              ? '#c4b5fd'
              : '#fde047';
        for (let i = 0; i < 5; i++) {
          ctx.save();
          ctx.rotate((Math.PI * 2 * i) / 5 + tick * 0.02);
          ctx.fillStyle = petalColor;
          ctx.beginPath();
          ctx.ellipse(0, -8, 5, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 4-point StarClan sparkle
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const rad = i % 2 === 0 ? 14 : 6;
          const a = (Math.PI * i) / 4;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawObstacle = (ctx: CanvasRenderingContext2D, o: Obstacle) => {
      ctx.save();
      ctx.translate(o.x, GROUND_Y);
      // Cozy bramble bush obstacle
      ctx.fillStyle = '#3b2c35';
      ctx.beginPath();
      ctx.arc(o.w * 0.28, -o.h * 0.42, o.h * 0.48, 0, Math.PI * 2);
      ctx.arc(o.w * 0.72, -o.h * 0.42, o.h * 0.44, 0, Math.PI * 2);
      ctx.arc(o.w * 0.5, -o.h * 0.65, o.h * 0.52, 0, Math.PI * 2);
      ctx.fill();

      // Little lavender/berry thorns
      ctx.strokeStyle = '#7c5f72';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(6, -12);
      ctx.quadraticCurveTo(o.w * 0.5, -o.h - 4, o.w - 6, -12);
      ctx.stroke();

      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.arc(o.w * 0.35, -o.h * 0.52, 3, 0, Math.PI * 2);
      ctx.arc(o.w * 0.64, -o.h * 0.45, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const renderFrame = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const s = stateRef.current;
      const speed = 4.6 * level.speedScale;

      // Update physics if playing
      if (s.running) {
        s.runTick += 1;
        s.scrollX = (s.scrollX + speed * 0.5) % CANVAS_W;
        if (s.invulnFrames > 0) s.invulnFrames -= 1;

        s.vy += GRAVITY;
        s.catY += s.vy;
        if (s.catY >= GROUND_Y - CAT_R) {
          s.catY = GROUND_Y - CAT_R;
          s.vy = 0;
          s.jumpsLeft = 2;
        }

        // Spawn collectibles regularly
        s.spawnTimer -= 1;
        if (s.spawnTimer <= 0) {
          const arcHeights = [GROUND_Y - 56, GROUND_Y - 118, GROUND_Y - 160];
          const chosenY = arcHeights[Math.floor(Math.random() * arcHeights.length)];
          s.collectibles.push({
            x: CANVAS_W + 40,
            y: chosenY,
            r: 17,
            collected: false,
            bobOffset: Math.random() * 6,
            kind: Math.random() > 0.42 ? 'bloom' : 'star',
          });
          s.spawnTimer = 46 + Math.floor(Math.random() * 24);
        }

        // Spawn gentle bramble obstacles (fair spacing for ages 7-9)
        s.obstacleTimer -= 1;
        if (s.obstacleTimer <= 0) {
          s.obstacles.push({
            x: CANVAS_W + 60,
            w: 44,
            h: 34,
            hit: false,
          });
          s.obstacleTimer = Math.max(82, Math.floor(125 / level.speedScale) + Math.floor(Math.random() * 45));
        }

        // Move & check collectibles
        for (const c of s.collectibles) {
          c.x -= speed;
          if (!c.collected) {
            const dx = c.x - (CAT_X + 8);
            const dy = c.y - s.catY;
            if (dx * dx + dy * dy < (c.r + CAT_R + 6) * (c.r + CAT_R + 6)) {
              c.collected = true;
              s.collected += 1;
              setCollected(s.collected);
              spawnBurst(c.x, c.y, '#fde047', 12);
              playBattleSfx('correct');

              if (s.collected >= level.targetCount) {
                s.running = false;
                playBattleSfx('victory');
                setPhase('won');
                const stars = s.hearts >= 4 ? 3 : s.hearts >= 2 ? 2 : 1;
                setTimeout(() => onGoalReached(stars), 850);
              }
            }
          }
        }
        s.collectibles = s.collectibles.filter((c) => !c.collected && c.x > -40);

        // Move & check obstacles
        for (const o of s.obstacles) {
          o.x -= speed;
          if (!o.hit && s.invulnFrames === 0) {
            const catRight = CAT_X + 18;
            const catLeft = CAT_X - 18;
            const catBottom = s.catY + CAT_R - 4;
            if (
              catRight > o.x + 8 &&
              catLeft < o.x + o.w - 8 &&
              catBottom > GROUND_Y - o.h + 10
            ) {
              o.hit = true;
              s.hearts = Math.max(0, s.hearts - 1);
              s.invulnFrames = 65;
              s.vy = -7.5;
              setHearts(s.hearts);
              spawnBurst(CAT_X, s.catY, '#f43f5e', 10);
              playBattleSfx('hurt');
              if (s.hearts <= 0) {
                s.running = false;
                setPhase('retry');
              }
            }
          }
        }
        s.obstacles = s.obstacles.filter((o) => o.x > -80);

        // Particles
        for (const p of s.particles) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.08;
          p.life -= 1;
        }
        s.particles = s.particles.filter((p) => p.life > 0);
      }

      // Draw Sky & Painted Storybook Realm Backdrop
      const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      skyGrad.addColorStop(0, realm.skyTop);
      skyGrad.addColorStop(1, realm.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      if (bgImgRef.current && bgImgRef.current.complete && bgImgRef.current.naturalWidth > 0) {
        ctx.save();
        ctx.globalAlpha = 0.72;
        const offset = Math.floor(s.scrollX);
        ctx.drawImage(bgImgRef.current, -offset, 0, CANVAS_W, CANVAS_H);
        ctx.drawImage(bgImgRef.current, CANVAS_W - offset, 0, CANVAS_W, CANVAS_H);
        ctx.restore();
      }

      // Soft bottom atmospheric readability scrim above ground
      const groundGlow = ctx.createLinearGradient(0, GROUND_Y - 35, 0, GROUND_Y);
      groundGlow.addColorStop(0, 'rgba(255,255,255,0)');
      groundGlow.addColorStop(1, 'rgba(255,255,255,0.22)');
      ctx.fillStyle = groundGlow;
      ctx.fillRect(0, GROUND_Y - 35, CANVAS_W, 35);

      // Mossy Forest Path Ground
      ctx.fillStyle = realm.groundColor;
      ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
      ctx.fillStyle = '#f3e5c8';
      ctx.fillRect(0, GROUND_Y, CANVAS_W, 7);

      // Scrolling stepping stones & wildflowers
      for (let i = 0; i < 10; i++) {
        const gx = ((i * 110 - s.scrollX * 1.6) % (CANVAS_W + 110) + (CANVAS_W + 110)) % (CANVAS_W + 110) - 40;
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.ellipse(gx, GROUND_Y + 26, 22, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw entities
      for (const o of s.obstacles) drawObstacle(ctx, o);
      for (const c of s.collectibles) drawCollectible(ctx, c, s.runTick);
      drawCat(ctx);

      // Draw particles
      for (const p of s.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [cat, equipped, level.speedScale, level.targetCount, onGoalReached, realm]);

  return (
    <div className="flex w-full flex-1 flex-col">
      {/* Unobtrusive Top Game HUD */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e6dccf] bg-white px-5 py-3">
        <div className="min-w-0">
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
              {collected}/{level.targetCount}
            </span>
          </div>

          <div className="flex items-center gap-1" aria-label={`Hearts: ${hearts} of 4`}>
            {[0, 1, 2, 3].map((i) => (
              <Heart
                key={i}
                className={`h-5 w-5 transition-transform duration-150 ${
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
            className="whitespace-nowrap shrink-0 rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-4 py-2 text-sm font-semibold text-[#5d5368] transition-colors hover:bg-[#f3ece2] hover:text-[#292130]"
          >
            {lang === 'bi' ? 'Map · 返回地图' : 'Back to Map'}
          </button>
        </div>
      </div>

      {/* Main 2D Canvas Stage — expands edge-to-edge across iPad */}
      <div className="relative flex min-h-[340px] flex-1 overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#292130] shadow-sm">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={() => {
            if (phase === 'playing') triggerJump();
          }}
          className="block h-full w-full cursor-pointer touch-none select-none"
        />

        {/* Ready Overlay */}
        {phase === 'ready' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#292130]/55 p-6 backdrop-blur-[2px]">
            <div className="anim-pop-in w-full max-w-md rounded-3xl border border-[#e6dccf] bg-[#faf6f0] p-7 text-center shadow-lg">
              <div className="text-xs font-semibold text-[#d94b75]">
                {lang === 'bi' ? 'Forest Leap · 森林跳跃' : 'Forest Leap'}
              </div>
              <h3 className="font-display mt-1 text-2xl font-bold text-[#292130]">
                {lang === 'bi' ? level.zhGoalText : level.goalText}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#5d5368]">
                {lang === 'bi'
                  ? `Tap anywhere or press Space to jump (tap twice to double-jump!). Reach ${level.targetCount} blossoms to summon the StarClan Word Gate! 点击屏幕或按空格跳跃（可二段跳）！`
                  : `Tap the screen or press Space to jump—and tap twice in midair for a Starlight Double-Jump! Collect ${level.targetCount} blooms to reach the Word Gate.`}
              </p>
              <button
                type="button"
                onClick={resetAndStart}
                className="mt-5 inline-flex items-center justify-center whitespace-nowrap rounded-xl bg-[#d94b75] px-7 py-3 text-base font-bold text-white transition-colors hover:bg-[#be3b62]"
              >
                {lang === 'bi' ? 'Start Running · 开始奔跑' : 'Start Running'}
              </button>
            </div>
          </div>
        )}

        {/* Retry Overlay */}
        {phase === 'retry' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#292130]/60 p-6 backdrop-blur-[2px]">
            <div className="anim-pop-in w-full max-w-md rounded-3xl border border-[#e6dccf] bg-[#faf6f0] p-7 text-center shadow-lg">
              <h3 className="font-display text-2xl font-bold text-[#292130]">
                {lang === 'bi' ? 'Prickly Brambles! · 碰到荆棘啦！' : 'Prickly Brambles!'}
              </h3>
              <p className="mt-2 text-sm text-[#5d5368]">
                {lang === 'bi'
                  ? `${cat.name} dusted off her paws and is ready to try again! 小猫拍拍爪子，再来一次吧！`
                  : `${cat.name} brushed off her paws and is ready to leap again!`}
              </p>
              <button
                type="button"
                onClick={resetAndStart}
                className="mt-5 inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#d94b75] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#be3b62]"
              >
                <RotateCcw className="h-4 w-4" />
                {lang === 'bi' ? 'Play Again · 再玩一次' : 'Play Again'}
              </button>
            </div>
          </div>
        )}

        {/* Goal Reached Overlay */}
        {phase === 'won' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#292130]/50 p-6 backdrop-blur-[2px]">
            <div className="anim-pop-in w-full max-w-md rounded-3xl border border-[#e6dccf] bg-white p-7 text-center shadow-lg">
              <div className="text-xs font-semibold text-[#2c8a67]">
                {lang === 'bi' ? 'Trail Complete · 赛道完成！' : 'Trail Complete!'}
              </div>
              <h3 className="font-display mt-1 text-2xl font-bold text-[#292130]">
                {lang === 'bi'
                  ? 'StarClan Word Gate Appears! · 星族单词大门出现啦！'
                  : 'StarClan Word Gate Appears!'}
              </h3>
              <p className="mt-2 text-sm text-[#5d5368]">
                {lang === 'bi'
                  ? 'Memorize 3 words and solve the gate quiz to unlock the next level!'
                  : 'Opening the Moonstone Word Gate so you can unlock the next level…'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Touch Control Bar */}
      <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-[#e6dccf] bg-white px-5 py-3.5">
        <div className="text-sm text-[#5d5368]">
          {lang === 'bi'
            ? 'Controls: Tap screen, click Jump, or press Space · 支持二段跳'
            : 'Tip: Tap twice in midair for a Starlight Double-Jump'}
        </div>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            if (phase === 'playing') triggerJump();
          }}
          disabled={phase !== 'playing'}
          className="whitespace-nowrap shrink-0 rounded-xl bg-[#d94b75] px-8 py-3 text-base font-bold text-white transition-transform active:scale-95 disabled:opacity-45"
        >
          {lang === 'bi' ? 'Jump! · 跳跃' : 'Jump!'}
        </button>
      </div>
    </div>
  );
}
