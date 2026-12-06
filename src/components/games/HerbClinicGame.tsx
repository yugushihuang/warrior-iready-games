import { CheckCircle2, Clock, Heart, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ADVENTURE_CATS,
  AdventureLevel,
  CAT_PORTRAIT_IMAGES,
  RealmInfo,
} from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface HerbClinicGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

type RemedyHerb = 'marigold' | 'catmint' | 'cobweb' | 'honey' | 'poppy' | 'watermint';

interface HerbDef {
  id: RemedyHerb;
  name: string;
  color: string;
  bg: string;
  use: string;
}

const HERBS: HerbDef[] = [
  { id: 'marigold', name: 'Marigold', color: '#d97706', bg: '#fef3c7', use: 'Heals sore paws' },
  { id: 'catmint', name: 'Catmint', color: '#15803d', bg: '#dcfce7', use: 'Cures greencough' },
  { id: 'cobweb', name: 'Cobweb', color: '#475569', bg: '#f1f5f9', use: 'Wraps scratches' },
  { id: 'honey', name: 'Sweet Honey', color: '#ea580c', bg: '#ffedd5', use: 'Soothes sore throats' },
  { id: 'poppy', name: 'Poppy Seed', color: '#be185d', bg: '#fce7f3', use: 'Brings calm sleep' },
  { id: 'watermint', name: 'Watermint', color: '#0369a1', bg: '#e0f2fe', use: 'Calms bellyaches' },
];

interface PatientOrder {
  ailment: string;
  symptom: string;
  recipe: RemedyHerb[];
}

const ORDERS: PatientOrder[] = [
  {
    ailment: 'Thorn Scratch',
    symptom: 'Stepped on a prickly forest twig!',
    recipe: ['marigold', 'cobweb'],
  },
  {
    ailment: 'Greencough Sneezes',
    symptom: 'Shivering with a cough and sore throat!',
    recipe: ['catmint', 'honey'],
  },
  {
    ailment: 'Tummy Grumble',
    symptom: 'Ate too many sour meadow berries!',
    recipe: ['watermint', 'honey'],
  },
  {
    ailment: 'Restless Night',
    symptom: 'Needs sweet dreams and calm paws!',
    recipe: ['poppy', 'marigold'],
  },
  {
    ailment: 'River Chill',
    symptom: 'Caught a chilly splash by the stream!',
    recipe: ['catmint', 'watermint', 'honey'],
  },
  {
    ailment: 'Bramble Scrape',
    symptom: 'Scraped a shoulder leaping over logs!',
    recipe: ['marigold', 'cobweb', 'poppy'],
  },
];

const ROUND_SECONDS = 60;

