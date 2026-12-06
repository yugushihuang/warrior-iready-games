import { ArrowLeft, RotateCcw, Sparkles, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AdventureLevel, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface StarConstellationGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  onGoalReached: (stars: number) => void;
  onExit: () => void;
}

interface StarPoint {
  x: number; // percentage 0..100
  y: number; // percentage 0..100
}

interface ConstellationPattern {
  name: string;
  lore: string;
  points: StarPoint[];
  closed?: boolean;
}

const CONSTELLATIONS: ConstellationPattern[] = [
  {
    name: 'StarClan Cat Ears',
    lore: 'Connect the glowing stars to outline a watchful StarClan cat!',
    points: [
      { x: 24, y: 68 },
      { x: 28, y: 26 },
      { x: 43, y: 44 },
      { x: 57, y: 44 },
      { x: 72, y: 26 },
      { x: 76, y: 68 },
      { x: 50, y: 80 },
    ],
    closed: true,
  },
  {
    name: 'Silverpelt Crescent Moon',
    lore: 'Trace the shining Moonpool crescent across the twilight sky!',
    points: [
      { x: 58, y: 18 },
      { x: 36, y: 30 },
      { x: 28, y: 52 },
      { x: 38, y: 74 },
      { x: 62, y: 82 },
      { x: 48, y: 64 },
      { x: 46, y: 40 },
    ],
    closed: true,
  },
  {
    name: 'Heart of ThunderClan',
    lore: 'Illuminate the brave heart shared by loyal Clanmates!',
    points: [
      { x: 50, y: 36 },
      { x: 34, y: 22 },
      { x: 20, y: 40 },
      { x: 34, y: 62 },
      { x: 50, y: 80 },
      { x: 66, y: 62 },
      { x: 80, y: 40 },
      { x: 66, y: 22 },
    ],
    closed: true,
  },
  {
    name: 'Crown of Silverpelt',
    lore: 'Draw the starry leader’s crown high above the mountain peaks!',
    points: [
      { x: 20, y: 72 },
      { x: 22, y: 32 },
      { x: 38, y: 52 },
      { x: 50, y: 22 },
      { x: 62, y: 52 },
      { x: 78, y: 32 },
      { x: 80, y: 72 },
    ],
    closed: true,
  },
];

const BG_STARS = Array.from({ length: 34 }, (_, i) => ({
  id: i,
  x: (i * 29 + 11) % 94 + 3,
  y: (i * 43 + 7) % 88 + 6,
  r: (i % 3) + 1.5,
}));

