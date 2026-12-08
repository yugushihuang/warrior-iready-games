import { ArrowLeft, RotateCcw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdventureLevel, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface FlowerCrownWeaveGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

type CritterKind = 'mouse' | 'golden' | 'hedgehog';

interface BurrowSlot {
  kind: CritterKind | null;
  bonked: boolean;
  popup: string | null;
}

const BURROW_COUNT = 9;

export function FlowerCrownWeaveGame({
  level,
  realm,
  onGoalReached,
  onExit,
}: FlowerCrownWeaveGameProps) {
  const goalCatch = Math.max(16, level.targetCount);
  const [burrows, setBurrows] = useState<BurrowSlot[]>(() =>
    Array.from({ length: BURROW_COUNT }, () => ({ kind: null, bonked: false, popup: null }))
  );
  const [caught, setCaught] = useState(0);
  const [streak, setStreak] = useState(0);
  const [status, setStatus] = useState<'playing' | 'won'>('playing');

  const finishedRef = useRef(false);
  const caughtRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const finishTimerRef = useRef<number | null>(null);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, []);

  const finishRound = useCallback(
    (finalCaught: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      clearTimers();
      setStatus('won');
      playBattleSfx('victory');
      const stars =
        finalCaught >= goalCatch ? 3 : finalCaught >= Math.ceil(goalCatch * 0.55) ? 2 : 1;
      finishTimerRef.current = window.setTimeout(() => onGoalReached(stars), 850);
    },
    [goalCatch, onGoalReached]
  );

  // Lively Whack-a-Mouse pop-up scheduler!
  useEffect(() => {
    if (status !== 'playing') return;
    const diffScale = Math.max(0.6, Math.min(1.35, level.speedScale));

    const spawnOne = () => {
      if (finishedRef.current) return;
      const idx = Math.floor(Math.random() * BURROW_COUNT);
      const roll = Math.random();
      const kind: CritterKind =
        roll < 0.18 ? 'golden' : roll < (diffScale < 0.85 ? 0.25 : 0.30) ? 'hedgehog' : 'mouse';
      const stayMs = Math.round((kind === 'golden' ? 1320 : 1780) / diffScale);

      setBurrows((prev) => {
        if (prev[idx].kind !== null) return prev;
        const next = [...prev];
        next[idx] = { kind, bonked: false, popup: null };
        return next;
      });

      const hideId = window.setTimeout(() => {
        setBurrows((prev) => {
          const next = [...prev];
          if (!next[idx].bonked) {
            next[idx] = { kind: null, bonked: false, popup: null };
          }
          return next;
        });
      }, stayMs);
      timersRef.current.push(hideId);
    };

    const intervalId = window.setInterval(spawnOne, Math.round(680 / diffScale));
    spawnOne();
    return () => {
      window.clearInterval(intervalId);
      clearTimers();
    };
  }, [status, level.speedScale]);

  const handleTapBurrow = (idx: number) => {
    if (finishedRef.current) return;
    const slot = burrows[idx];
    if (!slot.kind || slot.bonked) return;

    if (slot.kind === 'hedgehog') {
      playBattleSfx('hurt');
      setStreak(0);
      setBurrows((prev) => {
        const next = [...prev];
        next[idx] = { kind: 'hedgehog', bonked: true, popup: 'Prickly!' };
        return next;
      });
    } else {
      const gain = slot.kind === 'golden' ? 2 : 1;
      const newCaught = caughtRef.current + gain;
      caughtRef.current = newCaught;
      setCaught(newCaught);
      setStreak((s) => s + 1);
      playBattleSfx(slot.kind === 'golden' ? 'victory' : 'correct');

      setBurrows((prev) => {
        const next = [...prev];
        next[idx] = {
          kind: slot.kind,
          bonked: true,
          popup: gain === 2 ? '+2 Golden!' : '+1 Caught!',
        };
        return next;
      });

      if (newCaught >= goalCatch) {
        finishRound(newCaught);
      }
    }

    const clearId = window.setTimeout(() => {
      setBurrows((prev) => {
        const next = [...prev];
        next[idx] = { kind: null, bonked: false, popup: null };
        return next;
      });
    }, 340);
    timersRef.current.push(clearId);
  };

  const handleReset = () => {
    clearTimers();
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    finishedRef.current = false;
    caughtRef.current = 0;
    setCaught(0);
    setStreak(0);
    setBurrows(
      Array.from({ length: BURROW_COUNT }, () => ({ kind: null, bonked: false, popup: null }))
    );
    setStatus('playing');
  };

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
          <div className="text-xs font-bold text-[#2c8a67]">
            Level {level.id} · {realm.name}
          </div>
          <div className="font-display text-lg font-bold text-[#292130]">{level.title}</div>
        </div>

        <div className="flex items-center gap-3 text-sm font-bold">
          <span className="inline-flex items-center gap-1.5 text-[#d94b75]">
            <Sparkles className="h-4 w-4 text-[#c98617]" />
            <span className="font-num">
              {caught}/{goalCatch} Mice
            </span>
          </span>
          {streak >= 4 && (
            <span className="text-xs font-bold text-[#2c8a67]">· {streak}x Streak!</span>
          )}
          <button
            type="button"
            onClick={handleReset}
            aria-label="Restart"
            className="rounded-xl border border-[#e6dccf] bg-[#faf6f0] p-2 text-[#5d5368] hover:bg-[#f3ece2]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 3x3 Lush Mossy Meadow Burrows */}
      <div className="relative flex flex-1 flex-col items-center justify-center gap-5 rounded-3xl border border-[#cde0c5] bg-gradient-to-b from-[#d8f1cc] via-[#b8e2a4] to-[#8ac573] p-5 shadow-sm">
        <p className="text-center text-sm font-bold text-[#294d27]">
          Tap sneaking mice &amp; golden mice (+2) fast · Don’t bonk sleepy hedgehogs!
        </p>

        <div className="grid w-full max-w-[560px] grid-cols-3 gap-4 sm:gap-6">
          {burrows.map((slot, idx) => (
            <button
              key={idx}
              type="button"
              onPointerDown={() => handleTapBurrow(idx)}
              className="relative flex h-28 flex-col items-center justify-end overflow-hidden rounded-3xl border-2 border-[#6ba656] bg-[#9ad284]/70 pb-3 shadow-inner transition-transform active:scale-95 sm:h-32"
            >
              {/* Pop-up Critter */}
              <div
                className={`mb-2 flex flex-col items-center transition-all duration-150 ${
                  slot.kind ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-14 scale-75 opacity-0'
                }`}
              >
                {slot.kind === 'mouse' && (
                  <div className="flex flex-col items-center">
                    <span className="text-4xl sm:text-5xl">🐭</span>
                  </div>
                )}
                {slot.kind === 'golden' && (
                  <div className="flex flex-col items-center">
                    <span className="text-4xl drop-shadow-[0_0_12px_rgba(250,204,21,0.95)] sm:text-5xl">
                      🐹
                    </span>
                  </div>
                )}
                {slot.kind === 'hedgehog' && (
                  <div className="flex flex-col items-center">
                    <span className="text-4xl sm:text-5xl">🦔</span>
                  </div>
                )}
              </div>

              {/* Mossy Burrow Rim */}
              <div className="h-6 w-4/5 rounded-full border-2 border-[#5c4028] bg-[#785334] shadow-inner" />

              {/* Instant Paw Splash Popup */}
              {slot.popup && (
                <div
                  className={`pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-xl px-2.5 py-0.5 text-xs font-black shadow-md ${
                    slot.kind === 'hedgehog'
                      ? 'bg-[#f43f5e] text-white'
                      : 'bg-[#facc15] text-[#292130]'
                  }`}
                >
                  {slot.popup}
                </div>
              )}
            </button>
          ))}
        </div>

        {status === 'won' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#292130]/35">
            <div className="rounded-3xl border border-[#e6dccf] bg-white px-8 py-5 text-center shadow-xl">
              <div className="font-display text-2xl font-bold text-[#2c8a67]">
                Swift Hunter Champion!
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
