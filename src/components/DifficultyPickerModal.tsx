import { ChevronRight, Flame, Sprout, Star, X } from 'lucide-react';
import { useEffect } from 'react';
import {
  AdventureLevel,
  GameDifficulty,
  getGameTypeLabel,
  getRealmById,
} from '../data/adventureData';
import { GameCardArt } from './GameCardArt';

interface DifficultyPickerModalProps {
  level: AdventureLevel;
  isDaily: boolean;
  currentDifficulty: GameDifficulty;
  gameCost: number;
  starCoins: number;
  onSelectDifficulty: (difficulty: GameDifficulty) => void;
  onCancel: () => void;
}

interface DifficultyOption {
  id: GameDifficulty;
  label: string;
  description: string;
  icon: typeof Sprout;
  iconBg: string;
  iconColor: string;
  activeBorder: string;
  activeBg: string;
  ctaBg: string;
}

const DIFFICULTY_OPTIONS: DifficultyOption[] = [
  {
    id: 'easy',
    label: 'Easy',
    description: 'Relaxed speed and gentle pace — great for warming up.',
    icon: Sprout,
    iconBg: 'bg-[#e6f5ee]',
    iconColor: 'text-[#217354]',
    activeBorder: 'border-[#2c8a67]',
    activeBg: 'bg-[#f4fbf7]',
    ctaBg: 'bg-[#2c8a67]',
  },
  {
    id: 'normal',
    label: 'Normal',
    description: 'Balanced speed — the classic Warrior Clan adventure.',
    icon: Star,
    iconBg: 'bg-[#fef3db]',
    iconColor: 'text-[#b4690e]',
    activeBorder: 'border-[#d97706]',
    activeBg: 'bg-[#fffaf0]',
    ctaBg: 'bg-[#d97706]',
  },
  {
    id: 'hard',
    label: 'Hard',
    description: 'Fast and challenging — built for bold Clan Leaders.',
    icon: Flame,
    iconBg: 'bg-[#fde9ef]',
    iconColor: 'text-[#be3b62]',
    activeBorder: 'border-[#d94b75]',
    activeBg: 'bg-[#fff5f8]',
    ctaBg: 'bg-[#d94b75]',
  },
];

export function DifficultyPickerModal({
  level,
  isDaily,
  currentDifficulty,
  gameCost,
  starCoins,
  onSelectDifficulty,
  onCancel,
}: DifficultyPickerModalProps) {
  const realm = getRealmById(level.realmId);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1524]/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="difficulty-modal-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#faf6f0] text-[#292130] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Game Visual Banner */}
        <div className="relative h-36 w-full overflow-hidden bg-[#292130]">
          <GameCardArt gameType={level.gameType} className="h-full w-full" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#1c1524]/90 via-[#1c1524]/45 to-transparent" />

          <button
            type="button"
            onClick={onCancel}
            aria-label="Close difficulty menu"
            className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#1c1524]/65 text-white transition-colors hover:bg-[#1c1524]/85 focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="absolute inset-x-5 bottom-3 flex items-end justify-between gap-2 text-white">
            <div className="min-w-0 text-xs font-semibold text-white/95">
              <span>{realm.name}</span>
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              <span>{getGameTypeLabel(level.gameType, 'en')}</span>
            </div>
            {isDaily && (
              <span className="shrink-0 text-xs font-bold text-[#fde68a]">
                2× Daily Coins
              </span>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6">
          <h2
            id="difficulty-modal-title"
            className="font-display text-2xl font-bold leading-tight text-[#292130]"
          >
            {level.title}
          </h2>
          <p className="mt-1 text-sm text-[#5d5368]">
            Choose your difficulty to start playing · Costs{' '}
            <span className="font-num font-bold text-[#c98617]">{gameCost} Star Coins</span> (You
            have <span className="font-num font-bold text-[#292130]">{starCoins}</span>).
          </p>

          <div className="mt-4 flex flex-col gap-2.5">
            {DIFFICULTY_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isLastPicked = currentDifficulty === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectDifficulty(opt.id)}
                  className={`group flex min-h-[68px] w-full items-center gap-3.5 rounded-2xl border-2 px-4 py-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-[#d94b75] ${
                    isLastPicked
                      ? `${opt.activeBorder} ${opt.activeBg}`
                      : 'border-[#e6dccf] bg-white hover:border-[#cfc2b2]'
                  }`}
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${opt.iconBg} ${opt.iconColor}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className="font-display text-lg font-bold text-[#292130]">
                        {opt.label}
                      </span>
                      {isLastPicked && (
                        <span className="text-xs font-semibold text-[#6d4c9c]">
                          · Last played
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug text-[#5d5368]">
                      {opt.description}
                    </span>
                  </span>

                  <span
                    className={`inline-flex shrink-0 items-center gap-0.5 rounded-xl px-3 py-2 text-xs font-bold text-white transition-transform group-hover:translate-x-0.5 ${opt.ctaBg}`}
                  >
                    <span>Play ({gameCost}c)</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl px-4 py-2 text-sm font-semibold text-[#5d5368] transition-colors hover:bg-[#efe7dc] hover:text-[#292130]"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
