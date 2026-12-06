import {
  Award,
  BookOpen,
  Calendar,
  Flame,
  Gift,
  Home,
  Play,
  Sparkles,
  Star,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ACCESSORIES,
  ADVENTURE_LEVELS,
  ALL_GATE_WORDS,
  AdventureLevel,
  AdventureProgress,
  COMPANION_KITS,
  GameDifficulty,
  getDailyChallengeLevel,
  getGameTypeLabel,
  getRealmById,
  getTodayDateKey,
  getWarriorRank,
  HERO_BANNER_IMG,
  REALMS,
} from '../data/adventureData';
import { computeAdaptiveProfile } from '../data/memoryEngine';
import { WarriorCat } from '../types';
import { DressedCatPortrait } from './DressedCatPortrait';

interface AdventureMapViewProps {
  progress: AdventureProgress;
  activeCat: WarriorCat;
  onStartLevel: (level: AdventureLevel) => void;
  onStartDailyChallenge: (level: AdventureLevel) => void;
  onChangeDifficulty: (difficulty: GameDifficulty) => void;
  onOpenMistakeDen: () => void;
  onOpenHouse: () => void;
  onOpenStudio: () => void;
}

export function AdventureMapView({
  progress,
  activeCat,
  onStartLevel,
  onStartDailyChallenge,
  onChangeDifficulty,
  onOpenMistakeDen,
  onOpenHouse,
  onOpenStudio,
}: AdventureMapViewProps) {
  // Suggest the first uncleared level in the Hero quick-play, while ALL 12 levels stay freely playable
  const nextRecommendedLevel =
    ADVENTURE_LEVELS.find((l) => !progress.completedLevels[l.id]) || ADVENTURE_LEVELS[0];

  const [playMode, setPlayMode] = useState<'quest' | 'daily'>('quest');
  const [realmFilter, setRealmFilter] = useState<string>('all');

  const todayKey = getTodayDateKey();
  const dailyLevel = getDailyChallengeLevel(todayKey);
  const dailyDoneToday = progress.dailyChallengeDate === todayKey;

  const featuredLevel = playMode === 'daily' ? dailyLevel : nextRecommendedLevel;
  const featuredRealm = getRealmById(featuredLevel.realmId);

  const visibleLevels =
    realmFilter === 'all'
      ? ADVENTURE_LEVELS
      : ADVENTURE_LEVELS.filter((l) => l.realmId === realmFilter);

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

  const adaptiveProfile = useMemo(
    () =>
      computeAdaptiveProfile(
        progress.wordMemory,
        Object.keys(progress.answeredSkillIds).length
      ),
    [progress.wordMemory, progress.answeredSkillIds]
  );

  const missedCount =
    Object.keys(progress.missedWordIds).length +
    Object.keys(progress.missedSkillIds).length;

  const handleHeroPlay = () => {
    if (playMode === 'daily') {
      onStartDailyChallenge(dailyLevel);
    } else {
      onStartLevel(featuredLevel);
    }
  };

  return (
    <div className="flex w-full flex-1 flex-col gap-5 pb-6">
      {/* Main Full-Bleed Storybook Hero Banner */}
      <section className="relative flex min-h-[310px] flex-col overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#fbf7ee] shadow-sm sm:min-h-[350px]">
        <img
          src={HERO_BANNER_IMG}
          alt="Colored-pencil ginger tabby Warrior Cat with bright green eyes sitting on a mossy rock in a sunlit oak forest with marigolds and butterflies"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#fbf7ee]/96 via-[#fbf7ee]/76 via-45% to-transparent" />

        <div className="relative z-10 flex flex-1 flex-col justify-between px-6 py-6 sm:px-9 sm:py-7">
          {/* Left Content Column */}
          <div className="max-w-lg text-[#292130]">
            {/* Mode Switcher Strip */}
            <div className="mb-3.5 flex flex-wrap items-center gap-2">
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
                Adventure Games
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

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#6d4c9c]">
              <span>
                {playMode === 'daily'
                  ? dailyDoneToday
                    ? 'Today’s StarClan Challenge · Completed!'
                    : 'Today’s StarClan Challenge · 2× Star Coins!'
                  : `Suggested Next · ${featuredRealm.name} · Level ${featuredLevel.id}`}
              </span>
              <span aria-hidden="true">·</span>
              <span>{getGameTypeLabel(featuredLevel.gameType, 'en')}</span>
            </div>

            <h1 className="font-display mt-1.5 text-3xl font-bold leading-tight text-[#292130] sm:text-5xl">
              {featuredLevel.title}
            </h1>

            <p className="mt-2 text-base font-medium text-[#4a3f55]">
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
                    · Wins {rewardAccessory?.name || rewardKit?.name}
                  </span>
                )
              )}
            </p>

            {/* Primary Play Action + Active Cat Studio Shortcut */}
            <div className="mt-5 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={handleHeroPlay}
                className={`inline-flex items-center gap-2.5 whitespace-nowrap rounded-2xl px-7 py-3.5 text-base font-bold text-white shadow-md transition-transform active:scale-95 ${
                  playMode === 'daily'
                    ? 'bg-[#6d4c9c] hover:bg-[#593c82]'
                    : 'bg-[#d94b75] hover:bg-[#be3b62]'
                }`}
              >
                <Play className="h-5 w-5 fill-current" />
                {playMode === 'daily'
                  ? dailyDoneToday
                    ? 'Replay Daily Challenge'
                    : 'Play Daily Challenge'
                  : `Play ${featuredLevel.title}`}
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
              <button
                type="button"
                onClick={onOpenHouse}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-2xl border border-[#e6dccf] bg-white/90 px-4 py-3 text-sm font-bold text-[#6d4c9c] shadow-xs backdrop-blur-xs transition-colors hover:border-[#6d4c9c]/50 hover:bg-white"
              >
                <Home className="h-4 w-4" />
                Clan Den
              </button>
            </div>
          </div>

          {/* Bottom Warrior Rank, Adaptive i-Ready Level & Progress Bar */}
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
            <span>
              i-Ready Est.{' '}
              <span className="font-num font-bold text-[#d94b75]">
                {adaptiveProfile.estimatedIReadyScore}
              </span>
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
              Words Learned
            </span>
          </div>
        </div>
      </section>

      {/* Realm Filter Bar + Chest Progress */}
      <section aria-label="Filter Games by Realm" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-2xl font-bold text-[#292130]">
              Warrior Games
            </h2>
            <div
              role="group"
              aria-label="Game speed difficulty"
              className="inline-flex items-center gap-1 rounded-xl border border-[#e6dccf] bg-[#f4ede3] p-1"
            >
              {(
                [
                  { id: 'easy', label: 'Easy' },
                  { id: 'normal', label: 'Normal' },
                  { id: 'hard', label: 'Fast' },
                ] as { id: GameDifficulty; label: string }[]
              ).map((opt) => {
                const active = (progress.gameDifficulty || 'easy') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeDifficulty(opt.id)}
                    className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                      active
                        ? 'bg-[#2c8a67] text-white shadow-xs'
                        : 'text-[#5d5368] hover:text-[#292130]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#e6dccf] bg-[#f4ede3] p-1">
            <button
              type="button"
              onClick={() => setRealmFilter('all')}
              className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                realmFilter === 'all'
                  ? 'bg-[#292130] text-white shadow-xs'
                  : 'text-[#5d5368] hover:text-[#292130]'
              }`}
            >
              All Games
            </button>
            {REALMS.map((realm) => {
              const realmLevels = ADVENTURE_LEVELS.filter((l) => l.realmId === realm.id);
              const doneCount = realmLevels.filter((l) => progress.completedLevels[l.id]).length;
              const chestClaimed = progress.claimedRealmChests.includes(realm.id);
              const isSelected = realmFilter === realm.id;

              return (
                <button
                  key={realm.id}
                  type="button"
                  onClick={() => setRealmFilter(realm.id)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                    isSelected
                      ? 'bg-white text-[#292130] shadow-xs'
                      : 'text-[#5d5368] hover:text-[#292130]'
                  }`}
                >
                  <span>{realm.name}</span>
                  <span className="font-num text-[11px] opacity-75">{doneCount}/3</span>
                  {chestClaimed && <Gift className="h-3.5 w-3.5 text-[#2c8a67]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* All Open Game Cards Grid (All 12 Levels / 9 Distinct Games Visible Immediately) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleLevels.map((level) => {
            const realm = getRealmById(level.realmId);
            const stars = progress.completedLevels[level.id] || 0;
            const accReward = level.rewardAccessoryId
              ? ACCESSORIES.find((a) => a.id === level.rewardAccessoryId)
              : null;
            const kitReward = level.rewardKitId
              ? COMPANION_KITS.find((k) => k.id === level.rewardKitId)
              : null;
            const isDailyToday = level.id === dailyLevel.id;

            return (
              <div
                key={level.id}
                onClick={() => onStartLevel(level)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onStartLevel(level);
                  }
                }}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#e6dccf] bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#d94b75]/60 hover:shadow-md focus-visible:outline-2 focus-visible:outline-[#d94b75]"
              >
                {/* Painted Realm Artwork Strip */}
                <div className="relative h-24 w-full overflow-hidden bg-[#292130]">
                  <img
                    src={realm.image}
                    alt={`${realm.name} — ${level.title}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#231a2b]/88 via-[#231a2b]/30 to-transparent" />
                  <div className="absolute inset-x-4 bottom-2.5 flex items-end justify-between gap-2 text-white">
                    <div className="min-w-0 text-xs font-semibold text-white/90">
                      <span>Level {level.id}</span>
                      <span aria-hidden="true" className="mx-1.5 opacity-60">
                        ·
                      </span>
                      <span>{getGameTypeLabel(level.gameType, 'en')}</span>
                    </div>
                    {stars > 0 ? (
                      <span className="inline-flex shrink-0 items-center gap-0.5">
                        {[1, 2, 3].map((n) => (
                          <Star
                            key={n}
                            className={`h-3.5 w-3.5 ${
                              n <= stars
                                ? 'fill-[#f59e0b] text-[#f59e0b]'
                                : 'text-white/35'
                            }`}
                          />
                        ))}
                      </span>
                    ) : isDailyToday ? (
                      <span className="shrink-0 text-[11px] font-bold text-[#fde68a]">
                        2× Today
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="text-xs font-semibold text-[#6d4c9c]">{realm.name}</div>
                    <h3 className="font-display mt-0.5 text-lg font-bold text-[#292130] group-hover:text-[#d94b75]">
                      {level.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#5d5368]">{level.goalText}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#f2eadf] pt-3">
                    <div className="min-w-0 text-xs text-[#736780]">
                      <span className="font-num font-bold text-[#b4690e]">
                        +{level.rewardCoins} Coins
                      </span>
                      {(accReward || kitReward) && (
                        <>
                          <span aria-hidden="true" className="mx-1.5">
                            ·
                          </span>
                          <span className="truncate font-medium text-[#4a3f55]">
                            {accReward?.name || kitReward?.name}
                          </span>
                        </>
                      )}
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#d94b75] px-4 py-2 text-xs font-bold text-white transition-colors group-hover:bg-[#be3b62]">
                      <Play className="h-3.5 w-3.5 fill-current" />
                      {stars > 0 ? 'Play Again' : 'Play'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