export function StarConstellationGame({
  level,
  realm,
  onGoalReached,
  onExit,
}: StarConstellationGameProps) {
  const goalConstellations = Math.min(CONSTELLATIONS.length, Math.max(3, level.targetCount));
  const [patternIdx, setPatternIdx] = useState(0);
  const [connectedCount, setConnectedCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [status, setStatus] = useState<'playing' | 'won'>('playing');
  const [celebratingPattern, setCelebratingPattern] = useState(false);

  const hasCompletedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  useEffect(() => {
    if (status !== 'playing') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  useEffect(() => {
    if (status !== 'playing' || secondsLeft > 0 || hasCompletedRef.current) return;
    hasCompletedRef.current = true;
    clearTimers();
    setStatus('won');
    playBattleSfx('victory');
    const stars = completedCount >= goalConstellations ? 3 : completedCount >= 2 ? 2 : 1;
    const t = window.setTimeout(() => onGoalReached(stars), 500);
    timersRef.current.push(t);
  }, [secondsLeft, status, completedCount, goalConstellations, onGoalReached]);

  const currentPattern = CONSTELLATIONS[patternIdx % CONSTELLATIONS.length];

  const handleStarTap = (idx: number) => {
    if (status !== 'playing' || celebratingPattern || hasCompletedRef.current) return;
    if (idx !== connectedCount) {
      playBattleSfx('hurt');
      return;
    }

    playBattleSfx('correct');
    const nextConnected = connectedCount + 1;
    setConnectedCount(nextConnected);

    if (nextConnected >= currentPattern.points.length) {
      playBattleSfx('victory');
      setCelebratingPattern(true);
      const nextCompleted = completedCount + 1;
      setCompletedCount(nextCompleted);

      if (nextCompleted >= goalConstellations) {
        hasCompletedRef.current = true;
        clearTimers();
        setStatus('won');
        const t = window.setTimeout(() => onGoalReached(3), 850);
        timersRef.current.push(t);
      } else {
        const t = window.setTimeout(() => {
          setPatternIdx((p) => p + 1);
          setConnectedCount(0);
          setCelebratingPattern(false);
        }, 900);
        timersRef.current.push(t);
      }
    }
  };

  const handleReset = () => {
    clearTimers();
    hasCompletedRef.current = false;
    setPatternIdx(0);
    setConnectedCount(0);
    setCompletedCount(0);
    setSecondsLeft(60);
    setCelebratingPattern(false);
    setStatus('playing');
  };

  return (
    <div className="flex w-full flex-1 flex-col">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e6dccf] bg-white px-5 py-3 shadow-xs">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-3.5 py-2 text-sm font-bold text-[#292130] hover:bg-[#f3ece2]"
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
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#f3ecff] px-3 py-1.5 text-[#6d4c9c]">
            <Star className="h-4 w-4 fill-current" />
            <span className="font-num">
              {completedCount}/{goalConstellations}
            </span>
          </span>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Restart constellations"
            className="rounded-xl border border-[#e6dccf] p-2 text-[#5d5368] hover:bg-[#faf6f0]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Starry Night Canvas */}
      <div className="relative flex min-h-[430px] flex-1 flex-col justify-between overflow-hidden rounded-3xl border border-[#3c2d63] bg-gradient-to-b from-[#1a1333] via-[#2b1e54] to-[#3f2c73] p-5 text-white shadow-md">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#fde68a]">
              Tap Star #{Math.min(connectedCount + 1, currentPattern.points.length)}
            </div>
            <h2 className="font-display text-2xl font-bold">{currentPattern.name}</h2>
            <p className="text-xs text-[#e9d5ff]">{currentPattern.lore}</p>
          </div>
          {celebratingPattern && (
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#fde047] px-4 py-2 text-sm font-bold text-[#292130] shadow-md">
              <Sparkles className="h-4 w-4" />
              Constellation Lit!
            </div>
          )}
        </div>

        {/* Interactive Star Sky */}
        <div className="relative my-3 flex-1 min-h-[310px] w-full select-none">
          {/* Background twinkling stars & connecting SVG lines */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {BG_STARS.map((s) => (
              <circle
                key={s.id}
                cx={s.x}
                cy={s.y}
                r={s.r * 0.16}
                fill="#ffffff"
                opacity="0.45"
              />
            ))}

            {/* Faint guide line to next star */}
            {connectedCount > 0 && connectedCount < currentPattern.points.length && (
              <line
                x1={currentPattern.points[connectedCount - 1].x}
                y1={currentPattern.points[connectedCount - 1].y}
                x2={currentPattern.points[connectedCount].x}
                y2={currentPattern.points[connectedCount].y}
                stroke="#fde68a"
                strokeWidth="0.45"
                strokeDasharray="1.5 1.5"
                opacity="0.55"
              />
            )}

            {/* Lit glowing segments */}
            {currentPattern.points.map((pt, idx) => {
              if (idx === 0 || idx >= connectedCount) return null;
              const prev = currentPattern.points[idx - 1];
              return (
                <line
                  key={`seg-${idx}`}
                  x1={prev.x}
                  y1={prev.y}
                  x2={pt.x}
                  y2={pt.y}
                  stroke="#fef08a"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                />
              );
            })}

            {/* Closing line when pattern completed */}
            {currentPattern.closed && connectedCount >= currentPattern.points.length && (
              <line
                x1={currentPattern.points[currentPattern.points.length - 1].x}
                y1={currentPattern.points[currentPattern.points.length - 1].y}
                x2={currentPattern.points[0].x}
                y2={currentPattern.points[0].y}
                stroke="#fef08a"
                strokeWidth="0.9"
                strokeLinecap="round"
              />
            )}
          </svg>

          {/* Numbered Interactive Star Buttons */}
          {currentPattern.points.map((pt, idx) => {
            const isLit = idx < connectedCount;
            const isNext = idx === connectedCount && !celebratingPattern;
            return (
              <button
                key={`${patternIdx}-${idx}`}
                type="button"
                onClick={() => handleStarTap(idx)}
                style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                className={`absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-num text-sm font-black transition-all active:scale-90 sm:h-14 sm:w-14 ${
                  isLit
                    ? 'scale-105 bg-[#fde047] text-[#292130] shadow-[0_0_24px_rgba(253,224,71,0.9)]'
                    : isNext
                      ? 'animate-pulse border-2 border-[#fde047] bg-[#6d4c9c] text-white shadow-[0_0_20px_rgba(253,224,71,0.75)]'
                      : 'border border-white/40 bg-white/15 text-white/80 hover:bg-white/25'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
