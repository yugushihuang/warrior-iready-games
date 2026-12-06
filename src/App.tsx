import { useEffect, useState } from 'react';
import { AdventureMapView } from './components/AdventureMapView';
import { CatStudioView } from './components/CatStudioView';
import { ForestLeapGame } from './components/games/ForestLeapGame';
import { HerbMatchGame } from './components/games/HerbMatchGame';
import { StarlightCatchGame } from './components/games/StarlightCatchGame';
import { WordBookView } from './components/WordBookView';
import { WordGateModal } from './components/WordGateModal';
import {
  ADVENTURE_LEVELS,
  AdventureLevel,
  AdventureProgress,
  getCatById,
  getRealmById,
} from './data/adventureData';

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
  const [playingLevel, setPlayingLevel] = useState<AdventureLevel | null>(null);
  const [pendingGate, setPendingGate] = useState<{
    level: AdventureLevel;
    starsEarned: number;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota issues
    }
  }, [progress]);

  const activeCat = getCatById(progress.selectedCatId);
  const nextPlayableLevel =
    ADVENTURE_LEVELS.find((l) => l.id === Math.min(progress.unlockedLevel, 12)) ||
    ADVENTURE_LEVELS[0];

  const handleStartLevel = (level: AdventureLevel) => {
    setPendingGate(null);
    setPlayingLevel(level);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoalReached = (starsEarned: number) => {
    if (!playingLevel) return;
    setPendingGate({ level: playingLevel, starsEarned });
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

  const handleGatePassed = (wordIds: string[], skillQuestionIds: string[]) => {
    if (!pendingGate) return;
    const { level, starsEarned } = pendingGate;

    setProgress((prev) => {
      const nextCompleted = {
        ...prev.completedLevels,
        [level.id]: Math.max(prev.completedLevels[level.id] || 0, starsEarned),
      };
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

      return {
        ...prev,
        unlockedLevel: Math.max(prev.unlockedLevel, Math.min(12, level.id + 1)),
        completedLevels: nextCompleted,
        masteredWords: nextMastered,
        seenGateWordIds: nextSeen,
        answeredSkillIds: nextAnsweredSkills,
        ownedAccessories: nextAccessories,
        ownedKits: nextKits,
        equippedAccessories: nextEquipped,
        activeKitId: nextActiveKit,
        starCoins: prev.starCoins + level.rewardCoins,
      };
    });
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
    const nextLvl = ADVENTURE_LEVELS.find((l) => l.id === pendingGate.level.id + 1);
    setPendingGate(null);
    if (nextLvl) {
      setPlayingLevel(nextLvl);
    } else {
      setPlayingLevel(null);
      setActiveTab('map');
    }
  };

  const handleGoStudioFromGate = () => {
    setPendingGate(null);
    setPlayingLevel(null);
    setActiveTab('studio');
  };

  const handleCloseToMap = () => {
    setPendingGate(null);
    setPlayingLevel(null);
    setActiveTab('map');
  };

  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#faf6f0] text-[#292130]">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="pt-safe sticky top-0 z-30 w-full border-b border-[#e6dccf] bg-[#faf6f0]/95 backdrop-blur-sm">
        <div className="px-safe flex w-full items-center justify-between gap-6 py-3 sm:px-7">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => {
              setPlayingLevel(null);
              setPendingGate(null);
              setActiveTab('map');
            }}
            className="font-display whitespace-nowrap shrink-0 text-xl font-bold tracking-tight text-[#292130]"
          >
            Warrior iReady Games
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav className="flex items-center gap-6 overflow-x-auto text-sm font-semibold text-[#5d5368]">
            <button
              type="button"
              onClick={() => {
                setPlayingLevel(null);
                setActiveTab('map');
              }}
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
              onClick={() => {
                setPlayingLevel(null);
                setActiveTab('studio');
              }}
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
              onClick={() => {
                setPlayingLevel(null);
                setActiveTab('words');
              }}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#292130] ${
                !playingLevel && activeTab === 'words'
                  ? 'text-[#292130] underline decoration-[#d94b75] decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Skill Book
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="hidden shrink-0 sm:block">
            <button
              type="button"
              onClick={() => handleStartLevel(nextPlayableLevel)}
              className="whitespace-nowrap shrink-0 rounded-xl bg-[#d94b75] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#be3b62]"
            >
              Play Level {nextPlayableLevel.id}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content — fills 100% of remaining iPad screen */}
      <main className="px-safe pb-safe flex w-full flex-1 flex-col pt-4 sm:px-7 sm:pt-5">
        {playingLevel ? (
          <>
            {playingLevel.gameType === 'leap' && (
              <ForestLeapGame
                key={playingLevel.id}
                level={playingLevel}
                realm={getRealmById(playingLevel.realmId)}
                cat={activeCat}
                equipped={progress.equippedAccessories}
                lang="en"
                onGoalReached={handleGoalReached}
                onExit={() => setPlayingLevel(null)}
              />
            )}
            {playingLevel.gameType === 'match' && (
              <HerbMatchGame
                key={playingLevel.id}
                level={playingLevel}
                realm={getRealmById(playingLevel.realmId)}
                lang="en"
                onGoalReached={handleGoalReached}
                onExit={() => setPlayingLevel(null)}
              />
            )}
            {playingLevel.gameType === 'catch' && (
              <StarlightCatchGame
                key={playingLevel.id}
                level={playingLevel}
                realm={getRealmById(playingLevel.realmId)}
                cat={activeCat}
                equipped={progress.equippedAccessories}
                lang="en"
                onGoalReached={handleGoalReached}
                onExit={() => setPlayingLevel(null)}
              />
            )}
          </>
        ) : activeTab === 'map' ? (
          <AdventureMapView
            progress={progress}
            activeCat={activeCat}
            onStartLevel={handleStartLevel}
            onOpenStudio={() => setActiveTab('studio')}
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
            progress={progress}
            onSkillAnswered={handleSkillBookAnswered}
          />
        )}
      </main>

      {/* Mandatory StarClan Word Gate Modal between Levels */}
      {pendingGate && (
        <WordGateModal
          level={pendingGate.level}
          starsEarned={pendingGate.starsEarned}
          cat={activeCat}
          equipped={progress.equippedAccessories}
          seenWordIds={progress.seenGateWordIds}
          answeredSkillIds={progress.answeredSkillIds}
          onMarkLearned={handleMarkLearned}
          onGatePassed={handleGatePassed}
          onGoNextLevel={handleGoNextLevel}
          onGoStudio={handleGoStudioFromGate}
          onCloseToMap={handleCloseToMap}
        />
      )}
    </div>
  );
}
