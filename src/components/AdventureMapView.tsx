import { Lock, Play, Sparkles, Star } from 'lucide-react';
import { useState } from 'react';
import {
  ACCESSORIES,
  ADVENTURE_LEVELS,
  AdventureLevel,
  AdventureProgress,
  COMPANION_KITS,
  getGameTypeLabel,
  getRealmById,
  HERO_BANNER_IMG,
  REALMS,
} from '../data/adventureData';
import { WarriorCat } from '../types';
import { DressedCatPortrait } from './DressedCatPortrait';

interface AdventureMapViewProps {
  progress: AdventureProgress;
  activeCat: WarriorCat;
  onStartLevel: (level: AdventureLevel) => void;
  onOpenStudio: () => void;
}

export function AdventureMapView({
  progress,
  activeCat,
  onStartLevel,
  onOpenStudio,
}: AdventureMapViewProps) {
  const defaultLevel =
    ADVENTURE_LEVELS.find((l) => l.id === Math.min(progress.unlockedLevel, 12)) ||
    ADVENTURE_LEVELS[0];

  const [selectedRealmId, setSelectedRealmId] = useState<string>(defaultLevel.realmId);
  const [selectedLevelId, setSelectedLevelId] = useState<number>(defaultLevel.id);

  const activeRealm = getRealmById(selectedRealmId);
  const realmLevels = ADVENTURE_LEVELS.filter((l) => l.realmId === activeRealm.id);
  const featuredLevel =
    ADVENTURE_LEVELS.find((l) => l.id === selectedLevelId) || realmLevels[0];
  const featuredUnlocked = featuredLevel.id <= progress.unlockedLevel;

  const totalStars = Object.values(progress.completedLevels).reduce(
    (sum, s) => sum + s,
    0
  );
  const activeKit = progress.activeKitId
    ? COMPANION_KITS.find((k) => k.id === progress.activeKitId)
    : null;

  const rewardAccessory = featuredLevel.rewardAccessoryId
    ? ACCESSORIES.find((a) => a.id === featuredLevel.rewardAccessoryId)
    : null;
  const rewardKit = featuredLevel.rewardKitId
    ? COMPANION_KITS.find((k) => k.id === featuredLevel.rewardKitId)
    : null;

  const handleSelectRealm = (realmId: string) => {
    setSelectedRealmId(realmId);
    const levelsInRealm = ADVENTURE_LEVELS.filter((l) => l.realmId === realmId);
    const bestUnlocked =
      levelsInRealm.find(
        (l) => l.id <= progress.unlockedLevel && !progress.completedLevels[l.id]
      ) ||
      levelsInRealm.find((l) => l.id <= progress.unlockedLevel) ||
      levelsInRealm[0];
    if (bestUnlocked) setSelectedLevelId(bestUnlocked.id);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 pb-12">
      {/* Main Full-Bleed Storybook Game Stage featuring Cinderpelt in front */}
      <section className="relative min-h-[340px] overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#faf6f0] shadow-sm sm:min-h-[380px]">
        {/* Front Cinderpelt Colored-Pencil Illustration */}
        <img
          src={HERO_BANNER_IMG}
          alt="Cinderpelt, a fluffy dark-gray Warrior Cat with bright blue eyes sitting on mossy stone among golden marigolds and butterflies"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-right"
        />
        {/* Warm parchment left scrim so Cinderpelt on the right shines bright and unobstructed */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#faf6f0]/96 via-[#faf6f0]/80 via-44% to-transparent" />

        <div className="relative z-10 flex min-h-[340px] flex-col justify-between px-6 py-8 sm:min-h-[380px] sm:px-10 sm:py-10">
          {/* Left Content Column (keeps right side clear for Cinderpelt!) */}
          <div className="max-w-lg text-[#292130]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[#6d4c9c]">
              <span>{activeRealm.name}</span>
              <span aria-hidden="true">·</span>
              <span>Level {featuredLevel.id} of 12</span>
              <span aria-hidden="true">·</span>
              <span>{getGameTypeLabel(featuredLevel.gameType, 'en')}</span>
            </div>

            <h1 className="font-display mt-2 text-3xl font-bold leading-tight text-[#292130] sm:text-5xl">
              {featuredLevel.title}
            </h1>

            <p className="mt-3 text-base font-medium text-[#4a3f55]">
              {featuredLevel.goalText}
              {(rewardAccessory || rewardKit) && (
                <span className="font-semibold text-[#b4690e]">
                  {' '}
                  · Unlocks {rewardAccessory?.name || rewardKit?.name}
                </span>
              )}
            </p>

            {/* Primary Play Action + Compact Dress-Up Cat Trigger */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              {featuredUnlocked ? (
                <button
                  type="button"
                  onClick={() => onStartLevel(featuredLevel)}
                  className="inline-flex items-center gap-2.5 whitespace-nowrap rounded-2xl bg-[#d94b75] px-8 py-4 text-base font-bold text-white shadow-md transition-transform hover:bg-[#be3b62] active:scale-95"
                >
                  <Play className="h-5 w-5 fill-current" />
                  Play Level {featuredLevel.id}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onStartLevel(defaultLevel)}
                  className="inline-flex items-center gap-2.5 whitespace-nowrap rounded-2xl bg-[#d94b75] px-7 py-4 text-base font-bold text-white shadow-md transition-transform hover:bg-[#be3b62] active:scale-95"
                >
                  <Lock className="h-4 w-4" />
                  Play Level {defaultLevel.id} to Unlock
                </button>
              )}

              <button
                type="button"
                onClick={onOpenStudio}
                className="inline-flex items-center gap-2.5 whitespace-nowrap rounded-2xl border border-[#e6dccf] bg-white/90 py-2 pr-4 pl-2 text-sm font-semibold text-[#292130] shadow-xs backdrop-blur-xs transition-colors hover:border-[#d94b75]/50 hover:bg-white"
              >
                <DressedCatPortrait
                  cat={activeCat}
                  equipped={progress.equippedAccessories}
                  className="h-10 w-10"
                />
                <span>
                  {activeCat.name}
                  {activeKit ? ` & ${activeKit.name}` : ''}
                </span>
              </button>
            </div>
          </div>

          {/* Bottom Quiet Unboxed Progress Bar */}
          <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#5d5368]">
            <span className="inline-flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-[#f59e0b] text-[#d97706]" />
              <span className="font-num font-bold text-[#292130]">{totalStars}/36</span> Stars
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-[#c98617]" />
              <span className="font-num font-bold text-[#292130]">{progress.starCoins}</span>{' '}
              Star Coins
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <span className="font-num font-bold text-[#292130]">
                {Object.keys(progress.masteredWords).length}/36
              </span>{' '}
              Words
            </span>
          </div>
        </div>
      </section>

      {/* Realm Picker Strip (4 Painted Realms) */}
      <section aria-label="Choose Realm" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {REALMS.map((realm) => {
          const levels = ADVENTURE_LEVELS.filter((l) => l.realmId === realm.id);
          const doneInRealm = levels.filter((l) => progress.completedLevels[l.id]).length;
          const isSelected = realm.id === activeRealm.id;
          const isRealmUnlocked = levels.some((l) => l.id <= progress.unlockedLevel);

          return (
            <button
              key={realm.id}
              type="button"
              onClick={() => handleSelectRealm(realm.id)}
              className={`group relative overflow-hidden rounded-2xl border text-left transition-all ${
                isSelected
                  ? 'border-[#d94b75] ring-2 ring-[#d94b75]/30'
                  : 'border-[#e6dccf] hover:border-[#d94b75]/50'
              }`}
            >
              <div className="relative h-24 w-full overflow-hidden bg-[#292130]">
                <img
                  src={realm.image}
                  alt={realm.name}
                  referrerPolicy="no-referrer"
                  className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                    !isRealmUnlocked ? 'grayscale-[45%]' : ''
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#231a2b]/85 via-[#231a2b]/35 to-transparent" />
                <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2 text-white">
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-bold">
                      {realm.name}
                    </div>
                    <div className="font-num text-xs text-white/80">
                      {doneInRealm}/3 Cleared
                    </div>
                  </div>
                  {!isRealmUnlocked && (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-white/75" />
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* 3 Level Cards for the Active Realm */}
      <section aria-label="Realm Levels" className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {realmLevels.map((level) => {
          const unlocked = level.id <= progress.unlockedLevel;
          const stars = progress.completedLevels[level.id] || 0;
          const isSelected = level.id === featuredLevel.id;

          return (
            <div
              key={level.id}
              onClick={() => setSelectedLevelId(level.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedLevelId(level.id);
                }
              }}
              className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-5 transition-colors ${
                isSelected
                  ? 'border-[#d94b75] bg-white shadow-xs'
                  : unlocked
                    ? 'border-[#e6dccf] bg-white hover:border-[#d94b75]/50'
                    : 'border-[#ebe3d7] bg-[#f5efe7] opacity-80'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#7f748c]">
                  <span>
                    Level <span className="font-num font-bold">{level.id}</span> ·{' '}
                    {getGameTypeLabel(level.gameType, 'en')}
                  </span>
                  {stars > 0 ? (
                    <span className="inline-flex items-center gap-0.5">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`h-3.5 w-3.5 ${
                            n <= stars
                              ? 'fill-[#f59e0b] text-[#d97706]'
                              : 'text-[#d6cbbd]'
                          }`}
                        />
                      ))}
                    </span>
                  ) : !unlocked ? (
                    <Lock className="h-3.5 w-3.5 text-[#9c90a6]" />
                  ) : null}
                </div>

                <h2 className="font-display mt-1.5 text-lg font-bold text-[#292130]">
                  {level.title}
                </h2>
                <p className="mt-1 text-sm text-[#5d5368]">{level.goalText}</p>
              </div>

              <div className="mt-4">
                {unlocked ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onStartLevel(level);
                    }}
                    className={`w-full whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${
                      stars > 0
                        ? 'border border-[#e6dccf] bg-[#faf6f0] text-[#292130] hover:bg-[#f3ece2]'
                        : 'bg-[#d94b75] text-white hover:bg-[#be3b62]'
                    }`}
                  >
                    {stars > 0 ? 'Play Again' : 'Play Level'}
                  </button>
                ) : (
                  <div className="rounded-xl bg-[#ede5da] px-4 py-2.5 text-center text-xs font-semibold text-[#7f748c]">
                    Clear Level {level.id - 1} to unlock
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
