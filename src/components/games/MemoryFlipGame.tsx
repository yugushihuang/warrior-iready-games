import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdventureLevel, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface MemoryFlipGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

const SIZE = 4;

const TILE_STYLES: Record<number, { bg: string; text: string; label: string }> = {
  2: { bg: '#fef3c7', text: '#78350f', label: 'Kit' },
  4: { bg: '#fde68a', text: '#78350f', label: 'Paw' },
  8: { bg: '#fdba74', text: '#7c2d12', label: 'Leaf' },
  16: { bg: '#fb923c', text: '#ffffff', label: 'Amber' },
  32: { bg: '#f472b6', text: '#ffffff', label: 'Rose' },
  64: { bg: '#ec4899', text: '#ffffff', label: 'Ruby' },
  128: { bg: '#a855f7', text: '#ffffff', label: 'Star' },
  256: { bg: '#6366f1', text: '#ffffff', label: 'Moon' },
  512: { bg: '#14b8a6', text: '#ffffff', label: 'Clan' },
  1024: { bg: '#eab308', text: '#ffffff', label: 'Hero' },
  2048: { bg: '#dc2626', text: '#ffffff', label: 'Legend' },
};

function spawnRandomTile(board: number[][]): number[][] {
  const next = board.map((r) => [...r]);
  const empty: [number, number][] = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (next[r][c] === 0) empty.push([r, c]);
    }
  }
  if (empty.length > 0) {
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    next[r][c] = Math.random() < 0.8 ? 2 : 4;
  }
  return next;
}

function createInitialBoard(): number[][] {
  const empty = Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => 0));
  return spawnRandomTile(spawnRandomTile(empty));
}

function slideLine(line: number[]): { result: number[]; gained: number; moved: boolean } {
  const nonZero = line.filter((v) => v > 0);
  const merged: number[] = [];
  let gained = 0;
  for (let i = 0; i < nonZero.length; i++) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const val = nonZero[i] * 2;
      merged.push(val);
      gained += val;
      i += 1;
    } else {
      merged.push(nonZero[i]);
    }
  }
  while (merged.length < SIZE) merged.push(0);
  const moved = merged.some((v, idx) => v !== line[idx]);
  return { result: merged, gained, moved };
}

