import { ArrowLeft, RotateCcw, Sparkles, Trophy, Waves } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdventureLevel, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface PDSTSwimRaceGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  ownerName?: string;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

interface Swimmer {
  id: string;
  name: string;
  lane: number; // 0..3
  distance: number; // 0..50m (0->25m right, 25->50m left)
  speed: number;
  capColor: string;
  suitColor: string;
  skinColor: string;
  isPlayer: boolean;
  armPhase: number;
  basePace: number;
  burstTimer: number;
  flipAnim: number; // 0..1
  finishedAt: number | null;
}

interface BubbleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  gold?: boolean;
}

interface FloatingBanner {
  text: string;
  x: number;
  y: number;
  life: number;
  color: string;
}

const CANVAS_W = 840;
const CANVAS_H = 440;
const POOL_LEFT = 54;
const POOL_RIGHT = 786;
const POOL_TOP = 64;
const POOL_BOTTOM = 396;
const POOL_WIDTH = POOL_RIGHT - POOL_LEFT;
const LANE_H = (POOL_BOTTOM - POOL_TOP) / 4;
const RACE_DIST = 50; // 25m out + 25m back

function playSplashTone(freq = 320, duration = 0.08, gainVal = 0.06) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.45, ctx.currentTime + duration);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 240);
  } catch {
    // Ignore audio context issues
  }
}

