import { RotateCcw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdventureLevel, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface FireflyPopGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

interface BlockPiece {
  id: string;
  cells: [number, number][]; // [row, col]
  color: string;
  border: string;
}

const GRID_SIZE = 8;

const PIECE_TEMPLATES: { cells: [number, number][]; color: string; border: string }[] = [
  { cells: [[0, 0]], color: '#facc15', border: '#ca8a04' },
  { cells: [[0, 0], [0, 1]], color: '#38bdf8', border: '#0284c7' },
  { cells: [[0, 0], [1, 0]], color: '#38bdf8', border: '#0284c7' },
  { cells: [[0, 0], [0, 1], [0, 2]], color: '#f472b6', border: '#db2777' },
  { cells: [[0, 0], [1, 0], [2, 0]], color: '#f472b6', border: '#db2777' },
  { cells: [[0, 0], [0, 1], [1, 0], [1, 1]], color: '#a855f7', border: '#7e22ce' },
  { cells: [[0, 0], [1, 0], [1, 1]], color: '#34d399', border: '#059669' },
  { cells: [[0, 0], [0, 1], [1, 0]], color: '#fb923c', border: '#ea580c' },
  { cells: [[0, 0], [0, 1], [0, 2], [0, 3]], color: '#f43f5e', border: '#be123c' },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 1]], color: '#818cf8', border: '#4f46e5' },
];

function makeStarterGrid(): (string | null)[][] {
  const g: (string | null)[][] = Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => null)
  );
  // Seed a fun near-complete row & column so kids get an awesome Block Blast clear right away!
  const starterColors = ['#f472b6', '#38bdf8', '#a855f7', '#34d399', '#fb923c'];
  for (let c = 0; c < 6; c++) {
    g[4][c] = starterColors[c % starterColors.length];
  }
  for (let r = 1; r < 6; r++) {
    if (r !== 3) g[r][3] = starterColors[(r + 2) % starterColors.length];
  }
  return g;
}

function canPlace(grid: (string | null)[][], piece: BlockPiece, baseR: number, baseC: number): boolean {
  return piece.cells.every(([dr, dc]) => {
    const nr = baseR + dr;
    const nc = baseC + dc;
    return nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE && grid[nr][nc] === null;
  });
}

function generateTray(grid: (string | null)[][], nonce: number): (BlockPiece | null)[] {
  const pieces: BlockPiece[] = [];
  for (let i = 0; i < 3; i++) {
    // Prefer pieces that can actually fit on the current board!
    const shuffled = [...PIECE_TEMPLATES].sort(() => Math.random() - 0.5);
    let chosen = shuffled[0];
    for (const cand of shuffled) {
      const test: BlockPiece = { id: `t_${nonce}_${i}`, ...cand };
      let fits = false;
      for (let r = 0; r < GRID_SIZE && !fits; r++) {
        for (let c = 0; c < GRID_SIZE && !fits; c++) {
          if (canPlace(grid, test, r, c)) fits = true;
        }
      }
      if (fits) {
        chosen = cand;
        break;
      }
    }
    pieces.push({ id: `p_${nonce}_${i}`, ...chosen });
  }
  return pieces;
}

