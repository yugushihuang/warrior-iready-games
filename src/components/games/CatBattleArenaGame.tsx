import {
  Clock,
  Coins,
  Flame,
  Heart,
  Shield,
  Sparkles,
  Swords,
  Wind,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AdventureLevel, AdventureProgress, RealmInfo } from '../../data/adventureData';
import { CATS, CLANS } from '../../data/clansAndCats';
import { WarriorCat } from '../../types';
import { playBattleSfx } from '../../utils/audioAndIcon';
import { CatAvatar } from '../CatAvatar';
import { DressedCatPortrait } from '../DressedCatPortrait';

interface CatBattleArenaGameProps {
  level: AdventureLevel;
  realm: RealmInfo;
  cat: WarriorCat;
  equipped: AdventureProgress['equippedAccessories'];
  onGoalReached: (starsEarned: number) => void;
  onEarnBonusCoins?: (amount: number) => void;
  onExit: () => void;
}

type RivalStance = 'guard' | 'pounce' | 'swipe';
type PlayerMove = 'strike' | 'leap' | 'swipe';

const ROUND_SECONDS = 60;
const CHALLENGER_IDS = [
  'tigerstar',
  'hawkfrost',
  'mapleshade',
  'brokenstar',
  'breezepelt',
  'crowfeather',
];

const STANCE_RULES: Record<
  RivalStance,
  { cue: string; counter: PlayerMove; tip: string }
> = {
  guard: {
    cue: 'raises a heavy GUARD!',
    counter: 'strike',
    tip: 'Use your Clan Strike to smash Guard!',
  },
  pounce: {
    cue: 'crouches for a wild POUNCE!',
    counter: 'leap',
    tip: 'Use Leap Counter to dodge and strike!',
  },
  swipe: {
    cue: 'swings a sharp CLAW SWIPE!',
    counter: 'swipe',
    tip: 'Use Swift Swipe to duck and counter!',
  },
};

function nextStance(): RivalStance {
  const list: RivalStance[] = ['guard', 'pounce', 'swipe'];
  return list[Math.floor(Math.random() * list.length)];
}

