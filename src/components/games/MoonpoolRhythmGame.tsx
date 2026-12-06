import { Clock, Music, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdventureLevel, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface MoonpoolRhythmGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

interface MelodyStone {
  id: number;
  name: string;
  freq: number;
  baseBg: string;
  glowBg: string;
  border: string;
}

const STONES: MelodyStone[] = [
  { id: 0, name: 'Rose Petal', freq: 523.25, baseBg: '#fce7f3', glowBg: '#ec4899', border: '#db2777' },
  { id: 1, name: 'Sun Gold', freq: 587.33, baseBg: '#fef3c7', glowBg: '#f59e0b', border: '#d97706' },
  { id: 2, name: 'Forest Mint', freq: 659.25, baseBg: '#dcfce7', glowBg: '#10b981', border: '#059669' },
  { id: 3, name: 'Moonpool Sky', freq: 783.99, baseBg: '#e0f2fe', glowBg: '#0ea5e9', border: '#0284c7' },
  { id: 4, name: 'Starlight', freq: 880.0, baseBg: '#f3e8ff', glowBg: '#8b5cf6', border: '#7c3aed' },
];

const ROUND_SECONDS = 60;
const TOTAL_SONGS = 4;

function playStoneNote(freq: number) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.24, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.42);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
    window.setTimeout(() => ctx.close().catch(() => {}), 500);
  } catch {
    // Ignore audio errors on locked contexts
  }
}

function makeSequence(len: number): number[] {
  return Array.from({ length: len }, () => Math.floor(Math.random() * STONES.length));
}

