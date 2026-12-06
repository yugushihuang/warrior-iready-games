import {
  Clock,
  Coins,
  Flame,
  Heart,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Wind,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdventureLevel,
  AdventureProgress,
  LangMode,
  RealmInfo,
} from '../../data/adventureData';
import { CATS, CLANS } from '../../data/clansAndCats';
import { WarriorCat } from '../../types';
import { playBattleSfx } from '../../utils/audioAndIcon';
import { CatAvatar } from '../CatAvatar';
import { DressedCatPortrait } from '../DressedCatPortrait';

interface ForestLeapGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  cat: WarriorCat;
  equipped: AdventureProgress['equippedAccessories'];
  lang: LangMode;
  onGoalReached: (starsEarned: number) => void;
  onEarnBonusCoins?: (amount: number) => void;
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

interface RivalPatrol {
  id: number;
  x: number;
  w: number;
  h: number;
  rivalCat: WarriorCat;
  engaged: boolean;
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

type RivalStance = 'guard' | 'pounce' | 'swipe';
type PlayerMove = 'strike' | 'leap' | 'swipe';

interface DuelState {
  rival: WarriorCat;
  playerHp: number;
  rivalHp: number;
  rivalStance: RivalStance;
  log: string;
  lastOutcome: 'idle' | 'crit' | 'clash' | 'hit';
  turnLocked: boolean;
}

const CANVAS_W = 860;
const CANVAS_H = 420;
const GROUND_Y = 344;
const CAT_X = 148;
const CAT_R = 26;
const GRAVITY = 0.62;
const JUMP_VY = -12.6;
const ROUND_SECONDS = 60;

const RIVAL_IDS = [
  'tigerstar',
  'hawkfrost',
  'brokenstar',
  'breezepelt',
  'mapleshade',
  'crowfeather',
];

const STANCE_INFO: Record<
  RivalStance,
  {
    telegraph: string;
    counterMove: PlayerMove;
    counterTip: string;
  }
> = {
  guard: {
    telegraph: 'braces behind their paws to GUARD!',
    counterMove: 'strike',
    counterTip: 'Clan Strike breaks through Guard!',
  },
  pounce: {
    telegraph: 'crouches low for a wild POUNCE!',
    counterMove: 'leap',
    counterTip: 'Leap Counter jumps right over a Pounce!',
  },
  swipe: {
    telegraph: 'raises sharp claws for a SWIPE!',
    counterMove: 'swipe',
    counterTip: 'Swift Swipe ducks under & counters!',
  },
};

function randomStance(): RivalStance {
  const stances: RivalStance[] = ['guard', 'pounce', 'swipe'];
  return stances[Math.floor(Math.random() * stances.length)];
}

let nextRivalUid = 1;

export function ForestLeapGame({
  level,
  realm,
  cat,
  equipped,
  onGoalReached,
  onEarnBonusCoins,
  onExit,
}: ForestLeapGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);

  const rivalPool = useMemo(() => {
    const matched = RIVAL_IDS.map((id) => CATS.find((c) => c.id === id)).filter(
      (c): c is WarriorCat => c !== undefined && c.id !== cat.id
    );
    return matched.length > 0 ? matched : CATS.slice(0, 4);
  }, [cat.id]);

  const clanPowerName = useMemo(() => {
    const raw = CLANS[cat.clan]?.elementMove || 'Clan Strike';
    return raw.replace(/[^\w\s-]/g, '').replace(/\(\d+\s*DMG\)/i, '').trim() || 'Clan Strike';
  }, [cat.clan]);

  const [phase, setPhase] = useState<
    'ready' | 'playing' | 'duel' | 'prize' | 'won' | 'retry'
  >('ready');
  const [collected, setCollected] = useState(0);
  const [hearts, setHearts] = useState(4);
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [fightsWon, setFightsWon] = useState(0);
  const [bonusCoinsEarned, setBonusCoinsEarned] = useState(0);
  const [hasRivalNearby, setHasRivalNearby] = useState(false);
  const [shieldActive, setShieldActive] = useState(false);
  const [duel, setDuel] = useState<DuelState | null>(null);
  const [defeatedRival, setDefeatedRival] = useState<WarriorCat | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  const stateRef = useRef({
    catY: GROUND_Y - CAT_R,
    vy: 0,
    jumpsLeft: 2,
    invulnFrames: 0,
    shieldFrames: 0,
    runTick: 0,
    scrollX: 0,
    collected: 0,
    hearts: 4,
    spawnTimer: 0,
    rivalTimer: 95,
    collectibles: [] as Collectible[],
    rivals: [] as RivalPatrol[],
    particles: [] as Particle[],
    running: false,
  });