export function CatBattleArenaGame({
  level,
  realm,
  cat,
  equipped,
  onGoalReached,
  onEarnBonusCoins,
  onExit,
}: CatBattleArenaGameProps) {
  const rivals = useMemo(() => {
    const list = CHALLENGER_IDS.map((id) => CATS.find((c) => c.id === id)).filter(
      (c): c is WarriorCat => c !== undefined && c.id !== cat.id
    );
    return list.length >= 3 ? list : CATS.slice(0, 6);
  }, [cat.id]);

  const clanMove = useMemo(() => {
    const raw = CLANS[cat.clan]?.elementMove || 'Clan Strike';
    return raw.replace(/[^\w\s-]/g, '').replace(/\(\d+\s*DMG\)/i, '').trim() || 'Clan Strike';
  }, [cat.clan]);

  const targetWins = Math.min(3, Math.max(2, level.targetCount));

  const [stage, setStage] = useState<'pick' | 'fight' | 'prize' | 'won'>('pick');
  const [selectedRival, setSelectedRival] = useState<WarriorCat | null>(null);
  const [defeatedIds, setDefeatedIds] = useState<string[]>([]);
  const [playerHp, setPlayerHp] = useState(4);
  const [rivalHp, setRivalHp] = useState(3);
  const [stance, setStance] = useState<RivalStance>(() => nextStance());
  const [powerBoost, setPowerBoost] = useState(false);
  const [turnLocked, setTurnLocked] = useState(false);
  const [log, setLog] = useState('Pick which rival Warrior Cat you want to challenge!');
  const [outcome, setOutcome] = useState<'idle' | 'crit' | 'hit' | 'clash'>('idle');
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [coinsWon, setCoinsWon] = useState(0);

  const defeatedCountRef = useRef(0);
  const hasCompletedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  const finishRound = (stars: number) => {
    if (hasCompletedRef.current) return;
    hasCompletedRef.current = true;
    clearTimers();
    setStage('won');
    playBattleSfx('victory');
    const doneT = window.setTimeout(() => onGoalReached(stars), 800);
    timersRef.current.push(doneT);
  };

  useEffect(() => {
    return clearTimers;
  }, []);

  // 1-minute max play cap
  useEffect(() => {
    if (stage === 'won' || stage === 'prize') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage]);

  useEffect(() => {
    if (stage !== 'won' && stage !== 'prize' && secondsLeft === 0) {
      const wins = defeatedCountRef.current;
      const stars = wins >= 2 ? 3 : wins >= 1 ? 2 : 1;
      finishRound(stars);
    }
  }, [stage, secondsLeft]);

  const handleChooseOpponent = (opp: WarriorCat) => {
    if (hasCompletedRef.current) return;
    playBattleSfx('correct');
    setSelectedRival(opp);
    setRivalHp(3);
    setStance(nextStance());
    setOutcome('idle');
    setTurnLocked(false);
    setLog(`${opp.name} accepts your challenge! Watch their stance and strike!`);
    setStage('fight');
  };

  const handleAttack = (move: PlayerMove) => {
    if (!selectedRival || turnLocked || stage !== 'fight' || hasCompletedRef.current) return;
    const rule = STANCE_RULES[stance];
    const isCounter = move === rule.counter;

    let nextRivalHp = rivalHp;
    let nextPlayerHp = playerHp;

    if (isCounter) {
      const dmg = powerBoost || move === 'strike' ? 2 : 1;
      nextRivalHp = Math.max(0, rivalHp - dmg);
      setPowerBoost(false);
      setOutcome('crit');
      playBattleSfx('correct');
      setLog(
        `CRITICAL HIT! ${cat.name} dealt ${dmg} damage to ${selectedRival.name}!`
      );
    } else {
      const isWeak =
        (stance === 'pounce' && move === 'strike') ||
        (stance === 'swipe' && move === 'leap') ||
        (stance === 'guard' && move === 'swipe');
      if (isWeak) {
        nextPlayerHp = Math.max(1, playerHp - 1);
        setOutcome('hit');
        playBattleSfx('hurt');
        setLog(`${selectedRival.name} countered! Check the stance tip below!`);
      } else {
        nextRivalHp = Math.max(0, rivalHp - 1);
        setOutcome('clash');
        playBattleSfx('correct');
        setLog(`Fierce clash! ${cat.name} scratched ${selectedRival.name}!`);
      }
    }

    setRivalHp(nextRivalHp);
    setPlayerHp(nextPlayerHp);
    setTurnLocked(true);

    const turnT = window.setTimeout(() => {
      if (hasCompletedRef.current) return;
      if (nextRivalHp <= 0) {
        playBattleSfx('victory');
        setDefeatedIds((prev) => {
          const next = prev.includes(selectedRival.id) ? prev : [...prev, selectedRival.id];
          defeatedCountRef.current = next.length;
          return next;
        });
        setTurnLocked(false);
        setStage('prize');
      } else {
        setStance(nextStance());
        setTurnLocked(false);
      }
    }, 700);
    timersRef.current.push(turnT);
  };

  const handleClaimPrize = (kind: 'coins' | 'power' | 'heal') => {
    if (hasCompletedRef.current) return;
    if (kind === 'coins') {
      setCoinsWon((c) => c + 20);
      onEarnBonusCoins?.(20);
    } else if (kind === 'power') {
      setPowerBoost(true);
    } else {
      setPlayerHp(4);
    }

    if (defeatedCountRef.current >= targetWins) {
      const stars = playerHp >= 3 ? 3 : 2;
      finishRound(stars);
    } else {
      playBattleSfx('victory');
      setSelectedRival(null);
      setLog('Awesome win! Pick your next challenger!');
      setStage('pick');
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

        <div className="flex flex-wrap items-center gap-4">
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

          <div className="flex items-center gap-1.5 text-sm font-semibold text-[#6d4c9c]">
            <Swords className="h-4 w-4" />
            <span className="font-num text-base font-bold">
              {defeatedIds.length}/{targetWins} Wins
            </span>
          </div>

          {coinsWon > 0 && (
            <div className="flex items-center gap-1 text-sm font-bold text-[#c98617]">
              <Coins className="h-4 w-4" />
              <span className="font-num">+{coinsWon}</span>
            </div>
          )}

          <div className="flex items-center gap-1">
            {[1, 2, 3, 4].map((h) => (
              <Heart
                key={h}
                className={`h-5 w-5 ${
                  h <= playerHp
                    ? 'fill-[#d94b75] text-[#d94b75]'
                    : 'fill-transparent text-[#d6cbbd]'
                }`}
              />
            ))}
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

      {/* Main Arena Stage */}
      <div className="relative flex flex-1 flex-col justify-center overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#292130] p-5 shadow-sm sm:p-8">
        <img
          src={realm.image}
          alt={realm.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />

        {/* PICK YOUR OPPONENT */}
        {stage === 'pick' && (
          <div className="relative z-10 mx-auto w-full max-w-4xl rounded-3xl border border-[#e6dccf] bg-[#faf6f0]/95 p-6 shadow-xl sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-[#d94b75]">
                  Warrior Battle Arena · Pick a Fight!
                </div>
                <h3 className="font-display mt-1 text-2xl font-bold text-[#292130] sm:text-3xl">
                  Who Do You Want to Challenge?
                </h3>
              </div>
              {powerBoost && (
                <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#fef3c7] px-3.5 py-2 text-xs font-bold text-[#b4690e]">
                  <Sparkles className="h-4 w-4" />
                  Power ×2 Ready!
                </div>
              )}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {rivals.map((opp) => {
                const beaten = defeatedIds.includes(opp.id);
                return (
                  <button
                    key={opp.id}
                    type="button"
                    disabled={beaten}
                    onClick={() => handleChooseOpponent(opp)}
                    className={`flex flex-col items-center rounded-2xl border-2 p-4 text-center transition-all ${
                      beaten
                        ? 'border-[#2c8a67]/40 bg-[#ecfdf5] opacity-70'
                        : 'border-[#e6dccf] bg-white hover:border-[#d94b75] hover:bg-[#fff5f7] active:scale-95'
                    }`}
                  >
                    <CatAvatar cat={opp} className="h-20 w-20 sm:h-24 sm:w-24" />
                    <div className="font-display mt-2 text-base font-bold text-[#292130]">
                      {opp.name}
                    </div>
                    <div className="text-xs font-semibold text-[#6d4c9c]">{opp.clan}</div>
                    <div
                      className={`mt-2.5 w-full rounded-xl py-1.5 text-xs font-bold ${
                        beaten
                          ? 'bg-[#2c8a67] text-white'
                          : 'bg-[#d94b75] text-white'
                      }`}
                    >
                      {beaten ? 'Defeated!' : 'Pick a Fight!'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ACTIVE FIGHT */}
        {stage === 'fight' && selectedRival && (
          <div className="relative z-10 mx-auto w-full max-w-4xl rounded-3xl border border-[#e6dccf] bg-[#faf6f0]/95 p-6 shadow-xl sm:p-8">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
              <div className="flex items-center gap-3 rounded-2xl border border-[#e6dccf] bg-white p-4">
                <DressedCatPortrait
                  cat={cat}
                  equipped={equipped}
                  className="h-20 w-20 shrink-0 sm:h-24 sm:w-24"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-display text-lg font-bold text-[#292130]">
                    {cat.name}
                  </div>
                  <div className="text-xs font-semibold text-[#2c8a67]">{cat.clan}</div>
                  <div className="mt-2 flex gap-1.5">
                    {[1, 2, 3, 4].map((hp) => (
                      <div
                        key={hp}
                        className={`h-2.5 flex-1 rounded-full ${
                          hp <= playerHp ? 'bg-[#2c8a67]' : 'bg-[#e6dccf]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="text-center">
                <Swords className="mx-auto h-7 w-7 text-[#d94b75]" />
                <div className="font-display text-xs font-bold text-[#6d4c9c]">VS</div>
              </div>

              <div className="flex flex-row-reverse items-center gap-3 rounded-2xl border border-[#d94b75]/40 bg-white p-4 text-right">
                <CatAvatar
                  cat={selectedRival}
                  className="h-20 w-20 shrink-0 sm:h-24 sm:w-24"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-display text-lg font-bold text-[#292130]">
                    {selectedRival.name}
                  </div>
                  <div className="text-xs font-semibold text-[#d94b75]">
                    {selectedRival.clan}
                  </div>
                  <div className="mt-2 flex flex-row-reverse gap-1.5">
                    {[1, 2, 3].map((hp) => (
                      <div
                        key={hp}
                        className={`h-2.5 flex-1 rounded-full ${
                          hp <= rivalHp ? 'bg-[#d94b75]' : 'bg-[#e6dccf]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div
              className={`mt-5 rounded-2xl border p-4 text-center ${
                outcome === 'crit'
                  ? 'border-[#2c8a67]/40 bg-[#ecfdf5]'
                  : outcome === 'hit'
                    ? 'border-[#d94b75]/40 bg-[#fff1f4]'
                    : 'border-[#e6dccf] bg-white'
              }`}
            >
              <div className="text-xs font-bold uppercase tracking-wide text-[#6d4c9c]">
                {selectedRival.name} {STANCE_RULES[stance].cue}
              </div>
              <p className="mt-1 text-base font-bold text-[#292130]">{log}</p>
              <p className="mt-1 text-xs font-medium text-[#5d5368]">
                {STANCE_RULES[stance].tip}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                disabled={turnLocked}
                onClick={() => handleAttack('strike')}
                className="flex flex-col items-center rounded-2xl bg-[#d94b75] px-5 py-4 text-white transition-transform hover:bg-[#be3b62] active:scale-95 disabled:opacity-50"
              >
                <Flame className="h-6 w-6" />
                <span className="font-display mt-1 text-lg font-bold">{clanMove}</span>
                <span className="text-xs text-white/85">Beats Guard</span>
              </button>
              <button
                type="button"
                disabled={turnLocked}
                onClick={() => handleAttack('leap')}
                className="flex flex-col items-center rounded-2xl bg-[#6d4c9c] px-5 py-4 text-white transition-transform hover:bg-[#593c82] active:scale-95 disabled:opacity-50"
              >
                <Wind className="h-6 w-6" />
                <span className="font-display mt-1 text-lg font-bold">Leap Counter</span>
                <span className="text-xs text-white/85">Beats Pounce</span>
              </button>
              <button
                type="button"
                disabled={turnLocked}
                onClick={() => handleAttack('swipe')}
                className="flex flex-col items-center rounded-2xl bg-[#2c8a67] px-5 py-4 text-white transition-transform hover:bg-[#227053] active:scale-95 disabled:opacity-50"
              >
                <Zap className="h-6 w-6" />
                <span className="font-display mt-1 text-lg font-bold">Swift Swipe</span>
                <span className="text-xs text-white/85">Beats Claw Swipe</span>
              </button>
            </div>
          </div>
        )}

        {/* PICK YOUR VICTORY PRIZE */}
        {stage === 'prize' && selectedRival && (
          <div className="relative z-10 mx-auto w-full max-w-3xl rounded-3xl border border-[#e6dccf] bg-[#faf6f0] p-6 text-center shadow-2xl sm:p-8">
            <div className="text-xs font-bold uppercase tracking-wide text-[#2c8a67]">
              Victory! {selectedRival.name} Surrendered!
            </div>
            <h3 className="font-display mt-1 text-3xl font-bold text-[#292130]">
              Pick What You Want!
            </h3>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => handleClaimPrize('coins')}
                className="flex flex-col items-center rounded-2xl border-2 border-[#e6dccf] bg-white p-5 hover:border-[#c98617] hover:bg-[#fffbeb] active:scale-95"
              >
                <Coins className="h-9 w-9 text-[#c98617]" />
                <div className="font-display mt-2 text-lg font-bold text-[#292130]">
                  +20 Star Coins
                </div>
                <p className="mt-1 text-xs text-[#5d5368]">
                  Buy crowns, wings &amp; kits in Cat Studio!
                </p>
              </button>
              <button
                type="button"
                onClick={() => handleClaimPrize('power')}
                className="flex flex-col items-center rounded-2xl border-2 border-[#e6dccf] bg-white p-5 hover:border-[#d94b75] hover:bg-[#fff5f7] active:scale-95"
              >
                <Sparkles className="h-9 w-9 text-[#d94b75]" />
                <div className="font-display mt-2 text-lg font-bold text-[#292130]">
                  StarClan Power ×2
                </div>
                <p className="mt-1 text-xs text-[#5d5368]">
                  Double damage on your next counter strike!
                </p>
              </button>
              <button
                type="button"
                onClick={() => handleClaimPrize('heal')}
                className="flex flex-col items-center rounded-2xl border-2 border-[#e6dccf] bg-white p-5 hover:border-[#2c8a67] hover:bg-[#ecfdf5] active:scale-95"
              >
                <Shield className="h-9 w-9 text-[#2c8a67]" />
                <div className="font-display mt-2 text-lg font-bold text-[#292130]">
                  Full Hearts Heal
                </div>
                <p className="mt-1 text-xs text-[#5d5368]">
                  Restore all 4 hearts before your next duel!
                </p>
              </button>
            </div>
          </div>
        )}

        {/* CHAMPION OVERLAY */}
        {stage === 'won' && (
          <div className="relative z-10 mx-auto w-full max-w-md rounded-3xl border border-[#e6dccf] bg-white p-7 text-center shadow-xl">
            <div className="text-xs font-bold text-[#2c8a67]">Arena Champion!</div>
            <h3 className="font-display mt-1 text-2xl font-bold text-[#292130]">
              StarClan Word Gate Appears!
            </h3>
            <p className="mt-2 text-sm text-[#5d5368]">
              Opening your StarClan Word &amp; Reading Gate to lock in your rewards…
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
