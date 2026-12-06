import { ArrowLeft, Cake, Check, RotateCcw, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AdventureLevel, RealmInfo } from '../../data/adventureData';
import { playBattleSfx } from '../../utils/audioAndIcon';

interface BerryCakeBakeryGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  onGoalReached: (stars: number) => void;
  onExit: () => void;
}

type CakeBase = 'honey' | 'berry' | 'lavender';
type CakeFrosting = 'cream' | 'rose' | 'gold';
type CakeTopping = 'berries' | 'daisy' | 'stars';

interface CakeOrder {
  id: number;
  customer: string;
  base: CakeBase;
  frosting: CakeFrosting;
  topping: CakeTopping;
}

const BASES: { id: CakeBase; name: string; color: string; rim: string }[] = [
  { id: 'honey', name: 'Honey Sponge', color: '#f6c873', rim: '#c98a2c' },
  { id: 'berry', name: 'Berry Velvet', color: '#f38ca8', rim: '#be3b62' },
  { id: 'lavender', name: 'Star Vanilla', color: '#dcd0ff', rim: '#7b58b0' },
];

const FROSTINGS: { id: CakeFrosting; name: string; color: string }[] = [
  { id: 'cream', name: 'Sweet Cream', color: '#fff9ef' },
  { id: 'rose', name: 'Rose Swirl', color: '#fbcfe8' },
  { id: 'gold', name: 'Honey Glaze', color: '#fde047' },
];

const TOPPINGS: { id: CakeTopping; name: string; emoji: string }[] = [
  { id: 'berries', name: 'Wild Berries', emoji: '🍓' },
  { id: 'daisy', name: 'Daisy Petals', emoji: '🌼' },
  { id: 'stars', name: 'Silver Stars', emoji: '✨' },
];

const CUSTOMERS = ['Squirrelflight', 'Leafpool', 'Silverstream', 'Spottedleaf', 'Mothwing', 'Bluestar'];

function createOrder(idx: number): CakeOrder {
  return {
    id: idx + 1,
    customer: CUSTOMERS[idx % CUSTOMERS.length],
    base: BASES[Math.floor(Math.random() * BASES.length)].id,
    frosting: FROSTINGS[Math.floor(Math.random() * FROSTINGS.length)].id,
    topping: TOPPINGS[Math.floor(Math.random() * TOPPINGS.length)].id,
  };
}

function CakePreviewSvg({
  base,
  frosting,
  topping,
  size = 'lg',
}: {
  base: CakeBase | null;
  frosting: CakeFrosting | null;
  topping: CakeTopping | null;
  size?: 'sm' | 'lg';
}) {
  const baseObj = BASES.find((b) => b.id === base);
  const frostObj = FROSTINGS.find((f) => f.id === frosting);

  return (
    <svg
      viewBox="0 0 180 140"
      className={size === 'lg' ? 'h-40 w-52' : 'h-24 w-32'}
      aria-label="Decorated woodland cake"
    >
      {/* Wooden cake stand */}
      <ellipse cx="90" cy="124" rx="68" ry="11" fill="#e6d4be" stroke="#a6835c" strokeWidth="2.5" />
      <ellipse cx="90" cy="120" rx="60" ry="8" fill="#f7efe4" />

      {/* Cake Base */}
      {baseObj ? (
        <g>
          <rect
            x="40"
            y="62"
            width="100"
            height="54"
            rx="14"
            fill={baseObj.color}
            stroke={baseObj.rim}
            strokeWidth="3"
          />
          <line x1="42" y1="89" x2="138" y2="89" stroke="#ffffff" strokeWidth="4" opacity="0.7" />
        </g>
      ) : (
        <rect
          x="40"
          y="62"
          width="100"
          height="54"
          rx="14"
          fill="#f4ede3"
          stroke="#cbbca8"
          strokeWidth="2.5"
          strokeDasharray="6 4"
        />
      )}

      {/* Frosting Drip Layer */}
      {frostObj && (
        <path
          d="M38 68 Q40 50 90 50 Q140 50 142 68 L142 78 Q130 88 122 76 Q112 88 100 76 Q90 88 80 76 Q68 88 58 76 Q48 88 38 76 Z"
          fill={frostObj.color}
          stroke="#d6c5b3"
          strokeWidth="2"
        />
      )}

      {/* Toppings */}
      {topping === 'berries' && (
        <g>
          <circle cx="66" cy="52" r="9" fill="#e11d48" stroke="#9f1239" strokeWidth="2" />
          <circle cx="90" cy="46" r="10" fill="#f43f5e" stroke="#9f1239" strokeWidth="2" />
          <circle cx="114" cy="52" r="9" fill="#e11d48" stroke="#9f1239" strokeWidth="2" />
          <path d="M87 36 Q90 30 94 36" stroke="#22c55e" strokeWidth="3" fill="none" />
        </g>
      )}
      {topping === 'daisy' && (
        <g>
          {[64, 90, 116].map((cx, i) => (
            <g key={cx} transform={`translate(${cx}, ${i === 1 ? 46 : 52})`}>
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <ellipse
                  key={deg}
                  cx="0"
                  cy="-7"
                  rx="3.5"
                  ry="6"
                  fill="#ffffff"
                  stroke="#e5e7eb"
                  strokeWidth="0.8"
                  transform={`rotate(${deg})`}
                />
              ))}
              <circle cx="0" cy="0" r="4.5" fill="#f59e0b" />
            </g>
          ))}
        </g>
      )}
      {topping === 'stars' && (
        <g>
          {[
            { x: 64, y: 50 },
            { x: 90, y: 42 },
            { x: 116, y: 50 },
          ].map((p) => (
            <path
              key={p.x}
              d={`M${p.x} ${p.y - 10} L${p.x + 3} ${p.y - 3} L${p.x + 10} ${p.y - 3} L${p.x + 4} ${p.y + 2} L${p.x + 6} ${p.y + 9} L${p.x} ${p.y + 5} L${p.x - 6} ${p.y + 9} L${p.x - 4} ${p.y + 2} L${p.x - 10} ${p.y - 3} L${p.x - 3} ${p.y - 3} Z`}
              fill="#fde047"
              stroke="#ca8a04"
              strokeWidth="1.5"
            />
          ))}
        </g>
      )}
    </svg>
  );
}