export function FireflyPopGame({ level, realm, onGoalReached, onExit }: FireflyPopGameProps) {
  const goalLines = Math.max(4, level.targetCount);
  const [grid, setGrid] = useState<(string | null)[][]>(() => makeStarterGrid());
  const [tray, setTray] = useState<(BlockPiece | null)[]>(() => generateTray(makeStarterGrid(), 1));
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);
  const [linesCleared, setLinesCleared] = useState(0);
  const [blastBanner, setBlastBanner] = useState<string | null>(null);
  const [flashingCells, setFlashingCells] = useState<Set<string>>(new Set());
  const [status, setStatus] = useState<'playing' | 'won'>('playing');

  const finishedRef = useRef(false);
  const linesRef = useRef(0);
  const trayNonceRef = useRef(2);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return clearTimers;
  }, [clearTimers]);

  const finishRound = useCallback(
    (cleared: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setStatus('won');
      playBattleSfx('victory');
      const stars = cleared >= goalLines ? 3 : cleared >= Math.ceil(goalLines * 0.5) ? 2 : 1;
      timersRef.current.push(window.setTimeout(() => onGoalReached(stars), 850));
    },
    [goalLines, onGoalReached]
  );

  const activePiece = tray[selectedIdx] ?? null;

  const previewSet = useMemo(() => {
    const s = new Set<string>();
    if (!activePiece || !hoverCell) return { set: s, valid: false };
    const [r, c] = hoverCell;
    const valid = canPlace(grid, activePiece, r, c);
    activePiece.cells.forEach(([dr, dc]) => {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
        s.add(`${nr},${nc}`);
      }
    });
    return { set: s, valid };
  }, [activePiece, hoverCell, grid]);

  const handleReset = () => {
    clearTimers();
    finishedRef.current = false;
    linesRef.current = 0;
    const fresh = makeStarterGrid();
    setGrid(fresh);
    setTray(generateTray(fresh, trayNonceRef.current++));
    setSelectedIdx(0);
    setHoverCell(null);
    setLinesCleared(0);
    setBlastBanner(null);
    setFlashingCells(new Set());
    setStatus('playing');
  };

  const handleCellTap = (r: number, c: number) => {
    if (finishedRef.current || !activePiece) return;

    // Smart snap: if exact cell doesn't fit, try shifting by piece center/origin so iPad taps feel effortless!
    let placeR = r;
    let placeC = c;
    if (!canPlace(grid, activePiece, placeR, placeC)) {
      let found = false;
      for (const [dr, dc] of activePiece.cells) {
        if (canPlace(grid, activePiece, r - dr, c - dc)) {
          placeR = r - dr;
          placeC = c - dc;
          found = true;
          break;
        }
      }
      if (!found) {
        playBattleSfx('hurt');
        return;
      }
    }

    const nextGrid = grid.map((row) => [...row]);
    activePiece.cells.forEach(([dr, dc]) => {
      nextGrid[placeR + dr][placeC + dc] = activePiece.color;
    });

    // Check full rows & full columns simultaneously (Block Blast style!)
    const fullRows: number[] = [];
    const fullCols: number[] = [];
    for (let rr = 0; rr < GRID_SIZE; rr++) {
      if (nextGrid[rr].every((cell) => cell !== null)) fullRows.push(rr);
    }
    for (let cc = 0; cc < GRID_SIZE; cc++) {
      let all = true;
      for (let rr = 0; rr < GRID_SIZE; rr++) {
        if (nextGrid[rr][cc] === null) {
          all = false;
          break;
        }
      }
      if (all) fullCols.push(cc);
    }

    const clearedNow = fullRows.length + fullCols.length;
    if (clearedNow > 0) {
      const flash = new Set<string>();
      fullRows.forEach((rr) => {
        for (let cc = 0; cc < GRID_SIZE; cc++) {
          flash.add(`${rr},${cc}`);
          nextGrid[rr][cc] = null;
        }
      });
      fullCols.forEach((cc) => {
        for (let rr = 0; rr < GRID_SIZE; rr++) {
          flash.add(`${rr},${cc}`);
          nextGrid[rr][cc] = null;
        }
      });
      setFlashingCells(flash);
      timersRef.current.push(window.setTimeout(() => setFlashingCells(new Set()), 360));

      const newTotal = linesRef.current + clearedNow;
      linesRef.current = newTotal;
      setLinesCleared(newTotal);
      setBlastBanner(clearedNow >= 2 ? `MEGA ${clearedNow}× BLOCK BLAST!` : 'LINE BLAST!');
      timersRef.current.push(window.setTimeout(() => setBlastBanner(null), 1100));
      playBattleSfx('victory');

      if (newTotal >= goalLines) {
        setGrid(nextGrid);
        finishRound(newTotal);
        return;
      }
    } else {
      playBattleSfx('jump');
    }

    // Update tray
    const nextTray = tray.map((p, idx) => (idx === selectedIdx ? null : p));
    const remaining = nextTray.findIndex((p) => p !== null);
    if (remaining === -1) {
      const freshTray = generateTray(nextGrid, trayNonceRef.current++);
      setTray(freshTray);
      setSelectedIdx(0);
    } else {
      setTray(nextTray);
      setSelectedIdx(remaining);
    }

    // Check if any remaining piece fits; if board gets jammed, gently clear center 2 rows so kids never get stuck!
    const checkTray = remaining === -1 ? generateTray(nextGrid, trayNonceRef.current) : nextTray;
    const anyFits = checkTray.some((p) => {
      if (!p) return false;
      for (let rr = 0; rr < GRID_SIZE; rr++) {
        for (let cc = 0; cc < GRID_SIZE; cc++) {
          if (canPlace(nextGrid, p, rr, cc)) return true;
        }
      }
      return false;
    });
    if (!anyFits) {
      for (let cc = 0; cc < GRID_SIZE; cc++) {
        nextGrid[3][cc] = null;
        nextGrid[4][cc] = null;
      }
    }

    setGrid(nextGrid);
    setHoverCell(null);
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
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#d94b75]">
            <Sparkles className="h-4 w-4 text-[#c98617]" />
            <span className="font-num text-base">
              {linesCleared}/{goalLines} Lines Blasted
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

      {/* Block Blast Board + 3-Piece Tray */}
      <div className="relative flex flex-1 flex-col items-center justify-between gap-4 rounded-3xl border border-[#e6dccf] bg-gradient-to-b from-[#292130] to-[#3c2d54] p-5 shadow-sm lg:flex-row lg:justify-center lg:gap-10">
        {blastBanner && (
          <div className="pointer-events-none absolute top-4 left-1/2 z-20 -translate-x-1/2 rounded-2xl bg-[#facc15] px-5 py-1.5 font-display text-lg font-black text-[#292130] shadow-lg">
            {blastBanner}
          </div>
        )}

        {/* 8x8 Glowing Gem Grid */}
        <div
          onPointerLeave={() => setHoverCell(null)}
          className="grid aspect-square w-full max-w-[390px] grid-cols-8 gap-1.5 rounded-2xl border border-white/15 bg-[#1b1524] p-2.5 shadow-inner"
        >
          {grid.map((row, r) =>
            row.map((cellColor, c) => {
              const key = `${r},${c}`;
              const isPreview = previewSet.set.has(key);
              const isFlash = flashingCells.has(key);
              return (
                <button
                  key={key}
                  type="button"
                  onPointerEnter={() => setHoverCell([r, c])}
                  onClick={() => handleCellTap(r, c)}
                  style={{
                    backgroundColor: isFlash
                      ? '#fef08a'
                      : cellColor
                        ? cellColor
                        : isPreview
                          ? previewSet.valid
                            ? `${activePiece?.color}aa`
                            : 'rgba(244,63,94,0.45)'
                          : 'rgba(255,255,255,0.08)',
                  }}
                  className={`aspect-square rounded-lg border transition-transform active:scale-95 ${
                    cellColor
                      ? 'border-white/35 shadow-sm'
                      : isPreview
                        ? 'border-white/70'
                        : 'border-white/5 hover:border-white/25'
                  }`}
                />
              );
            })
          )}
        </div>

        {/* 3 Selectable Block Pieces */}
        <div className="flex w-full max-w-[390px] flex-col items-center gap-3 lg:w-[240px]">
          <div className="text-center text-xs font-semibold text-white/85">
            1. Pick a block · 2. Tap grid to place &amp; blast full rows or columns!
          </div>
          <div className="grid w-full grid-cols-3 gap-3 lg:grid-cols-1">
            {tray.map((piece, idx) => {
              const isSelected = idx === selectedIdx && piece !== null;
              if (!piece) {
                return (
                  <div
                    key={idx}
                    className="flex h-24 items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/5 text-xs text-white/30"
                  >
                    Placed
                  </div>
                );
              }
              const maxR = Math.max(...piece.cells.map(([r]) => r)) + 1;
              const maxC = Math.max(...piece.cells.map(([, c]) => c)) + 1;
              return (
                <button
                  key={piece.id}
                  type="button"
                  onClick={() => {
                    playBattleSfx('jump');
                    setSelectedIdx(idx);
                  }}
                  className={`flex h-24 items-center justify-center rounded-2xl border-2 p-3 transition-all ${
                    isSelected
                      ? 'scale-105 border-[#facc15] bg-white/15 shadow-lg'
                      : 'border-white/15 bg-white/5 hover:border-white/40'
                  }`}
                >
                  <div
                    className="grid gap-1"
                    style={{
                      gridTemplateRows: `repeat(${maxR}, 20px)`,
                      gridTemplateColumns: `repeat(${maxC}, 20px)`,
                    }}
                  >
                    {Array.from({ length: maxR * maxC }).map((_, ci) => {
                      const pr = Math.floor(ci / maxC);
                      const pc = ci % maxC;
                      const filled = piece.cells.some(([cr, cc]) => cr === pr && cc === pc);
                      return (
                        <div
                          key={ci}
                          style={
                            filled
                              ? { backgroundColor: piece.color, borderColor: piece.border }
                              : undefined
                          }
                          className={`h-5 w-5 rounded-md ${filled ? 'border-2 shadow-xs' : ''}`}
                        />
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {status === 'won' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40">
            <div className="rounded-3xl border border-[#e6dccf] bg-white px-8 py-5 text-center shadow-xl">
              <div className="font-display text-2xl font-bold text-[#d94b75]">
                Block Blast Superstar!
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