export function HerbClinicGame({
  level,
  realm,
  onGoalReached,
  onExit,
}: HerbClinicGameProps) {
  const goalPatients = Math.min(6, Math.max(4, level.targetCount > 6 ? 5 : level.targetCount));

  const patientQueue = useMemo(() => {
    return Array.from({ length: goalPatients + 2 }, (_, idx) => ({
      cat: ADVENTURE_CATS[(idx + level.id) % ADVENTURE_CATS.length],
      order: ORDERS[(idx + level.id) % ORDERS.length],
    }));
  }, [goalPatients, level.id]);

  const [patientIdx, setPatientIdx] = useState(0);
  const [bowl, setBowl] = useState<RemedyHerb[]>([]);
  const [healedCount, setHealedCount] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [status, setStatus] = useState<'playing' | 'won'>('playing');
  const [feedback, setFeedback] = useState<{ kind: 'idle' | 'good' | 'oops'; text: string }>({
    kind: 'idle',
    text: 'Tap the exact herbs shown on the prescription, then tap Heal Clanmate!',
  });

  const current = patientQueue[patientIdx % patientQueue.length];
  const healedCountRef = useRef(0);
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
      const c = healedCountRef.current;
      const stars = c >= goalPatients - 1 ? 3 : c >= 2 ? 2 : 1;
      finishRound(stars);
    }
  }, [status, secondsLeft, goalPatients]);

  const handleAddHerb = (herbId: RemedyHerb) => {
    if (status !== 'playing' || bowl.length >= 4) return;
    playBattleSfx('correct');
    setBowl((prev) => [...prev, herbId]);
  };

  const handleHeal = () => {
    if (status !== 'playing' || bowl.length === 0) return;
    const needed = [...current.order.recipe].sort().join(',');
    const mixed = [...bowl].sort().join(',');

    if (needed === mixed) {
      const nextHealed = healedCount + 1;
      healedCountRef.current = nextHealed;
      setHealedCount(nextHealed);
      setBowl([]);
      setFeedback({
        kind: 'good',
        text: `Purr-fect! ${current.cat.name} feels all better!`,
      });
      if (nextHealed >= goalPatients) {
        finishRound(3);
      } else {
        playBattleSfx('victory');
        setPatientIdx((i) => i + 1);
      }
    } else {
      playBattleSfx('hurt');
      setBowl([]);
      setFeedback({
        kind: 'oops',
        text: 'Oops! Empty bowl and check the exact herbs listed for this patient!',
      });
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

          <div className="flex items-center gap-1.5 text-sm font-bold text-[#2c8a67]">
            <Heart className="h-4 w-4 fill-current" />
            <span className="font-num text-base">
              {healedCount}/{goalPatients} Healed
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

      {/* Main Clinic Stage */}
      <div className="relative grid flex-1 grid-cols-1 gap-5 lg:grid-cols-[1fr_1.15fr]">
        {/* Left Patient Bed */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#e6dccf] bg-white p-6">
          <div className="flex flex-col items-center text-center">
            <div className="text-xs font-bold uppercase tracking-wide text-[#6d4c9c]">
              Medicine Den Patient #{patientIdx + 1}
            </div>
            <div className="mt-3 h-36 w-36 overflow-hidden rounded-full border-4 border-[#f3ece2] bg-[#faf6f0] p-1.5">
              <img
                src={CAT_PORTRAIT_IMAGES[current.cat.id]}
                alt={current.cat.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </div>
            <h3 className="font-display mt-3 text-2xl font-bold text-[#292130]">
              {current.cat.name}
            </h3>
            <p className="text-xs font-semibold text-[#d94b75]">
              {current.order.ailment} — {current.order.symptom}
            </p>

            {/* Exact Recipe Prescription */}
            <div className="mt-5 w-full rounded-2xl border border-[#e6dccf] bg-[#faf6f0] p-4">
              <div className="text-xs font-bold uppercase tracking-wide text-[#7f748c]">
                Needed Healing Herbs
              </div>
              <div className="mt-3 flex flex-wrap justify-center gap-2.5">
                {current.order.recipe.map((hId, i) => {
                  const meta = HERBS.find((h) => h.id === hId)!;
                  const alreadyInBowl = bowl.includes(hId);
                  return (
                    <span
                      key={`${hId}-${i}`}
                      style={{ backgroundColor: meta.bg, color: meta.color }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 px-3.5 py-2 text-sm font-bold"
                    >
                      {alreadyInBowl && <CheckCircle2 className="h-4 w-4" />}
                      {meta.name}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          <div
            className={`mt-4 rounded-2xl border p-3.5 text-center text-sm font-semibold ${
              feedback.kind === 'good'
                ? 'border-[#2c8a67]/40 bg-[#ecfdf5] text-[#1e5c45]'
                : feedback.kind === 'oops'
                  ? 'border-[#d94b75]/40 bg-[#fff1f4] text-[#9f264b]'
                  : 'border-[#e6dccf] bg-[#faf6f0] text-[#5d5368]'
            }`}
          >
            {feedback.text}
          </div>
        </div>

        {/* Right Herb Shelf & Mixing Bowl */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#e6dccf] bg-white p-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-[#2c8a67]">
              Cinderpelt’s Herb Shelf — Tap to Add
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {HERBS.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => handleAddHerb(h.id)}
                  style={{ backgroundColor: h.bg }}
                  className="flex flex-col items-start rounded-2xl border-2 border-black/5 p-4 text-left transition-transform hover:scale-[1.03] active:scale-95"
                >
                  <span style={{ color: h.color }} className="font-display text-lg font-bold">
                    {h.name}
                  </span>
                  <span className="mt-1 text-xs font-medium text-[#5d5368]">{h.use}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Mortar Mixing Bowl */}
          <div className="mt-6 rounded-2xl border border-[#e6dccf] bg-[#faf6f0] p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-wide text-[#5d5368]">
                Your Mixing Bowl ({bowl.length} herbs)
              </span>
              {bowl.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBowl([])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#d94b75] hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear Bowl
                </button>
              )}
            </div>

            <div className="mt-3 flex min-h-[48px] flex-wrap items-center gap-2">
              {bowl.length === 0 ? (
                <span className="text-sm text-[#7f748c]">
                  Tap herbs above to place them in your wooden bowl…
                </span>
              ) : (
                bowl.map((hId, idx) => {
                  const meta = HERBS.find((h) => h.id === hId)!;
                  return (
                    <span
                      key={`${hId}-${idx}`}
                      style={{ backgroundColor: meta.bg, color: meta.color }}
                      className="rounded-xl border border-black/10 px-3 py-1.5 text-sm font-bold"
                    >
                      {meta.name}
                    </span>
                  );
                })
              )}
            </div>

            <button
              type="button"
              disabled={bowl.length === 0 || status !== 'playing'}
              onClick={handleHeal}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2c8a67] px-6 py-4 text-base font-bold text-white transition-transform hover:bg-[#227053] active:scale-95 disabled:opacity-45"
            >
              <Sparkles className="h-5 w-5" />
              Brew Poultice &amp; Heal {current.cat.name}!
            </button>
          </div>
        </div>

        {/* Won Overlay */}
        {status === 'won' && (
          <div className="absolute inset-0 flex items-center justify-center rounded-3xl bg-[#292130]/55 p-6 backdrop-blur-xs">
            <div className="anim-pop-in w-full max-w-md rounded-3xl border border-[#e6dccf] bg-white p-7 text-center shadow-xl">
              <div className="text-xs font-bold text-[#2c8a67]">Master Medicine Cat!</div>
              <h3 className="font-display mt-1 text-2xl font-bold text-[#292130]">
                StarClan Word Gate Appears!
              </h3>
              <p className="mt-2 text-sm text-[#5d5368]">
                Every Clanmate is purring again! Opening your StarClan Word Gate…
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