export function PDSTSwimRaceGame({
  level,
  realm,
  ownerName = 'Jessica',
  onGoalReached,
  onExit,
}: PDSTSwimRaceGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  const [phase, setPhase] = useState<'ready' | 'racing' | 'finished'>('ready');
  const [nextHand, setNextHand] = useState<'L' | 'R'>('L');
  const [combo, setCombo] = useState(0);
  const [flipReady, setFlipReady] = useState(false);
  const [place, setPlace] = useState(1);
  const [meters, setMeters] = useState(0);
  const [clockSec, setClockSec] = useState(0);
  const [finishResult, setFinishResult] = useState<{
    place: number;
    time: number;
    stars: number;
    flipBonus: boolean;
  } | null>(null);

  const diffScale = Math.max(0.72, Math.min(1.22, level.speedScale));

  const createSwimmers = useCallback((): Swimmer[] => {
    const aiBase = 2.55 * diffScale;
    return [
      {
        id: 'rival1',
        name: 'Riverpaw',
        lane: 0,
        distance: 0,
        speed: 0,
        capColor: '#38bdf8',
        suitColor: '#0284c7',
        skinColor: '#f5cfa0',
        isPlayer: false,
        armPhase: 0,
        basePace: aiBase * 0.94,
        burstTimer: 0,
        flipAnim: 0,
        finishedAt: null,
      },
      {
        id: 'player',
        name: ownerName,
        lane: 1,
        distance: 0,
        speed: 0,
        capColor: '#ec4899',
        suitColor: '#0f766e',
        skinColor: '#f6d5b8',
        isPlayer: true,
        armPhase: 0,
        basePace: 0,
        burstTimer: 0,
        flipAnim: 0,
        finishedAt: null,
      },
      {
        id: 'rival2',
        name: 'PDST Maya',
        lane: 2,
        distance: 0,
        speed: 0,
        capColor: '#f59e0b',
        suitColor: '#1d4ed8',
        skinColor: '#e8b98a',
        isPlayer: false,
        armPhase: 1.4,
        basePace: aiBase * 1.04,
        burstTimer: 0,
        flipAnim: 0,
        finishedAt: null,
      },
      {
        id: 'rival3',
        name: 'Silverfin',
        lane: 3,
        distance: 0,
        speed: 0,
        capColor: '#8b5cf6',
        suitColor: '#4f46e5',
        skinColor: '#f1c69c',
        isPlayer: false,
        armPhase: 2.7,
        basePace: aiBase * 0.89,
        burstTimer: 0,
        flipAnim: 0,
        finishedAt: null,
      },
    ];
  }, [diffScale, ownerName]);

  const stateRef = useRef({
    phase: 'ready' as 'ready' | 'racing' | 'finished',
    swimmers: createSwimmers(),
    bubbles: [] as BubbleParticle[],
    banners: [] as FloatingBanner[],
    lastHand: null as 'L' | 'R' | null,
    combo: 0,
    didFlipTurn: false,
    flipBonusEarned: false,
    elapsed: 0,
    waterTime: 0,
    hudTick: 0,
  });

  const resetRace = useCallback(() => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    finishedRef.current = false;
    stateRef.current = {
      phase: 'ready',
      swimmers: createSwimmers(),
      bubbles: [],
      banners: [],
      lastHand: null,
      combo: 0,
      didFlipTurn: false,
      flipBonusEarned: false,
      elapsed: 0,
      waterTime: 0,
      hudTick: 0,
    };
    setPhase('ready');
    setNextHand('L');
    setCombo(0);
    setFlipReady(false);
    setPlace(1);
    setMeters(0);
    setClockSec(0);
    setFinishResult(null);
  }, [createSwimmers]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (finishTimerRef.current !== null) window.clearTimeout(finishTimerRef.current);
    };
  }, []);

  const swimmerCanvasX = (dist: number) => {
    const clamped = Math.max(0, Math.min(RACE_DIST, dist));
    const ratio = clamped <= 25 ? clamped / 25 : (50 - clamped) / 25;
    return POOL_LEFT + 28 + ratio * (POOL_WIDTH - 56);
  };

  const spawnBubbles = (x: number, y: number, count: number, gold = false) => {
    const st = stateRef.current;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 85;
      st.bubbles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.55,
        r: 2.5 + Math.random() * 4.5,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        gold,
      });
    }
  };

  const triggerFlipTurn = useCallback(() => {
    const st = stateRef.current;
    if (st.phase !== 'racing' || st.didFlipTurn) return;
    const player = st.swimmers[1];
    if (player.distance >= 21.5 && player.distance <= 26.2) {
      st.didFlipTurn = true;
      st.flipBonusEarned = true;
      player.distance = Math.max(player.distance, 25.1);
      player.speed = 6.2;
      player.burstTimer = 1.6;
      player.flipAnim = 1;
      setFlipReady(false);
      playBattleSfx('jump');
      playSplashTone(520, 0.14, 0.08);
      const px = swimmerCanvasX(25);
      const py = POOL_TOP + LANE_H * 1.5;
      spawnBubbles(px - 10, py, 24, true);
      st.banners.push({
        text: 'PERFECT FLIP TURN! +TURBO',
        x: px - 140,
        y: py - 24,
        life: 1.4,
        color: '#fde047',
      });
    }
  }, []);

  const triggerStroke = useCallback(
    (hand: 'L' | 'R') => {
      const st = stateRef.current;
      if (st.phase === 'finished') return;

      if (st.phase === 'ready') {
        st.phase = 'racing';
        setPhase('racing');
        playBattleSfx('jump');
        const player = st.swimmers[1];
        player.speed = 3.8;
        player.burstTimer = 0.45;
        st.banners.push({
          text: 'DIVE START!',
          x: POOL_LEFT + 100,
          y: POOL_TOP + LANE_H * 1.2,
          life: 1.0,
          color: '#38bdf8',
        });
      }

      const player = st.swimmers[1];
      // If inside flip turn zone and user taps, auto-help or let dedicated button trigger too
      if (!st.didFlipTurn && player.distance >= 23.4 && player.distance <= 25.5) {
        triggerFlipTurn();
        return;
      }

      const alternating = st.lastHand !== hand;
      st.lastHand = hand;
      setNextHand(hand === 'L' ? 'R' : 'L');

      if (alternating) {
        st.combo = Math.min(20, st.combo + 1);
        const boost = 1.22 + Math.min(0.65, st.combo * 0.045);
        player.speed = Math.min(5.25, Math.max(player.speed + boost * 0.58, 2.75 + boost * 0.85));
        player.armPhase += 1.45;
        playSplashTone(280 + st.combo * 14, 0.07, 0.055);
      } else {
        st.combo = Math.max(0, st.combo - 2);
        player.speed = Math.min(3.5, player.speed + 0.42);
        player.armPhase += 0.8;
        playSplashTone(190, 0.06, 0.04);
      }
      setCombo(st.combo);

      const px = swimmerCanvasX(player.distance);
      const py = POOL_TOP + LANE_H * 1.5;
      spawnBubbles(px, py, alternating ? 6 : 3, st.combo >= 8);
    },
    [triggerFlipTurn]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        triggerStroke('L');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        triggerStroke('R');
      } else if (e.key === ' ' || e.key === 'ArrowUp') {
        e.preventDefault();
        const st = stateRef.current;
        if (st.phase === 'ready') {
          triggerStroke('L');
        } else {
          triggerFlipTurn();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerFlipTurn, triggerStroke]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastTs = performance.now();

    const drawSwimmer = (s: Swimmer, t: number) => {
      const x = swimmerCanvasX(s.distance);
      const y = POOL_TOP + (s.lane + 0.5) * LANE_H;
      const goingRight = s.distance < 25;
      const dir = goingRight ? 1 : -1;

      ctx.save();
      ctx.translate(x, y);

      // Wake trail
      const wakeLen = Math.min(58, 14 + s.speed * 10);
      const wakeGrad = ctx.createLinearGradient(0, 0, -dir * wakeLen, 0);
      wakeGrad.addColorStop(0, s.burstTimer > 0 ? 'rgba(254, 240, 138, 0.65)' : 'rgba(255, 255, 255, 0.52)');
      wakeGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = wakeGrad;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(-dir * wakeLen, -20);
      ctx.lineTo(-dir * wakeLen, 20);
      ctx.lineTo(0, 10);
      ctx.closePath();
      ctx.fill();

      // Flip animation spin
      if (s.flipAnim > 0) {
        ctx.rotate(s.flipAnim * Math.PI * 2 * dir);
      }

      ctx.scale(dir, 1);

      // Flutter kick legs
      const kick = Math.sin(t * (9 + s.speed * 2.5) + s.lane) * 5;
      ctx.strokeStyle = s.skinColor;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, -4);
      ctx.lineTo(-30, -5 + kick);
      ctx.moveTo(-14, 4);
      ctx.lineTo(-30, 5 - kick);
      ctx.stroke();

      // Torso (swimsuit)
      ctx.fillStyle = s.suitColor;
      ctx.beginPath();
      ctx.ellipse(-2, 0, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      // PDST racing stripe
      ctx.fillStyle = s.isPlayer ? '#fde047' : 'rgba(255,255,255,0.65)';
      ctx.fillRect(-10, -2.5, 16, 5);

      // Freestyle arms
      const armReach = Math.sin(s.armPhase);
      ctx.strokeStyle = s.skinColor;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(6, -8);
      ctx.lineTo(6 + armReach * 18, -14 + Math.cos(s.armPhase) * 4);
      ctx.moveTo(6, 8);
      ctx.lineTo(6 - armReach * 18, 14 - Math.cos(s.armPhase) * 4);
      ctx.stroke();

      // Head + swim cap + goggles
      ctx.fillStyle = s.capColor;
      ctx.beginPath();
      ctx.arc(16, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(18, -6.5, 4, 13);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(19, -5.5, 2.5, 4.5);
      ctx.fillRect(19, 1, 2.5, 4.5);

      ctx.restore();

      // Name tag on left edge of lane
      ctx.save();
      ctx.font = s.isPlayer ? '700 12px Inter, sans-serif' : '600 11px Inter, sans-serif';
      ctx.fillStyle = s.isPlayer ? '#fef08a' : 'rgba(255,255,255,0.85)';
      ctx.fillText(
        s.isPlayer ? `★ ${s.name} (PDST)` : s.name,
        POOL_LEFT + 10,
        POOL_TOP + s.lane * LANE_H + 18
      );
      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const st = stateRef.current;
      st.waterTime += dt;

      // Physics update
      if (st.phase === 'racing') {
        st.elapsed += dt;

        st.swimmers.forEach((s) => {
          if (s.finishedAt !== null) return;
          if (s.flipAnim > 0) {
            s.flipAnim = Math.max(0, s.flipAnim - dt * 2.6);
          }
          if (s.burstTimer > 0) {
            s.burstTimer = Math.max(0, s.burstTimer - dt);
          }

          if (s.isPlayer) {
            const drag = s.burstTimer > 0 ? 0.9 : 2.35;
            s.speed = Math.max(0.55, s.speed - drag * dt);
            s.distance += s.speed * dt;
            s.armPhase += s.speed * dt * 2.4;

            if (!st.didFlipTurn && s.distance >= 25) {
              // Auto gentle turn if player missed the golden sweet spot
              st.didFlipTurn = true;
              s.distance = 25.05;
              s.speed = 2.4;
              s.flipAnim = 0.8;
              setFlipReady(false);
            }
          } else {
            const wave = Math.sin(st.elapsed * 2.1 + s.lane * 1.9) * 0.28;
            const targetSpd = s.basePace + wave;
            s.speed += (targetSpd - s.speed) * Math.min(1, dt * 4);
            const prevDist = s.distance;
            s.distance += s.speed * dt;
            s.armPhase += s.speed * dt * 2.8;
            if (prevDist < 25 && s.distance >= 25) {
              s.flipAnim = 1;
              spawnBubbles(POOL_RIGHT - 18, POOL_TOP + (s.lane + 0.5) * LANE_H, 10, false);
            }
          }

          if (s.distance >= RACE_DIST) {
            s.distance = RACE_DIST;
            s.finishedAt = st.elapsed;
          }
        });

        const player = st.swimmers[1];
        const inZone = !st.didFlipTurn && player.distance >= 21.5 && player.distance <= 25.4;
        setFlipReady((prev) => (prev !== inZone ? inZone : prev));

        // Update HUD throttled
        st.hudTick += dt;
        if (st.hudTick >= 0.08) {
          st.hudTick = 0;
          const sorted = [...st.swimmers].sort((a, b) => {
            if (a.finishedAt !== null && b.finishedAt !== null) return a.finishedAt - b.finishedAt;
            if (a.finishedAt !== null) return -1;
            if (b.finishedAt !== null) return 1;
            return b.distance - a.distance;
          });
          const rank = sorted.findIndex((x) => x.isPlayer) + 1;
          setPlace(rank);
          setMeters(Math.min(50, Math.floor(player.distance)));
          setClockSec(st.elapsed);
        }

        // Check player finish
        if (player.finishedAt !== null && !finishedRef.current) {
          finishedRef.current = true;
          st.phase = 'finished';
          setPhase('finished');
          const aheadCount = st.swimmers.filter(
            (s) => !s.isPlayer && s.finishedAt !== null && s.finishedAt < player.finishedAt!
          ).length;
          const finalPlace = aheadCount + 1;
          const stars = finalPlace === 1 ? 3 : finalPlace === 2 ? 2 : 1;
          setPlace(finalPlace);
          setMeters(50);
          setClockSec(player.finishedAt);
          setFinishResult({
            place: finalPlace,
            time: player.finishedAt,
            stars,
            flipBonus: st.flipBonusEarned,
          });
          playBattleSfx('victory');
          spawnBubbles(POOL_LEFT + 32, POOL_TOP + LANE_H * 1.5, 30, true);
          finishTimerRef.current = window.setTimeout(() => onGoalReached(stars), 1400);
        }
      }

      // Update bubbles & banners
      st.bubbles = st.bubbles.filter((b) => {
        b.life += dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= 0.94;
        b.vy *= 0.94;
        return b.life < b.maxLife;
      });
      st.banners = st.banners.filter((bn) => {
        bn.life -= dt;
        bn.y -= 26 * dt;
        return bn.life > 0;
      });

      // DRAW POOL SCENE
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      // Pool deck
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Top deck banner: PDST SWIM TEAM
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, CANVAS_W, 54);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 50, CANVAS_W, 4);
      ctx.font = '800 18px Inter, sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText('PDST SWIM TEAM · 50m SHORT-COURSE SPRINT', 24, 33);

      // Starting blocks on left wall & touch pad on right wall
      ctx.fillStyle = '#334155';
      ctx.fillRect(10, POOL_TOP, POOL_LEFT - 10, POOL_BOTTOM - POOL_TOP);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(POOL_LEFT - 7, POOL_TOP, 7, POOL_BOTTOM - POOL_TOP); // Finish touch pad
      ctx.fillStyle = '#facc15';
      ctx.fillRect(POOL_RIGHT, POOL_TOP, 8, POOL_BOTTOM - POOL_TOP); // 25m turn pad

      // Pool water gradient
      const waterGrad = ctx.createLinearGradient(0, POOL_TOP, 0, POOL_BOTTOM);
      waterGrad.addColorStop(0, '#0284c7');
      waterGrad.addColorStop(0.5, '#0ea5e9');
      waterGrad.addColorStop(1, '#0369a1');
      ctx.fillStyle = waterGrad;
      ctx.fillRect(POOL_LEFT, POOL_TOP, POOL_WIDTH, POOL_BOTTOM - POOL_TOP);

      // Shimmering water caustics
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const rx = POOL_LEFT + ((i * 75 + st.waterTime * 28) % POOL_WIDTH);
        ctx.beginPath();
        ctx.moveTo(rx, POOL_TOP);
        ctx.bezierCurveTo(
          rx + 14,
          POOL_TOP + 110,
          rx - 14,
          POOL_TOP + 220,
          rx + 8,
          POOL_BOTTOM
        );
        ctx.stroke();
      }
      ctx.restore();

      // Black bottom T-lines in each lane
      for (let lane = 0; lane < 4; lane++) {
        const cy = POOL_TOP + (lane + 0.5) * LANE_H;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
        ctx.fillRect(POOL_LEFT + 38, cy - 3.5, POOL_WIDTH - 76, 7);
        ctx.fillRect(POOL_LEFT + 34, cy - 16, 7, 32);
        ctx.fillRect(POOL_RIGHT - 41, cy - 16, 7, 32);

        // Highlight player's lane gently
        if (lane === 1) {
          ctx.fillStyle = 'rgba(254, 240, 138, 0.09)';
          ctx.fillRect(POOL_LEFT, POOL_TOP + lane * LANE_H, POOL_WIDTH, LANE_H);
        }
      }

      // 25m Flip-Turn Sweet Spot Glow
      const player = st.swimmers[1];
      if (!st.didFlipTurn && player.distance >= 19.5 && player.distance <= 25.5) {
        const pulse = 0.55 + Math.sin(st.waterTime * 14) * 0.35;
        ctx.save();
        ctx.fillStyle = `rgba(250, 204, 21, ${pulse * 0.45})`;
        ctx.fillRect(POOL_RIGHT - 86, POOL_TOP + LANE_H, 86, LANE_H);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.strokeRect(POOL_RIGHT - 86, POOL_TOP + LANE_H + 2, 84, LANE_H - 4);
        ctx.font = '800 13px Inter, sans-serif';
        ctx.fillStyle = '#fef08a';
        ctx.fillText('FLIP TURN!', POOL_RIGHT - 80, POOL_TOP + LANE_H + 22);
        ctx.restore();
      }

      // Floating Lane Ropes (red/white/blue segments)
      for (let r = 1; r <= 3; r++) {
        const ry = POOL_TOP + r * LANE_H;
        const segW = 14;
        for (let sx = POOL_LEFT; sx < POOL_RIGHT; sx += segW) {
          const idx = Math.floor((sx - POOL_LEFT) / segW);
          const nearWall = sx < POOL_LEFT + 95 || sx > POOL_RIGHT - 95;
          ctx.fillStyle = nearWall ? '#ef4444' : idx % 2 === 0 ? '#ffffff' : '#38bdf8';
          ctx.fillRect(sx, ry - 3, segW - 2, 6);
        }
      }

      // Backstroke flags (5m markers)
      [POOL_LEFT + 110, POOL_RIGHT - 110].forEach((fx) => {
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(fx, POOL_TOP);
        ctx.lineTo(fx, POOL_BOTTOM);
        ctx.stroke();
        for (let fy = POOL_TOP + 6; fy < POOL_BOTTOM - 8; fy += 18) {
          ctx.fillStyle = fy % 36 === 6 ? '#f43f5e' : '#facc15';
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + 9, fy + 6);
          ctx.lineTo(fx, fy + 12);
          ctx.closePath();
          ctx.fill();
        }
      });

      // Swimmers
      st.swimmers.forEach((s) => drawSwimmer(s, st.waterTime));

      // Bubbles
      st.bubbles.forEach((b) => {
        const alpha = 1 - b.life / b.maxLife;
        ctx.fillStyle = b.gold
          ? `rgba(253, 224, 71, ${alpha * 0.9})`
          : `rgba(224, 242, 254, ${alpha * 0.85})`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Floating Banners
      st.banners.forEach((bn) => {
        ctx.save();
        ctx.font = '800 16px Inter, sans-serif';
        ctx.fillStyle = bn.color;
        ctx.shadowColor = 'rgba(15,23,42,0.8)';
        ctx.shadowBlur = 6;
        ctx.fillText(bn.text, bn.x, bn.y);
        ctx.restore();
      });

      // Bottom deck distance ruler
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 12px Inter, sans-serif';
      ctx.fillText('START / 50m FINISH PAD', POOL_LEFT, 422);
      ctx.fillText('25m FLIP-TURN WALL', POOL_RIGHT - 135, 422);

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [onGoalReached]);

  const placeLabel =
    place === 1 ? '1ST PLACE' : place === 2 ? '2ND PLACE' : place === 3 ? '3RD PLACE' : '4TH PLACE';

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">
      {/* Top Game HUD */}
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
          <span className="inline-flex items-center gap-1 rounded-xl bg-[#e0f2fe] px-3 py-1.5 text-[#0369a1]">
            <Waves className="h-3.5 w-3.5" />
            <span className="font-num">{meters}m / 50m</span>
          </span>
          <span className="rounded-xl bg-[#fef3c7] px-3 py-1.5 text-[#b45309]">
            <span className="font-num">{placeLabel}</span>
          </span>
          <span className="font-num rounded-xl bg-[#f1f5f9] px-3 py-1.5 text-[#334155]">
            {clockSec.toFixed(1)}s
          </span>
          {combo >= 3 && (
            <span className="inline-flex items-center gap-1 rounded-xl bg-[#fce7f3] px-2.5 py-1.5 text-[#be185d]">
              <Sparkles className="h-3.5 w-3.5" />
              {combo}x Stroke!
            </span>
          )}
          <button
            type="button"
            onClick={resetRace}
            className="inline-flex items-center gap-1 rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-2.5 py-1.5 text-xs font-bold text-[#5d5368] hover:bg-[#efe7dc]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>
        </div>
      </div>

      {/* Interactive Pool Canvas */}
      <div className="relative overflow-hidden rounded-3xl border-2 border-[#0284c7]/30 bg-[#0f172a] shadow-lg">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="block h-auto w-full select-none"
        />

        {phase === 'ready' && (
          <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center">
            <div className="rounded-2xl border border-[#fde047]/60 bg-[#0f172a]/85 px-5 py-2.5 text-center text-sm font-bold text-white backdrop-blur-xs">
              Alternate <span className="text-[#38bdf8]">LEFT</span> &amp;{' '}
              <span className="text-[#f472b6]">RIGHT</span> strokes (or ← / → keys) to sprint 50m!
            </div>
          </div>
        )}

        {finishResult && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0f172a]/70 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-3xl border-2 border-[#fde047] bg-white p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fef3c7] text-[#d97706]">
                <Trophy className="h-8 w-8" />
              </div>
              <h3 className="font-display mt-3 text-2xl font-bold text-[#292130]">
                {finishResult.place === 1
                  ? 'PDST Gold Medal Finish!'
                  : finishResult.place === 2
                    ? 'Awesome Silver Sprint!'
                    : 'Great 50m Swim!'}
              </h3>
              <p className="mt-1 text-sm font-semibold text-[#5d5368]">
                Finished <span className="font-bold text-[#0284c7]">#{finishResult.place}</span> in{' '}
                <span className="font-num font-bold text-[#292130]">
                  {finishResult.time.toFixed(2)}s
                </span>
                {finishResult.flipBonus ? ' · Perfect Flip Turn!' : ''}
              </p>
              <div className="mt-3 text-2xl">
                {'★'.repeat(finishResult.stars)}
                <span className="text-[#d6cbbd]">{'★'.repeat(3 - finishResult.stars)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Big Tactile Swim Controls */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            triggerStroke('L');
          }}
          className={`flex items-center justify-center gap-2 rounded-2xl border-2 px-5 py-4 text-base font-extrabold shadow-sm transition-transform active:scale-95 ${
            nextHand === 'L' && phase !== 'finished'
              ? 'border-[#0284c7] bg-[#0ea5e9] text-white ring-4 ring-[#38bdf8]/40'
              : 'border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#f8fafc]'
          }`}
        >
          ← LEFT STROKE
        </button>

        <button
          type="button"
          disabled={!flipReady}
          onPointerDown={(e) => {
            e.preventDefault();
            triggerFlipTurn();
          }}
          className={`flex items-center justify-center gap-2 rounded-2xl border-2 px-5 py-4 text-base font-extrabold shadow-sm transition-all active:scale-95 ${
            flipReady
              ? 'animate-pulse border-[#ca8a04] bg-[#facc15] text-[#1e293b] ring-4 ring-[#fde047]/60'
              : 'border-[#e2e8f0] bg-[#f8fafc] text-[#94a3b8]'
          }`}
        >
          {flipReady ? '⚡ TAP FLIP TURN!' : '25m Flip Turn Zone'}
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            triggerStroke('R');
          }}
          className={`flex items-center justify-center gap-2 rounded-2xl border-2 px-5 py-4 text-base font-extrabold shadow-sm transition-transform active:scale-95 ${
            nextHand === 'R' && phase !== 'finished'
              ? 'border-[#db2777] bg-[#ec4899] text-white ring-4 ring-[#f472b6]/40'
              : 'border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#f8fafc]'
          }`}
        >
          RIGHT STROKE →
        </button>
      </div>
    </div>
  );
}