  const hasCompletedRef = useRef(false);
  const prevRivalNearbyRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  const finishRound = useCallback(
    (stars: number) => {
      if (hasCompletedRef.current) return;
      hasCompletedRef.current = true;
      clearTimers();
      stateRef.current.running = false;
      setDuel(null);
      setDefeatedRival(null);
      setPhase('won');
      playBattleSfx('victory');
      const t = window.setTimeout(() => onGoalReached(stars), 800);
      timersRef.current.push(t);
    },
    [clearTimers, onGoalReached]
  );

  useEffect(() => {
    return clearTimers;
  }, [clearTimers]);

  useEffect(() => {
    const img = new Image();
    img.src = realm.image;
    bgImgRef.current = img;
  }, [realm.image]);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(''), 2200);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 10) => {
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
  }, []);

  const pickRandomRival = useCallback((): WarriorCat => {
    return rivalPool[Math.floor(Math.random() * rivalPool.length)];
  }, [rivalPool]);

  const startDuelWithRival = useCallback(
    (rivalCat: WarriorCat) => {
      const s = stateRef.current;
      s.running = false;
      playBattleSfx('hurt');
      setDuel({
        rival: rivalCat,
        playerHp: 3,
        rivalHp: 3,
        rivalStance: randomStance(),
        log: `${rivalCat.name} blocks the trail! Pick your winning move!`,
        lastOutcome: 'idle',
        turnLocked: false,
      });
      setPhase('duel');
    },
    []
  );

  const resetAndStart = useCallback(() => {
    clearTimers();
    hasCompletedRef.current = false;
    prevRivalNearbyRef.current = false;
    stateRef.current = {
      catY: GROUND_Y - CAT_R,
      vy: 0,
      jumpsLeft: 2,
      invulnFrames: 0,
      shieldFrames: 0,
      runTick: 0,
      scrollX: 0,
      collected: 0,
      hearts: 4,
      spawnTimer: 18,
      rivalTimer: 90,
      collectibles: [
        { x: 420, y: GROUND_Y - 56, r: 16, collected: false, bobOffset: 0, kind: 'bloom' },
        { x: 560, y: GROUND_Y - 122, r: 16, collected: false, bobOffset: 1.2, kind: 'star' },
        { x: 700, y: GROUND_Y - 62, r: 16, collected: false, bobOffset: 2.4, kind: 'bloom' },
      ],
      rivals: [],
      particles: [],
      running: true,
    };
    setCollected(0);
    setHearts(4);
    setSecondsLeft(ROUND_SECONDS);
    setFightsWon(0);
    setBonusCoinsEarned(0);
    setHasRivalNearby(false);
    setShieldActive(false);
    setDuel(null);
    setDefeatedRival(null);
    setToastMsg('');
    setPhase('playing');
    playBattleSfx('correct');
  }, [clearTimers]);

  // 1-minute round cap (pauses gently only while choosing a victory prize so players never miss their reward)
  useEffect(() => {
    if (phase !== 'playing' && phase !== 'duel') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if ((phase === 'playing' || phase === 'duel') && secondsLeft === 0) {
      const s = stateRef.current;
      const ratio = s.collected / Math.max(1, level.targetCount);
      const stars = ratio >= 0.85 ? 3 : ratio >= 0.45 ? 2 : 1;
      finishRound(stars);
    }
  }, [phase, secondsLeft, level.targetCount, finishRound]);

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
  }, [spawnBurst]);

  // "Pick a Fight!" button handler: challenges nearest visible rival, or calls one onto the trail immediately!
  const handlePickAFightButton = useCallback(() => {
    if (phase !== 'playing') return;
    const s = stateRef.current;
    const activeRival = s.rivals.find((r) => !r.engaged && r.x > CAT_X - 40 && r.x < CANVAS_W + 40);
    if (activeRival) {
      activeRival.engaged = true;
      s.rivals = s.rivals.filter((r) => r.id !== activeRival.id);
      setHasRivalNearby(false);
      startDuelWithRival(activeRival.rivalCat);
    } else {
      // Summon a rival right away when she wants to pick a fight!
      const freshRival = pickRandomRival();
      startDuelWithRival(freshRival);
    }
  }, [phase, pickRandomRival, startDuelWithRival]);

  const handleDuelMove = (move: PlayerMove) => {
    if (!duel || duel.turnLocked) return;

    const info = STANCE_INFO[duel.rivalStance];
    const isCounter = move === info.counterMove;

    // Determine fair, exciting damage so skilled counters crush rivals in 2-3 hits!
    let nextRivalHp = duel.rivalHp;
    let nextPlayerHp = duel.playerHp;
    let outcome: DuelState['lastOutcome'] = 'clash';
    let logMsg = '';

    if (isCounter) {
      // Smart counter! Deals 2 dmg on Strike or 1-2 dmg cleanly with 0 damage taken!
      const dmg = duel.rivalHp >= 2 && move === 'strike' ? 2 : 1;
      nextRivalHp = Math.max(0, duel.rivalHp - dmg);
      outcome = 'crit';
      playBattleSfx('correct');
      logMsg =
        move === 'strike'
          ? `CRITICAL HIT! ${cat.name} shattered ${duel.rival.name}’s guard with ${clanPowerName}!`
          : move === 'leap'
            ? `AWESOME COUNTER! ${cat.name} leaped right over ${duel.rival.name} and struck!`
            : `SWIFT COUNTER! ${cat.name} ducked under the swipe and landed a clean hit!`;
    } else {
      // Neutral vs weak clash
      const isWeak =
        (duel.rivalStance === 'pounce' && move === 'strike') ||
        (duel.rivalStance === 'swipe' && move === 'leap') ||
        (duel.rivalStance === 'guard' && move === 'swipe');

      if (isWeak) {
        nextPlayerHp = Math.max(0, duel.playerHp - 1);
        outcome = 'hit';
        playBattleSfx('hurt');
        logMsg = `${duel.rival.name} caught ${cat.name} off-guard! Watch their stance!`;
      } else {
        nextRivalHp = Math.max(0, duel.rivalHp - 1);
        nextPlayerHp = Math.max(0, duel.playerHp - 1);
        outcome = 'clash';
        playBattleSfx('correct');
        logMsg = `Fierce clash! Both cats traded swift blows!`;
      }
    }

    setDuel({
      ...duel,
      playerHp: nextPlayerHp,
      rivalHp: nextRivalHp,
      lastOutcome: outcome,
      log: logMsg,
      turnLocked: true,
    });

    const duelT = window.setTimeout(() => {
      if (hasCompletedRef.current) return;
      if (nextRivalHp <= 0) {
        // Player WON the fight! Let them pick what they want!
        playBattleSfx('victory');
        setFightsWon((n) => n + 1);
        setDefeatedRival(duel.rival);
        setDuel(null);
        setPhase('prize');
      } else if (nextPlayerHp <= 0) {
        // Rival won this skirmish -> lose 1 trail heart and keep running (or retry if 0 hearts)
        const s = stateRef.current;
        s.hearts = Math.max(0, s.hearts - 1);
        s.invulnFrames = 85;
        setHearts(s.hearts);
        setDuel(null);
        if (s.hearts <= 0) {
          s.running = false;
          setPhase('retry');
        } else {
          setToastMsg(`${cat.name} shook off the duel and dashed back onto the trail!`);
          s.running = true;
          setPhase('playing');
        }
      } else {
        setDuel((curr) =>
          curr
            ? {
                ...curr,
                rivalStance: randomStance(),
                turnLocked: false,
              }
            : null
        );
      }
    }, 780);
    timersRef.current.push(duelT);
  };

  // Reward choice when she wins the fight: "if I win the fight, then I get what I want!"
  const handleClaimPrize = (prize: 'blooms' | 'coins' | 'hearts') => {
    if (hasCompletedRef.current) return;
    const s = stateRef.current;
    spawnBurst(CAT_X + 20, s.catY, '#fde047', 18);

    if (prize === 'blooms') {
      const bonus = 4;
      s.collected = Math.min(level.targetCount, s.collected + bonus);
      setCollected(s.collected);
      setToastMsg(`Prize Claimed: +${bonus} Trail Blooms!`);

      if (s.collected >= level.targetCount) {
        const stars = s.hearts >= 4 ? 3 : s.hearts >= 2 ? 2 : 1;
        finishRound(stars);
        return;
      }
    } else if (prize === 'coins') {
      const coinPrize = 25;
      setBonusCoinsEarned((c) => c + coinPrize);
      onEarnBonusCoins?.(coinPrize);
      setToastMsg(`Prize Claimed: +${coinPrize} Star Coins for Cat Studio!`);
    } else {
      s.hearts = 4;
      s.shieldFrames = 360; // ~6 seconds of golden StarClan shield
      setHearts(4);
      setShieldActive(true);
      setToastMsg('Prize Claimed: Full Hearts + StarClan Golden Shield!');
    }

    playBattleSfx('victory');
    s.invulnFrames = 75;
    setDefeatedRival(null);
    s.running = true;
    setPhase('playing');
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (phase === 'ready' || phase === 'retry') {
          resetAndStart();
        } else if (phase === 'playing') {
          triggerJump();
        }
      } else if (e.code === 'KeyF' && phase === 'playing') {
        e.preventDefault();
        handlePickAFightButton();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [phase, resetAndStart, triggerJump, handlePickAFightButton]);

  useEffect(() => {
    let rafId = 0;

    const drawCat = (ctx: CanvasRenderingContext2D) => {
      const s = stateRef.current;
      const x = CAT_X;
      const y = s.catY;
      const onGround = y >= GROUND_Y - CAT_R - 1;
      const bob = onGround ? Math.sin(s.runTick * 0.32) * 3 : 0;

      if (s.invulnFrames > 0 && Math.floor(s.invulnFrames / 4) % 2 === 0) {
        ctx.globalAlpha = 0.65;
      }

      ctx.save();
      ctx.translate(x, y + bob);

      // Golden StarClan Shield aura if claimed as prize
      if (s.shieldFrames > 0) {
        const pulse = 36 + Math.sin(s.runTick * 0.2) * 4;
        const grad = ctx.createRadialGradient(4, 0, 10, 4, 0, pulse);
        grad.addColorStop(0, 'rgba(253, 224, 71, 0.08)');
        grad.addColorStop(0.75, 'rgba(253, 224, 71, 0.32)');
        grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(4, 0, pulse, 0, Math.PI * 2);
        ctx.fill();
      }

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

    // Draw Rival Warrior Cat patrolling the trail (replaces brambles!)
    const drawRivalCat = (ctx: CanvasRenderingContext2D, r: RivalPatrol, tick: number) => {
      const rc = r.rivalCat;
      const prowlBob = Math.sin(tick * 0.24 + r.id) * 2.5;
      ctx.save();
      ctx.translate(r.x + r.w / 2, GROUND_Y - 22 + prowlBob);

      // Fierce red/gold challenge glow under paws
      const aura = ctx.createRadialGradient(0, 8, 4, 0, 8, 36);
      aura.addColorStop(0, 'rgba(217, 75, 117, 0.35)');
      aura.addColorStop(1, 'rgba(217, 75, 117, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 8, 36, 0, Math.PI * 2);
      ctx.fill();

      // Tail flicking on right side (facing left toward player!)
      ctx.strokeStyle = rc.fur;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(20, 4);
      ctx.quadraticCurveTo(38, -10 + Math.sin(tick * 0.22) * 8, 34, -24);
      ctx.stroke();

      // Paws
      const stride = Math.sin(tick * 0.3 + r.id) * 6;
      ctx.fillStyle = rc.muzzle;
      ctx.beginPath();
      ctx.ellipse(-10 + stride, 18, 6.5, 4.5, 0, 0, Math.PI * 2);
      ctx.ellipse(12 - stride, 18, 6.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Body
      ctx.fillStyle = rc.fur;
      ctx.strokeStyle = rc.dark;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(4, 6, 23, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Stripes on back
      ctx.strokeStyle = rc.dark;
      ctx.lineWidth = 2.5;
      [-2, 5, 12].forEach((sx) => {
        ctx.beginPath();
        ctx.moveTo(sx, -7);
        ctx.lineTo(sx + 2, 4);
        ctx.stroke();
      });

      // Head facing left
      ctx.fillStyle = rc.fur;
      ctx.strokeStyle = rc.dark;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-15, -9, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pointed ears
      ctx.fillStyle = rc.fur;
      ctx.beginPath();
      ctx.moveTo(-26, -18);
      ctx.lineTo(-27, -33);
      ctx.lineTo(-16, -23);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-14, -23);
      ctx.lineTo(-5, -33);
      ctx.lineTo(-3, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Muzzle & Fierce Eye facing left
      ctx.fillStyle = rc.muzzle;
      ctx.beginPath();
      ctx.ellipse(-23, -5, 6.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = rc.eye;
      ctx.beginPath();
      ctx.arc(-20, -11, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(-21, -11, 2, 0, Math.PI * 2);
      ctx.fill();

      // Determined Warrior eyebrow
      ctx.strokeStyle = rc.dark;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-25, -16);
      ctx.lineTo(-16, -13);
      ctx.stroke();

      // Floating Name + Fight Tag above Rival Cat
      const label = `${rc.name} · FIGHT!`;
      ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
      const tw = ctx.measureText(label).width;
      const bw = tw + 18;
      const bh = 22;
      ctx.fillStyle = 'rgba(41, 33, 48, 0.88)';
      ctx.beginPath();
      ctx.roundRect(-bw / 2, -58, bw, bh, 8);
      ctx.fill();
      ctx.strokeStyle = '#d94b75';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, -47);

      ctx.restore();
    };

    const renderFrame = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const s = stateRef.current;
      const speed = 4.6 * level.speedScale;

      if (s.running) {
        s.runTick += 1;
        s.scrollX = (s.scrollX + speed * 0.5) % CANVAS_W;
        if (s.invulnFrames > 0) s.invulnFrames -= 1;
        if (s.shieldFrames > 0) {
          s.shieldFrames -= 1;
          if (s.shieldFrames === 0) setShieldActive(false);
        }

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

        // Spawn Rival Warrior Cat Challengers (no brambles!)
        s.rivalTimer -= 1;
        if (s.rivalTimer <= 0 && s.rivals.length === 0) {
          s.rivals.push({
            id: nextRivalUid++,
            x: CANVAS_W + 60,
            w: 58,
            h: 44,
            rivalCat: pickRandomRival(),
            engaged: false,
          });
          s.rivalTimer = Math.max(
            135,
            Math.floor(175 / level.speedScale) + Math.floor(Math.random() * 45)
          );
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
                const stars = s.hearts >= 4 ? 3 : s.hearts >= 2 ? 2 : 1;
                finishRound(stars);
              }
            }
          }
        }
        s.collectibles = s.collectibles.filter((c) => !c.collected && c.x > -40);

        // Move & check Rival Warrior Cats — colliding triggers a Warrior Cat Fight!
        let rivalOnScreen = false;
        for (const r of s.rivals) {
          r.x -= speed * 0.92;
          if (!r.engaged && r.x > CAT_X - 40 && r.x < CANVAS_W + 20) {
            rivalOnScreen = true;
          }
          if (!r.engaged && s.invulnFrames === 0 && !hasCompletedRef.current) {
            const catRight = CAT_X + 20;
            const catLeft = CAT_X - 18;
            const catBottom = s.catY + CAT_R - 4;
            if (
              catRight > r.x + 6 &&
              catLeft < r.x + r.w - 6 &&
              catBottom > GROUND_Y - r.h + 8
            ) {
              r.engaged = true;
              spawnBurst(CAT_X + 24, s.catY, '#d94b75', 14);
              startDuelWithRival(r.rivalCat);
            }
          }
        }
        s.rivals = s.rivals.filter((r) => !r.engaged && r.x > -90);
        if (prevRivalNearbyRef.current !== rivalOnScreen) {
          prevRivalNearbyRef.current = rivalOnScreen;
          setHasRivalNearby(rivalOnScreen);
        }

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

      if (
        bgImgRef.current &&
        bgImgRef.current.complete &&
        bgImgRef.current.naturalWidth > 0
      ) {
        ctx.save();
        ctx.globalAlpha = 0.72;
        const offset = Math.floor(s.scrollX);
        ctx.drawImage(bgImgRef.current, -offset, 0, CANVAS_W, CANVAS_H);
        ctx.drawImage(bgImgRef.current, CANVAS_W - offset, 0, CANVAS_W, CANVAS_H);
        ctx.restore();
      }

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

      for (let i = 0; i < 10; i++) {
        const gx =
          (((i * 110 - s.scrollX * 1.6) % (CANVAS_W + 110)) + (CANVAS_W + 110)) %
            (CANVAS_W + 110) -
          40;
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.ellipse(gx, GROUND_Y + 26, 22, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw entities (Rival Warrior Cats instead of brambles!)
      for (const r of s.rivals) drawRivalCat(ctx, r, s.runTick);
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
  }, [
    cat,
    equipped,
    finishRound,
    level.speedScale,
    level.targetCount,
    pickRandomRival,
    realm,
    spawnBurst,
    startDuelWithRival,
  ]);

  return (
    <div className="flex w-full flex-1 flex-col">
      {/* Top Game HUD */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e6dccf] bg-white px-5 py-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#7f748c]">
            Level {level.id} · {realm.name}
          </div>
          <h2 className="font-display text-xl font-bold text-[#292130]">{level.title}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:gap-5">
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

          <div className="flex items-center gap-1.5 text-sm font-semibold text-[#292130]">
            <Sparkles className="h-4 w-4 text-[#c98617]" />
            <span className="font-num text-base">
              {collected}/{level.targetCount}
            </span>
          </div>

          {fightsWon > 0 && (
            <div className="flex items-center gap-1.5 text-sm font-semibold text-[#6d4c9c]">
              <Swords className="h-4 w-4" />
              <span className="font-num text-base font-bold">{fightsWon}</span>
            </div>
          )}

          {bonusCoinsEarned > 0 && (
            <div className="flex items-center gap-1 text-sm font-semibold text-[#c98617]">
              <Coins className="h-4 w-4" />
              <span className="font-num text-sm font-bold">+{bonusCoinsEarned}</span>
            </div>
          )}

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
            {shieldActive && <Shield className="ml-1 h-4 w-4 text-[#c98617]" />}
          </div>

          <button
            type="button"
            onClick={onExit}
            className="whitespace-nowrap shrink-0 rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-4 py-2 text-sm font-semibold text-[#5d5368] transition-colors hover:bg-[#f3ece2] hover:text-[#292130]"
          >
            Back to Map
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

        {/* Quick floating toast after claiming a fight prize */}
        {toastMsg && phase === 'playing' && (
          <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 rounded-2xl border border-[#e6dccf] bg-white/95 px-5 py-2.5 text-sm font-bold text-[#292130] shadow-md">
            {toastMsg}
          </div>
        )}

        {/* Ready Overlay */}
        {phase === 'ready' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#292130]/55 p-6 backdrop-blur-[2px]">
            <div className="anim-pop-in w-full max-w-lg rounded-3xl border border-[#e6dccf] bg-[#faf6f0] p-7 text-center shadow-lg">
              <div className="text-xs font-semibold text-[#d94b75]">
                Warrior Trail &amp; Cat Duels
              </div>
              <h3 className="font-display mt-1 text-2xl font-bold text-[#292130]">
                {level.goalText}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#5d5368]">
                Tap the screen to jump and double-jump for glowing blooms—or{' '}
                <span className="font-bold text-[#292130]">pick a fight</span> with rival
                Warrior Cats! Win the fight and you get to choose your own prize!
              </p>
              <button
                type="button"
                onClick={resetAndStart}
                className="mt-5 inline-flex items-center justify-center whitespace-nowrap rounded-xl bg-[#d94b75] px-8 py-3.5 text-base font-bold text-white transition-colors hover:bg-[#be3b62]"
              >
                Start Adventure
              </button>
            </div>
          </div>
        )}

        {/* Interactive Warrior Cat Fight Overlay */}
        {phase === 'duel' && duel && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#231a2b]/75 p-4 backdrop-blur-xs sm:p-6">
            <div className="anim-pop-in flex max-h-full w-full max-w-3xl flex-col justify-between overflow-y-auto rounded-3xl border border-[#e6dccf] bg-[#faf6f0] p-5 shadow-2xl sm:p-7">
              {/* Top VS Fighter Row */}
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-5">
                {/* Player Cat */}
                <div className="flex items-center gap-3 rounded-2xl border border-[#e6dccf] bg-white p-3">
                  <DressedCatPortrait
                    cat={cat}
                    equipped={equipped}
                    className="h-16 w-16 shrink-0 sm:h-20 sm:w-20"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-base font-bold text-[#292130] sm:text-lg">
                      {cat.name}
                    </div>
                    <div className="text-xs font-semibold text-[#2c8a67]">{cat.clan}</div>
                    <div className="mt-2 flex gap-1.5">
                      {[1, 2, 3].map((hp) => (
                        <div
                          key={hp}
                          className={`h-2.5 flex-1 rounded-full transition-colors ${
                            hp <= duel.playerHp ? 'bg-[#2c8a67]' : 'bg-[#e6dccf]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-center">
                  <Swords className="h-6 w-6 text-[#d94b75]" />
                  <span className="font-display text-xs font-bold text-[#6d4c9c]">VS</span>
                </div>

                {/* Rival Cat */}
                <div className="flex flex-row-reverse items-center gap-3 rounded-2xl border border-[#d94b75]/35 bg-white p-3 text-right">
                  <CatAvatar
                    cat={duel.rival}
                    className="h-16 w-16 shrink-0 sm:h-20 sm:w-20"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-base font-bold text-[#292130] sm:text-lg">
                      {duel.rival.name}
                    </div>
                    <div className="text-xs font-semibold text-[#d94b75]">
                      Rival · {duel.rival.clan}
                    </div>
                    <div className="mt-2 flex flex-row-reverse gap-1.5">
                      {[1, 2, 3].map((hp) => (
                        <div
                          key={hp}
                          className={`h-2.5 flex-1 rounded-full transition-colors ${
                            hp <= duel.rivalHp ? 'bg-[#d94b75]' : 'bg-[#e6dccf]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Battle Telegraph & Action Feedback */}
              <div
                className={`mt-4 rounded-2xl border p-4 text-center ${
                  duel.lastOutcome === 'crit'
                    ? 'border-[#2c8a67]/40 bg-[#ecfdf5]'
                    : duel.lastOutcome === 'hit'
                      ? 'border-[#d94b75]/40 bg-[#fff1f4]'
                      : 'border-[#e6dccf] bg-white'
                }`}
              >
                <div className="text-xs font-bold uppercase tracking-wide text-[#6d4c9c]">
                  {duel.rival.name} {STANCE_INFO[duel.rivalStance].telegraph}
                </div>
                <p className="mt-1 text-sm font-semibold text-[#292130]">{duel.log}</p>
                <p className="mt-1 text-xs font-medium text-[#5d5368]">
                  Warrior Tip: {STANCE_INFO[duel.rivalStance].counterTip}
                </p>
              </div>

              {/* 3 Tactile Warrior Battle Moves */}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  disabled={duel.turnLocked}
                  onClick={() => handleDuelMove('strike')}
                  className="flex flex-col items-center justify-center rounded-2xl bg-[#d94b75] px-4 py-4 text-white shadow-xs transition-transform hover:bg-[#be3b62] active:scale-95 disabled:opacity-50"
                >
                  <Flame className="h-6 w-6" />
                  <span className="font-display mt-1 text-base font-bold">
                    {clanPowerName}
                  </span>
                  <span className="mt-0.5 text-xs text-white/85">Beats Guard</span>
                </button>

                <button
                  type="button"
                  disabled={duel.turnLocked}
                  onClick={() => handleDuelMove('leap')}
                  className="flex flex-col items-center justify-center rounded-2xl bg-[#6d4c9c] px-4 py-4 text-white shadow-xs transition-transform hover:bg-[#593c82] active:scale-95 disabled:opacity-50"
                >
                  <Wind className="h-6 w-6" />
                  <span className="font-display mt-1 text-base font-bold">
                    Leap Counter
                  </span>
                  <span className="mt-0.5 text-xs text-white/85">Beats Pounce</span>
                </button>

                <button
                  type="button"
                  disabled={duel.turnLocked}
                  onClick={() => handleDuelMove('swipe')}
                  className="flex flex-col items-center justify-center rounded-2xl bg-[#2c8a67] px-4 py-4 text-white shadow-xs transition-transform hover:bg-[#227053] active:scale-95 disabled:opacity-50"
                >
                  <Zap className="h-6 w-6" />
                  <span className="font-display mt-1 text-base font-bold">
                    Swift Swipe
                  </span>
                  <span className="mt-0.5 text-xs text-white/85">Beats Claw Swipe</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Victory Prize Picker: "If I win the fight, then I get what I want!" */}
        {phase === 'prize' && defeatedRival && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#231a2b]/75 p-4 backdrop-blur-xs sm:p-6">
            <div className="anim-pop-in w-full max-w-3xl rounded-3xl border border-[#e6dccf] bg-[#faf6f0] p-6 text-center shadow-2xl sm:p-8">
              <div className="text-xs font-bold uppercase tracking-wide text-[#2c8a67]">
                Fight Won! · {defeatedRival.name} Retreated!
              </div>
              <h3 className="font-display mt-1 text-2xl font-bold text-[#292130] sm:text-3xl">
                You Won! Pick What You Want!
              </h3>
              <p className="mt-1.5 text-sm text-[#5d5368]">
                Choose your victory prize to power up {cat.name}:
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => handleClaimPrize('blooms')}
                  className="flex flex-col items-center rounded-2xl border-2 border-[#e6dccf] bg-white p-5 text-center transition-all hover:border-[#d94b75] hover:bg-[#fff5f7] active:scale-95"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fff1f4] text-[#d94b75]">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div className="font-display mt-3 text-lg font-bold text-[#292130]">
                    +4 Trail Blooms
                  </div>
                  <p className="mt-1 text-xs text-[#5d5368]">
                    Zoom way closer to finishing this level!
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleClaimPrize('coins')}
                  className="flex flex-col items-center rounded-2xl border-2 border-[#e6dccf] bg-white p-5 text-center transition-all hover:border-[#c98617] hover:bg-[#fffbeb] active:scale-95"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fef3c7] text-[#c98617]">
                    <Coins className="h-6 w-6" />
                  </div>
                  <div className="font-display mt-3 text-lg font-bold text-[#292130]">
                    +25 Star Coins
                  </div>
                  <p className="mt-1 text-xs text-[#5d5368]">
                    Spend them on crowns, wings &amp; kits in Cat Studio!
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleClaimPrize('hearts')}
                  className="flex flex-col items-center rounded-2xl border-2 border-[#e6dccf] bg-white p-5 text-center transition-all hover:border-[#2c8a67] hover:bg-[#ecfdf5] active:scale-95"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ecfdf5] text-[#2c8a67]">
                    <Shield className="h-6 w-6" />
                  </div>
                  <div className="font-display mt-3 text-lg font-bold text-[#292130]">
                    Full Hearts + Shield
                  </div>
                  <p className="mt-1 text-xs text-[#5d5368]">
                    Refill all 4 hearts with golden StarClan armor!
                  </p>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Retry Overlay */}
        {phase === 'retry' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#292130]/60 p-6 backdrop-blur-[2px]">
            <div className="anim-pop-in w-full max-w-md rounded-3xl border border-[#e6dccf] bg-[#faf6f0] p-7 text-center shadow-lg">
              <h3 className="font-display text-2xl font-bold text-[#292130]">
                Tough Warrior Clash!
              </h3>
              <p className="mt-2 text-sm text-[#5d5368]">
                {cat.name} brushed off her paws and is ready for a rematch!
              </p>
              <button
                type="button"
                onClick={resetAndStart}
                className="mt-5 inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#d94b75] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#be3b62]"
              >
                <RotateCcw className="h-4 w-4" />
                Play Again
              </button>
            </div>
          </div>
        )}

        {/* Goal Reached Overlay */}
        {phase === 'won' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#292130]/50 p-6 backdrop-blur-[2px]">
            <div className="anim-pop-in w-full max-w-md rounded-3xl border border-[#e6dccf] bg-white p-7 text-center shadow-lg">
              <div className="text-xs font-semibold text-[#2c8a67]">Trail Complete!</div>
              <h3 className="font-display mt-1 text-2xl font-bold text-[#292130]">
                StarClan Word Gate Appears!
              </h3>
              <p className="mt-2 text-sm text-[#5d5368]">
                Opening the Moonstone Word Gate so you can unlock the next level…
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Touch Control Bar: Jump + Pick a Fight! */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e6dccf] bg-white px-5 py-3">
        <div className="text-sm text-[#5d5368]">
          {hasRivalNearby
            ? 'A rival cat is on the trail! Jump over—or tap Pick a Fight to win a prize!'
            : 'Tap screen to jump, or tap Pick a Fight anytime to challenge a rival cat!'}
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handlePickAFightButton}
            disabled={phase !== 'playing'}
            className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl px-6 py-3 text-base font-bold text-white transition-transform active:scale-95 disabled:opacity-45 ${
              hasRivalNearby
                ? 'bg-[#6d4c9c] ring-4 ring-[#6d4c9c]/25 hover:bg-[#593c82]'
                : 'bg-[#292130] hover:bg-[#3f334a]'
            }`}
          >
            <Swords className="h-5 w-5" />
            Pick a Fight!
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              if (phase === 'playing') triggerJump();
            }}
            disabled={phase !== 'playing'}
            className="whitespace-nowrap shrink-0 rounded-xl bg-[#d94b75] px-8 py-3 text-base font-bold text-white transition-transform active:scale-95 disabled:opacity-45"
          >
            Jump!
          </button>
        </div>
      </div>
    </div>
  );
}
