import { ArrowLeft, Flower2, RotateCcw, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AdventureLevel, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface FlowerCrownWeaveGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  onGoalReached: (stars: number) => void;
  onExit: () => void;
}

type BloomId = 'rose' | 'daisy' | 'lavender' | 'marigold' | 'stargem';

interface BloomType {
  id: BloomId;
  name: string;
  color: string;
  center: string;
  emoji: string;
}

const BLOOMS: BloomType[] = [
  { id: 'rose', name: 'Wild Rose', color: '#f472b6', center: '#be185d', emoji: '🌸' },
  { id: 'daisy', name: 'White Daisy', color: '#ffffff', center: '#f59e0b', emoji: '🌼' },
  { id: 'lavender', name: 'Moon Lavender', color: '#c084fc', center: '#6b21a8', emoji: '🪻' },
  { id: 'marigold', name: 'Sun Marigold', color: '#fbbf24', center: '#b45309', emoji: '🌻' },
  { id: 'stargem', name: 'Star Jewel', color: '#7dd3fc', center: '#1d4ed8', emoji: '💎' },
];

const CROWN_BLUEPRINTS: { title: string; recipient: string; pattern: BloomId[] }[] = [
  {
    title: 'Sunlit Daisy Crown',
    recipient: 'Bluestar',
    pattern: ['daisy', 'rose', 'daisy', 'rose', 'daisy', 'rose'],
  },
  {
    title: 'Moonpool Blossom Halo',
    recipient: 'Silverstream',
    pattern: ['lavender', 'stargem', 'lavender', 'rose', 'lavender', 'stargem'],
  },
  {
    title: 'Golden Marigold Wreath',
    recipient: 'Spottedleaf',
    pattern: ['marigold', 'daisy', 'marigold', 'lavender', 'marigold', 'daisy'],
  },
  {
    title: 'Silverpelt Queen Crown',
    recipient: 'Leafstar',
    pattern: ['stargem', 'rose', 'marigold', 'stargem', 'rose', 'marigold'],
  },
];

// 6 positions evenly around a flower crown ring
const CROWN_SLOTS = [
  { x: 50, y: 16 },
  { x: 78, y: 34 },
  { x: 78, y: 66 },
  { x: 50, y: 84 },
  { x: 22, y: 66 },
  { x: 22, y: 34 },
];

