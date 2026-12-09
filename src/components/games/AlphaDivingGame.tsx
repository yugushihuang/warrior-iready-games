import { ArrowLeft, Award, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdventureLevel, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface AlphaDivingGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  ownerName?: string;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

interface OfficialDive {
  code: string;
  name: string;
  targetSpins: number; // full 360-deg turns to hit cleanly (1.0, 1.5, 2.0)
  direction: 1 | -1; // 1 = forward, -1 = backward
  dd: number;
  pose: 'tuck' | 'pike';
}

const MEET_DIVES: OfficialDive[] = [
  {
    code: '201C',
    name: 'Back Dive Tuck',
    targetSpins: 1.0,
    direction: -1,
    dd: 1.5,
    pose: 'tuck',
  },
  {
    code: '103C',
    name: 'Forward 1½ Somersaults Tuck',
    targetSpins: 1.5,
    direction: 1,
    dd: 1.6,
    pose: 'tuck',
  },
  {
    code: '104C',
    name: 'Forward Double Somersault Tuck',
    targetSpins: 2.0,
    direction: 1,
    dd: 2.2,
    pose: 'tuck',
  },
];

interface SplashDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  gold?: boolean;
}

interface DiveResult {
  code: string;
  name: string;
  judges: [number, number, number];
  avg: number;
  entryLabel: string;
}

type DivePhase = 'hurdle' | 'airborne' | 'judging' | 'meet_done';

const CANVAS_W = 840;
const CANVAS_H = 460;
const WATER_Y = 344;
const BOARD_Y = 205;
const BOARD_TIP_X = 248;

