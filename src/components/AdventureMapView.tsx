import {
  Award,
  BookOpen,
  Calendar,
  Flame,
  Gift,
  Lock,
  Play,
  Sparkles,
  Star,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  ACCESSORIES,
  ADVENTURE_LEVELS,
  ALL_GATE_WORDS,
  AdventureLevel,
  AdventureProgress,
  COMPANION_KITS,
  getDailyChallengeLevel,
  getGameTypeLabel,
  getRealmById,
  getTodayDateKey,
  getWarriorRank,
  HERO_BANNER_IMG,
  REALMS,
} from '../data/adventureData';
import { WarriorCat } from '../types';
import { DressedCatPortrait } from './DressedCatPortrait';

interface AdventureMapViewProps {
  progress: AdventureProgress;
  activeCat: WarriorCat;
  onStartLevel: (level: AdventureLevel) => void;
  onStartDailyChallenge: (level: AdventureLevel) => void;
  onOpenMistakeDen: () => void;
  onOpenStudio: () => void;
}

export function AdventureMapView({
  progress,
  activeCat,
  onStartLevel,
  onStartDailyChallenge,
  onOpenMistakeDen,
  onOpenStudio,
}: AdventureMapViewProps) {
  const currentUnlocked = Math.min(12, Math.max(1, progress.unlockedLevel));
  const nextStoryLevel =
    ADVENTURE_LEVELS.find((l) => l.id === currentUnlocked) || ADVENTURE_LEVELS[0];

  const [playMode, setPlayMode] = useState<'quest' | 'daily'>('quest');
  const [selectedRealmId, setSelectedRealmId] = useState<string>(nextStoryLevel.realmId);
  const [selectedLevelId, setSelectedLevelId] = useState<number>(nextStoryLevel.id);
  const [lockNotice, setLockNotice] = useState<string>('');

  // Keep selected level synced when unlocking a new level after passing a Word Gate
  useEffect(() => {
    setSelectedLevelId(nextStoryLevel.id);
    setSelectedRealmId(nextStoryLevel.realmId);
  }, [nextStoryLevel.id, nextStoryLevel.realmId]);

  useEffect(() => {
    if (!lockNotice) return;
    const t = window.setTimeout(() => setLockNotice(''), 2600);
    return () => window.clearTimeout(t);
  }, [lockNotice]);

  const todayKey = getTodayDateKey();
  const dailyLevel = getDailyChallengeLevel(todayKey);
  const dailyDoneToday = progress.dailyChallengeDate === todayKey;

  const realmLevels = ADVENTURE_LEVELS.filter((l) => l.realmId === selectedRealmId);
  const selectedQuestLevel =
    ADVENTURE_LEVELS.find((l) => l.id === selectedLevelId) || nextStoryLevel;

  const featuredLevel = playMode === 'daily' ? dailyLevel : selectedQuestLevel;
  const featuredRealm = getRealmById(featuredLevel.realmId);
  const featuredUnlocked = playMode === 'daily' || featuredLevel.id <= currentUnlocked;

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

  const warriorRank = getWarriorRank(
    Object.keys(progress.masteredWords).length,
    Object.keys(progress.answeredSkillIds).length,
    Object.keys(progress.completedLevels).length
  );

  const missedCount =
    Object.keys(progress.missedWordIds).length +
    Object.keys(progress.missedSkillIds).length;

  const handleSelectRealm = (realmId: string) => {
    setPlayMode('quest');
    setSelectedRealmId(realmId);
    const levelsInRealm = ADVENTURE_LEVELS.filter((l) => l.realmId === realmId);
    const highestPlayable =
      [...levelsInRealm].reverse().find((l) => l.id <= currentUnlocked) || levelsInRealm[0];
    if (highestPlayable) setSelectedLevelId(highestPlayable.id);
  };

  const handleHeroPlay = () => {
    if (playMode === 'daily') {
      onStartDailyChallenge(dailyLevel);
      return;
    }
    if (featuredUnlocked) {
      onStartLevel(featuredLevel);
    } else {
      setLockNotice(`Clear Level ${featuredLevel.id - 1} first to unlock Level ${featuredLevel.id}!`);
    }
  };

  return (
    <div className="flex w-full flex-1 flex-col gap-4 pb-2">
      {/* Main Full-Bleed Storybook Game Stage: Ginger Warrior Cat in Sunlit Oak Forest */}
      <section className="relative flex min-h-[340px] flex-1 flex-col overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#fbf7ee] shadow-sm sm:min-h-[385px] lg:min-h-[415px]">
        <img
          src={HERO_BANNER_IMG}
          alt="Colored-pencil ginger tabby Warrior Cat with bright green eyes sitting on a mossy rock in a sunlit oak forest with marigolds and butterflies"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#fbf7ee]/96 via-[#fbf7ee]/74 via-40% to-transparent" />

        <div className="relative z-10 flex flex-1 flex-col justify-between px-6 py-6 sm:px-10 sm:py-8">
          {/* Left Content Column */}
          <div className="max-w-lg text-[#292130]">
            {/* Mode Switcher Strip: Adventure Quest vs Daily Challenge vs Mistake Den */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPlayMode('quest')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                  playMode === 'quest'
                    ? 'bg-[#292130] text-white'
                    : 'border border-[#e6dccf] bg-white/90 text-[#5d5368] hover:bg-white'
                }`}
              >
                <Star className="h-3.5 w-3.5" />
                Adventure Quest
              </button>

              <button
                type="button"
                onClick={() => setPlayMode('daily')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                  playMode === 'daily'
                    ? 'bg-[#6d4c9c] text-white'
                    : 'border border-[#e6dccf] bg-white/90 text-[#6d4c9c] hover:bg-white'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" />
                Daily Challenge (2× Coins)
                {progress.dailyStreak > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[#f59e0b]">
                    · <Flame className="h-3.5 w-3.5 fill-current" />
                    {progress.dailyStreak}
                  </span>
                )}
              </button>

              {missedCount > 0 && (
                <button
                  type="button"
                  onClick={onOpenMistakeDen}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#d94b75]/40 bg-[#fff5f7] px-3.5 py-2 text-xs font-bold text-[#d94b75] transition-colors hover:bg-[#ffe8ee]"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Mistake Den ({missedCount})
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[#6d4c9c]">
              <span>
                {playMode === 'daily'
                  ? dailyDoneToday
                    ? 'Today’s StarClan Challenge · Completed!'
                    : 'Today’s StarClan Challenge · 2× Star Coins!'
                  : `${featuredRealm.name} · Level ${featuredLevel.id} of 12`}
              </span>
              <span aria-hidden="true">·</span>
              <span>{getGameTypeLabel(featuredLevel.gameType, 'en')}</span>
            </div>

            <h1 className="font-display mt-1.5 text-3xl font-bold leading-tight text-[#292130] sm:text-5xl">
              {featuredLevel.title}
            </h1>

            <p className="mt-2.5 text-base font-medium text-[#4a3f55]">
              {featuredLevel.goalText}
              {playMode === 'daily' ? (
                <span className="font-semibold text-[#b4690e]">
                  {' '}
                  · Earns +{featuredLevel.rewardCoins * 2} Star Coins!
                </span>
              ) : (
                (rewardAccessory || rewardKit) && (
                  <span className="font-semibold text-[#b4690e]">
                    {' '}
                    · Unlocks {rewardAccessory?.name || rewardKit?.name}
                  </span>
                )
              )}
            </p>

            {/* Primary Play Action + Compact Dress-Up Cat Trigger */}
            <div className="mt-5 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={handleHeroPlay}
                className={`inline-flex items-center gap-2.5 whitespace-nowrap rounded-2xl px-8 py-4 text-base font-bold text-white shadow-md transition-transform active:scale-95 ${
                  playMode === 'daily'
                    ? 'bg-[#6d4c9c] hover:bg-[#593c82]'
                    : featuredUnlocked
                      ? 'bg-[#d94b75] hover:bg-[#be3b62]'
                      : 'bg-[#9b8fa6] hover:bg-[#867991]'
                }`}
              >
                {featuredUnlocked ? (
                  <Play className="h-5 w-5 fill-current" />
                ) : (
                  <Lock className="h-5 w-5" />
                )}
                {playMode === 'daily'
                  ? dailyDoneToday
                    ? 'Replay Daily Challenge'
                    : 'Play Daily Challenge'
                  : featuredUnlocked
                    ? `Play Level ${featuredLevel.id}`
                    : `Locked — Clear Level ${featuredLevel.id - 1}`}
              </button>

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

          {/* Bottom Warrior Rank & Progress Bar */}
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-[#5d5368]">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#6d4c9c]">
              <Award className="h-4 w-4" />
              {warriorRank.title}
              {warriorRank.nextTitle && (
                <span className="ml-1 inline-flex h-1.5 w-16 overflow-hidden rounded-full bg-[#e6dccf]">
                  <span
                    className="h-full rounded-full bg-[#6d4c9c]"
                    style={{ width: `${warriorRank.pct}%` }}
                  />
                </span>
              )}
            </span>
            <span aria-hidden="true">·</span>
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
                {Object.keys(progress.masteredWords).length}/{ALL_GATE_WORDS.length}
              </span>{' '}
              i-Ready Words
            </span>
          </div>
        </div>
      </section>

      {lockNotice && (
        <div className="rounded-2xl border border-[#d94b75]/35 bg-[#fff5f7] px-5 py-3 text-center text-sm font-bold text-[#9f264b]">
          {lockNotice}
        </div>
      )}

      {/* 4 Painted Storybook Realms (Sequential Progression + Realm Champion Chest) */}
      <section aria-label="Storybook Realms" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {REALMS.map((realm) => {
          const levels = ADVENTURE_LEVELS.filter((l) => l.realmId === realm.id);
          const doneInRealm = levels.filter((l) => progress.completedLevels[l.id]).length;
          const realmUnlocked = levels.some((l) => l.id <= currentUnlocked);
          const chestClaimed = progress.claimedRealmChests.includes(realm.id);
          const isSelected = playMode === 'quest' && selectedRealmId === realm.id;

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
                    realmUnlocked ? '' : 'opacity-55 grayscale-[30%]'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#231a2b]/90 via-[#231a2b]/40 to-transparent" />
                <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2 text-white">
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-bold">
                      {realm.name}
                    </div>
                    <div className="font-num text-xs text-white/85">
                      {realmUnlocked ? `${doneInRealm}/3 Cleared` : `Unlocks at Level ${levels[0].id}`}
                    </div>
                  </div>
                  {chestClaimed ? (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#2c8a67] px-2 py-0.5 text-[11px] font-bold text-white">
                      <Gift className="h-3 w-3" />
                      +50
                    </span>
                  ) : !realmUnlocked ? (
                    <Lock className="h-4 w-4 shrink-0 text-white/80" />
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-white/20 px-2 py-0.5 text-[11px] font-semibold text-white">
                      <Gift className="h-3 w-3" />
                      Chest
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* Selected Realm's 3 Sequential Levels */}
      <section aria-label="Realm Levels" className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
        {realmLevels.map((level) => {
          const stars = progress.completedLevels[level.id] || 0;
          const isUnlocked = level.id <= currentUnlocked;
          const isNextUp = level.id === currentUnlocked && stars === 0;
          const isSelected = playMode === 'quest' && level.id === selectedQuestLevel.id;

          return (
            <div
              key={level.id}
              onClick={() => {
                setPlayMode('quest');
                setSelectedLevelId(level.id);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setPlayMode('quest');
                  setSelectedLevelId(level.id);
                }
              }}
              className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-4 transition-colors ${
                !isUnlocked
                  ? 'border-[#e6dccf] bg-[#f7f2ea] opacity-80'
                  : isSelected
                    ? 'border-[#d94b75] bg-white shadow-xs'
                    : 'border-[#e6dccf] bg-white hover:border-[#d94b75]/50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#6d4c9c]">
                  <span className="font-semibold">
                    Level {level.id} · {getGameTypeLabel(level.gameType, 'en')}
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
                  ) : isNextUp ? (
                    <span className="font-bold text-[#d94b75]">Next Up</span>
                  ) : !isUnlocked ? (
                    <Lock className="h-3.5 w-3.5 text-[#8c8098]" />
                  ) : null}
                </div>

                <h2 className="font-display mt-1 text-lg font-bold text-[#292130]">
                  {level.title}
                </h2>
                <p className="mt-0.5 text-sm text-[#5d5368]">{level.goalText}</p>
              </div>

              <div className="mt-3.5">
                {isUnlocked ? (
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
                    {stars > 0 ? 'Play Again' : `Start Level ${level.id}`}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLockNotice(
                        `Clear Level ${level.id - 1} and its StarClan Word Gate to unlock Level ${level.id}!`
                      );
                    }}
                    className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e0d5c7] bg-[#efe8de] px-4 py-2.5 text-sm font-semibold text-[#7f748c]"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Clear Level {level.id - 1} to Unlock
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
