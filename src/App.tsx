import { Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AdventureMapView } from './components/AdventureMapView';
import { CatStudioView } from './components/CatStudioView';
import { CatBattleArenaGame } from './components/games/CatBattleArenaGame';
import { FireflyPopGame } from './components/games/FireflyPopGame';
import { ForestLeapGame } from './components/games/ForestLeapGame';
import { HerbClinicGame } from './components/games/HerbClinicGame';
import { HerbMatchGame } from './components/games/HerbMatchGame';
import { MemoryFlipGame } from './components/games/MemoryFlipGame';
import { MoonpoolRhythmGame } from './components/games/MoonpoolRhythmGame';
import { StarlightCatchGame } from './components/games/StarlightCatchGame';
import { TreasureHuntGame } from './components/games/TreasureHuntGame';
import { WordBookView } from './components/WordBookView';
import { WordGateModal } from './components/WordGateModal';
import {
  ADVENTURE_LEVELS,
  AdventureLevel,
  AdventureProgress,
  getCatById,
  getRealmById,
  getTodayDateKey,
  getWarriorRank,
} from './data/adventureData';
import { stopSpeech } from './utils/audioAndIcon';

const STORAGE_KEY = 'starclan_trail_adventure_v1';

const DEFAULT_PROGRESS: AdventureProgress = {
  selectedCatId: 'cinderpelt',
  equippedAccessories: {
    head: null,
    neck: null,
    back: null,
  },
  activeKitId: null,
  unlockedLevel: 1,
  completedLevels: {},
  masteredWords: {},
  seenGateWordIds: {},
  answeredSkillIds: {},
  missedWordIds: {},
  missedSkillIds: {},
  dailyChallengeDate: null,
  dailyStreak: 0,
  claimedRealmChests: [],
  ownedAccessories: [],
  ownedKits: [],
  starCoins: 20,
  lang: 'en',
};

function loadProgress(): AdventureProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<AdventureProgress>;
    const hasCompletedAny =
      parsed.completedLevels && Object.keys(parsed.completedLevels).length > 0;
    const resolvedCatId =
      !parsed.selectedCatId || (parsed.selectedCatId === 'spottedleaf' && !hasCompletedAny)
        ? 'cinderpelt'
        : parsed.selectedCatId;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      selectedCatId: resolvedCatId,
      equippedAccessories: {
        ...DEFAULT_PROGRESS.equippedAccessories,
        ...(parsed.equippedAccessories || {}),
      },
      completedLevels: parsed.completedLevels || {},
      masteredWords: parsed.masteredWords || {},
      seenGateWordIds: {
        ...(parsed.masteredWords || {}),
        ...(parsed.seenGateWordIds || {}),
      },
      answeredSkillIds: parsed.answeredSkillIds || {},
      missedWordIds: parsed.missedWordIds || {},
      missedSkillIds: parsed.missedSkillIds || {},
      dailyChallengeDate: parsed.dailyChallengeDate ?? null,
      dailyStreak: typeof parsed.dailyStreak === 'number' ? parsed.dailyStreak : 0,
      claimedRealmChests: Array.isArray(parsed.claimedRealmChests)
        ? parsed.claimedRealmChests
        : [],
      ownedAccessories: Array.isArray(parsed.ownedAccessories)
        ? parsed.ownedAccessories
        : [],
      ownedKits: Array.isArray(parsed.ownedKits) ? parsed.ownedKits : [],
      lang: 'en',
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

type AppTab = 'map' | 'studio' | 'words';

