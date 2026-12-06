import { Music, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdventureLevel, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface MoonpoolRhythmGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

interface PianoTile {
  id: number;
  lane: number; // 0..3
  y: number; // top Y in px
  h: number;
  hit: boolean;
  noteHz: number;
}

// Cheerful real melody notes (Twinkle Twinkle + Ode to Joy phrase in C major!)
const MELODY_HZ = [
  523.25, 523.25, 783.99, 783.99, 880.0, 880.0, 783.99,
  698.46, 698.46, 659.25, 659.25, 587.33, 587.33, 523.25,
  659.25, 659.25, 698.46, 783.99, 783.99, 698.46, 659.25, 587.33,
  523.25, 523.25, 587.33, 659.25, 659.25, 587.33, 523.25,
];

const LANE_COLORS = ['#ec4899', '#8b5cf6', '#38bdf8', '#f59e0b'];
const SILENT_ROUND_MS = 60_000;

function playPianoNote(hz: number) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(hz, ctx.currentTime);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.24, ctx.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.34);
    window.setTimeout(() => ctx.close().catch(() => {}), 400);
  } catch {
    playBattleSfx('correct');
  }
}

export function MoonpoolRhythmGame({
  level,
  realm,
  onGoalReached,
  onExit,
}: MoonpoolRhythmGameProps) {
  const goalHits = Math.max(20, level.targetCount);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hits, setHits] = useState(0);
  const [streak, setStreak] = useState(0);
  const [status, setStatus] = useState<'playing' | 'won'>('playing');

  const finishedRef = useRef(false);
  const simRef = useRef({
    tiles: [] as PianoTile[],
    nextId: 1,
    noteIdx: 0,
    lastLane: -1,
    hits: 0,
    streak: 0,
    laneFlash: [0, 0, 0, 0],
    started: false,
  });

  const finishRound = useCallback(
    (finalHits: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setStatus('won');
      playBattleSfx('victory');
      const stars =
        finalHits >= goalHits ? 3 : finalHits >= Math.ceil(goalHits * 0.55) ? 2 : 1;
      window.setTimeout(() => onGoalReached(stars), 850);
    },
    [goalHits, onGoalReached]
  );

  // Silent 60s background pacing
  useEffect(() => {
    if (status !== 'playing') return;
    const id = window.setTimeout(() => finishRound(simRef.current.hits), SILENT_ROUND_MS);
    return () => window.clearTimeout(id);
  }, [status, finishRound]);

  const spawnTileAtY = (y: number) => {
    const s = simRef.current;
    let lane = Math.floor(Math.random() * 4);
    if (lane === s.lastLane) lane = (lane + 1 + Math.floor(Math.random() * 3)) % 4;
    s.lastLane = lane;
    const noteHz = MELODY_HZ[s.noteIdx % MELODY_HZ.length];
    s.noteIdx += 1;
    s.tiles.push({
      id: s.nextId++,
      lane,
      y,
      h: 108,
      hit: false,
      noteHz,
    });
  };

  const resetGame = useCallback(() => {
    finishedRef.current = false;
    simRef.current = {
      tiles: [],
      nextId: 1,
      noteIdx: 0,
      lastLane: -1,
      hits: 0,
      streak: 0,
      laneFlash: [0, 0, 0, 0],
      started: false,
    };
    spawnTileAtY(120);
    spawnTileAtY(-10);
    spawnTileAtY(-140);
    spawnTileAtY(-270);
    setHits(0);
    setStreak(0);
    setStatus('playing');
  }, []);

  useEffect(() => {
    resetGame();
  }, [resetGame]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(300, Math.round(rect.width * dpr));
      canvas.height = Math.max(360, Math.round(rect.height * dpr));
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const getBoard = (w: number) => {
      const boardW = Math.min(440, w - 24);
      const left = (w - boardW) / 2;
      const laneW = boardW / 4;
      return { boardW, left, laneW };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (finishedRef.current) return;
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const { left, laneW, boardW } = getBoard(rect.width);
      if (px < left || px > left + boardW) return;
      const lane = Math.min(3, Math.max(0, Math.floor((px - left) / laneW)));

      const s = simRef.current;
      s.laneFlash[lane] = 1;

      // Hit any unhit tile in that lane (or the lowest tile in that lane near tap!)
      const candidates = s.tiles
        .filter((t) => !t.hit && t.lane === lane && t.y + t.h >= 20 && t.y <= rect.height + 20)
        .sort((a, b) => b.y - a.y);

      const directHit = candidates.find((t) => py >= t.y - 45 && py <= t.y + t.h + 45) || candidates[0];

      if (directHit) {
        s.started = true;
        directHit.hit = true;
        s.hits += 1;
        s.streak += 1;
        setHits(s.hits);
        setStreak(s.streak);
        playPianoNote(directHit.noteHz);

        if (s.hits >= goalHits) {
          finishRound(s.hits);
        }
      } else if (s.started) {
        s.streak = 0;
        setStreak(0);
        playBattleSfx('hurt');
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const { boardW, left, laneW } = getBoard(w);
      const s = simRef.current;

      for (let i = 0; i < 4; i++) {
        if (s.laneFlash[i] > 0) s.laneFlash[i] = Math.max(0, s.laneFlash[i] - dt * 4.5);
      }

      if (s.started && !finishedRef.current) {
        const diffScale = Math.max(0.6, Math.min(1.35, level.speedScale));
        const speed = (175 + Math.min(85, s.hits * 2.6)) * diffScale;
        s.tiles.forEach((tile) => {
          tile.y += speed * dt;
        });

        // Keep continuous stream of tiles coming from above!
        let minTop = Infinity;
        for (const tile of s.tiles) if (tile.y < minTop) minTop = tile.y;
        while (minTop > -160) {
          minTop -= 130;
          spawnTileAtY(minTop);
        }

        // Clean up off-screen tiles
        for (let i = s.tiles.length - 1; i >= 0; i--) {
          if (s.tiles[i].y > h + 40) {
            if (!s.tiles[i].hit) {
              s.streak = 0;
              setStreak(0);
            }
            s.tiles.splice(i, 1);
          }
        }
      }

      // RENDER MAGIC PIANO TILES
      ctx.save();
      ctx.scale(dpr, dpr);

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#1e1638');
      bg.addColorStop(1, '#312054');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Sleek Piano Track
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(left, 0, boardW, h);

      for (let lane = 0; lane < 4; lane++) {
        const lx = left + lane * laneW;
        if (s.laneFlash[lane] > 0) {
          ctx.fillStyle = `${LANE_COLORS[lane]}${Math.round(s.laneFlash[lane] * 55)
            .toString(16)
            .padStart(2, '0')}`;
          ctx.fillRect(lx, 0, laneW, h);
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, h);
        ctx.stroke();
      }

      // Glowing beat guide line near bottom
      const hitLineY = h - 92;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(left, hitLineY);
      ctx.lineTo(left + boardW, hitLineY);
      ctx.stroke();

      // Falling glossy melody tiles
      s.tiles.forEach((tile) => {
        const tx = left + tile.lane * laneW + 7;
        const tw = laneW - 14;
        ctx.save();
        if (tile.hit) {
          ctx.globalAlpha = 0.28;
        }
        const grad = ctx.createLinearGradient(tx, tile.y, tx, tile.y + tile.h);
        grad.addColorStop(0, LANE_COLORS[tile.lane]);
        grad.addColorStop(1, '#1f1635');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(tx, tile.y, tw, tile.h, 14);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Cute musical star emblem inside tile
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tile.hit ? '★' : '♪', tx + tw / 2, tile.y + tile.h / 2);
        ctx.restore();
      });

      ctx.restore();
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
    };
  }, [finishRound, goalHits]);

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
            <Music className="h-4 w-4" />
            <span className="font-num text-base">
              {hits}/{goalHits} Notes
            </span>
            {streak >= 5 && (
              <span className="ml-1 text-xs font-bold text-[#d94b75]">· {streak} Streak!</span>
            )}
          </div>

          <button
            type="button"
            onClick={resetGame}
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

      {/* Magic Piano Tiles Stage */}
      <div className="relative flex min-h-[450px] flex-1 overflow-hidden rounded-3xl border border-[#3c2d63] bg-[#1e1638] shadow-sm touch-none">
        <canvas ref={canvasRef} className="block h-full w-full cursor-pointer select-none" />

        {hits === 0 && (
          <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 rounded-2xl bg-white/95 px-5 py-2 text-sm font-bold text-[#292130] shadow-lg">
            Tap any glowing ♪ tile to start playing the song!
          </div>
        )}

        {status === 'won' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40">
            <div className="rounded-3xl border border-[#e6dccf] bg-white px-8 py-5 text-center shadow-xl">
              <div className="font-display text-2xl font-bold text-[#6d4c9c]">
                StarClan Piano Star!
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
