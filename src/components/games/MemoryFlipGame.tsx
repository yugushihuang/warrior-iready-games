import { Clock, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  ADVENTURE_CATS,
  AdventureLevel,
  CAT_PORTRAIT_IMAGES,
  RealmInfo,
} from '../../data/adventureData';
import { WarriorCat } from '../../types';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface MemoryFlipGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

interface CardTile {
  uid: number;
  cat: WarriorCat;
  matched: boolean;
}

const ROUND_SECONDS = 60;

function shuffle<T>(arr: T[]): T[] {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

function buildDeck(pairCount: number): CardTile[] {
  const picked = shuffle(ADVENTURE_CATS).slice(0, pairCount);
  const doubled: CardTile[] = [];
  let uid = 1;
  picked.forEach((cat) => {
    doubled.push({ uid: uid++, cat, matched: false });
    doubled.push({ uid: uid++, cat, matched: false });
  });
  return shuffle(doubled);
}

export function MemoryFlipGame({
  level,
  realm,
  onGoalReached,
  onExit,
}: MemoryFlipGameProps) {
  const pairCount = 6;
  const [cards, setCards] = useState<CardTile[]>(() => buildDeck(pairCount));
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [moves, setMoves] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [status, setStatus] = useState<'playing' | 'won'>('playing');

  const matchedPairsRef = useRef(0);
  const hasCompletedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const scheduleTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const finishRound = (stars: number) => {
    if (hasCompletedRef.current) return;
    hasCompletedRef.current = true;
    setStatus('won');
    playBattleSfx('victory');
    scheduleTimeout(() => onGoalReached(stars), 800);
  };

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current = [];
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
      const m = matchedPairsRef.current;
      const stars = m >= 5 ? 3 : m >= 3 ? 2 : 1;
      finishRound(stars);
    }
  }, [status, secondsLeft]);

  const handleFlip = (idx: number) => {
    if (status !== 'playing' || locked || hasCompletedRef.current) return;
    if (cards[idx].matched || flippedIndices.includes(idx)) return;

    const nextFlipped = [...flippedIndices, idx];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      setLocked(true);
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [a, b] = nextFlipped;
      if (cards[a].cat.id === cards[b].cat.id) {
        playBattleSfx('correct');
        const nextMatched = matchedPairs + 1;
        matchedPairsRef.current = nextMatched;
        setCards((prev) =>
          prev.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c))
        );
        setMatchedPairs(nextMatched);
        scheduleTimeout(() => {
          if (hasCompletedRef.current) return;
          setFlippedIndices([]);
          setLocked(false);
          if (nextMatched >= pairCount) {
            const stars = nextMoves <= 9 ? 3 : nextMoves <= 13 ? 2 : 1;
            finishRound(stars);
          }
        }, 420);
      } else {
        scheduleTimeout(() => {
          if (hasCompletedRef.current) return;
          setFlippedIndices([]);
          setLocked(false);
        }, 720);
      }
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

          <div className="flex items-center gap-1.5 text-sm font-bold text-[#6d4c9c]">
            <Sparkles className="h-4 w-4 text-[#c98617]" />
            <span className="font-num text-base">
              {matchedPairs}/{pairCount} Pairs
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

      {/* Full-Screen 4x3 Cat Card Board */}
      <div className="relative flex flex-1 items-center justify-center rounded-3xl border border-[#e6dccf] bg-[#f3ece2] p-4 sm:p-6">
        <div className="grid w-full max-w-4xl grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4">
          {cards.map((card, idx) => {
            const isUp = card.matched || flippedIndices.includes(idx);
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleFlip(idx)}
                className={`flex aspect-[4/4.2] flex-col items-center justify-center rounded-2xl border-2 p-2.5 transition-all duration-200 active:scale-95 ${
                  card.matched
                    ? 'border-[#2c8a67] bg-[#ecfdf5] shadow-xs'
                    : isUp
                      ? 'border-[#d94b75] bg-white shadow-md'
                      : 'border-[#6d4c9c]/30 bg-gradient-to-br from-[#6d4c9c] to-[#4a326f] text-white shadow-sm hover:scale-[1.02]'
                }`}
              >
                {isUp ? (
                  <>
                    <div className="h-20 w-20 overflow-hidden rounded-full border border-[#e6dccf] bg-white p-1 sm:h-24 sm:w-24">
                      <img
                        src={CAT_PORTRAIT_IMAGES[card.cat.id]}
                        alt={card.cat.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="font-display mt-1.5 text-sm font-bold text-[#292130]">
                      {card.cat.name}
                    </div>
                    <div className="text-[11px] font-semibold text-[#6d4c9c]">
                      {card.cat.clan}
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center">
                    <Sparkles className="h-8 w-8 text-[#fde047]" />
                    <span className="mt-1 text-xs font-bold tracking-wide text-white/85">
                      StarClan
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {status === 'won' && (
          <div className="absolute inset-0 flex items-center justify-center rounded-3xl bg-[#292130]/55 p-6 backdrop-blur-xs">
            <div className="anim-pop-in w-full max-w-md rounded-3xl border border-[#e6dccf] bg-white p-7 text-center shadow-xl">
              <div className="text-xs font-bold text-[#2c8a67]">Sharp Warrior Memory!</div>
              <h3 className="font-display mt-1 text-2xl font-bold text-[#292130]">
                StarClan Word Gate Appears!
              </h3>
              <p className="mt-2 text-sm text-[#5d5368]">
                You matched all the Warrior Cats! Opening your StarClan Word Gate…
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