export function FlowerCrownWeaveGame({
  level,
  realm,
  onGoalReached,
  onExit,
}: FlowerCrownWeaveGameProps) {
  const goalCrowns = Math.min(CROWN_BLUEPRINTS.length, Math.max(3, level.targetCount));
  const [crownIdx, setCrownIdx] = useState(0);
  const [wovenCount, setWovenCount] = useState(0);
  const [placedSlots, setPlacedSlots] = useState<(BloomId | null)[]>([
    null,
    null,
    null,
    null,
    null,
    null,
  ]);
  const [selectedBloom, setSelectedBloom] = useState<BloomId>('daisy');
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [status, setStatus] = useState<'playing' | 'won'>('playing');
  const [hintText, setHintText] = useState('Pick a bloom from the basket, then tap the matching glowing spot on the crown!');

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
    const stars = wovenCount >= goalCrowns ? 3 : wovenCount >= 2 ? 2 : 1;
    const t = window.setTimeout(() => onGoalReached(stars), 500);
    timersRef.current.push(t);
  }, [secondsLeft, status, wovenCount, goalCrowns, onGoalReached]);

  const currentBlueprint = CROWN_BLUEPRINTS[crownIdx % CROWN_BLUEPRINTS.length];

  const handlePlaceAtSlot = (slotIdx: number) => {
    if (status !== 'playing' || hasCompletedRef.current) return;
    if (placedSlots[slotIdx]) return;

    const neededBloom = currentBlueprint.pattern[slotIdx];
    if (selectedBloom !== neededBloom) {
      playBattleSfx('hurt');
      const neededObj = BLOOMS.find((b) => b.id === neededBloom);
      setHintText(`That spot needs a ${neededObj?.name} ${neededObj?.emoji}! Select it below first.`);
      return;
    }

    playBattleSfx('correct');
    const nextSlots = [...placedSlots];
    nextSlots[slotIdx] = selectedBloom;
    setPlacedSlots(nextSlots);

    const allFilled = nextSlots.every(Boolean);
    if (allFilled) {
      playBattleSfx('victory');
      const nextWoven = wovenCount + 1;
      setWovenCount(nextWoven);
      setHintText(`Gorgeous! ${currentBlueprint.recipient} loves her ${currentBlueprint.title}!`);

      if (nextWoven >= goalCrowns) {
        hasCompletedRef.current = true;
        clearTimers();
        setStatus('won');
        const t = window.setTimeout(() => onGoalReached(3), 850);
        timersRef.current.push(t);
      } else {
        const t = window.setTimeout(() => {
          setCrownIdx((c) => c + 1);
          setPlacedSlots([null, null, null, null, null, null]);
          setHintText('Pick a bloom from the basket, then tap the matching spot on the wreath!');
        }, 850);
        timersRef.current.push(t);
      }
    } else {
      setHintText('Lovely petal! Keep weaving the rest of the crown!');
    }
  };

  const handleReset = () => {
    clearTimers();
    hasCompletedRef.current = false;
    setCrownIdx(0);
    setWovenCount(0);
    setPlacedSlots([null, null, null, null, null, null]);
    setSecondsLeft(60);
    setStatus('playing');
    setHintText('Pick a bloom from the basket, then tap the matching glowing spot on the crown!');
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
          <div className="text-xs font-bold text-[#d94b75]">
            Level {level.id} · {realm.name}
          </div>
          <div className="font-display text-lg font-bold text-[#292130]">{level.title}</div>
        </div>

        <div className="flex items-center gap-3 text-sm font-bold">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#fff5f7] px-3 py-1.5 text-[#d94b75]">
            <Flower2 className="h-4 w-4" />
            <span className="font-num">
              {wovenCount}/{goalCrowns}
            </span>
          </span>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Restart crown loom"
            className="rounded-xl border border-[#e6dccf] p-2 text-[#5d5368] hover:bg-[#faf6f0]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Crown Weaving Studio */}
      <div className="flex flex-1 flex-col items-center justify-between gap-4 rounded-3xl border border-[#e6dccf] bg-gradient-to-b from-[#fdf6fa] via-[#fbf7ee] to-[#f2f7ec] p-5">
        <div className="text-center">
          <div className="text-xs font-bold text-[#6d4c9c]">
            Weaving for {currentBlueprint.recipient}
          </div>
          <h2 className="font-display text-2xl font-bold text-[#292130]">
            {currentBlueprint.title}
          </h2>
          <p className="mt-1 text-sm font-medium text-[#5d5368]">{hintText}</p>
        </div>

        {/* Circular Woven Vine Wreath */}
        <div className="relative h-64 w-64 select-none sm:h-72 sm:w-72">
          <svg viewBox="0 0 200 200" className="h-full w-full">
            <circle
              cx="100"
              cy="100"
              r="72"
              fill="none"
              stroke="#5b8a4b"
              strokeWidth="12"
            />
            <circle
              cx="100"
              cy="100"
              r="72"
              fill="none"
              stroke="#84b86a"
              strokeWidth="4"
              strokeDasharray="10 8"
            />
          </svg>

          {/* Center sparkle badge */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <Sparkles className="h-7 w-7 text-[#d94b75]" />
            <span className="font-display mt-1 text-sm font-bold text-[#4a3f55]">
              {placedSlots.filter(Boolean).length}/6 Blooms
            </span>
          </div>

          {/* 6 Interactive Crown Spots */}
          {CROWN_SLOTS.map((pos, idx) => {
            const placed = placedSlots[idx];
            const targetId = currentBlueprint.pattern[idx];
            const targetBloom = BLOOMS.find((b) => b.id === targetId)!;
            const placedBloom = placed ? BLOOMS.find((b) => b.id === placed) : null;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handlePlaceAtSlot(idx)}
                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                className={`absolute flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-2 transition-all active:scale-90 sm:h-16 sm:w-16 ${
                  placedBloom
                    ? 'scale-105 border-[#d94b75] bg-white shadow-md'
                    : selectedBloom === targetId
                      ? 'animate-pulse border-[#d94b75] bg-white/95 shadow-sm'
                      : 'border-dashed border-[#a698b0] bg-white/85 hover:bg-white'
                }`}
              >
                {placedBloom ? (
                  <span className="text-2xl sm:text-3xl">{placedBloom.emoji}</span>
                ) : (
                  <span className="text-xl opacity-45">{targetBloom.emoji}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Bloom Basket Picker */}
        <div className="w-full max-w-2xl rounded-2xl border border-[#e6dccf] bg-white p-4 shadow-xs">
          <div className="mb-2.5 text-center text-xs font-bold text-[#6d4c9c]">
            Flower & Charm Basket — Tap a Bloom to Pick It Up
          </div>
          <div className="grid grid-cols-5 gap-2">
            {BLOOMS.map((b) => {
              const active = selectedBloom === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    playBattleSfx('correct');
                    setSelectedBloom(b.id);
                  }}
                  className={`flex flex-col items-center rounded-xl border-2 px-2 py-2.5 text-center transition-all ${
                    active
                      ? 'border-[#d94b75] bg-[#fff5f7] shadow-xs'
                      : 'border-[#f0e7db] bg-[#faf6f0] hover:border-[#d94b75]/40'
                  }`}
                >
                  <span className="text-2xl">{b.emoji}</span>
                  <span className="mt-1 text-[11px] font-bold text-[#292130]">{b.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
