import { Sparkles } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { DifficultyPickerModal } from './components/DifficultyPickerModal';
import { OwnerAvatar } from './components/OwnerAvatar';
import { OwnerShopCategory, OwnerWardrobeModal } from './components/OwnerWardrobeModal';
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
  DenLifeEvent,
  GrowthStageId,
  normalizeDecorId,
  OutingSceneAction,
  PetFoodItem,
  PetLifeLogEntry,
} from './data/catHouseData';
import {
  computeAdaptiveProfile,
  MEMORY_INTERVALS_MS,
  updateWordMemoryRecord,
  WordMemoryRecord,
} from './data/memoryEngine';
import {
  DEFAULT_OWNER_PROFILE,
  normalizeOwnerProfile,
  OwnerAccessoryId,
  OwnerBottomId,
  OwnerHairColorId,
  OwnerHairStyleId,
  OwnerProfile,
  OwnerSkinToneId,
  OwnerTopId,
} from './data/ownerAvatarData';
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
  ownerProfile: DEFAULT_OWNER_PROFILE,
  starCoins: 35,
  lang: 'en',
  gameDifficulty: 'easy',
};

function loadProgress(): AdventureProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<AdventureProgress>;
    const resolvedCatId = parsed.selectedCatId || 'cinderpelt';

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
        ? Array.from(
            new Set([
              'moss_nest',
              'milk_fish_bowl',
              ...parsedHouse.ownedDecorIds
                .map((id) => normalizeDecorId(id))
                .filter((id): id is string => Boolean(id)),
            ])
          )
        : DEFAULT_CAT_HOUSE.ownedDecorIds,
      placedDecor: {
        bed: normalizeDecorId(parsedHouse?.placedDecor?.bed ?? DEFAULT_CAT_HOUSE.placedDecor.bed),
        tower: normalizeDecorId(parsedHouse?.placedDecor?.tower ?? null),
        rug: normalizeDecorId(parsedHouse?.placedDecor?.rug ?? null),
        lights: normalizeDecorId(parsedHouse?.placedDecor?.lights ?? null),
        toy: normalizeDecorId(parsedHouse?.placedDecor?.toy ?? DEFAULT_CAT_HOUSE.placedDecor.toy),
        plant: normalizeDecorId(parsedHouse?.placedDecor?.plant ?? null),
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
      ownerProfile: normalizeOwnerProfile(parsed.ownerProfile),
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
  const [pendingStart, setPendingStart] = useState<{
    level: AdventureLevel;
    isDaily: boolean;
  } | null>(null);
  const [playingSession, setPlayingSession] = useState<{
    level: AdventureLevel;
    isDaily: boolean;
    difficulty: GameDifficulty;
    runNonce: number;
  } | null>(null);
  const [pendingGate, setPendingGate] = useState<{
    level: AdventureLevel;
    starsEarned: number;
    isDaily: boolean;
    realmChestAwarded?: boolean;
    fromDen?: boolean;
  } | null>(null);

  const [denTimerNonce, setDenTimerNonce] = useState(0);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);

  // Silent 2-minute background timer while playing in Clan Den -> pops Word & Skill Gate!
  useEffect(() => {
    if (
      activeTab !== 'house' ||
      playingSession ||
      pendingGate ||
      wardrobeOpen ||
      !progress.ownerProfile.initialized
    ) {
      return;
    }
    const DEN_PLAY_LIMIT_MS = 120_000;
    const id = window.setTimeout(() => {
      const nextLvl =
        ADVENTURE_LEVELS[Math.floor(Math.random() * ADVENTURE_LEVELS.length)];
      setPendingGate({
        level: nextLvl,
        starsEarned: 3,
        isDaily: false,
        fromDen: true,
      });
    }, DEN_PLAY_LIMIT_MS);
    return () => window.clearTimeout(id);
  }, [
    activeTab,
    playingSession,
    pendingGate,
    wardrobeOpen,
    progress.ownerProfile.initialized,
    denTimerNonce,
  ]);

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
    setPendingStart(null);
    setPlayingSession(null);
    setPendingGate(null);
    if (tab === 'words') {
      setWordBookInitialTab(initialWordTab);
    }
    setActiveTab(tab);
  };

  const handleRequestStartLevel = (level: AdventureLevel, isDaily = false) => {
    stopSpeech();
    setPendingGate(null);
    setPendingStart({ level, isDaily });
  };

  const handleConfirmDifficultyStart = (difficulty: GameDifficulty) => {
    if (!pendingStart) return;
    const { level, isDaily } = pendingStart;
    setProgress((prev) => ({ ...prev, gameDifficulty: difficulty }));
    setPendingStart(null);
    setPlayingSession({ level, isDaily, difficulty, runNonce: Date.now() });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const playingSessionRef = useRef(playingSession);
  playingSessionRef.current = playingSession;
  const activeRunNonce = playingSession?.runNonce ?? 0;

  const handleGoalReached = useCallback(
    (starsEarned: number) => {
      const current = playingSessionRef.current;
      if (!current || current.runNonce !== activeRunNonce) return;
      setPendingGate({
        level: current.level,
        starsEarned,
        isDaily: current.isDaily,
      });
    },
    [activeRunNonce]
  );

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
    // When wasFirstTryCorrect is false, handleRecordMistake already recorded the miss once!
    if (!wasFirstTryCorrect) return;
    setProgress((prev) => {
      const updatedRec = updateWordMemoryRecord(prev.wordMemory[wordId], true);
      const nextMissedWords = { ...prev.missedWordIds };
      delete nextMissedWords[wordId];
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

  const handleEarnBonusCoins = useCallback((amount: number) => {
    if (amount <= 0) return;
    setProgress((prev) => ({
      ...prev,
      starCoins: prev.starCoins + amount,
    }));
  }, []);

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

      if (pendingGate.fromDen) {
        return {
          ...prev,
          masteredWords: nextMastered,
          seenGateWordIds: nextSeen,
          wordMemory: nextMemory,
          answeredSkillIds: nextAnsweredSkills,
          starCoins: prev.starCoins + level.rewardCoins + streakBonusCoins,
          catHouse: {
            ...prev.catHouse,
            petHearts: prev.catHouse.petHearts + 3,
            petCare: {
              ...prev.catHouse.petCare,
              bondXp: prev.catHouse.petCare.bondXp + 25,
              lastUpdatedAt: Date.now(),
            },
          },
        };
      }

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
    setPlayingSession(null);
    setPendingStart({ level: nextLvl, isDaily: false });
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
          bondXp: prev.catHouse.petCare.bondXp + 12,
          lastUpdatedAt: Date.now(),
        },
      },
    }));
  };

  const handleMarkGrowthStageSeen = (
    stageId: GrowthStageId,
    bonusCoins: number,
    logEntry: PetLifeLogEntry
  ) => {
    setProgress((prev) => {
      const existing = prev.catHouse.petCare.seenGrowthStages || [];
      if (existing.includes(stageId)) return prev;
      const existingLog = prev.catHouse.petCare.lifeLog || [];
      return {
        ...prev,
        starCoins: prev.starCoins + bonusCoins,
        catHouse: {
          ...prev.catHouse,
          petHearts: prev.catHouse.petHearts + 3,
          petCare: {
            ...prev.catHouse.petCare,
            seenGrowthStages: [...existing, stageId],
            lifeLog: [logEntry, ...existingLog].slice(0, 14),
            lastUpdatedAt: Date.now(),
          },
        },
      };
    });
  };

  const handleResolveDenEvent = (event: DenLifeEvent, catName: string) => {
    setProgress((prev) => {
      const existingLog = prev.catHouse.petCare.lifeLog || [];
      const logEntry: PetLifeLogEntry = {
        id: `${event.kind}-${Date.now()}`,
        emoji: event.emoji,
        title: event.title,
        detail: `${catName}: ${event.remedyHerb}`,
      };
      return {
        ...prev,
        starCoins: prev.starCoins + event.bonusCoins,
        catHouse: {
          ...prev.catHouse,
          petHearts: prev.catHouse.petHearts + 2,
          petCare: {
            ...prev.catHouse.petCare,
            happiness: Math.min(100, prev.catHouse.petCare.happiness + 18),
            cleanliness:
              event.kind === 'muddy'
                ? 100
                : Math.min(100, prev.catHouse.petCare.cleanliness + 10),
            energy: Math.min(100, prev.catHouse.petCare.energy + 12),
            bondXp: prev.catHouse.petCare.bondXp + event.bondXp,
            lifeLog: [logEntry, ...existingLog].slice(0, 14),
            lastUpdatedAt: Date.now(),
          },
        },
      };
    });
  };

  const handleOutingAction = (
    sceneName: string,
    action: OutingSceneAction,
    catName: string
  ) => {
    setProgress((prev) => {
      if (prev.starCoins < action.cost) return prev;
      const existingLog = prev.catHouse.petCare.lifeLog || [];
      const ownerName = prev.ownerProfile.name || 'Jessica';
      const logEntry: PetLifeLogEntry = {
        id: `outing-${action.id}-${Date.now()}`,
        emoji: action.emoji,
        title: `${sceneName}: ${action.label}`,
        detail: `${ownerName} & ${catName} had fun together!`,
      };
      return {
        ...prev,
        starCoins: prev.starCoins - action.cost + (action.bonusCoins || 0),
        catHouse: {
          ...prev.catHouse,
          petHearts: prev.catHouse.petHearts + 2,
          petCare: {
            ...prev.catHouse.petCare,
            hunger: Math.min(100, prev.catHouse.petCare.hunger + (action.hungerGain || 0)),
            happiness: Math.min(100, prev.catHouse.petCare.happiness + (action.joyGain || 12)),
            energy: Math.min(100, prev.catHouse.petCare.energy + (action.energyGain || 0)),
            cleanliness: Math.min(
              100,
              prev.catHouse.petCare.cleanliness + (action.cleanGain || 0)
            ),
            bondXp: prev.catHouse.petCare.bondXp + action.bondXp,
            lifeLog: [logEntry, ...existingLog].slice(0, 14),
            lastUpdatedAt: Date.now(),
          },
        },
      };
    });
  };

  const handleChatQuizComplete = (opts: {
    wordId?: string;
    skillId?: string;
    wasFirstTry: boolean;
    bondXp: number;
    bonusCoins: number;
    summaryTitle: string;
  }) => {
    setProgress((prev) => {
      const nextMastered = { ...prev.masteredWords };
      const nextSeen = { ...prev.seenGateWordIds };
      const nextWordMemory = { ...prev.wordMemory };
      const nextMissedWords = { ...prev.missedWordIds };
      const nextSkills = { ...prev.answeredSkillIds };
      const nextMissedSkills = { ...prev.missedSkillIds };

      if (opts.wordId) {
        nextMastered[opts.wordId] = true;
        nextSeen[opts.wordId] = true;
        if (opts.wasFirstTry) {
          nextWordMemory[opts.wordId] = updateWordMemoryRecord(
            prev.wordMemory[opts.wordId],
            true
          );
          delete nextMissedWords[opts.wordId];
        } else if (!nextWordMemory[opts.wordId]) {
          nextWordMemory[opts.wordId] = updateWordMemoryRecord(undefined, false);
        }
      }
      if (opts.skillId) {
        nextSkills[opts.skillId] = true;
        if (opts.wasFirstTry) {
          delete nextMissedSkills[opts.skillId];
        }
      }

      const existingLog = prev.catHouse.petCare.lifeLog || [];
      const logEntry: PetLifeLogEntry = {
        id: `chat-${Date.now()}`,
        emoji: '💬',
        title: opts.summaryTitle,
        detail: `Earned +${opts.bondXp} Growth XP & +${opts.bonusCoins} Coins`,
      };

      return {
        ...prev,
        masteredWords: nextMastered,
        seenGateWordIds: nextSeen,
        wordMemory: nextWordMemory,
        missedWordIds: nextMissedWords,
        answeredSkillIds: nextSkills,
        missedSkillIds: nextMissedSkills,
        starCoins: prev.starCoins + opts.bonusCoins,
        catHouse: {
          ...prev.catHouse,
          petHearts: prev.catHouse.petHearts + 2,
          petCare: {
            ...prev.catHouse.petCare,
            happiness: Math.min(100, prev.catHouse.petCare.happiness + 14),
            bondXp: prev.catHouse.petCare.bondXp + opts.bondXp,
            lifeLog: [logEntry, ...existingLog].slice(0, 14),
            lastUpdatedAt: Date.now(),
          },
        },
      };
    });
    // Reset the silent 2-minute Den timer since player just practiced reading in chat!
    setDenTimerNonce((n) => n + 1);
  };

  // Owner Avatar & Fashion Boutique Handlers
  const handleCompleteOnboarding = (
    draft: Pick<
      OwnerProfile,
      'name' | 'hairStyle' | 'hairColor' | 'skinTone' | 'topId' | 'bottomId' | 'accessoryId'
    >
  ) => {
    setProgress((prev) => ({
      ...prev,
      ownerProfile: normalizeOwnerProfile({
        ...prev.ownerProfile,
        ...draft,
        initialized: true,
        ownedHairStyles: Array.from(
          new Set([...prev.ownerProfile.ownedHairStyles, draft.hairStyle])
        ),
        ownedHairColors: Array.from(
          new Set([...prev.ownerProfile.ownedHairColors, draft.hairColor])
        ),
        ownedTops: Array.from(
          new Set([...prev.ownerProfile.ownedTops, 'white_tee', 'black_tee', draft.topId])
        ),
        ownedBottoms: Array.from(
          new Set([...prev.ownerProfile.ownedBottoms, 'denim_flare', draft.bottomId])
        ),
        ownedAccessories: Array.from(
          new Set([...prev.ownerProfile.ownedAccessories, 'none', draft.accessoryId])
        ),
      }),
    }));
  };

  const handleUpdateOwnerName = (name: string) => {
    const clean = name.trim().slice(0, 18) || 'Jessica';
    setProgress((prev) => ({
      ...prev,
      ownerProfile: {
        ...prev.ownerProfile,
        name: clean,
      },
    }));
  };

  const handleUpdateOwnerSkinTone = (skinTone: OwnerSkinToneId) => {
    setProgress((prev) => ({
      ...prev,
      ownerProfile: {
        ...prev.ownerProfile,
        skinTone,
      },
    }));
  };

  const handleEquipOrBuyOwnerItem = (
    category: OwnerShopCategory,
    itemId: string,
    cost: number
  ) => {
    setProgress((prev) => {
      const p = prev.ownerProfile;
      if (category === 'hairStyle') {
        const id = itemId as OwnerHairStyleId;
        const owned = p.ownedHairStyles.includes(id);
        if (!owned && prev.starCoins < cost) return prev;
        return {
          ...prev,
          starCoins: owned ? prev.starCoins : prev.starCoins - cost,
          ownerProfile: {
            ...p,
            hairStyle: id,
            ownedHairStyles: owned ? p.ownedHairStyles : [...p.ownedHairStyles, id],
          },
        };
      }
      if (category === 'hairColor') {
        const id = itemId as OwnerHairColorId;
        const owned = p.ownedHairColors.includes(id);
        if (!owned && prev.starCoins < cost) return prev;
        return {
          ...prev,
          starCoins: owned ? prev.starCoins : prev.starCoins - cost,
          ownerProfile: {
            ...p,
            hairColor: id,
            ownedHairColors: owned ? p.ownedHairColors : [...p.ownedHairColors, id],
          },
        };
      }
      if (category === 'top') {
        const id = itemId as OwnerTopId;
        const owned = p.ownedTops.includes(id);
        if (!owned && prev.starCoins < cost) return prev;
        return {
          ...prev,
          starCoins: owned ? prev.starCoins : prev.starCoins - cost,
          ownerProfile: {
            ...p,
            topId: id,
            ownedTops: owned ? p.ownedTops : [...p.ownedTops, id],
          },
        };
      }
      if (category === 'bottom') {
        const id = itemId as OwnerBottomId;
        const owned = p.ownedBottoms.includes(id);
        if (!owned && prev.starCoins < cost) return prev;
        return {
          ...prev,
          starCoins: owned ? prev.starCoins : prev.starCoins - cost,
          ownerProfile: {
            ...p,
            bottomId: id,
            ownedBottoms: owned ? p.ownedBottoms : [...p.ownedBottoms, id],
          },
        };
      }
      const id = itemId as OwnerAccessoryId;
      const owned = p.ownedAccessories.includes(id);
      if (!owned && prev.starCoins < cost) return prev;
      return {
        ...prev,
        starCoins: owned ? prev.starCoins : prev.starCoins - cost,
        ownerProfile: {
          ...p,
          accessoryId: id,
          ownedAccessories: owned ? p.ownedAccessories : [...p.ownedAccessories, id],
        },
      };
    });
  };

  const playingLevel = useMemo(() => {
    if (!playingSession?.level) return null;
    const base = playingSession.level;
    const diff = playingSession.difficulty;
    const speedMult = diff === 'hard' ? 1.24 : diff === 'normal' ? 0.94 : 0.68;

    let targetCount = base.targetCount;
    let secondaryTarget = base.secondaryTarget;

    if (base.gameType === 'memory') {
      // 2048 target must stay a power of 2
      targetCount = diff === 'hard' ? 256 : diff === 'normal' ? 128 : 64;
    } else if (base.gameType === 'match') {
      const m = diff === 'hard' ? 1.3 : diff === 'normal' ? 1.0 : 0.78;
      targetCount = Math.max(6, Math.round(base.targetCount * m));
      if (typeof secondaryTarget === 'number') {
        secondaryTarget = Math.max(6, Math.round(secondaryTarget * m));
      }
    } else if (base.gameType === 'clinic') {
      targetCount = diff === 'hard' ? 260 : diff === 'normal' ? 200 : 150;
    } else if (base.gameType === 'duel') {
      targetCount = diff === 'hard' ? 24 : diff === 'normal' ? 18 : 14;
    } else if (base.gameType === 'bubble') {
      targetCount = diff === 'hard' ? 7 : diff === 'normal' ? 5 : 4;
    }

    return {
      ...base,
      targetCount,
      secondaryTarget,
      speedScale: Math.round(base.speedScale * speedMult * 100) / 100,
    };
  }, [playingSession]);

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

          {/* Zone 3: Quiet Rank, Star Coins & Clickable Owner Look Button */}
          <div className="flex shrink-0 items-center gap-3 text-sm">
            <span className="hidden font-semibold text-[#6d4c9c] lg:inline">
              {warriorRank.title}
            </span>
            <span aria-hidden="true" className="hidden text-[#d6cbbd] lg:inline">
              ·
            </span>
            <span className="font-num hidden font-bold text-[#d94b75] md:inline">
              Lv.{adaptiveProfile.estimatedIReadyScore}
            </span>
            <span aria-hidden="true" className="hidden text-[#d6cbbd] md:inline">
              ·
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-[#292130]">
              <Sparkles className="h-4 w-4 text-[#c98617]" />
              <span className="font-num">{progress.starCoins}</span>
            </span>
            <button
              type="button"
              onClick={() => setWardrobeOpen(true)}
              title="Customize Name, Hair & Outfits"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#e6dccf] bg-white py-1 pr-3 pl-1 text-xs font-bold text-[#292130] shadow-xs transition-colors hover:border-[#d94b75] hover:bg-[#fff8fa]"
            >
              <span className="h-6 w-6 shrink-0 overflow-hidden rounded-full border border-[#f472b6] bg-[#fffdf9]">
                <OwnerAvatar
                  profile={progress.ownerProfile}
                  variant="portrait"
                  className="h-full w-full"
                />
              </span>
              <span className="max-w-[92px] truncate">
                {progress.ownerProfile.name || 'Jessica'}
              </span>
            </button>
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
            onStartLevel={(lvl) => handleRequestStartLevel(lvl, false)}
            onStartDailyChallenge={(lvl) => handleRequestStartLevel(lvl, true)}
            onOpenMistakeDen={() => navigateTab('words', 'mistakes')}
            onOpenHouse={() => navigateTab('house')}
            onOpenStudio={() => navigateTab('studio')}
            onOpenWardrobe={() => setWardrobeOpen(true)}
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
            onMarkGrowthStageSeen={handleMarkGrowthStageSeen}
            onResolveDenEvent={handleResolveDenEvent}
            onOutingAction={handleOutingAction}
            onChatQuizComplete={handleChatQuizComplete}
            onRecordMistake={handleRecordMistake}
            onEarnBonusCoins={handleEarnBonusCoins}
            onOpenStudio={() => navigateTab('studio')}
            onOpenWardrobe={() => setWardrobeOpen(true)}
          />
        ) : activeTab === 'studio' ? (
          <CatStudioView
            progress={progress}
            activeCat={activeCat}
            onSelectCat={(catId) =>
              setProgress((prev) => ({
                ...prev,
                selectedCatId: catId,
                catHouse: {
                  ...prev.catHouse,
                  guestCatIds: prev.catHouse.guestCatIds.filter((id) => id !== catId),
                },
              }))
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
            onOpenWardrobe={() => setWardrobeOpen(true)}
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

      {/* Pre-Game Difficulty Selection Dialog (Easy / Normal / Hard) */}
      {pendingStart && (
        <DifficultyPickerModal
          level={pendingStart.level}
          isDaily={pendingStart.isDaily}
          currentDifficulty={progress.gameDifficulty || 'easy'}
          onSelectDifficulty={handleConfirmDifficultyStart}
          onCancel={() => setPendingStart(null)}
        />
      )}

      {/* Mandatory StarClan Word Gate Modal between Games — Powered by Forgetting Curve */}
      {pendingGate && (
        <WordGateModal
          level={pendingGate.level}
          starsEarned={pendingGate.starsEarned}
          isDailyChallenge={pendingGate.isDaily}
          isFromDen={Boolean(pendingGate.fromDen)}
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

      {/* First-Visit Welcome Character Setup (Name + Starter Look) */}
      {!progress.ownerProfile.initialized && (
        <OwnerWardrobeModal
          mode="onboarding"
          profile={progress.ownerProfile}
          starCoins={progress.starCoins}
          activeCat={activeCat}
          equippedCatAccessories={progress.equippedAccessories}
          onCompleteOnboarding={handleCompleteOnboarding}
        />
      )}

      {/* Paid Fashion Boutique & Hair Salon (Accessible Anytime!) */}
      {progress.ownerProfile.initialized && wardrobeOpen && (
        <OwnerWardrobeModal
          mode="boutique"
          profile={progress.ownerProfile}
          starCoins={progress.starCoins}
          activeCat={activeCat}
          equippedCatAccessories={progress.equippedAccessories}
          onUpdateName={handleUpdateOwnerName}
          onUpdateSkinTone={handleUpdateOwnerSkinTone}
          onEquipOrBuyItem={handleEquipOrBuyOwnerItem}
          onClose={() => setWardrobeOpen(false)}
        />
      )}
    </div>
  );
}