export default function App() {
  const [progress, setProgress] = useState<AdventureProgress>(loadProgress);
  const [activeTab, setActiveTab] = useState<AppTab>('map');
  const [wordBookInitialTab, setWordBookInitialTab] = useState<'skills' | 'diary' | 'mistakes'>(
    'skills'
  );
  const [playingSession, setPlayingSession] = useState<{
    level: AdventureLevel;
    isDaily: boolean;
    runNonce: number;
  } | null>(null);
  const [pendingGate, setPendingGate] = useState<{
    level: AdventureLevel;
    starsEarned: number;
    isDaily: boolean;
    realmChestAwarded?: boolean;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota issues
    }
  }, [progress]);

  const activeCat = getCatById(progress.selectedCatId);
  const warriorRank = getWarriorRank(
    Object.keys(progress.masteredWords).length,
    Object.keys(progress.answeredSkillIds).length,
    Object.keys(progress.completedLevels).length
  );

  const navigateTab = (tab: AppTab, initialWordTab: 'skills' | 'diary' | 'mistakes' = 'skills') => {
    stopSpeech();
    setPlayingSession(null);
    setPendingGate(null);
    if (tab === 'words') {
      setWordBookInitialTab(initialWordTab);
    }
    setActiveTab(tab);
  };

  const handleStartLevel = (level: AdventureLevel, isDaily = false) => {
    stopSpeech();
    setPendingGate(null);
    setPlayingSession({ level, isDaily, runNonce: Date.now() });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoalReached = (starsEarned: number) => {
    if (!playingSession) return;
    setPendingGate({
      level: playingSession.level,
      starsEarned,
      isDaily: playingSession.isDaily,
    });
  };

  const handleMarkLearned = (wordIds: string[], skillIds: string[]) => {
    if (wordIds.length === 0 && skillIds.length === 0) return;
    setProgress((prev) => {
      const nextSeen = { ...prev.seenGateWordIds };
      const nextMastered = { ...prev.masteredWords };
      wordIds.forEach((id) => {
        nextSeen[id] = true;
        nextMastered[id] = true;
      });
      const nextSkills = { ...prev.answeredSkillIds };
      skillIds.forEach((id) => {
        nextSkills[id] = true;
      });
      return {
        ...prev,
        seenGateWordIds: nextSeen,
        masteredWords: nextMastered,
        answeredSkillIds: nextSkills,
      };
    });
  };

  const handleRecordMistake = (wordId?: string, skillId?: string) => {
    if (!wordId && !skillId) return;
    setProgress((prev) => ({
      ...prev,
      missedWordIds: wordId ? { ...prev.missedWordIds, [wordId]: true } : prev.missedWordIds,
      missedSkillIds: skillId
        ? { ...prev.missedSkillIds, [skillId]: true }
        : prev.missedSkillIds,
    }));
  };

  const handleResolveMistake = (
    kind: 'word' | 'skill',
    id: string,
    bonusCoins: number
  ) => {
    setProgress((prev) => {
      if (kind === 'word') {
        const nextMissed = { ...prev.missedWordIds };
        delete nextMissed[id];
        return {
          ...prev,
          missedWordIds: nextMissed,
          masteredWords: { ...prev.masteredWords, [id]: true },
          seenGateWordIds: { ...prev.seenGateWordIds, [id]: true },
          starCoins: prev.starCoins + bonusCoins,
        };
      }
      const nextMissedSkills = { ...prev.missedSkillIds };
      delete nextMissedSkills[id];
      return {
        ...prev,
        missedSkillIds: nextMissedSkills,
        answeredSkillIds: { ...prev.answeredSkillIds, [id]: true },
        starCoins: prev.starCoins + bonusCoins,
      };
    });
  };

  const handleEarnBonusCoins = (amount: number) => {
    if (amount <= 0) return;
    setProgress((prev) => ({
      ...prev,
      starCoins: prev.starCoins + amount,
    }));
  };

  const handleGatePassed = (
    wordIds: string[],
    skillQuestionIds: string[],
    streakBonusCoins: number
  ) => {
    if (!pendingGate) return;
    const { level, starsEarned, isDaily } = pendingGate;
    const todayKey = getTodayDateKey();
    let awardedChest = false;

    setProgress((prev) => {
      const nextMastered = { ...prev.masteredWords };
      const nextSeen = { ...prev.seenGateWordIds };
      wordIds.forEach((id) => {
        nextMastered[id] = true;
        nextSeen[id] = true;
      });
      const nextAnsweredSkills = { ...prev.answeredSkillIds };
      skillQuestionIds.forEach((id) => {
        nextAnsweredSkills[id] = true;
      });

      // Daily Challenge: 2x Coins + Daily Streak without skipping Story unlock progression
      if (isDaily) {
        const alreadyDoneToday = prev.dailyChallengeDate === todayKey;
        const nextStreak = alreadyDoneToday ? Math.max(1, prev.dailyStreak) : prev.dailyStreak + 1;
        return {
          ...prev,
          masteredWords: nextMastered,
          seenGateWordIds: nextSeen,
          answeredSkillIds: nextAnsweredSkills,
          dailyChallengeDate: todayKey,
          dailyStreak: nextStreak,
          starCoins: prev.starCoins + level.rewardCoins * 2 + streakBonusCoins,
        };
      }

      // Adventure Quest Mode: sequential level unlocking + gifts + Realm Champion Chest (+50 coins)
      const nextCompleted = {
        ...prev.completedLevels,
        [level.id]: Math.max(prev.completedLevels[level.id] || 0, starsEarned),
      };

      const nextAccessories = [...prev.ownedAccessories];
      if (level.rewardAccessoryId && !nextAccessories.includes(level.rewardAccessoryId)) {
        nextAccessories.push(level.rewardAccessoryId);
      }

      const nextKits = [...prev.ownedKits];
      if (level.rewardKitId && !nextKits.includes(level.rewardKitId)) {
        nextKits.push(level.rewardKitId);
      }

      const nextEquipped = { ...prev.equippedAccessories };
      if (level.rewardAccessoryId === 'daisy_crown' && !nextEquipped.head) {
        nextEquipped.head = 'daisy_crown';
      } else if (level.rewardAccessoryId === 'bell_collar' && !nextEquipped.neck) {
        nextEquipped.neck = 'bell_collar';
      } else if (level.rewardAccessoryId === 'lavender_cape' && !nextEquipped.back) {
        nextEquipped.back = 'lavender_cape';
      }

      const nextActiveKit = prev.activeKitId || level.rewardKitId || null;

      // Check Realm Champion Chest (+50 bonus coins when all 3 levels in this realm are cleared)
      const realmLevels = ADVENTURE_LEVELS.filter((l) => l.realmId === level.realmId);
      const realmAllCleared = realmLevels.every((l) => (nextCompleted[l.id] || 0) > 0);
      const nextClaimedChests = [...prev.claimedRealmChests];
      let chestCoins = 0;
      if (realmAllCleared && !nextClaimedChests.includes(level.realmId)) {
        nextClaimedChests.push(level.realmId);
        chestCoins = 50;
        awardedChest = true;
      }

      return {
        ...prev,
        unlockedLevel: Math.max(prev.unlockedLevel, Math.min(12, level.id + 1)),
        completedLevels: nextCompleted,
        masteredWords: nextMastered,
        seenGateWordIds: nextSeen,
        answeredSkillIds: nextAnsweredSkills,
        claimedRealmChests: nextClaimedChests,
        ownedAccessories: nextAccessories,
        ownedKits: nextKits,
        equippedAccessories: nextEquipped,
        activeKitId: nextActiveKit,
        starCoins: prev.starCoins + level.rewardCoins + streakBonusCoins + chestCoins,
      };
    });

    if (awardedChest) {
      setPendingGate((curr) => (curr ? { ...curr, realmChestAwarded: true } : null));
    }
  };

  const handleSkillBookAnswered = (skillId: string, earnedBonusCoins: number) => {
    setProgress((prev) => ({
      ...prev,
      answeredSkillIds: { ...prev.answeredSkillIds, [skillId]: true },
      starCoins: prev.starCoins + earnedBonusCoins,
    }));
  };

  const handleGoNextLevel = () => {
    if (!pendingGate) return;
    stopSpeech();
    if (pendingGate.isDaily) {
      setPendingGate(null);
      setPlayingSession(null);
      setActiveTab('map');
      return;
    }
    const nextLvl = ADVENTURE_LEVELS.find((l) => l.id === pendingGate.level.id + 1);
    setPendingGate(null);
    if (nextLvl) {
      setPlayingSession({ level: nextLvl, isDaily: false, runNonce: Date.now() });
    } else {
      setPlayingSession(null);
      setActiveTab('map');
    }
  };

  const handleGoStudioFromGate = () => {
    navigateTab('studio');
  };

  const handleCloseToMap = () => {
    navigateTab('map');
  };

  const playingLevel = playingSession?.level || null;

  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#faf6f0] text-[#292130]">
      {/* Top Bar Contract: 3 clean zones (Brand, Navigation, Quiet Rank & Star Coins) */}
      <header className="pt-safe sticky top-0 z-30 w-full border-b border-[#e6dccf] bg-[#faf6f0]/95 backdrop-blur-sm">
        <div className="px-safe flex w-full items-center justify-between gap-6 py-3 sm:px-7">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateTab('map')}
            className="font-display whitespace-nowrap shrink-0 text-xl font-bold tracking-tight text-[#292130]"
          >
            Warrior iReady Games
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav className="flex items-center gap-6 overflow-x-auto text-sm font-semibold text-[#5d5368]">
            <button
              type="button"
              onClick={() => navigateTab('map')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#292130] ${
                !playingLevel && activeTab === 'map'
                  ? 'text-[#292130] underline decoration-[#d94b75] decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Play
            </button>
            <button
              type="button"
              onClick={() => navigateTab('studio')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#292130] ${
                !playingLevel && activeTab === 'studio'
                  ? 'text-[#292130] underline decoration-[#d94b75] decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Cat Studio
            </button>
            <button
              type="button"
              onClick={() => navigateTab('words', 'skills')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#292130] ${
                !playingLevel && activeTab === 'words'
                  ? 'text-[#292130] underline decoration-[#d94b75] decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Skill Book
            </button>
          </nav>

          {/* Zone 3: Quiet Rank & Star Coins Counter (no stuck "Play Level X" button!) */}
          <div className="hidden shrink-0 items-center gap-3 text-sm sm:flex">
            <span className="font-semibold text-[#6d4c9c]">{warriorRank.title}</span>
            <span aria-hidden="true" className="text-[#d6cbbd]">
              ·
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-[#292130]">
              <Sparkles className="h-4 w-4 text-[#c98617]" />
              <span className="font-num">{progress.starCoins}</span>
            </span>
          </div>
        </div>
      </header>

      {/* Main Content — fills 100% of remaining iPad screen */}
      <main className="px-safe pb-safe flex w-full flex-1 flex-col pt-4 sm:px-7 sm:pt-5">
        {playingLevel && playingSession ? (
          <>
            {playingLevel.gameType === 'leap' && (
              <ForestLeapGame
                key={`${playingLevel.id}-${playingSession.runNonce}`}
                level={playingLevel}
                realm={getRealmById(playingLevel.realmId)}
                cat={activeCat}
                equipped={progress.equippedAccessories}
                lang="en"
                onGoalReached={handleGoalReached}
                onEarnBonusCoins={handleEarnBonusCoins}
                onExit={handleCloseToMap}
              />
            )}
            {playingLevel.gameType === 'match' && (
              <HerbMatchGame
                key={`${playingLevel.id}-${playingSession.runNonce}`}
                level={playingLevel}
                realm={getRealmById(playingLevel.realmId)}
                lang="en"
                onGoalReached={handleGoalReached}
                onExit={handleCloseToMap}
              />
            )}
            {playingLevel.gameType === 'catch' && (
              <StarlightCatchGame
                key={`${playingLevel.id}-${playingSession.runNonce}`}
                level={playingLevel}
                realm={getRealmById(playingLevel.realmId)}
                cat={activeCat}
                equipped={progress.equippedAccessories}
                lang="en"
                onGoalReached={handleGoalReached}
                onExit={handleCloseToMap}
              />
            )}
            {playingLevel.gameType === 'duel' && (
              <CatBattleArenaGame
                key={`${playingLevel.id}-${playingSession.runNonce}`}
                level={playingLevel}
                realm={getRealmById(playingLevel.realmId)}
                cat={activeCat}
                equipped={progress.equippedAccessories}
                onGoalReached={handleGoalReached}
                onEarnBonusCoins={handleEarnBonusCoins}
                onExit={handleCloseToMap}
              />
            )}
            {playingLevel.gameType === 'clinic' && (
              <HerbClinicGame
                key={`${playingLevel.id}-${playingSession.runNonce}`}
                level={playingLevel}
                realm={getRealmById(playingLevel.realmId)}
                onGoalReached={handleGoalReached}
                onExit={handleCloseToMap}
              />
            )}
            {playingLevel.gameType === 'bubble' && (
              <FireflyPopGame
                key={`${playingLevel.id}-${playingSession.runNonce}`}
                level={playingLevel}
                realm={getRealmById(playingLevel.realmId)}
                onGoalReached={handleGoalReached}
                onExit={handleCloseToMap}
              />
            )}
            {playingLevel.gameType === 'memory' && (
              <MemoryFlipGame
                key={`${playingLevel.id}-${playingSession.runNonce}`}
                level={playingLevel}
                realm={getRealmById(playingLevel.realmId)}
                onGoalReached={handleGoalReached}
                onExit={handleCloseToMap}
              />
            )}
            {playingLevel.gameType === 'rhythm' && (
              <MoonpoolRhythmGame
                key={`${playingLevel.id}-${playingSession.runNonce}`}
                level={playingLevel}
                realm={getRealmById(playingLevel.realmId)}
                onGoalReached={handleGoalReached}
                onExit={handleCloseToMap}
              />
            )}
            {playingLevel.gameType === 'treasure' && (
              <TreasureHuntGame
                key={`${playingLevel.id}-${playingSession.runNonce}`}
                level={playingLevel}
                realm={getRealmById(playingLevel.realmId)}
                onGoalReached={handleGoalReached}
                onExit={handleCloseToMap}
              />
            )}
          </>
        ) : activeTab === 'map' ? (
          <AdventureMapView
            progress={progress}
            activeCat={activeCat}
            onStartLevel={(lvl) => handleStartLevel(lvl, false)}
            onStartDailyChallenge={(lvl) => handleStartLevel(lvl, true)}
            onOpenMistakeDen={() => navigateTab('words', 'mistakes')}
            onOpenStudio={() => navigateTab('studio')}
          />
        ) : activeTab === 'studio' ? (
          <CatStudioView
            progress={progress}
            activeCat={activeCat}
            onSelectCat={(catId) =>
              setProgress((prev) => ({ ...prev, selectedCatId: catId }))
            }
            onEquipAccessory={(slot, id) =>
              setProgress((prev) => ({
                ...prev,
                equippedAccessories: { ...prev.equippedAccessories, [slot]: id },
              }))
            }
            onBuyAccessory={(id, cost) =>
              setProgress((prev) => {
                if (prev.starCoins < cost || prev.ownedAccessories.includes(id)) return prev;
                return {
                  ...prev,
                  starCoins: prev.starCoins - cost,
                  ownedAccessories: [...prev.ownedAccessories, id],
                };
              })
            }
            onSelectKit={(id) =>
              setProgress((prev) => ({ ...prev, activeKitId: id }))
            }
            onBuyKit={(id, cost) =>
              setProgress((prev) => {
                if (prev.starCoins < cost || prev.ownedKits.includes(id)) return prev;
                return {
                  ...prev,
                  starCoins: prev.starCoins - cost,
                  ownedKits: [...prev.ownedKits, id],
                  activeKitId: id,
                };
              })
            }
          />
        ) : (
          <WordBookView
            key={wordBookInitialTab}
            progress={progress}
            initialSection={wordBookInitialTab}
            onSkillAnswered={handleSkillBookAnswered}
            onResolveMistake={handleResolveMistake}
          />
        )}
      </main>

      {/* Mandatory StarClan Word Gate Modal between Levels */}
      {pendingGate && (
        <WordGateModal
          level={pendingGate.level}
          starsEarned={pendingGate.starsEarned}
          isDailyChallenge={pendingGate.isDaily}
          realmChestAwarded={Boolean(pendingGate.realmChestAwarded)}
          cat={activeCat}
          equipped={progress.equippedAccessories}
          seenWordIds={progress.seenGateWordIds}
          answeredSkillIds={progress.answeredSkillIds}
          onMarkLearned={handleMarkLearned}
          onRecordMistake={handleRecordMistake}
          onGatePassed={handleGatePassed}
          onGoNextLevel={handleGoNextLevel}
          onGoStudio={handleGoStudioFromGate}
          onCloseToMap={handleCloseToMap}
        />
      )}
    </div>
  );
}
