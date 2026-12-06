import { Clock, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AdventureLevel, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface FireflyPopGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  onGoalReached: (starsEarned: number) => void;
  onExit: () => void;
}

interface Bubble {
  id: number;
  x: number;
  y: number;
  r: number;
  vy: number;
  sway: number;
  kind: 'pink' | 'gold' | 'rainbow' | 'storm';
  color: string;
}

interface PopRing {
  x: number;
  y: number;
  r: number;
  life: number;
  color: string;
  label: string;
}

const CANVAS_W = 900;
const CANVAS_H = 480;
const ROUND_SECONDS = 60;
let nextBubbleId = 1;

export function FireflyPopGame({
  level,
  realm,
  onGoalReached,
  onExit,
}: FireflyPopGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgRef = useRef<HTMLImageElement | null>(null);

  const targetPoints = Math.max(20, level.targetCount + 8);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [phase, setPhase] = useState<'playing' | 'won'>('playing');

  const refState = useRef({
    tick: 0,
    score: 0,
    combo: 0,
    spawnTimer: 10,
    bubbles: [] as Bubble[],
    rings: [] as PopRing[],
    running: true,
  });

  const hasCompletedRef = useRef(false);
  const goalTimeoutRef = useRef<number | null>(null);

  const finishRound = (stars: number) => {
    if (hasCompletedRef.current) return;
    hasCompletedRef.current = true;
    refState.current.running = false;
    setPhase('won');
    playBattleSfx('victory');
    goalTimeoutRef.current = window.setTimeout(() => onGoalReached(stars), 800);
  };

  useEffect(() => {
    return () => {
      if (goalTimeoutRef.current !== null) window.clearTimeout(goalTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const img = new Image();
    img.src = realm.image;
    bgRef.current = img;
  }, [realm.image]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === 'playing' && secondsLeft === 0) {
      const ratio = refState.current.score / targetPoints;
      const stars = ratio >= 0.85 ? 3 : ratio >= 0.45 ? 2 : 1;
      finishRound(stars);
    }
  }, [phase, secondsLeft, targetPoints]);

  useEffect(() => {
    let rafId = 0;

    const loop = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const s = refState.current;

      if (s.running) {
        s.tick += 1;
        s.spawnTimer -= 1;
        if (s.spawnTimer <= 0 && s.bubbles.length < 16) {
          const roll = Math.random();
          const kind: Bubble['kind'] =
            roll < 0.14
              ? 'storm'
              : roll < 0.3
                ? 'rainbow'
                : roll < 0.62
                  ? 'gold'
                  : 'pink';
          const palette: Record<Bubble['kind'], string> = {
            pink: '#f472b6',
            gold: '#fbbf24',
            rainbow: '#38bdf8',
            storm: '#475569',
          };
          s.bubbles.push({
            id: nextBubbleId++,
            x: 65 + Math.random() * (CANVAS_W - 130),
            y: CANVAS_H + 36,
            r: kind === 'rainbow' ? 30 : kind === 'gold' ? 34 : 38,
            vy: (1.5 + Math.random() * 1.4) * level.speedScale,
            sway: Math.random() * 6,
            kind,
            color: palette[kind],
          });
          s.spawnTimer = Math.max(16, Math.floor(28 / level.speedScale));
        }

        for (const b of s.bubbles) {
          b.y -= b.vy;
          b.x += Math.sin(s.tick * 0.04 + b.sway) * 0.9;
        }
        s.bubbles = s.bubbles.filter((b) => b.y > -50);

        for (const rg of s.rings) {
          rg.r += 2.2;
          rg.life -= 1;
        }
        s.rings = s.rings.filter((rg) => rg.life > 0);
      }

      // Draw backdrop
      ctx.fillStyle = realm.skyTop;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      if (bgRef.current && bgRef.current.complete && bgRef.current.naturalWidth > 0) {
        ctx.save();
        ctx.globalAlpha = 0.78;
        ctx.drawImage(bgRef.current, 0, 0, CANVAS_W, CANVAS_H);
        ctx.restore();
      }

      // Soft twilight overlay so glowing bubbles pop vividly
      ctx.fillStyle = 'rgba(35, 26, 43, 0.25)';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Draw glowing bubbles
      for (const b of s.bubbles) {
        ctx.save();
        ctx.translate(b.x, b.y);

        const grad = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.3, 4, 0, 0, b.r);
        if (b.kind === 'storm') {
          grad.addColorStop(0, '#94a3b8');
          grad.addColorStop(1, '#1e293b');
        } else if (b.kind === 'rainbow') {
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.45, '#c084fc');
          grad.addColorStop(1, '#38bdf8');
        } else {
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.55, b.color);
          grad.addColorStop(1, b.color);
        }

        ctx.globalAlpha = 0.9;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.lineWidth = 2.6;
        ctx.strokeStyle = b.kind === 'storm' ? '#0f172a' : 'rgba(255,255,255,0.85)';
        ctx.stroke();

        // Glossy highlight
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.ellipse(-b.r * 0.32, -b.r * 0.32, b.r * 0.22, b.r * 0.12, -0.6, 0, Math.PI * 2);
        ctx.fill();

        // Center star or cloud mark
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 16px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          b.kind === 'storm' ? '✕' : b.kind === 'rainbow' ? '+3' : b.kind === 'gold' ? '+2' : '★',
          0,
          1
        );
        ctx.restore();
      }

      // Draw pop rings
      for (const rg of s.rings) {
        ctx.save();
        ctx.globalAlpha = rg.life / 22;
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(rg.label, rg.x, rg.y - 10);
        ctx.restore();
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [level.speedScale, realm]);

  const handleTap = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const s = refState.current;
    if (!canvas || !s.running) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * CANVAS_W;
    const y = ((clientY - rect.top) / rect.height) * CANVAS_H;

    // Check top-most bubble hit (generous iPad tap hitbox!)
    for (let i = s.bubbles.length - 1; i >= 0; i--) {
      const b = s.bubbles[i];
      const dx = x - b.x;
      const dy = y - b.y;
      if (dx * dx + dy * dy <= (b.r + 12) * (b.r + 12)) {
        s.bubbles.splice(i, 1);
        if (b.kind === 'storm') {
          s.combo = 0;
          s.score = Math.max(0, s.score - 2);
          setCombo(0);
          setScore(s.score);
          playBattleSfx('hurt');
          s.rings.push({ x: b.x, y: b.y, r: b.r, life: 22, color: '#f43f5e', label: 'Oops -2' });
        } else {
          const pts = b.kind === 'rainbow' ? 3 : b.kind === 'gold' ? 2 : 1;
          s.combo += 1;
          s.score = Math.min(targetPoints, s.score + pts);
          setCombo(s.combo);
          setScore(s.score);
          playBattleSfx('correct');
          s.rings.push({
            x: b.x,
            y: b.y,
            r: b.r,
            life: 22,
            color: b.color,
            label: `+${pts}!`,
          });

          if (s.score >= targetPoints) {
            finishRound(3);
          }
        }
        return;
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

          <div className="flex items-center gap-1.5 text-sm font-bold text-[#d94b75]">
            <Sparkles className="h-4 w-4 text-[#c98617]" />
            <span className="font-num text-base">
              {score}/{targetPoints}
            </span>
            {combo >= 4 && (
              <span className="text-xs font-bold text-[#6d4c9c]">· {combo}x Pop Streak!</span>
            )}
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

      {/* Full-Screen Pop Stage */}
      <div className="relative flex min-h-[360px] flex-1 overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#292130] shadow-sm">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={(e) => handleTap(e.clientX, e.clientY)}
          className="block h-full w-full cursor-pointer touch-none select-none"
        />

        {phase === 'won' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#292130]/55 p-6 backdrop-blur-xs">
            <div className="anim-pop-in w-full max-w-md rounded-3xl border border-[#e6dccf] bg-white p-7 text-center shadow-xl">
              <div className="text-xs font-bold text-[#2c8a67]">Firefly Glow Complete!</div>
              <h3 className="font-display mt-1 text-2xl font-bold text-[#292130]">
                StarClan Word Gate Appears!
              </h3>
              <p className="mt-2 text-sm text-[#5d5368]">
                Opening your StarClan Word &amp; Reading Gate…
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 rounded-2xl border border-[#e6dccf] bg-white px-5 py-3 text-center text-sm font-medium text-[#5d5368]">
        Tap glowing Pink (★), Gold (+2), and Rainbow (+3) Starlight Bubbles—avoid dark Storm Clouds (✕)!
      </div>
    </div>
  );
}
