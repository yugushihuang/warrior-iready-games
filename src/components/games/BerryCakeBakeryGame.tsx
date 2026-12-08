import { ArrowLeft, RotateCcw, Sparkles, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdventureLevel, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface BerryCakeBakeryGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

type PotionColor = 'berry' | 'moon' | 'honey' | 'mint' | 'lavender';

const POTION_STYLE: Record<PotionColor, { bg: string; shine: string; label: string }> = {
  berry: { bg: '#ec4899', shine: '#fbcfe8', label: 'Berry' },
  moon: { bg: '#38bdf8', shine: '#bae6fd', label: 'Moon' },
  honey: { bg: '#f59e0b', shine: '#fde68a', label: 'Honey' },
  mint: { bg: '#10b981', shine: '#a7f3d0', label: 'Mint' },
  lavender: { bg: '#8b5cf6', shine: '#ddd6fe', label: 'Star' },
};

const TUBE_CAP = 4;

// Guaranteed-solvable crisp 4-color + 2-empty-tube Water Sort puzzles!
const PUZZLE_PRESETS: PotionColor[][][] = [
  [
    ['berry', 'moon', 'honey', 'mint'],
    ['mint', 'berry', 'moon', 'honey'],
    ['honey', 'mint', 'berry', 'moon'],
    ['moon', 'honey', 'mint', 'berry'],
    [],
    [],
  ],
  [
    ['lavender', 'honey', 'berry', 'moon'],
    ['moon', 'lavender', 'honey', 'berry'],
    ['berry', 'moon', 'lavender', 'honey'],
    ['honey', 'berry', 'moon', 'lavender'],
    [],
    [],
  ],
  [
    ['mint', 'berry', 'mint', 'honey'],
    ['moon', 'honey', 'berry', 'moon'],
    ['berry', 'moon', 'honey', 'mint'],
    ['honey', 'mint', 'moon', 'berry'],
    [],
    [],
  ],
];

function cloneTubes(tubes: PotionColor[][]): PotionColor[][] {
  return tubes.map((t) => [...t]);
}

function isTubeSolved(tube: PotionColor[]): boolean {
  return tube.length === TUBE_CAP && tube.every((c) => c === tube[0]);
}

export function BerryCakeBakeryGame({
  level,
  realm,
  onGoalReached,
  onExit,
}: BerryCakeBakeryGameProps) {
  const [presetIdx, setPresetIdx] = useState(0);
  const [tubes, setTubes] = useState<PotionColor[][]>(() => cloneTubes(PUZZLE_PRESETS[0]));
  const [history, setHistory] = useState<PotionColor[][][]>([]);
  const [selectedTube, setSelectedTube] = useState<number | null>(null);
  const [status, setStatus] = useState<'playing' | 'won'>('playing');

  const finishedRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);

  const solvedCount = tubes.filter(isTubeSolved).length;

  useEffect(() => {
    return () => {
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, []);

  const finishRound = useCallback(
    (solved: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setStatus('won');
      playBattleSfx('victory');
      const stars = solved >= 4 ? 3 : solved >= 2 ? 2 : 1;
      finishTimerRef.current = window.setTimeout(() => onGoalReached(stars), 850);
    },
    [onGoalReached]
  );

  const handleTubeTap = (idx: number) => {
    if (finishedRef.current) return;

    if (selectedTube === null) {
      if (tubes[idx].length === 0) return;
      playBattleSfx('jump');
      setSelectedTube(idx);
      return;
    }

    if (selectedTube === idx) {
      setSelectedTube(null);
      return;
    }

    const src = tubes[selectedTube];
    const dst = tubes[idx];

    if (src.length === 0 || dst.length >= TUBE_CAP) {
      playBattleSfx('hurt');
      setSelectedTube(null);
      return;
    }

    const topColor = src[src.length - 1];
    const dstTop = dst.length > 0 ? dst[dst.length - 1] : null;
    if (dstTop !== null && dstTop !== topColor) {
      // Switch selection to tapped tube if it's non-empty so play feels super fluid!
      playBattleSfx('jump');
      setSelectedTube(idx);
      return;
    }

    // Pour all contiguous matching top layers that fit!
    const next = cloneTubes(tubes);
    let poured = 0;
    while (
      next[selectedTube].length > 0 &&
      next[selectedTube][next[selectedTube].length - 1] === topColor &&
      next[idx].length < TUBE_CAP
    ) {
      next[idx].push(next[selectedTube].pop()!);
      poured += 1;
    }

    if (poured > 0) {
      setHistory((h) => [...h.slice(-15), cloneTubes(tubes)]);
      setTubes(next);
      setSelectedTube(null);

      const newSolved = next.filter(isTubeSolved).length;
      if (isTubeSolved(next[idx])) {
        playBattleSfx('victory');
      } else {
        playBattleSfx('correct');
      }

      if (newSolved >= 4) {
        finishRound(newSolved);
      }
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || finishedRef.current) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setTubes(prev);
    setSelectedTube(null);
    playBattleSfx('jump');
  };

  const handleReset = () => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    finishedRef.current = false;
    const nextIdx = (presetIdx + 1) % PUZZLE_PRESETS.length;
    setPresetIdx(nextIdx);
    setTubes(cloneTubes(PUZZLE_PRESETS[nextIdx]));
    setHistory([]);
    setSelectedTube(null);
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
          <div className="text-xs font-bold text-[#6d4c9c]">
            Level {level.id} · {realm.name}
          </div>
          <div className="font-display text-lg font-bold text-[#292130]">{level.title}</div>
        </div>

        <div className="flex items-center gap-2.5 text-sm font-bold">
          <span className="inline-flex items-center gap-1.5 text-[#6d4c9c]">
            <Sparkles className="h-4 w-4 text-[#c98617]" />
            <span className="font-num">{solvedCount}/4 Sorted</span>
          </span>
          <button
            type="button"
            disabled={history.length === 0}
            onClick={handleUndo}
            aria-label="Undo pour"
            className="rounded-xl border border-[#e6dccf] bg-[#faf6f0] p-2 text-[#5d5368] hover:bg-[#f3ece2] disabled:opacity-40"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="New puzzle"
            className="rounded-xl border border-[#e6dccf] bg-[#faf6f0] p-2 text-[#5d5368] hover:bg-[#f3ece2]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Sparkling StarClan Apothecary Potion Sort Bench */}
      <div className="relative flex flex-1 flex-col items-center justify-center gap-6 rounded-3xl border border-[#e6dccf] bg-gradient-to-b from-[#2b1e4a] via-[#3b2963] to-[#261a42] p-6 text-white shadow-sm">
        <p className="text-center text-sm font-medium text-white/85">
          Tap a potion tube to lift it, then tap another tube to pour matching colors together!
        </p>

        <div className="grid grid-cols-3 gap-5 sm:grid-cols-6 sm:gap-6">
          {tubes.map((tube, idx) => {
            const isSelected = selectedTube === idx;
            const solved = isTubeSolved(tube);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleTubeTap(idx)}
                className={`group relative flex flex-col items-center transition-transform duration-200 ${
                  isSelected ? '-translate-y-5 scale-105' : 'hover:-translate-y-1'
                }`}
              >
                {/* Cork stopper when solved! */}
                <div
                  className={`mb-1 h-3.5 w-10 rounded-t-lg border-2 border-[#a87643] bg-[#d49b63] transition-opacity ${
                    solved ? 'opacity-100' : 'opacity-0'
                  }`}
                />

                {/* Glass Potion Vial */}
                <div
                  className={`relative flex h-48 w-16 flex-col-reverse overflow-hidden rounded-b-3xl rounded-t-xl border-[3px] bg-white/10 p-1.5 backdrop-blur-xs transition-all sm:h-52 sm:w-20 ${
                    isSelected
                      ? 'border-[#facc15] shadow-[0_0_24px_rgba(250,204,21,0.55)]'
                      : solved
                        ? 'border-[#34d399] shadow-[0_0_20px_rgba(52,211,153,0.4)]'
                        : 'border-white/45 group-hover:border-white/75'
                  }`}
                >
                  {tube.map((colorKey, layerIdx) => {
                    const st = POTION_STYLE[colorKey];
                    return (
                      <div
                        key={layerIdx}
                        style={{
                          background: `linear-gradient(180deg, ${st.shine} 0%, ${st.bg} 35%, ${st.bg} 100%)`,
                        }}
                        className={`h-1/4 w-full border-t border-white/25 transition-all duration-200 ${
                          layerIdx === 0 ? 'rounded-b-2xl' : ''
                        }`}
                      />
                    );
                  })}

                  {/* Glass highlight reflection */}
                  <div className="pointer-events-none absolute top-2 bottom-3 left-1.5 w-1.5 rounded-full bg-white/30" />
                </div>

                <div className="mt-2 text-xs font-bold text-white/80">
                  {solved ? 'Complete ★' : isSelected ? 'Pour...' : `Tube ${idx + 1}`}
                </div>
              </button>
            );
          })}
        </div>

        {status === 'won' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40">
            <div className="rounded-3xl border border-[#e6dccf] bg-white px-8 py-5 text-center shadow-xl">
              <div className="font-display text-2xl font-bold text-[#6d4c9c]">
                Master Potion Sorter!
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
