import { Clock, Lightbulb, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdventureLevel, LangMode, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface HerbMatchGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  lang: LangMode;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

type HerbKind = 'marigold' | 'catmint' | 'moonstone' | 'berry' | 'honey' | 'feather';

const ALL_HERBS: HerbKind[] = [
  'marigold',
  'catmint',
  'moonstone',
  'berry',
  'honey',
  'feather',
];

const HERB_META: Record<
  HerbKind,
  { name: string; zh: string; bg: string; border: string }
> = {
  marigold: { name: 'Marigold', zh: '金盏花', bg: '#fef3c7', border: '#f59e0b' },
  catmint: { name: 'Catmint', zh: '猫薄荷', bg: '#dcfce7', border: '#22c55e' },
  moonstone: { name: 'Moonstone', zh: '月光石', bg: '#e0f2fe', border: '#0ea5e9' },
  berry: { name: 'Juniper', zh: '浆果', bg: '#fce7f3', border: '#ec4899' },
  honey: { name: 'Honey', zh: '蜂蜜', bg: '#ffedd5', border: '#f97316' },
  feather: { name: 'Feather', zh: '星羽', bg: '#f3e8ff', border: '#a855f7' },
};

const GRID_SIZE = 6;
const ROUND_SECONDS = 60;

interface Cell {
  id: number;
  kind: HerbKind;
}

let nextCellUid = 1;

function randomHerb(): HerbKind {
  return ALL_HERBS[Math.floor(Math.random() * ALL_HERBS.length)];
}

function findMatches(board: Cell[][]): Set<string> {
  const matched = new Set<string>();
  // Horizontal
  for (let r = 0; r < GRID_SIZE; r++) {
    let run = 1;
    for (let c = 1; c < GRID_SIZE; c++) {
      if (board[r][c].kind === board[r][c - 1].kind) {
        run += 1;
      } else {
        if (run >= 3) {
          for (let k = c - run; k < c; k++) matched.add(`${r},${k}`);
        }
        run = 1;
      }
    }
    if (run >= 3) {
      for (let k = GRID_SIZE - run; k < GRID_SIZE; k++) matched.add(`${r},${k}`);
    }
  }
  // Vertical
  for (let c = 0; c < GRID_SIZE; c++) {
    let run = 1;
    for (let r = 1; r < GRID_SIZE; r++) {
      if (board[r][c].kind === board[r - 1][c].kind) {
        run += 1;
      } else {
        if (run >= 3) {
          for (let k = r - run; k < r; k++) matched.add(`${k},${c}`);
        }
        run = 1;
      }
    }
    if (run >= 3) {
      for (let k = GRID_SIZE - run; k < GRID_SIZE; k++) matched.add(`${k},${c}`);
    }
  }
  return matched;
}

function findFirstValidMove(board: Cell[][]): [string, string] | null {
  const trySwap = (r1: number, c1: number, r2: number, c2: number) => {
    const copy = board.map((row) => row.slice());
    const tmp = copy[r1][c1];
    copy[r1][c1] = copy[r2][c2];
    copy[r2][c2] = tmp;
    return findMatches(copy).size > 0;
  };

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (c + 1 < GRID_SIZE && trySwap(r, c, r, c + 1)) {
        return [`${r},${c}`, `${r},${c + 1}`];
      }
      if (r + 1 < GRID_SIZE && trySwap(r, c, r + 1, c)) {
        return [`${r},${c}`, `${r + 1},${c}`];
      }
    }
  }
  return null;
}

function createCleanBoard(): Cell[][] {
  for (let attempt = 0; attempt < 30; attempt++) {
    const board: Cell[][] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      const row: Cell[] = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        let kind = randomHerb();
        while (
          (c >= 2 && row[c - 1].kind === kind && row[c - 2].kind === kind) ||
          (r >= 2 && board[r - 1][c].kind === kind && board[r - 2][c].kind === kind)
        ) {
          kind = randomHerb();
        }
        row.push({ id: nextCellUid++, kind });
      }
      board.push(row);
    }
    if (findFirstValidMove(board)) return board;
  }
  return Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => ({ id: nextCellUid++, kind: randomHerb() }))
  );
}