export function MemoryFlipGame({ level, realm, onGoalReached, onExit }: MemoryFlipGameProps) {
  const goalTile = Math.max(64, level.targetCount);
  const [board, setBoard] = useState<number[][]>(() => createInitialBoard());
  const [score, setScore] = useState(0);
  const [bestTile, setBestTile] = useState(4);
  const [status, setStatus] = useState<'playing' | 'won'>('playing');

  const finishedRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);
  const bestTileRef = useRef(4);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    return () => {
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, []);

  const finishRound = useCallback(
    (maxVal: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setStatus('won');
      playBattleSfx('victory');
      const stars = maxVal >= goalTile ? 3 : maxVal >= 32 ? 2 : 1;
      finishTimerRef.current = window.setTimeout(() => onGoalReached(stars), 850);
    },
    [goalTile, onGoalReached]
  );

  const handleMove = useCallback(
    (dir: 'up' | 'down' | 'left' | 'right') => {
      if (finishedRef.current) return;

      setBoard((prev) => {
        const next = prev.map((r) => [...r]);
        let anyMoved = false;
        let gainedTotal = 0;

        if (dir === 'left' || dir === 'right') {
          for (let r = 0; r < SIZE; r++) {
            const row = dir === 'left' ? next[r] : [...next[r]].reverse();
            const { result, gained, moved } = slideLine(row);
            if (moved) anyMoved = true;
            gainedTotal += gained;
            next[r] = dir === 'left' ? result : result.reverse();
          }
        } else {
          for (let c = 0; c < SIZE; c++) {
            const col = [next[0][c], next[1][c], next[2][c], next[3][c]];
            const ordered = dir === 'up' ? col : [...col].reverse();
            const { result, gained, moved } = slideLine(ordered);
            if (moved) anyMoved = true;
            gainedTotal += gained;
            const finalCol = dir === 'up' ? result : result.reverse();
            for (let r = 0; r < SIZE; r++) next[r][c] = finalCol[r];
          }
        }

        if (!anyMoved) return prev;

        const withNew = spawnRandomTile(next);
        let maxTile = 0;
        for (const r of withNew) for (const v of r) if (v > maxTile) maxTile = v;

        if (gainedTotal > 0) {
          playBattleSfx('correct');
          setScore((s) => s + gainedTotal);
        } else {
          playBattleSfx('jump');
        }

        if (maxTile > bestTileRef.current) {
          bestTileRef.current = maxTile;
          setBestTile(maxTile);
        }
        if (maxTile >= goalTile) {
          finishRound(maxTile);
        }
        return withNew;
      });
    },
    [finishRound, goalTile]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleMove('up');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleMove('down');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleMove('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleMove('right');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleMove]);

  const handleReset = () => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    finishedRef.current = false;
    bestTileRef.current = 4;
    setBoard(createInitialBoard());
    setScore(0);
    setBestTile(4);
    setStatus('playing');
  };

  return (
    <div className="flex w-full flex-1 flex-col">
      {/* Top HUD — Zero Timer */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e6dccf] bg-white px-5 py-3">
        <div>
          <div className="text-xs font-medium text-[#7f748c]">
            Level {level.id} · {realm.name}
          </div>
          <h2 className="font-display text-xl font-bold text-[#292130]">{level.title}</h2>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#6d4c9c]">
            <Sparkles className="h-4 w-4 text-[#c98617]" />
            <span className="font-num text-base">
              Best: {bestTile} / {goalTile} · Score {score}
            </span>
          </div>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Restart"
            className="rounded-xl border border-[#e6dccf] bg-[#faf6f0] p-2 text-[#5d5368] hover:bg-[#f3ece2]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onExit}
            className="whitespace-nowrap rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-4 py-2 text-sm font-semibold text-[#5d5368] hover:bg-[#f3ece2]"
          >
            Back to Map
          </button>
        </div>
      </div>

      {/* 2048 Swipe Board + Crisp iPad Direction Controls */}
      <div className="relative flex flex-1 flex-col items-center justify-center gap-5 rounded-3xl border border-[#e6dccf] bg-[#faf3e8] p-5 shadow-sm lg:flex-row lg:gap-10">
        <div
          onPointerDown={(e) => {
            touchStartRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e) => {
            if (!touchStartRef.current) return;
            const dx = e.clientX - touchStartRef.current.x;
            const dy = e.clientY - touchStartRef.current.y;
            touchStartRef.current = null;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
            if (Math.abs(dx) > Math.abs(dy)) {
              handleMove(dx > 0 ? 'right' : 'left');
            } else {
              handleMove(dy > 0 ? 'down' : 'up');
            }
          }}
          className="grid aspect-square w-full max-w-[380px] select-none grid-cols-4 gap-3 rounded-3xl border-4 border-[#d6c2a8] bg-[#c7b093] p-3 shadow-md touch-none"
        >
          {board.map((row, r) =>
            row.map((val, c) => {
              const st = TILE_STYLES[val];
              return (
                <div
                  key={`${r}-${c}`}
                  style={st ? { backgroundColor: st.bg, color: st.text } : undefined}
                  className={`flex flex-col items-center justify-center rounded-2xl transition-all duration-150 ${
                    val > 0 ? 'shadow-sm' : 'bg-[#e3d3be]'
                  }`}
                >
                  {val > 0 && (
                    <>
                      <span className="font-num text-2xl font-black sm:text-3xl">{val}</span>
                      <span className="text-[11px] font-bold opacity-80">{st?.label}</span>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Tactile Arrow Pad for effortless iPad tapping too */}
        <div className="flex flex-col items-center gap-2">
          <div className="mb-1 text-xs font-semibold text-[#5d5368]">
            Swipe board or tap arrows to merge matching numbers!
          </div>
          <button
            type="button"
            onClick={() => handleMove('up')}
            aria-label="Slide Up"
            className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#e6dccf] bg-white text-[#292130] shadow-xs active:scale-95"
          >
            <ArrowUp className="h-6 w-6" />
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleMove('left')}
              aria-label="Slide Left"
              className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#e6dccf] bg-white text-[#292130] shadow-xs active:scale-95"
            >
              <ArrowLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => handleMove('down')}
              aria-label="Slide Down"
              className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#e6dccf] bg-white text-[#292130] shadow-xs active:scale-95"
            >
              <ArrowDown className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => handleMove('right')}
              aria-label="Slide Right"
              className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#e6dccf] bg-white text-[#292130] shadow-xs active:scale-95"
            >
              <ArrowRight className="h-6 w-6" />
            </button>
          </div>
        </div>

        {status === 'won' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#292130]/35">
            <div className="rounded-3xl border border-[#e6dccf] bg-white px-8 py-5 text-center shadow-xl">
              <div className="font-display text-2xl font-bold text-[#6d4c9c]">
                2048 Clan Gem Master!
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
