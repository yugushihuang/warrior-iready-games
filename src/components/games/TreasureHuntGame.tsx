import { Clock, Compass, Gem, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AdventureLevel, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface TreasureHuntGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

const ROWS = 4;
const COLS = 5;
const TREASURE_GOAL = 5;
const ROUND_SECONDS = 60;

const TREASURE_NAMES = [
  'Moonstone Crystal',
  'Silver Pearl Shell',
  'Golden Oak Acorn',
  'StarClan Feather',
  'Honeycomb Relic',
];

interface TileState {
  idx: number;
  hasTreasure: boolean;
  treasureName?: string;
  dug: boolean;
  hint?: 'hot' | 'warm' | 'cool';
}

function createClearing(): TileState[] {
  const total = ROWS * COLS;
  const indices = Array.from({ length: total }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const treasureSet = new Map<number, string>();
  indices.slice(0, TREASURE_GOAL).forEach((pos, i) => {
    treasureSet.set(pos, TREASURE_NAMES[i % TREASURE_NAMES.length]);
  });
  return Array.from({ length: total }, (_, idx) => ({
    idx,
    hasTreasure: treasureSet.has(idx),
    treasureName: treasureSet.get(idx),
    dug: false,
  }));
}

function calcNearestDistance(idx: number, tiles: TileState[]): number {
  const r1 = Math.floor(idx / COLS);
  const c1 = idx % COLS;
  let best = 99;
  for (const t of tiles) {
    if (t.hasTreasure && !t.dug) {
      const r2 = Math.floor(t.idx / COLS);
      const c2 = t.idx % COLS;
      const dist = Math.abs(r1 - r2) + Math.abs(c1 - c2);
      if (dist < best) best = dist;
    }
  }
  return best;
}

export function TreasureHuntGame({
  level,
  realm,
  onGoalReached,
  onExit,
}: TreasureHuntGameProps) {
  const [tiles, setTiles] = useState<TileState[]>(() => createClearing());
  const [foundCount, setFoundCount] = useState(0);
  const [scentTip, setScentTip] = useState(
    'Tap mossy forest spots to sniff out 5 hidden StarClan treasures!'
  );
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [status, setStatus] = useState<'playing' | 'won'>('playing');

  const foundCountRef = useRef(0);
  const hasCompletedRef = useRef(false);
  const goalTimeoutRef = useRef<number | null>(null);

  const finishRound = (stars: number) => {
    if (hasCompletedRef.current) return;
    hasCompletedRef.current = true;
    setStatus('won');
    playBattleSfx('victory');
    goalTimeoutRef.current = window.setTimeout(() => onGoalReached(stars), 800);
  };

  useEffect(() => {
    return () => {
      if (goalTimeoutRef.current !== null) window.clearTimeout(goalTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (status !== 'playing') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  useEffect(() => {
    if (status === 'playing' && secondsLeft === 0) {
      const f = foundCountRef.current;
      const stars = f >= 4 ? 3 : f >= 2 ? 2 : 1;
      finishRound(stars);
    }
  }, [status, secondsLeft]);

  const handleDig = (idx: number) => {
    if (status !== 'playing' || tiles[idx].dug || hasCompletedRef.current) return;
    const target = tiles[idx];

    if (target.hasTreasure) {
      const nextFound = foundCount + 1;
      foundCountRef.current = nextFound;
      setFoundCount(nextFound);
      setTiles((prev) => prev.map((t) => (t.idx === idx ? { ...t, dug: true } : t)));
      setScentTip(`Hooray! You dug up the ${target.treasureName}!`);

      if (nextFound >= TREASURE_GOAL) {
        finishRound(3);
      } else {
        playBattleSfx('victory');
      }
    } else {
      const dist = calcNearestDistance(idx, tiles);
      const hint: 'hot' | 'warm' | 'cool' = dist <= 1 ? 'hot' : dist === 2 ? 'warm' : 'cool';
      playBattleSfx('correct');
      setTiles((prev) =>
        prev.map((t) => (t.idx === idx ? { ...t, dug: true, hint } : t))
      );
      setScentTip(
        hint === 'hot'
          ? 'BURNING HOT! A hidden treasure is right next door!'
          : hint === 'warm'
            ? 'Warm scent! A treasure is just two paw-steps away!'
            : 'Cool breeze—sniff a different corner of the clearing!'
      );
    }
  };

  return (
    <div className="flex w-full flex-1 flex-col">
      {/* Top HUD */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e6dccf] bg-white px-5 py-3">
        <div>
          <div className="text-xs font-medium text-[#7f748c]">
            Level {level.id} · {realm.name}
          </div>
          <h2 className="font-display text-xl font-bold text-[#292130]">{level.title}</h2>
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

          <div className="flex items-center gap-1.5 text-sm font-bold text-[#c98617]">
            <Gem className="h-4 w-4" />
            <span className="font-num text-base">
              {foundCount}/{TREASURE_GOAL} Found
            </span>
          </div>

          <button
            type="button"
            onClick={onExit}
            className="whitespace-nowrap rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-4 py-2 text-sm font-semibold text-[#5d5368] hover:bg-[#f3ece2]"
          >
            Back to Map
          </button>
        </div>
      </div>

      {/* Clearing Grid */}
      <div className="relative flex flex-1 flex-col items-center justify-center rounded-3xl border border-[#e6dccf] bg-[#f3ece2] p-5 sm:p-7">
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-[#e6dccf] bg-white px-5 py-3 text-sm font-bold text-[#292130] shadow-xs">
          <Compass className="h-5 w-5 text-[#2c8a67]" />
          <span>{scentTip}</span>
        </div>

        <div className="grid w-full max-w-4xl grid-cols-5 gap-3 sm:gap-4">
          {tiles.map((t) => {
            if (t.dug && t.hasTreasure) {
              return (
                <div
                  key={t.idx}
                  className="anim-tile-pop flex aspect-[4/3.4] flex-col items-center justify-center rounded-2xl border-2 border-[#c98617] bg-[#fef3c7] p-2 text-center shadow-sm"
                >
                  <Gem className="h-8 w-8 text-[#c98617]" />
                  <span className="mt-1 text-xs font-bold leading-tight text-[#292130]">
                    {t.treasureName}
                  </span>
                </div>
              );
            }
            if (t.dug) {
              const badgeColor =
                t.hint === 'hot'
                  ? 'border-[#d94b75]/50 bg-[#fff1f4] text-[#d94b75]'
                  : t.hint === 'warm'
                    ? 'border-[#f59e0b]/50 bg-[#fffbeb] text-[#b4690e]'
                    : 'border-[#e6dccf] bg-white/80 text-[#7f748c]';
              return (
                <div
                  key={t.idx}
                  className={`flex aspect-[4/3.4] flex-col items-center justify-center rounded-2xl border-2 p-2 text-center ${badgeColor}`}
                >
                  <span className="font-display text-sm font-bold uppercase">
                    {t.hint === 'hot' ? 'Hot!' : t.hint === 'warm' ? 'Warm' : 'Cool'}
                  </span>
                  <span className="mt-0.5 text-[11px] font-medium">
                    {t.hint === 'hot'
                      ? 'Right next door'
                      : t.hint === 'warm'
                        ? 'Nearby'
                        : 'Try elsewhere'}
                  </span>
                </div>
              );
            }
            return (
              <button
                key={t.idx}
                type="button"
                onClick={() => handleDig(t.idx)}
                className="flex aspect-[4/3.4] flex-col items-center justify-center rounded-2xl border-2 border-[#2c8a67]/40 bg-gradient-to-br from-[#3f7d4d] to-[#2c6648] p-2 text-white shadow-sm transition-transform hover:scale-[1.03] active:scale-95"
              >
                <Sparkles className="h-6 w-6 text-[#fde047]" />
                <span className="mt-1 text-xs font-bold text-white/90">Sniff &amp; Dig</span>
              </button>
            );
          })}
        </div>

        {status === 'won' && (
          <div className="absolute inset-0 flex items-center justify-center rounded-3xl bg-[#292130]/55 p-6 backdrop-blur-xs">
            <div className="anim-pop-in w-full max-w-md rounded-3xl border border-[#e6dccf] bg-white p-7 text-center shadow-xl">
              <div className="text-xs font-bold text-[#2c8a67]">Master Forest Tracker!</div>
              <h3 className="font-display mt-1 text-2xl font-bold text-[#292130]">
                StarClan Word Gate Appears!
              </h3>
              <p className="mt-2 text-sm text-[#5d5368]">
                Every StarClan treasure found! Opening your StarClan Word Gate…
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