function HerbIcon({ kind, className = 'w-9 h-9' }: { kind: HerbKind; className?: string }) {
  if (kind === 'marigold') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <ellipse
            key={deg}
            cx="24"
            cy="12"
            rx="5.2"
            ry="9"
            fill="#fbbf24"
            stroke="#d97706"
            strokeWidth="1.2"
            transform={`rotate(${deg} 24 24)`}
          />
        ))}
        <circle cx="24" cy="24" r="7.5" fill="#ea580c" />
        <circle cx="22" cy="22" r="2.2" fill="#fef08a" />
      </svg>
    );
  }
  if (kind === 'catmint') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <path
          d="M 10 36 C 10 16, 26 8, 39 10 C 38 26, 28 38, 10 36 Z"
          fill="#34d399"
          stroke="#15803d"
          strokeWidth="2.2"
        />
        <path d="M 10 36 Q 24 24 36 12" stroke="#14532d" strokeWidth="2" fill="none" />
        <path d="M 20 27 L 20 17 M 27 21 L 34 22" stroke="#14532d" strokeWidth="1.6" fill="none" />
      </svg>
    );
  }
  if (kind === 'moonstone') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <polygon
          points="24,6 38,18 32,40 16,40 10,18"
          fill="#38bdf8"
          stroke="#0369a1"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <polygon points="24,6 32,18 24,36 16,18" fill="#bae6fd" opacity="0.82" />
        <circle cx="20" cy="16" r="2.5" fill="#ffffff" />
      </svg>
    );
  }
  if (kind === 'berry') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <path d="M 24 14 Q 28 8 34 10" stroke="#15803d" strokeWidth="2.5" fill="none" />
        <circle cx="17" cy="28" r="8.5" fill="#ec4899" stroke="#9d174d" strokeWidth="1.8" />
        <circle cx="31" cy="28" r="8.5" fill="#f43f5e" stroke="#9d174d" strokeWidth="1.8" />
        <circle cx="24" cy="21" r="8.5" fill="#f472b6" stroke="#9d174d" strokeWidth="1.8" />
        <circle cx="21" cy="18" r="2.3" fill="#ffffff" opacity="0.8" />
      </svg>
    );
  }
  if (kind === 'honey') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <path
          d="M 24 7 C 32 18, 37 25, 37 31 A 13 13 0 1 1 11 31 C 11 25, 16 18, 24 7 Z"
          fill="#fb923c"
          stroke="#c2410c"
          strokeWidth="2.2"
        />
        <path
          d="M 18 31 A 6 6 0 0 0 24 37"
          stroke="#fef3c7"
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path
        d="M 11 38 C 12 20, 24 9, 38 9 C 37 24, 27 36, 11 38 Z"
        fill="#c084fc"
        stroke="#6b21a8"
        strokeWidth="2"
      />
      <path d="M 9 40 L 35 12" stroke="#faf5ff" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M 21 20 L 29 20 M 17 27 L 26 27" stroke="#6b21a8" strokeWidth="1.6" />
    </svg>
  );
}