export function BerryCakeBakeryGame({
  level,
  realm,
  onGoalReached,
  onExit,
}: BerryCakeBakeryGameProps) {
  const goalOrders = Math.max(4, level.targetCount);
  const [served, setServed] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [order, setOrder] = useState<CakeOrder>(() => createOrder(0));
  const [pickedBase, setPickedBase] = useState<CakeBase | null>(null);
  const [pickedFrosting, setPickedFrosting] = useState<CakeFrosting | null>(null);
  const [pickedTopping, setPickedTopping] = useState<CakeTopping | null>(null);
  const [feedback, setFeedback] = useState('Pick a Cake Base, Frosting, and Topping to match the order!');
  const [status, setStatus] = useState<'playing' | 'won'>('playing');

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
    const stars = served >= goalOrders ? 3 : served >= Math.ceil(goalOrders * 0.6) ? 2 : 1;
    const t = window.setTimeout(() => onGoalReached(stars), 500);
    timersRef.current.push(t);
  }, [secondsLeft, status, served, goalOrders, onGoalReached]);

  const handleServeCake = () => {
    if (status !== 'playing' || hasCompletedRef.current) return;
    if (!pickedBase || !pickedFrosting || !pickedTopping) {
      setFeedback('Add all 3 layers (Base, Frosting, and Topping) before serving!');
      return;
    }

    if (
      pickedBase === order.base &&
      pickedFrosting === order.frosting &&
      pickedTopping === order.topping
    ) {
      playBattleSfx('victory');
      const nextServed = served + 1;
      setServed(nextServed);
      setFeedback(`Purr-fect cake! ${order.customer} loved every sweet bite!`);

      if (nextServed >= goalOrders) {
        hasCompletedRef.current = true;
        clearTimers();
        setStatus('won');
        const t = window.setTimeout(() => onGoalReached(3), 750);
        timersRef.current.push(t);
      } else {
        const t = window.setTimeout(() => {
          setOrder(createOrder(nextServed));
          setPickedBase(null);
          setPickedFrosting(null);
          setPickedTopping(null);
        }, 650);
        timersRef.current.push(t);
      }
    } else {
      playBattleSfx('hurt');
      setFeedback('Oops! Check the picture order on the left and try matching all 3 layers!');
    }
  };

  const handleReset = () => {
    clearTimers();
    hasCompletedRef.current = false;
    setServed(0);
    setSecondsLeft(60);
    setOrder(createOrder(0));
    setPickedBase(null);
    setPickedFrosting(null);
    setPickedTopping(null);
    setFeedback('Pick a Cake Base, Frosting, and Topping to match the order!');
    setStatus('playing');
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
            <Cake className="h-4 w-4" />
            <span className="font-num">
              {served}/{goalOrders}
            </span>
          </span>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Restart bakery"
            className="rounded-xl border border-[#e6dccf] p-2 text-[#5d5368] hover:bg-[#faf6f0]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid flex-1 grid-cols-1 gap-4 rounded-3xl border border-[#e6dccf] bg-gradient-to-b from-[#fff7f2] to-[#fbf3e8] p-5 lg:grid-cols-[340px_1fr]">
        {/* Left: Customer Order Ticket */}
        <div className="flex flex-col items-center justify-between rounded-2xl border border-[#efd7cc] bg-white p-5 text-center shadow-xs">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#d94b75]">
              Order #{order.id}
            </div>
            <h2 className="font-display mt-1 text-2xl font-bold text-[#292130]">
              {order.customer}’s Cake
            </h2>
            <p className="mt-1 text-xs text-[#5d5368]">Match all 3 layers below!</p>
          </div>

          <div className="my-3 rounded-2xl border border-[#f3e6da] bg-[#fffaf5] px-6 py-4">
            <CakePreviewSvg
              base={order.base}
              frosting={order.frosting}
              topping={order.topping}
              size="lg"
            />
          </div>

          <div className="w-full space-y-1.5 rounded-xl bg-[#faf6f0] p-3 text-left text-xs font-semibold text-[#4a3f55]">
            <div>
              1. Base:{' '}
              <span className="text-[#292130]">
                {BASES.find((b) => b.id === order.base)?.name}
              </span>
            </div>
            <div>
              2. Frosting:{' '}
              <span className="text-[#292130]">
                {FROSTINGS.find((f) => f.id === order.frosting)?.name}
              </span>
            </div>
            <div>
              3. Topping:{' '}
              <span className="text-[#292130]">
                {TOPPINGS.find((t) => t.id === order.topping)?.name}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Cake Decorating Counter */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e6dccf] bg-white p-5 shadow-xs">
          <div className="flex flex-col items-center">
            <div className="rounded-xl bg-[#fff5f7] px-4 py-2 text-center text-sm font-bold text-[#9f264b]">
              {feedback}
            </div>
            <div className="mt-3">
              <CakePreviewSvg
                base={pickedBase}
                frosting={pickedFrosting}
                topping={pickedTopping}
                size="lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {/* Step 1: Base */}
            <div className="rounded-2xl border border-[#f0e7db] bg-[#faf6f0] p-3">
              <div className="mb-2 text-xs font-bold text-[#6d4c9c]">1. Cake Base</div>
              <div className="space-y-1.5">
                {BASES.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      playBattleSfx('correct');
                      setPickedBase(b.id);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                      pickedBase === b.id
                        ? 'border-[#d94b75] bg-white text-[#292130] shadow-xs'
                        : 'border-transparent bg-white/70 text-[#5d5368] hover:bg-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="h-4 w-4 rounded-full border"
                        style={{ backgroundColor: b.color, borderColor: b.rim }}
                      />
                      {b.name}
                    </span>
                    {pickedBase === b.id && <Check className="h-3.5 w-3.5 text-[#d94b75]" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Frosting */}
            <div className="rounded-2xl border border-[#f0e7db] bg-[#faf6f0] p-3">
              <div className="mb-2 text-xs font-bold text-[#6d4c9c]">2. Frosting Swirl</div>
              <div className="space-y-1.5">
                {FROSTINGS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      playBattleSfx('correct');
                      setPickedFrosting(f.id);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                      pickedFrosting === f.id
                        ? 'border-[#d94b75] bg-white text-[#292130] shadow-xs'
                        : 'border-transparent bg-white/70 text-[#5d5368] hover:bg-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="h-4 w-4 rounded-full border border-[#d6cbbd]"
                        style={{ backgroundColor: f.color }}
                      />
                      {f.name}
                    </span>
                    {pickedFrosting === f.id && <Check className="h-3.5 w-3.5 text-[#d94b75]" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 3: Topping */}
            <div className="rounded-2xl border border-[#f0e7db] bg-[#faf6f0] p-3">
              <div className="mb-2 text-xs font-bold text-[#6d4c9c]">3. Sweet Topping</div>
              <div className="space-y-1.5">
                {TOPPINGS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      playBattleSfx('correct');
                      setPickedTopping(t.id);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                      pickedTopping === t.id
                        ? 'border-[#d94b75] bg-white text-[#292130] shadow-xs'
                        : 'border-transparent bg-white/70 text-[#5d5368] hover:bg-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <span>{t.emoji}</span>
                      {t.name}
                    </span>
                    {pickedTopping === t.id && <Check className="h-3.5 w-3.5 text-[#d94b75]" />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleServeCake}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#d94b75] px-6 py-3.5 text-base font-bold text-white shadow-md transition-transform hover:bg-[#be3b62] active:scale-[0.99]"
          >
            <Sparkles className="h-5 w-5" />
            Serve Cake to {order.customer}!
          </button>
        </div>
      </div>
    </div>
  );
}
