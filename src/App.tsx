import { Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AdventureMapView } from './components/AdventureMapView';
import { CatHouseView } from './components/CatHouseView';
import { CatStudioView } from './components/CatStudioView';
import { BerryCakeBakeryGame } from './components/games/BerryCakeBakeryGame';
import { CatBattleArenaGame } from './components/games/CatBattleArenaGame';
import { FireflyPopGame } from './components/games/FireflyPopGame';
import { FlowerCrownWeaveGame } from './components/games/FlowerCrownWeaveGame';
import { ForestLeapGame } from './components/games/ForestLeapGame';
import { HerbClinicGame } from './components/games/HerbClinicGame';
import { HerbMatchGame } from './components/games/HerbMatchGame';
import { MemoryFlipGame } from './components/games/MemoryFlipGame';
import { MoonpoolRhythmGame } from './components/games/MoonpoolRhythmGame';
import { StarConstellationGame } from './components/games/StarConstellationGame';
import { StarlightCatchGame } from './components/games/StarlightCatchGame';
import { TreasureHuntGame } from './components/games/TreasureHuntGame';
import { WordBookView } from './components/WordBookView';
import { WordGateModal } from './components/WordGateModal';
import {
  ADVENTURE_LEVELS,
  AdventureLevel,
  AdventureProgress,
  GameDifficulty,
  getCatById,
  getRealmById,
  getTodayDateKey,
  getWarriorRank,
} from './data/adventureData';
import {
  applyGentlePetDecay,
  CatHouseSlot,
  DecorPosition,
  DEFAULT_CAT_HOUSE,
  DEFAULT_DECOR_POSITIONS,
  DEFAULT_PET_CARE,
  PetFoodItem,
} from './data/catHouseData';
import {
  computeAdaptiveProfile,
  MEMORY_INTERVALS_MS,
  updateWordMemoryRecord,
  WordMemoryRecord,
} from './data/memoryEngine';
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
  unlockedLevel: 12,
  completedLevels: {},
  masteredWords: {},
  seenGateWordIds: {},
  wordMemory: {},
  answeredSkillIds: {},
  missedWordIds: {},
  missedSkillIds: {},
  dailyChallengeDate: null,
  dailyStreak: 0,
  claimedRealmChests: [],
  ownedAccessories: [],
  ownedKits: [],
  catHouse: DEFAULT_CAT_HOUSE,
  starCoins: 35,
  lang: 'en',
  gameDifficulty: 'easy',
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

    const mastered = parsed.masteredWords || {};
    const existingMemory: Record<string, WordMemoryRecord> = {
      ...(parsed.wordMemory || {}),
    };
    // Backfill Ebbinghaus memory records for any previously mastered words
    const now = Date.now();
    Object.keys(mastered).forEach((wordId) => {
      if (mastered[wordId] && !existingMemory[wordId]) {
        existingMemory[wordId] = {
          stage: 2,
          lastSeenAt: now - 60 * 60 * 1000,
          nextReviewAt: now + MEMORY_INTERVALS_MS[2],
          correctCount: 1,
          wrongCount: 0,
        };
      }
    });

    const parsedHouse = parsed.catHouse;
    const mergedHouse = {
      ...DEFAULT_CAT_HOUSE,
      ...(parsedHouse || {}),
      ownedThemeIds: Array.isArray(parsedHouse?.ownedThemeIds)
        ? Array.from(new Set(['oak_den', ...parsedHouse.ownedThemeIds]))
        : DEFAULT_CAT_HOUSE.ownedThemeIds,
      ownedDecorIds: Array.isArray(parsedHouse?.ownedDecorIds)
        ? Array.from(new Set(['moss_nest', ...parsedHouse.ownedDecorIds]))
        : DEFAULT_CAT_HOUSE.ownedDecorIds,
      placedDecor: {
        ...DEFAULT_CAT_HOUSE.placedDecor,
        ...(parsedHouse?.placedDecor || {}),
      },
      decorPositions: {
        ...DEFAULT_DECOR_POSITIONS,
        ...(parsedHouse?.decorPositions || {}),
      },
      guestCatIds: Array.isArray(parsedHouse?.guestCatIds)
        ? parsedHouse.guestCatIds.slice(0, 2)
        : [],
      petHearts: typeof parsedHouse?.petHearts === 'number' ? parsedHouse.petHearts : 0,
      petCare: applyGentlePetDecay({
        ...DEFAULT_PET_CARE,
        ...(parsedHouse?.petCare || {}),
      }),
    };

    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      unlockedLevel: 12,
      selectedCatId: resolvedCatId,
      equippedAccessories: {
        ...DEFAULT_PROGRESS.equippedAccessories,
        ...(parsed.equippedAccessories || {}),
      },
      completedLevels: parsed.completedLevels || {},
      masteredWords: mastered,
      seenGateWordIds: {
        ...mastered,
        ...(parsed.seenGateWordIds || {}),
      },
      wordMemory: existingMemory,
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
      catHouse: mergedHouse,
      lang: 'en',
      gameDifficulty:
        parsed.gameDifficulty === 'normal' || parsed.gameDifficulty === 'hard'
          ? parsed.gameDifficulty
          : 'easy',
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