export function HerbMatchGame({
  level,
  realm,
  lang,
  onGoalReached,
  onExit,
}: HerbMatchGameProps) {
  const targetPair = useMemo<[HerbKind, HerbKind]>(() => {
    if (level.id === 2) return ['marigold', 'catmint'];
    if (level.id === 5) return ['moonstone', 'honey'];
    if (level.id === 8) return ['feather', 'moonstone'];
    return ['marigold', 'feather'];
  }, [level.id]);

  const targetA = level.targetCount;
  const targetB = level.secondaryTarget ?? level.targetCount;
  const maxMoves = level.moveLimit ?? 18;

  const [board, setBoard] = useState<Cell[][]>(() => createCleanBoard());
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [popping, setPopping] = useState<Set<string>>(new Set());
  const [hintKeys, setHintKeys] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [movesLeft, setMovesLeft] = useState(maxMoves);
  const [counts, setCounts] = useState<Record<HerbKind, number>>({
    marigold: 0,
    catmint: 0,
    moonstone: 0,
    berry: 0,
    honey: 0,
    feather: 0,
  });
  const [comboText, setComboText] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [status, setStatus] = useState<'playing' | 'won' | 'out_of_moves'>('playing');

  const hasCompletedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const finishRound = useCallback(
    (stars: number) => {
      if (hasCompletedRef.current) return;
      hasCompletedRef.current = true;
      clearTimers();
      setStatus('won');
      playBattleSfx('victory');
      scheduleTimeout(() => onGoalReached(stars), 800);
    },
    [clearTimers, onGoalReached, scheduleTimeout]
  );

  useEffect(() => {
    return clearTimers;
  }, [clearTimers]);

  const resetGame = useCallback(() => {
    clearTimers();
    hasCompletedRef.current = false;
    setBoard(createCleanBoard());
    setSelected(null);
    setPopping(new Set());
    setHintKeys(new Set());
    setBusy(false);
    setMovesLeft(maxMoves);
    setCounts({
      marigold: 0,
      catmint: 0,
      moonstone: 0,
      berry: 0,
      honey: 0,
      feather: 0,
    });
    setComboText('');
    setSecondsLeft(ROUND_SECONDS);
    setStatus('playing');
  }, [clearTimers, maxMoves]);

  // 1-minute round cap so short gameplay transitions into the ~3-minute Word Gate
  useEffect(() => {
    if (status !== 'playing') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  useEffect(() => {
    if (status === 'playing' && secondsLeft === 0) {
      finishRound(2);
    }
  }, [status, secondsLeft, finishRound]);

  const resolveBoard = useCallback(
    (
      initialBoard: Cell[][],
      runningCounts: Record<HerbKind, number>,
      remainingMoves: number,
      cascadeStep = 1
    ) => {
      if (hasCompletedRef.current) return;
      const matched = findMatches(initialBoard);
      if (matched.size === 0) {
        let finalBoard = initialBoard;
        if (!findFirstValidMove(finalBoard)) {
          finalBoard = createCleanBoard();
          setBoard(finalBoard);
        }
        setBusy(false);

        const doneA = runningCounts[targetPair[0]] >= targetA;
        const doneB = runningCounts[targetPair[1]] >= targetB;
        if (doneA && doneB) {
          const stars = remainingMoves >= 5 ? 3 : remainingMoves >= 2 ? 2 : 1;
          finishRound(stars);
        } else if (remainingMoves <= 0) {
          setStatus('out_of_moves');
          playBattleSfx('hurt');
        }
        return;
      }

      playBattleSfx('correct');
      setPopping(matched);
      if (cascadeStep >= 2) {
        setComboText(
          lang === 'bi'
            ? `StarClan Combo ×${cascadeStep}! 连击！`
            : `StarClan Combo ×${cascadeStep}!`
        );
      }

      const nextCounts = { ...runningCounts };
      matched.forEach((key) => {
        const [r, c] = key.split(',').map(Number);
        const kind = initialBoard[r][c].kind;
        nextCounts[kind] += 1;
      });
      setCounts(nextCounts);

      scheduleTimeout(() => {
        if (hasCompletedRef.current) return;
        // Drop tiles down
        const nextBoard: Cell[][] = Array.from({ length: GRID_SIZE }, () =>
          Array<Cell>(GRID_SIZE)
        );
        for (let c = 0; c < GRID_SIZE; c++) {
          const kept: Cell[] = [];
          for (let r = GRID_SIZE - 1; r >= 0; r--) {
            if (!matched.has(`${r},${c}`)) {
              kept.push(initialBoard[r][c]);
            }
          }
          let writeRow = GRID_SIZE - 1;
          for (const cell of kept) {
            nextBoard[writeRow][c] = cell;
            writeRow -= 1;
          }
          while (writeRow >= 0) {
            nextBoard[writeRow][c] = { id: nextCellUid++, kind: randomHerb() };
            writeRow -= 1;
          }
        }

        setPopping(new Set());
        setBoard(nextBoard);
        scheduleTimeout(() => {
          resolveBoard(nextBoard, nextCounts, remainingMoves, cascadeStep + 1);
        }, 170);
      }, 220);
    },
    [finishRound, lang, scheduleTimeout, targetA, targetB, targetPair]
  );

  const handleCellClick = (r: number, c: number) => {
    if (busy || status !== 'playing' || hasCompletedRef.current) return;
    setHintKeys(new Set());
    setComboText('');

    if (!selected) {
      setSelected([r, c]);
      return;
    }

    const [sr, sc] = selected;
    if (sr === r && sc === c) {
      setSelected(null);
      return;
    }

    const isAdjacent = Math.abs(sr - r) + Math.abs(sc - c) === 1;
    if (!isAdjacent) {
      setSelected([r, c]);
      return;
    }

    // Attempt swap
    const swapped = board.map((row) => row.slice());
    const tmp = swapped[sr][sc];
    swapped[sr][sc] = swapped[r][c];
    swapped[r][c] = tmp;

    if (findMatches(swapped).size === 0) {
      // Gentle invalid feedback without wasting a move
      playBattleSfx('hurt');
      setSelected(null);
      return;
    }

    setBusy(true);
    setSelected(null);
    const nextMoves = Math.max(0, movesLeft - 1);
    setMovesLeft(nextMoves);
    setBoard(swapped);

    scheduleTimeout(() => {
      resolveBoard(swapped, counts, nextMoves, 1);
    }, 140);
  };

  const showHint = () => {
    if (busy || status !== 'playing') return;
    const valid = findFirstValidMove(board);
    if (valid) {
      setHintKeys(new Set(valid));
    }
  };

  // Gentle auto-clear combo text
  useEffect(() => {
    if (!comboText) return;
    const t = setTimeout(() => setComboText(''), 1400);
    return () => clearTimeout(t);
  }, [comboText]);

  const progressA = Math.min(counts[targetPair[0]], targetA);
  const progressB = Math.min(counts[targetPair[1]], targetB);

  return (
    <div className="flex w-full flex-1 flex-col">
      {/* Top HUD */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e6dccf] bg-white px-5 py-3">
        <div>
          <div className="text-xs font-medium text-[#7f748c]">
            Level {level.id} · {lang === 'bi' ? `${realm.name} / ${realm.zhName}` : realm.name}
          </div>
          <h2 className="font-display text-xl font-bold text-[#292130]">
            {lang === 'bi' ? `${level.title} · ${level.zhTitle}` : level.title}
          </h2>
        </div>

        <div className="flex items-center gap-4">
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

          <div className="text-sm font-semibold text-[#5d5368]">
            {lang === 'bi' ? 'Moves · 剩余步数: ' : 'Moves: '}
            <span
              className={`font-num text-base font-bold ${
                movesLeft <= 4 ? 'text-[#d94b75]' : 'text-[#292130]'
              }`}
            >
              {movesLeft}
            </span>
          </div>

          <button
            type="button"
            onClick={showHint}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-3.5 py-2 text-sm font-semibold text-[#6d4c9c] transition-colors hover:bg-[#f3ece2]"
          >
            <Lightbulb className="h-4 w-4" />
            {lang === 'bi' ? 'Hint · 提示' : 'Hint'}
          </button>

          <button
            type="button"
            onClick={onExit}
            className="whitespace-nowrap rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-4 py-2 text-sm font-semibold text-[#5d5368] transition-colors hover:bg-[#f3ece2]"
          >
            {lang === 'bi' ? 'Map · 地图' : 'Back to Map'}
          </button>
        </div>
      </div>

      {/* Main Layout: Left Potion Recipe + Right 6x6 Herb Board */}
      <div className="grid flex-1 grid-cols-1 items-stretch gap-5 lg:grid-cols-[320px_1fr]">
        {/* Left Potion Goals Panel */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#e6dccf] bg-white p-5">
          <div>
            <div className="overflow-hidden rounded-2xl border border-[#e6dccf]">
              <img
                src={realm.image}
                alt={realm.name}
                referrerPolicy="no-referrer"
                className="h-28 w-full object-cover"
              />
            </div>

            <h3 className="font-display mt-4 text-lg font-bold text-[#292130]">
              {lang === 'bi' ? 'Healing Recipe · 草药配方' : 'Medicine Cat Recipe'}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#5d5368]">
              {lang === 'bi'
                ? 'Tap two neighbor herbs to swap and match 3 or more! 点击相邻草药交换，3个连线即可消除！'
                : 'Tap two neighboring herbs to swap them and match 3 or more in a row.'}
            </p>

            {/* Target Herb A */}
            <div className="mt-5 space-y-3">
              {[
                { kind: targetPair[0], current: progressA, goal: targetA },
                { kind: targetPair[1], current: progressB, goal: targetB },
              ].map((item) => {
                const meta = HERB_META[item.kind];
                const done = item.current >= item.goal;
                return (
                  <div
                    key={item.kind}
                    className={`flex items-center justify-between rounded-2xl border p-3 transition-colors ${
                      done
                        ? 'border-[#2c8a67]/40 bg-[#ecfdf5]'
                        : 'border-[#e6dccf] bg-[#faf6f0]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <HerbIcon kind={item.kind} className="h-9 w-9" />
                      <div>
                        <div className="text-sm font-bold text-[#292130]">
                          {lang === 'bi' ? `${meta.name} · ${meta.zh}` : meta.name}
                        </div>
                        <div className="text-xs text-[#5d5368]">
                          {done
                            ? lang === 'bi'
                              ? 'Ready! 完成'
                              : 'Ready!'
                            : lang === 'bi'
                              ? 'Collect more'
                              : 'Match to gather'}
                        </div>
                      </div>
                    </div>
                    <div className="font-num text-base font-bold text-[#292130]">
                      {item.current}/{item.goal}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 min-h-8 text-center text-sm font-bold text-[#d94b75]">
            {comboText}
          </div>
        </div>

        {/* Right 6x6 Match-3 Board */}
        <div className="relative flex flex-1 items-center justify-center rounded-3xl border border-[#e6dccf] bg-[#f3ece2] p-4 sm:p-6">
          <div className="grid aspect-square w-full max-w-[min(620px,calc(100dvh-215px))] grid-cols-6 gap-2.5 sm:gap-3">
            {board.map((row, r) =>
              row.map((cell, c) => {
                const key = `${r},${c}`;
                const meta = HERB_META[cell.kind];
                const isSelected = selected?.[0] === r && selected?.[1] === c;
                const isPop = popping.has(key);
                const isHint = hintKeys.has(key);

                return (
                  <button
                    key={cell.id}
                    type="button"
                    onClick={() => handleCellClick(r, c)}
                    aria-label={`${meta.name} row ${r + 1} column ${c + 1}`}
                    style={{
                      backgroundColor: meta.bg,
                      borderColor: isSelected ? '#d94b75' : meta.border,
                    }}
                    className={`anim-tile-pop relative flex aspect-square min-h-[52px] items-center justify-center rounded-2xl border-2 transition-transform duration-150 ${
                      isSelected
                        ? 'z-10 scale-110 ring-4 ring-[#d94b75]/30'
                        : 'hover:scale-105'
                    } ${isPop ? 'scale-50 opacity-30' : ''} ${
                      isHint ? 'anim-hint-pulse ring-4 ring-[#c98617]/50' : ''
                    }`}
                  >
                    <HerbIcon kind={cell.kind} className="h-10 w-10 sm:h-12 sm:w-12" />
                  </button>
                );
              })
            )}
          </div>

          {/* Out of Moves Modal */}
          {status === 'out_of_moves' && (
            <div className="absolute inset-0 flex items-center justify-center rounded-3xl bg-[#292130]/55 p-6 backdrop-blur-[2px]">
              <div className="anim-pop-in w-full max-w-sm rounded-3xl border border-[#e6dccf] bg-white p-7 text-center shadow-lg">
                <h3 className="font-display text-2xl font-bold text-[#292130]">
                  {lang === 'bi' ? 'Almost Brewed! · 差一点就成功啦！' : 'Almost Brewed!'}
                </h3>
                <p className="mt-2 text-sm text-[#5d5368]">
                  {lang === 'bi'
                    ? 'Let’s gather fresh herbs and try this basket again!'
                    : 'Let’s gather fresh herbs and give this basket another try!'}
                </p>
                <button
                  type="button"
                  onClick={resetGame}
                  className="mt-5 inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#d94b75] px-6 py-3 text-sm font-bold text-white hover:bg-[#be3b62]"
                >
                  <RotateCcw className="h-4 w-4" />
                  {lang === 'bi' ? 'Play Again · 再来一次' : 'Play Again'}
                </button>
              </div>
            </div>
          )}

          {/* Won Modal */}
          {status === 'won' && (
            <div className="absolute inset-0 flex items-center justify-center rounded-3xl bg-[#292130]/50 p-6 backdrop-blur-[2px]">
              <div className="anim-pop-in w-full max-w-sm rounded-3xl border border-[#e6dccf] bg-white p-7 text-center shadow-lg">
                <div className="text-xs font-semibold text-[#2c8a67]">
                  {lang === 'bi' ? 'Potion Brewed! · 草药调配完成！' : 'Potion Brewed!'}
                </div>
                <h3 className="font-display mt-1 text-2xl font-bold text-[#292130]">
                  {lang === 'bi'
                    ? 'StarClan Word Gate Opens! · 准备单词闯关！'
                    : 'StarClan Word Gate Awaits!'}
                </h3>
                <p className="mt-2 text-sm text-[#5d5368]">
                  {lang === 'bi'
                    ? 'Opening your Word Gate challenge…'
                    : 'Summoning the Moonstone Word Gate…'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