export function MoonpoolRhythmGame({
  level,
  realm,
  onGoalReached,
  onExit,
}: MoonpoolRhythmGameProps) {
  const [songNum, setSongNum] = useState(1);
  const [sequence, setSequence] = useState<number[]>(() => makeSequence(3));
  const [inputIdx, setInputIdx] = useState(0);
  const [litStone, setLitStone] = useState<number | null>(null);
  const [mode, setMode] = useState<'watch' | 'repeat' | 'won'>('watch');
  const [message, setMessage] = useState('Watch and listen to the glowing Moonpool stones!');
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const timersRef = useRef<number[]>([]);
  const songNumRef = useRef(1);
  const hasCompletedRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  const finishRound = (stars: number) => {
    if (hasCompletedRef.current) return;
    hasCompletedRef.current = true;
    clearTimers();
    setLitStone(null);
    setMode('won');
    playBattleSfx('victory');
    const doneT = window.setTimeout(() => onGoalReached(stars), 800);
    timersRef.current.push(doneT);
  };

  const playDemoSequence = useCallback((seq: number[]) => {
    if (hasCompletedRef.current) return;
    clearTimers();
    setMode('watch');
    setInputIdx(0);
    setMessage('Watch the StarClan melody glow…');

    seq.forEach((stoneId, step) => {
      const startT = window.setTimeout(() => {
        if (hasCompletedRef.current) return;
        setLitStone(stoneId);
        playStoneNote(STONES[stoneId].freq);
      }, 500 + step * 580);
      const offT = window.setTimeout(() => {
        setLitStone(null);
      }, 500 + step * 580 + 360);
      timersRef.current.push(startT, offT);
    });

    const doneT = window.setTimeout(() => {
      if (hasCompletedRef.current) return;
      setLitStone(null);
      setMode('repeat');
      setMessage('Your turn! Tap the stones in the exact same order!');
    }, 500 + seq.length * 580 + 120);
    timersRef.current.push(doneT);
  }, []);

  useEffect(() => {
    playDemoSequence(sequence);
    return clearTimers;
  }, [sequence, playDemoSequence]);

  useEffect(() => {
    if (mode === 'won') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode]);

  useEffect(() => {
    if (mode !== 'won' && secondsLeft === 0) {
      const s = songNumRef.current;
      const stars = s >= 4 ? 3 : s >= 2 ? 2 : 1;
      finishRound(stars);
    }
  }, [mode, secondsLeft]);

  const handleTapStone = (stoneId: number) => {
    if (mode !== 'repeat' || hasCompletedRef.current) return;
    setLitStone(stoneId);
    playStoneNote(STONES[stoneId].freq);
    const unlitT = window.setTimeout(
      () => setLitStone((curr) => (curr === stoneId ? null : curr)),
      260
    );
    timersRef.current.push(unlitT);

    if (stoneId === sequence[inputIdx]) {
      const nextIdx = inputIdx + 1;
      if (nextIdx >= sequence.length) {
        if (songNum >= TOTAL_SONGS) {
          setMessage('Enchanting! You played all 4 StarClan melodies!');
          finishRound(3);
        } else {
          playBattleSfx('victory');
          const nextSong = songNum + 1;
          songNumRef.current = nextSong;
          setSongNum(nextSong);
          setMessage(`Beautiful melody! Preparing Song ${nextSong}…`);
          setMode('watch');
          const nextT = window.setTimeout(() => {
            if (!hasCompletedRef.current) {
              setSequence(makeSequence(2 + nextSong));
            }
          }, 700);
          timersRef.current.push(nextT);
        }
      } else {
        setInputIdx(nextIdx);
      }
    } else {
      playBattleSfx('hurt');
      setMessage('Oops! Let’s watch that melody glow one more time!');
      setMode('watch');
      const retryT = window.setTimeout(() => {
        if (!hasCompletedRef.current) {
          playDemoSequence(sequence);
        }
      }, 750);
      timersRef.current.push(retryT);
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
            <Music className="h-4 w-4" />
            <span className="font-num text-base">
              Song {songNum}/{TOTAL_SONGS}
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

      {/* Moonpool Musical Stage */}
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#292130] p-6 shadow-sm sm:p-8">
        <img
          src={realm.image}
          alt={realm.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />

        <div className="relative z-10 w-full max-w-4xl rounded-3xl border border-[#e6dccf] bg-[#faf6f0]/95 p-6 text-center shadow-xl sm:p-8">
          <div className="text-xs font-bold uppercase tracking-wide text-[#6d4c9c]">
            Moonpool Melody Stones · {sequence.length} Notes
          </div>
          <h3 className="font-display mt-1 text-2xl font-bold text-[#292130] sm:text-3xl">
            {message}
          </h3>

          {/* Progress Dots for Current Melody */}
          <div className="mt-4 flex justify-center gap-2">
            {sequence.map((_, idx) => (
              <div
                key={idx}
                className={`h-3 w-3 rounded-full transition-colors ${
                  idx < inputIdx
                    ? 'bg-[#2c8a67]'
                    : idx === inputIdx && mode === 'repeat'
                      ? 'bg-[#d94b75]'
                      : 'bg-[#d6cbbd]'
                }`}
              />
            ))}
          </div>

          {/* 5 Glowing Musical Moonstones */}
          <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-5">
            {STONES.map((stone) => {
              const isLit = litStone === stone.id;
              return (
                <button
                  key={stone.id}
                  type="button"
                  disabled={mode !== 'repeat'}
                  onPointerDown={() => handleTapStone(stone.id)}
                  style={{
                    backgroundColor: isLit ? stone.glowBg : stone.baseBg,
                    borderColor: stone.border,
                    transform: isLit ? 'scale(1.08)' : 'scale(1)',
                  }}
                  className="flex aspect-square flex-col items-center justify-center rounded-3xl border-4 p-4 shadow-md transition-all duration-150 active:scale-95 disabled:cursor-default"
                >
                  <Sparkles
                    className={`h-9 w-9 ${isLit ? 'text-white' : 'text-[#292130]/75'}`}
                  />
                  <span
                    className={`font-display mt-2 text-sm font-bold ${
                      isLit ? 'text-white' : 'text-[#292130]'
                    }`}
                  >
                    {stone.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {mode === 'won' && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#292130]/60 p-6 backdrop-blur-xs">
            <div className="anim-pop-in w-full max-w-md rounded-3xl border border-[#e6dccf] bg-white p-7 text-center shadow-xl">
              <div className="text-xs font-bold text-[#2c8a67]">StarClan Song Complete!</div>
              <h3 className="font-display mt-1 text-2xl font-bold text-[#292130]">
                StarClan Word Gate Appears!
              </h3>
              <p className="mt-2 text-sm text-[#5d5368]">
                The Moonpool shimmers! Opening your StarClan Word Gate…
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