export function AlphaDivingGame({
  level,
  realm,
  ownerName = 'Jessica',
  onGoalReached,
  onExit,
}: AlphaDivingGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  const [diveIdx, setDiveIdx] = useState(0);
  const [phase, setPhase] = useState<DivePhase>('hurdle');
  const [results, setResults] = useState<DiveResult[]>([]);
  const [isHoldingSpin, setIsHoldingSpin] = useState(false);
  const [lastDiveCard, setLastDiveCard] = useState<DiveResult | null>(null);
  const [liveSpins, setLiveSpins] = useState(0);

  const diffScale = Math.max(0.78, Math.min(1.18, level.speedScale));

  const simRef = useRef({
    diveIdx: 0,
    phase: 'hurdle' as DivePhase,
    hurdlePos: 0.2,
    hurdleDir: 1,
    boardFlex: 0,
    diverX: BOARD_TIP_X - 8,
    diverY: BOARD_Y - 34,
    vx: 0,
    vy: 0,
    angle: 0, // radians spun
    totalSpins: 0,
    holdingSpin: false,
    hurdleQuality: 1,
    splashDrops: [] as SplashDrop[],
    waterTime: 0,
    bannerText: '',
    bannerTimer: 0,
    judgeDelay: 0,
  });

  const setupDive = useCallback((idx: number) => {
    const s = simRef.current;
    s.diveIdx = idx;
    s.phase = 'hurdle';
    s.hurdlePos = 0.15;
    s.hurdleDir = 1;
    s.boardFlex = 0;
    s.diverX = BOARD_TIP_X - 8;
    s.diverY = BOARD_Y - 34;
    s.vx = 0;
    s.vy = 0;
    s.angle = 0;
    s.totalSpins = 0;
    s.holdingSpin = false;
    s.hurdleQuality = 1;
    s.bannerText = '';
    s.bannerTimer = 0;
    setDiveIdx(idx);
    setPhase('hurdle');
    setIsHoldingSpin(false);
    setLastDiveCard(null);
    setLiveSpins(0);
  }, []);

  const resetMeet = useCallback(() => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    finishedRef.current = false;
    setResults([]);
    setupDive(0);
  }, [setupDive]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (finishTimerRef.current !== null) window.clearTimeout(finishTimerRef.current);
    };
  }, []);

  const launchFromBoard = useCallback(() => {
    const s = simRef.current;
    if (s.phase !== 'hurdle') return;
    const distFromCenter = Math.abs(s.hurdlePos - 0.5);
    const quality = Math.max(0.45, 1 - distFromCenter * 1.65);
    s.hurdleQuality = quality;
    s.boardFlex = 1;
    s.phase = 'airborne';
    s.vx = 108 + quality * 28;
    s.vy = -(325 + quality * 82);
    s.angle = 0;
    s.totalSpins = 0;
    s.bannerText =
      quality > 0.85
        ? 'GOLDEN HURDLE! HOLD TO SPIN!'
        : quality > 0.65
          ? 'NICE LIFT! HOLD TO TUCK!'
          : 'LAUNCHED! SPIN QUICKLY!';
    s.bannerTimer = 1.1;
    setPhase('airborne');
    playBattleSfx('jump');
  }, []);

  const startSpinHold = useCallback(() => {
    const s = simRef.current;
    if (s.phase === 'hurdle') {
      launchFromBoard();
      return;
    }
    if (s.phase === 'airborne') {
      s.holdingSpin = true;
      setIsHoldingSpin(true);
    }
  }, [launchFromBoard]);

  const endSpinHold = useCallback(() => {
    simRef.current.holdingSpin = false;
    setIsHoldingSpin(false);
  }, []);

  const advanceToNextDive = useCallback(() => {
    const nextIdx = simRef.current.diveIdx + 1;
    if (nextIdx < MEET_DIVES.length) {
      setupDive(nextIdx);
    }
  }, [setupDive]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (e.repeat) return;
        const s = simRef.current;
        if (s.phase === 'hurdle') {
          launchFromBoard();
        } else if (s.phase === 'airborne') {
          startSpinHold();
        } else if (s.phase === 'judging' && s.diveIdx < MEET_DIVES.length - 1) {
          advanceToNextDive();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowUp') {
        endSpinHold();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [advanceToNextDive, endSpinHold, launchFromBoard, startSpinHold]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastTs = performance.now();

    const spawnSplash = (x: number, intensity: number, rip: boolean) => {
      const s = simRef.current;
      const count = rip ? 14 : Math.round(24 + intensity * 26);
      for (let i = 0; i < count; i++) {
        const spread = rip ? 50 : 120 + intensity * 90;
        const vy = -(rip ? 75 + Math.random() * 80 : 140 + Math.random() * (160 + intensity * 120));
        s.splashDrops.push({
          x: x + (Math.random() - 0.5) * (rip ? 14 : 34),
          y: WATER_Y,
          vx: (Math.random() - 0.5) * spread,
          vy,
          r: rip ? 3 + Math.random() * 3 : 4 + Math.random() * 6,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.45,
          gold: rip && i % 2 === 0,
        });
      }
    };

    const drawDiver = (
      x: number,
      y: number,
      angle: number,
      tucked: boolean,
      facingBack: boolean
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      if (facingBack) ctx.scale(-1, 1);

      if (tucked) {
        // Tight C-Tuck ball!
        ctx.fillStyle = '#0f766e';
        ctx.beginPath();
        ctx.arc(0, 2, 16, 0, Math.PI * 2);
        ctx.fill();
        // Legs tucked up
        ctx.strokeStyle = '#f6d5b8';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(5, 4, 12, -0.6, 1.8);
        ctx.stroke();
        // Head + Alpha Diving pink ribbon/ponytail
        ctx.fillStyle = '#f6d5b8';
        ctx.beginPath();
        ctx.arc(-4, -13, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#291f1e';
        ctx.beginPath();
        ctx.arc(-6, -15, 8.5, Math.PI * 0.85, Math.PI * 2.1);
        ctx.fill();
        ctx.fillStyle = '#ec4899';
        ctx.beginPath();
        ctx.arc(-13, -15, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Crisp extended streamline layout!
        // Arms reaching straight up
        ctx.strokeStyle = '#f6d5b8';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-4, -10);
        ctx.lineTo(-3, -34);
        ctx.moveTo(4, -10);
        ctx.lineTo(3, -34);
        ctx.stroke();

        // Legs straight down
        ctx.beginPath();
        ctx.moveTo(-4, 12);
        ctx.lineTo(-3, 36);
        ctx.moveTo(4, 12);
        ctx.lineTo(3, 36);
        ctx.stroke();

        // Alpha Diving teal & gold team suit
        ctx.fillStyle = '#0f766e';
        ctx.beginPath();
        ctx.roundRect(-8, -12, 16, 26, 6);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-8, -2, 16, 4);

        // Head
        ctx.fillStyle = '#f6d5b8';
        ctx.beginPath();
        ctx.arc(0, -20, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#291f1e';
        ctx.beginPath();
        ctx.arc(0, -22, 8.5, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ec4899';
        ctx.beginPath();
        ctx.arc(-8, -21, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const s = simRef.current;
      s.waterTime += dt;
      if (s.bannerTimer > 0) s.bannerTimer = Math.max(0, s.bannerTimer - dt);
      if (s.boardFlex > 0) s.boardFlex = Math.max(0, s.boardFlex - dt * 3.8);

      const currentDive = MEET_DIVES[s.diveIdx];

      if (s.phase === 'hurdle') {
        const meterSpeed = 1.15 * diffScale;
        s.hurdlePos += s.hurdleDir * meterSpeed * dt;
        if (s.hurdlePos >= 1) {
          s.hurdlePos = 1;
          s.hurdleDir = -1;
        } else if (s.hurdlePos <= 0) {
          s.hurdlePos = 0;
          s.hurdleDir = 1;
        }
        s.diverX = BOARD_TIP_X - 8;
        s.diverY = BOARD_Y - 36 - Math.abs(Math.sin(s.waterTime * 5)) * 7;
      } else if (s.phase === 'airborne') {
        const gravity = 395;
        s.vy += gravity * dt;
        s.diverX += s.vx * dt;
        s.diverY += s.vy * dt;

        const spinSpeed = s.holdingSpin ? Math.PI * 3.35 : Math.PI * 0.55;
        const deltaAngle = spinSpeed * dt * currentDive.direction;
        s.angle += deltaAngle;
        s.totalSpins = Math.abs(s.angle) / (Math.PI * 2);
        setLiveSpins(Number(s.totalSpins.toFixed(2)));

        // Water entry check!
        if (s.diverY >= WATER_Y - 8) {
          const wasTuckedAtEntry = s.holdingSpin;
          s.holdingSpin = false;
          setIsHoldingSpin(false);
          s.phase = 'judging';
          setPhase('judging');

          // Score calculation based on hurdle quality, spin closeness, and straight release!
          const spinErr = Math.abs(s.totalSpins - currentDive.targetSpins);
          const openBonus = !wasTuckedAtEntry ? 0.6 : 0;
          const rawScore = Math.max(
            5.0,
            Math.min(
              10.0,
              9.6 - spinErr * 3.4 - (1 - s.hurdleQuality) * 1.4 + openBonus
            )
          );
          const roundHalf = (v: number) => Math.max(5, Math.min(10, Math.round(v * 2) / 2));
          const j1 = roundHalf(rawScore + (Math.random() - 0.5) * 0.6);
          const j2 = roundHalf(rawScore);
          const j3 = roundHalf(rawScore + (Math.random() - 0.5) * 0.6);
          const avg = Number(((j1 + j2 + j3) / 3).toFixed(1));
          const isRip = avg >= 8.8;
          const entryLabel =
            avg >= 9.2
              ? 'SPLASHLESS RIP! 10/10 FORM!'
              : avg >= 8.2
                ? 'CLEAN ALPHA ENTRY!'
                : avg >= 7.0
                  ? 'GOOD DIVE!'
                  : 'BIG FUNNY SPLASH!';

          spawnSplash(s.diverX, 1 - Math.min(1, (avg - 5) / 5), isRip);
          playBattleSfx(isRip ? 'correct' : 'jump');

          const card: DiveResult = {
            code: currentDive.code,
            name: currentDive.name,
            judges: [j1, j2, j3],
            avg,
            entryLabel,
          };
          setLastDiveCard(card);
          setResults((prev) => {
            const next = [...prev, card];
            if (next.length >= MEET_DIVES.length && !finishedRef.current) {
              finishedRef.current = true;
              const total = next.reduce((acc, item) => acc + item.avg, 0);
              const stars = total >= 24.0 ? 3 : total >= 19.5 ? 2 : 1;
              s.phase = 'meet_done';
              setPhase('meet_done');
              playBattleSfx('victory');
              finishTimerRef.current = window.setTimeout(() => onGoalReached(stars), 1700);
            }
            return next;
          });
        }
      }

      // Update splash particles
      s.splashDrops = s.splashDrops.filter((d) => {
        d.life += dt;
        d.vy += 420 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        return d.life < d.maxLife;
      });

      // DRAW AQUATIC CENTER SCENE
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      // Bright sunlit natatorium sky/backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
      bgGrad.addColorStop(0, '#e0f2fe');
      bgGrad.addColorStop(0.65, '#f0f9ff');
      bgGrad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_W, WATER_Y);

      // Sunlit arena arches & Alpha Diving banner
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, CANVAS_W, 48);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, 44, CANVAS_W, 4);
      ctx.font = '800 17px Inter, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(
        `ALPHA DIVING TEAM · 1m DURAFLEX · DIVE ${s.diveIdx + 1}/3: ${currentDive.code} ${currentDive.name}`,
        22,
        30
      );

      // Background diving wall tiles
      ctx.fillStyle = 'rgba(14, 165, 233, 0.08)';
      for (let wx = 40; wx < CANVAS_W; wx += 95) {
        ctx.fillRect(wx, 58, 60, WATER_Y - 72);
      }

      // Concrete diving tower & 1m Duraflex springboard
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, BOARD_Y + 4, 128, WATER_Y - BOARD_Y);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(92, BOARD_Y - 4, 46, 22);
      // Fulcrum wheel
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(154, BOARD_Y + 12, 12, 0, Math.PI * 2);
      ctx.fill();

      // Flexible springboard plank
      const tipBend = Math.sin(s.boardFlex * Math.PI * 3) * 14 * s.boardFlex;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(60, BOARD_Y);
      ctx.quadraticCurveTo(160, BOARD_Y + tipBend * 0.4, BOARD_TIP_X, BOARD_Y + tipBend);
      ctx.stroke();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(64, BOARD_Y - 3);
      ctx.quadraticCurveTo(160, BOARD_Y - 3 + tipBend * 0.4, BOARD_TIP_X - 2, BOARD_Y - 3 + tipBend);
      ctx.stroke();

      // Hurdle power bar when in hurdle phase
      if (s.phase === 'hurdle') {
        const bx = 310;
        const by = 92;
        const bw = 260;
        const bh = 24;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(bx - 4, by - 4, bw + 8, bh + 8, 14);
        ctx.fill();

        const barGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
        barGrad.addColorStop(0, '#ef4444');
        barGrad.addColorStop(0.32, '#f59e0b');
        barGrad.addColorStop(0.5, '#22c55e');
        barGrad.addColorStop(0.68, '#f59e0b');
        barGrad.addColorStop(1, '#ef4444');
        ctx.fillStyle = barGrad;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 10);
        ctx.fill();

        // Sweet spot marker
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3;
        ctx.strokeRect(bx + bw * 0.41, by - 2, bw * 0.18, bh + 4);

        // Moving pointer
        const mx = bx + s.hurdlePos * bw;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(mx - 5, by - 8, 10, bh + 16, 4);
        ctx.fill();

        ctx.font = '800 13px Inter, sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.fillText('TAP JUMP IN THE GREEN CENTER!', bx + 20, by - 12);
      }

      // Mid-air Rotation Gauge
      if (s.phase === 'airborne') {
        const pct = Math.min(1.25, s.totalSpins / currentDive.targetSpins);
        const gx = 690;
        const gy = 135;
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.beginPath();
        ctx.arc(gx, gy, 54, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(gx, gy, 42, 0, Math.PI * 2);
        ctx.stroke();

        const nearTarget = Math.abs(s.totalSpins - currentDive.targetSpins) <= 0.22;
        ctx.strokeStyle = nearTarget ? '#4ade80' : '#38bdf8';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(gx, gy, 42, -Math.PI / 2, -Math.PI / 2 + Math.min(1, pct) * Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 16px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${s.totalSpins.toFixed(1)}/${currentDive.targetSpins}`, gx, gy + 4);
        ctx.font = '700 11px Inter, sans-serif';
        ctx.fillStyle = nearTarget ? '#fde047' : '#bae6fd';
        ctx.fillText(nearTarget ? 'RELEASE NOW!' : 'SPINS', gx, gy + 21);
        ctx.restore();
      }

      // Draw Diver (above water)
      if (s.phase === 'hurdle' || s.phase === 'airborne') {
        drawDiver(
          s.diverX,
          s.diverY,
          s.angle,
          s.phase === 'airborne' && s.holdingSpin,
          currentDive.direction === -1
        );
      }

      // Deep turquoise diving well
      const wellGrad = ctx.createLinearGradient(0, WATER_Y, 0, CANVAS_H);
      wellGrad.addColorStop(0, '#0ea5e9');
      wellGrad.addColorStop(0.4, '#0284c7');
      wellGrad.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = wellGrad;
      ctx.fillRect(0, WATER_Y, CANVAS_W, CANVAS_H - WATER_Y);

      // Animated water surface wave
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= CANVAS_W; x += 20) {
        const wy = WATER_Y + Math.sin(x * 0.03 + s.waterTime * 4) * 3.5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();

      // Splash particles
      s.splashDrops.forEach((d) => {
        const alpha = 1 - d.life / d.maxLife;
        ctx.fillStyle = d.gold
          ? `rgba(253, 224, 71, ${alpha})`
          : `rgba(224, 242, 254, ${alpha * 0.92})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Floating Banner
      if (s.bannerTimer > 0 && s.bannerText) {
        ctx.save();
        ctx.font = '800 18px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(s.bannerText, CANVAS_W / 2, 165);
        ctx.restore();
      }

      // Bottom pool depth label
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '700 12px Inter, sans-serif';
      ctx.fillText(`Diver: ${ownerName} · Alpha Diving Well (12 ft deep)`, 20, CANVAS_H - 14);

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [diffScale, onGoalReached, ownerName]);

  const currentDive = MEET_DIVES[diveIdx];
  const totalScore = results.reduce((sum, r) => sum + r.avg, 0);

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
            <div className="text-[11px] font-bold tracking-wide text-[#0284c7] uppercase">
              {realm.name} · Level {level.id}
            </div>
            <h2 className="font-display text-base font-bold text-[#292130]">{level.title}</h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="rounded-xl bg-[#e0f2fe] px-3 py-1.5 text-[#0369a1]">
            Dive {diveIdx + 1}/3 · {currentDive.code}
          </span>
          <span className="inline-flex items-center gap-1 rounded-xl bg-[#fef3c7] px-3 py-1.5 text-[#b45309]">
            <Award className="h-3.5 w-3.5" />
            Score: <span className="font-num">{totalScore.toFixed(1)}</span>
          </span>
          <button
            type="button"
            onClick={resetMeet}
            className="inline-flex items-center gap-1 rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-2.5 py-1.5 text-xs font-bold text-[#5d5368] hover:bg-[#efe7dc]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>
        </div>
      </div>

      {/* Diving Well Canvas */}
      <div className="relative overflow-hidden rounded-3xl border-2 border-[#0ea5e9]/35 bg-[#e0f2fe] shadow-lg">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={(e) => {
            e.preventDefault();
            startSpinHold();
          }}
          onPointerUp={endSpinHold}
          onPointerLeave={endSpinHold}
          onPointerCancel={endSpinHold}
          className="block h-auto w-full cursor-pointer select-none touch-none"
        />

        {/* Judge Score Card Overlay between Dives */}
        {lastDiveCard && phase === 'judging' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0f172a]/55 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-3xl border-2 border-[#38bdf8] bg-white p-5 text-center shadow-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#e0f2fe] px-3 py-1 text-xs font-extrabold text-[#0369a1]">
                <Sparkles className="h-3.5 w-3.5" />
                {lastDiveCard.code} · {lastDiveCard.name}
              </div>
              <h3 className="font-display mt-2.5 text-2xl font-bold text-[#292130]">
                {lastDiveCard.entryLabel}
              </h3>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {lastDiveCard.judges.map((score, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] py-2.5"
                  >
                    <div className="text-[10px] font-bold text-[#64748b] uppercase">
                      Judge {i + 1}
                    </div>
                    <div className="font-num mt-0.5 text-2xl font-extrabold text-[#0284c7]">
                      {score.toFixed(1)}
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={advanceToNextDive}
                className="mt-4 w-full rounded-2xl bg-[#0284c7] px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#0369a1]"
              >
                Next Dive: {MEET_DIVES[Math.min(MEET_DIVES.length - 1, diveIdx + 1)].code} →
              </button>
            </div>
          </div>
        )}

        {/* Final Championship Podium */}
        {phase === 'meet_done' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0f172a]/70 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-3xl border-2 border-[#fde047] bg-white p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fef3c7] text-[#d97706]">
                <Trophy className="h-8 w-8" />
              </div>
              <h3 className="font-display mt-3 text-2xl font-bold text-[#292130]">
                Alpha Diving Champion!
              </h3>
              <p className="mt-1 text-sm font-semibold text-[#5d5368]">
                3-Dive Championship Total:{' '}
                <span className="font-num font-extrabold text-[#0284c7]">
                  {totalScore.toFixed(1)} / 30.0
                </span>
              </p>
              <div className="mt-3 flex justify-center gap-2 text-xs font-bold">
                {results.map((r) => (
                  <span key={r.code} className="rounded-xl bg-[#f1f5f9] px-2.5 py-1 text-[#334155]">
                    {r.code}: {r.avg.toFixed(1)}
                  </span>
                ))}
              </div>
              <div className="mt-3 text-2xl">
                {'★'.repeat(totalScore >= 24 ? 3 : totalScore >= 19.5 ? 2 : 1)}
                <span className="text-[#d6cbbd]">
                  {'★'.repeat(3 - (totalScore >= 24 ? 3 : totalScore >= 19.5 ? 2 : 1))}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Big Single-Action Diving Control */}
      <div className="flex flex-col items-center gap-2 sm:flex-row">
        <button
          type="button"
          disabled={phase === 'judging' || phase === 'meet_done'}
          onPointerDown={(e) => {
            e.preventDefault();
            startSpinHold();
          }}
          onPointerUp={endSpinHold}
          onPointerLeave={endSpinHold}
          onPointerCancel={endSpinHold}
          className={`w-full rounded-2xl border-2 px-6 py-4 text-base font-extrabold shadow-sm transition-transform select-none active:scale-[0.98] disabled:opacity-45 ${
            phase === 'hurdle'
              ? 'border-[#16a34a] bg-[#22c55e] text-white'
              : isHoldingSpin
                ? 'border-[#d97706] bg-[#f59e0b] text-white ring-4 ring-[#fde047]/60'
                : 'border-[#0284c7] bg-[#0ea5e9] text-white'
          }`}
        >
          {phase === 'hurdle'
            ? `SPRINGBOARD JUMP! (${currentDive.code} · Target ${currentDive.targetSpins} Spins)`
            : phase === 'airborne'
              ? isHoldingSpin
                ? `TUCKING & SPINNING (${liveSpins.toFixed(1)} / ${currentDive.targetSpins}) — RELEASE TO OPEN!`
                : `HOLD TO TUCK & SPIN! (Target ${currentDive.targetSpins} Spins)`
              : 'Judges Scoring Dive...'}
        </button>
      </div>
    </div>
  );
}