type AppTab = 'map' | 'house' | 'studio' | 'words';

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
    fromDen?: boolean;
  } | null>(null);

  // Silent 3-minute background timer while playing in Clan Den -> pops 3-min Word & Skill Gate!
  useEffect(() => {
    if (activeTab !== 'house' || playingSession || pendingGate) return;
    const DEN_PLAY_LIMIT_MS = 180_000;
    const id = window.setTimeout(() => {
      const nextLvl =
        ADVENTURE_LEVELS.find((l) => !progress.completedLevels[l.id]) ||
        ADVENTURE_LEVELS[Math.floor(Math.random() * ADVENTURE_LEVELS.length)];
      setPendingGate({
        level: nextLvl,
        starsEarned: 3,
        isDaily: false,
        fromDen: true,
      });
    }, DEN_PLAY_LIMIT_MS);
    return () => window.clearTimeout(id);
  }, [activeTab, playingSession, pendingGate, progress.completedLevels]);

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
  const adaptiveProfile = useMemo(
    () =>
      computeAdaptiveProfile(
        progress.wordMemory,
        Object.keys(progress.answeredSkillIds).length
      ),
    [progress.wordMemory, progress.answeredSkillIds]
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

  const handleWordMemoryResult = (wordId: string, wasFirstTryCorrect: boolean) => {
    setProgress((prev) => {
      const updatedRec = updateWordMemoryRecord(
        prev.wordMemory[wordId],
        wasFirstTryCorrect
      );
      const nextMissedWords = { ...prev.missedWordIds };
      if (wasFirstTryCorrect) {
        delete nextMissedWords[wordId];
      }
      return {
        ...prev,
        wordMemory: {
          ...prev.wordMemory,
          [wordId]: updatedRec,
        },
        missedWordIds: nextMissedWords,
      };
    });
  };

  const handleRecordMistake = (wordId?: string, skillId?: string) => {
    if (!wordId && !skillId) return;
    setProgress((prev) => {
      const nextWordMemory = wordId
        ? {
            ...prev.wordMemory,
            [wordId]: updateWordMemoryRecord(prev.wordMemory[wordId], false),
          }
        : prev.wordMemory;
      return {
        ...prev,
        wordMemory: nextWordMemory,
        missedWordIds: wordId ? { ...prev.missedWordIds, [wordId]: true } : prev.missedWordIds,
        missedSkillIds: skillId
          ? { ...prev.missedSkillIds, [skillId]: true }
          : prev.missedSkillIds,
      };
    });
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
          wordMemory: {
            ...prev.wordMemory,
            [id]: updateWordMemoryRecord(prev.wordMemory[id], true),
          },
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
      const nextMemory = { ...prev.wordMemory };
      wordIds.forEach((id) => {
        nextMastered[id] = true;
        nextSeen[id] = true;
        if (!nextMemory[id]) {
          nextMemory[id] = updateWordMemoryRecord(undefined, true);
        }
      });
      const nextAnsweredSkills = { ...prev.answeredSkillIds };
      skillQuestionIds.forEach((id) => {
        nextAnsweredSkills[id] = true;
      });

      if (isDaily) {
        const alreadyDoneToday = prev.dailyChallengeDate === todayKey;
        const nextStreak = alreadyDoneToday ? Math.max(1, prev.dailyStreak) : prev.dailyStreak + 1;
        return {
          ...prev,
          masteredWords: nextMastered,
          seenGateWordIds: nextSeen,
          wordMemory: nextMemory,
          answeredSkillIds: nextAnsweredSkills,
          dailyChallengeDate: todayKey,
          dailyStreak: nextStreak,
          starCoins: prev.starCoins + level.rewardCoins * 2 + streakBonusCoins,
        };
      }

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

      // Realm Champion Chest (+50 bonus coins when all 3 levels in a realm are cleared)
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
        unlockedLevel: 12,
        completedLevels: nextCompleted,
        masteredWords: nextMastered,
        seenGateWordIds: nextSeen,
        wordMemory: nextMemory,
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
    if (pendingGate.fromDen) {
      setPendingGate(null);
      setPlayingSession(null);
      setActiveTab('house');
      return;
    }
    if (pendingGate.isDaily) {
      setPendingGate(null);
      setPlayingSession(null);
      setActiveTab('map');
      return;
    }
    const nextLvl =
      ADVENTURE_LEVELS.find((l) => l.id === pendingGate.level.id + 1) || ADVENTURE_LEVELS[0];
    setPendingGate(null);
    setPlayingSession({ level: nextLvl, isDaily: false, runNonce: Date.now() });
  };

  const handleGoStudioFromGate = () => {
    navigateTab('studio');
  };

  const handleCloseToMap = () => {
    if (pendingGate?.fromDen) {
      navigateTab('house');
      return;
    }
    navigateTab('map');
  };

  // Cat House Handlers
  const handleBuyHouseTheme = (themeId: string, cost: number) => {
    setProgress((prev) => {
      if (prev.starCoins < cost || prev.catHouse.ownedThemeIds.includes(themeId)) return prev;
      return {
        ...prev,
        starCoins: prev.starCoins - cost,
        catHouse: {
          ...prev.catHouse,
          activeThemeId: themeId,
          ownedThemeIds: [...prev.catHouse.ownedThemeIds, themeId],
        },
      };
    });
  };

  const handleSelectHouseTheme = (themeId: string) => {
    setProgress((prev) => ({
      ...prev,
      catHouse: { ...prev.catHouse, activeThemeId: themeId },
    }));
  };

  const handleBuyHouseDecor = (itemId: string, slot: CatHouseSlot, cost: number) => {
    setProgress((prev) => {
      if (prev.starCoins < cost || prev.catHouse.ownedDecorIds.includes(itemId)) return prev;
      return {
        ...prev,
        starCoins: prev.starCoins - cost,
        catHouse: {
          ...prev.catHouse,
          ownedDecorIds: [...prev.catHouse.ownedDecorIds, itemId],
          placedDecor: {
            ...prev.catHouse.placedDecor,
            [slot]: itemId,
          },
        },
      };
    });
  };

  const handlePlaceHouseDecor = (slot: CatHouseSlot, itemId: string | null) => {
    setProgress((prev) => ({
      ...prev,
      catHouse: {
        ...prev.catHouse,
        placedDecor: {
          ...prev.catHouse.placedDecor,
          [slot]: itemId,
        },
      },
    }));
  };

  const handleMoveHouseDecor = (slot: CatHouseSlot, pos: DecorPosition) => {
    setProgress((prev) => ({
      ...prev,
      catHouse: {
        ...prev.catHouse,
        decorPositions: {
          ...prev.catHouse.decorPositions,
          [slot]: pos,
        },
      },
    }));
  };

  const handleResetHouseLayout = () => {
    setProgress((prev) => ({
      ...prev,
      catHouse: {
        ...prev.catHouse,
        decorPositions: { ...DEFAULT_DECOR_POSITIONS },
      },
    }));
  };

  const handleChangeDifficulty = (gameDifficulty: GameDifficulty) => {
    setProgress((prev) => ({ ...prev, gameDifficulty }));
  };

  const handleToggleGuestCat = (catId: string) => {
    setProgress((prev) => {
      const current = prev.catHouse.guestCatIds;
      let next: string[];
      if (current.includes(catId)) {
        next = current.filter((id) => id !== catId);
      } else if (current.length >= 2) {
        next = [current[1], catId];
      } else {
        next = [...current, catId];
      }
      return {
        ...prev,
        catHouse: {
          ...prev.catHouse,
          guestCatIds: next,
        },
      };
    });
  };

  const handlePetCat = () => {
    setProgress((prev) => ({
      ...prev,
      catHouse: {
        ...prev.catHouse,
        petHearts: prev.catHouse.petHearts + 1,
        petCare: {
          ...prev.catHouse.petCare,
          happiness: Math.min(100, prev.catHouse.petCare.happiness + 6),
          bondXp: prev.catHouse.petCare.bondXp + 4,
          lastUpdatedAt: Date.now(),
        },
      },
    }));
  };

  const handleFeedPet = (food: PetFoodItem) => {
    setProgress((prev) => {
      if (prev.starCoins < food.cost) return prev;
      return {
        ...prev,
        starCoins: prev.starCoins - food.cost,
        catHouse: {
          ...prev.catHouse,
          petHearts: prev.catHouse.petHearts + 2,
          petCare: {
            ...prev.catHouse.petCare,
            hunger: Math.min(100, prev.catHouse.petCare.hunger + food.hungerGain),
            happiness: Math.min(100, prev.catHouse.petCare.happiness + food.joyGain),
            bondXp: prev.catHouse.petCare.bondXp + food.bondXp,
            lastUpdatedAt: Date.now(),
          },
        },
      };
    });
  };

  const handlePlayWithPet = () => {
    setProgress((prev) => ({
      ...prev,
      catHouse: {
        ...prev.catHouse,
        petHearts: prev.catHouse.petHearts + 1,
        petCare: {
          ...prev.catHouse.petCare,
          happiness: Math.min(100, prev.catHouse.petCare.happiness + 22),
          energy: Math.max(20, prev.catHouse.petCare.energy - 8),
          hunger: Math.max(20, prev.catHouse.petCare.hunger - 5),
          bondXp: prev.catHouse.petCare.bondXp + 14,
          lastUpdatedAt: Date.now(),
        },
      },
    }));
  };

  const handleBrushPet = () => {
    setProgress((prev) => ({
      ...prev,
      catHouse: {
        ...prev.catHouse,
        petHearts: prev.catHouse.petHearts + 1,
        petCare: {
          ...prev.catHouse.petCare,
          cleanliness: Math.min(100, prev.catHouse.petCare.cleanliness + 26),
          happiness: Math.min(100, prev.catHouse.petCare.happiness + 12),
          bondXp: prev.catHouse.petCare.bondXp + 12,
          lastUpdatedAt: Date.now(),
        },
      },
    }));
  };

  const handleNapPet = () => {
    setProgress((prev) => ({
      ...prev,
      catHouse: {
        ...prev.catHouse,
        petCare: {
          ...prev.catHouse.petCare,
          energy: Math.min(100, prev.catHouse.petCare.energy + 35),
          bondXp: prev.catHouse.petCare.bondXp + 10,
          lastUpdatedAt: Date.now(),
        },
      },
    }));
  };

  const difficultyMult =
    progress.gameDifficulty === 'hard'
      ? 1.24
      : progress.gameDifficulty === 'normal'
        ? 0.94
        : 0.68;

  const playingLevel = useMemo(() => {
    if (!playingSession?.level) return null;
    const base = playingSession.level;
    return {
      ...base,
      speedScale: Math.round(base.speedScale * difficultyMult * 100) / 100,
    };
  }, [playingSession?.level, difficultyMult]);

  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#faf6f0] text-[#292130]">
      {/* Top Bar Contract: 3 clean zones (Brand, Navigation, Quiet Rank & Star Coins) */}
      <header className="pt-safe sticky top-0 z-30 w-full border-b border-[#e6dccf] bg-[#faf6f0]/95 backdrop-blur-sm">
        <div className="px-safe flex w-full items-center justify-between gap-4 py-3 sm:px-7">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateTab('map')}
            className="font-display whitespace-nowrap shrink-0 text-xl font-bold tracking-tight text-[#292130]"
          >
            Warrior iReady Games
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav className="flex items-center gap-5 overflow-x-auto text-sm font-semibold text-[#5d5368] sm:gap-6">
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
              onClick={() => navigateTab('house')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#292130] ${
                !playingLevel && activeTab === 'house'
                  ? 'text-[#292130] underline decoration-[#d94b75] decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Clan Den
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

          {/* Zone 3: Quiet Rank, Est. i-Ready Level & Star Coins */}
          <div className="hidden shrink-0 items-center gap-3 text-sm md:flex">
            <span className="font-semibold text-[#6d4c9c]">{warriorRank.title}</span>
            <span aria-hidden="true" className="text-[#d6cbbd]">
              ·
            </span>
            <span className="font-num font-bold text-[#d94b75]">
              Lv.{adaptiveProfile.estimatedIReadyScore}
            </span>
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
            {playingLevel.gameType === 'bake' && (
              <BerryCakeBakeryGame
                key={`${playingLevel.id}-${playingSession.runNonce}`}
                level={playingLevel}
                realm={getRealmById(playingLevel.realmId)}
                onGoalReached={handleGoalReached}
                onExit={handleCloseToMap}
              />
            )}
            {playingLevel.gameType === 'constellation' && (
              <StarConstellationGame
                key={`${playingLevel.id}-${playingSession.runNonce}`}
                level={playingLevel}
                realm={getRealmById(playingLevel.realmId)}
                onGoalReached={handleGoalReached}
                onExit={handleCloseToMap}
              />
            )}
            {playingLevel.gameType === 'flower' && (
              <FlowerCrownWeaveGame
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
            onChangeDifficulty={handleChangeDifficulty}
            onOpenMistakeDen={() => navigateTab('words', 'mistakes')}
            onOpenHouse={() => navigateTab('house')}
            onOpenStudio={() => navigateTab('studio')}
          />
        ) : activeTab === 'house' ? (
          <CatHouseView
            progress={progress}
            activeCat={activeCat}
            onBuyTheme={handleBuyHouseTheme}
            onSelectTheme={handleSelectHouseTheme}
            onBuyDecor={handleBuyHouseDecor}
            onPlaceDecor={handlePlaceHouseDecor}
            onMoveDecor={handleMoveHouseDecor}
            onResetLayout={handleResetHouseLayout}
            onToggleGuestCat={handleToggleGuestCat}
            onPetCat={handlePetCat}
            onFeedPet={handleFeedPet}
            onPlayWithPet={handlePlayWithPet}
            onBrushPet={handleBrushPet}
            onNapPet={handleNapPet}
            onEarnBonusCoins={handleEarnBonusCoins}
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
            onOpenHouse={() => navigateTab('house')}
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

      {/* Mandatory StarClan Word Gate Modal between Games — Powered by Forgetting Curve */}
      {pendingGate && (
        <WordGateModal
          level={pendingGate.level}
          starsEarned={pendingGate.starsEarned}
          isDailyChallenge={pendingGate.isDaily}
          realmChestAwarded={Boolean(pendingGate.realmChestAwarded)}
          cat={activeCat}
          equipped={progress.equippedAccessories}
          seenWordIds={progress.seenGateWordIds}
          wordMemory={progress.wordMemory}
          targetTier={adaptiveProfile.targetTier}
          answeredSkillIds={progress.answeredSkillIds}
          onMarkLearned={handleMarkLearned}
          onWordMemoryResult={handleWordMemoryResult}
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
