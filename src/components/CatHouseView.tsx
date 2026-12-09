import {
  ArrowLeft,
  BookOpen,
  Camera,
  Check,
  Download,
  Feather,
  Heart,
  Home,
  Lock,
  MapPin,
  MessageCircle,
  Moon,
  Move,
  Palette,
  RotateCcw,
  Scissors,
  Shirt,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
  Trophy,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ADVENTURE_CATS,
  AdventureProgress,
  CAT_PORTRAIT_IMAGES,
  COMPANION_KITS,
  getCatById,
} from '../data/adventureData';
import {
  BABY_KITTEN_IMG,
  CAT_HOUSE_ITEMS,
  CAT_HOUSE_PURR_LINES,
  CAT_HOUSE_SLOT_LABELS,
  CAT_HOUSE_THEMES,
  CatHouseSlot,
  DecorPosition,
  DEN_CARE_COSTS,
  DEN_ITEM_IMAGES,
  DEN_LIFE_EVENTS,
  DEN_OUTING_SCENES,
  DenLifeEvent,
  DenSceneId,
  getCatHouseTheme,
  getGrowthStage,
  GROWTH_STAGES,
  GrowthStageId,
  GrowthStageInfo,
  OutingSceneAction,
  PET_FOODS,
  PIXAR_CAT_HERO_IMG,
  PetFoodItem,
  PetLifeLogEntry,
} from '../data/catHouseData';
import { getPracticeModeLabel } from '../data/ireadyReadingBank';
import { personalizeOwnerText } from '../data/ownerAvatarData';
import { WarriorCat } from '../types';
import { playBattleSfx } from '../utils/audioAndIcon';
import { CatAvatar } from './CatAvatar';
import { CatChatQuizModal } from './CatChatQuizModal';
import { CatHouse3DCanvas, PetActionTrigger } from './CatHouse3DCanvas';
import { InteractiveHairSalonModal, SalonSubject } from './InteractiveHairSalonModal';
import { OwnerAvatar } from './OwnerAvatar';

interface CatHouseViewProps {
  progress: AdventureProgress;
  activeCat: WarriorCat;
  onBuyTheme: (themeId: string, cost: number) => void;
  onSelectTheme: (themeId: string) => void;
  onBuyDecor: (itemId: string, slot: CatHouseSlot, cost: number) => void;
  onPlaceDecor: (slot: CatHouseSlot, itemId: string | null) => void;
  onMoveDecor: (slot: CatHouseSlot, pos: DecorPosition) => void;
  onResetLayout: () => void;
  onToggleGuestCat: (catId: string) => void;
  onPetCat: () => void;
  onFeedPet: (food: PetFoodItem) => void;
  onPlayWithPet: () => void;
  onBrushPet: () => void;
  onNapPet: () => void;
  onMarkGrowthStageSeen: (
    stageId: GrowthStageId,
    bonusCoins: number,
    logEntry: PetLifeLogEntry
  ) => void;
  onResolveDenEvent: (event: DenLifeEvent, catName: string) => void;
  onOutingAction: (sceneName: string, action: OutingSceneAction, catName: string) => void;
  onChatQuizComplete: (opts: {
    wordId?: string;
    skillId?: string;
    wasFirstTry: boolean;
    bondXp: number;
    bonusCoins: number;
    summaryTitle: string;
  }) => void;
  onRecordMistake: (wordId?: string, skillId?: string) => void;
  onEarnBonusCoins?: (coins: number) => void;
  onOpenStudio: () => void;
  onOpenWardrobe: () => void;
  onOpenReadingSetup?: () => void;
  onStartLevelUpChallenge?: () => void;
  onEarnCoinsStudy?: () => void;
  onResetCatToKitten?: () => void;
  onSalonComplete?: (xpEarned: number, subject: SalonSubject) => void;
}

type CravingKind = 'eat' | 'play' | 'brush' | 'nap';

const CRAVINGS: { kind: CravingKind; label: string; emoji: string }[] = [
  { kind: 'eat', label: 'Hungry for fresh-kill prey!', emoji: '🐟' },
  { kind: 'play', label: 'Let’s play with toys!', emoji: '🧶' },
  { kind: 'brush', label: 'Groom my fluffy fur?', emoji: '✨' },
  { kind: 'nap', label: 'Ready for a cozy den nap...', emoji: '🌙' },
];

function RugPreviewArt({ rugId }: { rugId: string }) {
  if (rugId === 'daisy_rug') {
    return (
      <svg viewBox="0 0 160 90" className="h-full w-full" aria-hidden="true">
        <ellipse cx="80" cy="48" rx="64" ry="30" fill="#e8d5b3" />
        <ellipse cx="80" cy="46" rx="59" ry="26" fill="#f7ebd4" stroke="#d4b584" strokeWidth="2.5" />
        <ellipse cx="80" cy="46" rx="44" ry="18" fill="none" stroke="#dfc69b" strokeWidth="1.5" strokeDasharray="5 4" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const a = (i / 8) * Math.PI * 2;
          const x = 80 + Math.cos(a) * 44;
          const y = 46 + Math.sin(a) * 18;
          return (
            <g key={i}>
              <circle cx={x} cy={y} r="5.5" fill="#ffffff" />
              <circle cx={x} cy={y} r="2.3" fill="#eab308" />
            </g>
          );
        })}
        <circle cx="80" cy="46" r="7" fill="#ffffff" />
        <circle cx="80" cy="46" r="3" fill="#eab308" />
      </svg>
    );
  }
  if (rugId === 'heart_petal_rug') {
    return (
      <svg viewBox="0 0 160 90" className="h-full w-full" aria-hidden="true">
        <ellipse cx="80" cy="48" rx="64" ry="30" fill="#f5bfd2" />
        <ellipse cx="80" cy="46" rx="59" ry="26" fill="#f7a8c4" stroke="#d96b93" strokeWidth="2.5" />
        <ellipse cx="80" cy="46" rx="48" ry="20" fill="none" stroke="#fff2f7" strokeWidth="2" strokeDasharray="6 4" />
        <path
          d="M80 57 C66 47 63 36 72 34 C77 33 80 38 80 38 C80 38 83 33 88 34 C97 36 94 47 80 57 Z"
          fill="#fff0f6"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 160 90" className="h-full w-full" aria-hidden="true">
      <ellipse cx="80" cy="48" rx="64" ry="30" fill="#d8b467" />
      <ellipse cx="80" cy="46" rx="59" ry="26" fill="#352b63" stroke="#f5cb5c" strokeWidth="2.2" />
      <ellipse cx="80" cy="46" rx="48" ry="20" fill="none" stroke="#fde68a" strokeWidth="1" opacity="0.55" />
      <path d="M52 46 L72 36 L92 48 L108 40" stroke="#fde68a" strokeWidth="1.2" fill="none" opacity="0.7" />
      {[
        [52, 46],
        [72, 36],
        [92, 48],
        [108, 40],
        [80, 56],
      ].map(([x, y], idx) => (
        <circle key={idx} cx={x} cy={y} r="3" fill="#fde68a" />
      ))}
      <path d="M81 36 A8 8 0 1 0 88 49 A6 6 0 1 1 81 36 Z" fill="#fef08a" />
    </svg>
  );
}

export function CatHouseView({
  progress,
  activeCat,
  onBuyTheme,
  onSelectTheme,
  onBuyDecor,
  onPlaceDecor,
  onMoveDecor,
  onResetLayout,
  onToggleGuestCat,
  onPetCat,
  onFeedPet,
  onPlayWithPet,
  onBrushPet,
  onNapPet,
  onMarkGrowthStageSeen,
  onResolveDenEvent,
  onOutingAction,
  onChatQuizComplete,
  onRecordMistake,
  onEarnBonusCoins,
  onOpenStudio,
  onOpenWardrobe,
  onOpenReadingSetup,
  onStartLevelUpChallenge,
  onEarnCoinsStudy,
  onResetCatToKitten,
  onSalonComplete,
}: CatHouseViewProps) {
  const { catHouse, ownerProfile, readingProfile } = progress;
  const ownerName = ownerProfile.name || 'Jessica';
  const { petCare } = catHouse;
  const activeTheme = getCatHouseTheme(catHouse.activeThemeId);
  const growth = getGrowthStage(petCare.bondXp);
  const isBabyKitten = growth.current.id === 'kit';
  const seenStages = petCare.seenGrowthStages || [];
  const lifeLog = petCare.lifeLog || [];
  const challengeReady = readingProfile.practicesSinceChallenge >= 2;
  const isReadingChatMode =
    readingProfile.practiceMode === 'informational' ||
    readingProfile.practiceMode === 'literature';

  const activeKit = progress.activeKitId
    ? COMPANION_KITS.find((k) => k.id === progress.activeKitId) || null
    : null;
  const guestCats = catHouse.guestCatIds
    .filter((id) => id !== activeCat.id)
    .slice(0, 2)
    .map((id) => getCatById(id));

  // Pop-up modal & scene states (100% single screen — zero page scrolling!)
  const [activeScene, setActiveScene] = useState<DenSceneId>('den');
  const [openModal, setOpenModal] = useState<
    null | 'furniture' | 'themes' | 'friends' | 'diary' | 'outings'
  >(null);
  const [confirmResetKitten, setConfirmResetKitten] = useState(false);
  const [needCoinsModal, setNeedCoinsModal] = useState<{
    label: string;
    cost: number;
  } | null>(null);
  const [slotFilter, setSlotFilter] = useState<'all' | CatHouseSlot>('all');
  const [openTray, setOpenTray] = useState<null | 'feed' | 'toys'>(null);
  const [arrangeMode, setArrangeMode] = useState(false);
  const [featherWandMode, setFeatherWandMode] = useState(false);
  const [speechBubble, setSpeechBubble] = useState<{ catName: string; text: string } | null>(null);
  const [actionTrigger, setActionTrigger] = useState<PetActionTrigger | null>(null);
  const [activeCraving, setActiveCraving] = useState<(typeof CRAVINGS)[number] | null>(null);

  // Jessica & Cat Chat Quiz + Outing Companion Speech
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [chatPromptReady, setChatPromptReady] = useState(false);
  const [jessicaSpeech, setJessicaSpeech] = useState<string | null>(null);

  // Pet-App Lifecycle: Active care event/illness + Event modal + Growth story celebration popup + Photo card
  const [activeEvent, setActiveEvent] = useState<DenLifeEvent | null>(null);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [growthPopup, setGrowthPopup] = useState<GrowthStageInfo | null>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [salonSubject, setSalonSubject] = useState<SalonSubject | null>(null);

  const currentOuting =
    activeScene === 'den' ? null : DEN_OUTING_SCENES.find((s) => s.id === activeScene) || null;

  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const speechTimerRef = useRef<number | null>(null);
  const speechIdxRef = useRef(0);
  const lastEventIdxRef = useRef(-1);

  const handleCanvasReady = useCallback((el: HTMLCanvasElement | null) => {
    canvasElRef.current = el;
  }, []);

  useEffect(() => {
    return () => {
      if (speechTimerRef.current !== null) {
        window.clearTimeout(speechTimerRef.current);
      }
    };
  }, []);

  // Automatically pop Growth Story Window when a Tiny Kit arrives or reaches a new life stage!
  useEffect(() => {
    if (growthPopup) return;
    const currentId = growth.current.id;
    if (!seenStages.includes(currentId)) {
      const id = window.setTimeout(() => {
        playBattleSfx('victory');
        setGrowthPopup(growth.current);
      }, 450);
      return () => window.clearTimeout(id);
    }
  }, [growth.current, seenStages, growthPopup]);

  // Periodic cute cravings (My Talking Tom / Purrfect Tale style)
  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveCraving((prev) => {
        if (prev) return prev;
        return CRAVINGS[Math.floor(Math.random() * CRAVINGS.length)];
      });
    }, 14_000);
    const firstId = window.setTimeout(() => {
      setActiveCraving(CRAVINGS[0]);
    }, 5500);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(firstId);
    };
  }, []);

  // Periodic conversational word-chat invitation from the cat to Jessica!
  useEffect(() => {
    const firstId = window.setTimeout(() => {
      setChatPromptReady(true);
    }, 9500);
    const intervalId = window.setInterval(() => {
      setChatPromptReady(true);
    }, 28_000);
    return () => {
      window.clearTimeout(firstId);
      window.clearInterval(intervalId);
    };
  }, []);

  // Periodic gentle Pet Life Events & Illnesses (sniffles, thorn in paw, tummy ache, muddy paws, gift, luna moth!)
  useEffect(() => {
    const spawnNextEvent = () => {
      setActiveEvent((curr) => {
        if (curr) return curr;
        let idx = Math.floor(Math.random() * DEN_LIFE_EVENTS.length);
        if (idx === lastEventIdxRef.current) {
          idx = (idx + 1) % DEN_LIFE_EVENTS.length;
        }
        lastEventIdxRef.current = idx;
        return DEN_LIFE_EVENTS[idx];
      });
    };

    const firstId = window.setTimeout(spawnNextEvent, 15_000);
    const intervalId = window.setInterval(spawnNextEvent, 28_000);
    return () => {
      window.clearTimeout(firstId);
      window.clearInterval(intervalId);
    };
  }, []);

  const showBubble = (catName: string, text: string) => {
    setSpeechBubble({ catName, text });
    if (speechTimerRef.current !== null) {
      window.clearTimeout(speechTimerRef.current);
    }
    speechTimerRef.current = window.setTimeout(() => {
      setSpeechBubble(null);
    }, 3200);
  };

  const checkCravingBonus = (kind: CravingKind): boolean => {
    if (activeCraving && activeCraving.kind === kind) {
      setActiveCraving(null);
      return true;
    }
    return false;
  };

  const promptNeedCoins = (label: string, cost: number) => {
    playBattleSfx('hurt');
    setOpenTray(null);
    setEventModalOpen(false);
    setNeedCoinsModal({ label, cost });
  };

  const handle3DPetTap = (cat: WarriorCat) => {
    // If main cat currently has a gentle illness, tapping them opens the Care / Medicine popup right away!
    if (cat.id === activeCat.id && activeEvent && activeEvent.isIllness) {
      playBattleSfx('jump');
      setEventModalOpen(true);
      return;
    }
    playBattleSfx('correct');
    onPetCat();
    const line = CAT_HOUSE_PURR_LINES[speechIdxRef.current % CAT_HOUSE_PURR_LINES.length];
    speechIdxRef.current += 1;
    showBubble(cat.name, line);
  };

  const handleFeed = (food: PetFoodItem) => {
    if (progress.starCoins < food.cost) {
      promptNeedCoins(food.name, food.cost);
      return;
    }
    playBattleSfx('victory');
    onFeedPet(food);
    const bonus = checkCravingBonus('eat');
    setActionTrigger({ id: Date.now(), type: 'eat', color: food.bowlColor });
    showBubble(
      activeCat.name,
      bonus
        ? `Yum! Just what I craved! Thanks, ${ownerName}!`
        : `Nom nom! ${food.name} helps me grow big and strong!`
    );
    setOpenTray(null);
  };

  const handlePlayToy = (toy: 'yarn' | 'wand' | 'bubbles' | 'mouse' | 'dance') => {
    if (progress.starCoins < DEN_CARE_COSTS.play) {
      promptNeedCoins('Toybox Playtime', DEN_CARE_COSTS.play);
      return;
    }
    setOpenTray(null);
    setArrangeMode(false);
    if (toy === 'wand') {
      playBattleSfx('jump');
      setFeatherWandMode(true);
      onPlayWithPet();
      checkCravingBonus('play');
      showBubble(activeCat.name, 'Ooh! Wave the Feather Wand so I can pounce it!');
      return;
    }
    setFeatherWandMode(false);
    playBattleSfx(toy === 'dance' ? 'victory' : 'correct');
    onPlayWithPet();
    const bonus = checkCravingBonus('play');
    if (toy === 'yarn') {
      setActionTrigger({ id: Date.now(), type: 'play' });
      showBubble(
        activeCat.name,
        bonus ? 'Best pounce ever! So happy!' : 'Wheee! Watch me bat that yarn ball!'
      );
    } else if (toy === 'bubbles') {
      setActionTrigger({ id: Date.now(), type: 'bubbles' });
      showBubble(
        activeCat.name,
        bonus ? 'Star Bubbles! My favorite!' : 'Pop! Tap the rainbow bubbles with me!'
      );
    } else if (toy === 'mouse') {
      setActionTrigger({ id: Date.now(), type: 'mouse' });
      showBubble(activeCat.name, 'A wind-up mouse! Let’s pounce and catch it!');
    } else {
      setActionTrigger({ id: Date.now(), type: 'dance' });
      showBubble(activeCat.name, 'Clan Dance Party! Everybody bounce to the beat!');
    }
  };

  const handleBrush = (subject: SalonSubject = 'cat') => {
    if (progress.starCoins < DEN_CARE_COSTS.groom) {
      promptNeedCoins(
        subject === 'jessica' ? `${ownerName}’s Hair Salon` : 'Interactive Fur & Hair Salon',
        DEN_CARE_COSTS.groom
      );
      return;
    }
    setOpenTray(null);
    setFeatherWandMode(false);
    playBattleSfx('correct');
    onBrushPet();
    const bonus = checkCravingBonus('brush');
    setActionTrigger({ id: Date.now(), type: 'brush' });
    setSalonSubject(subject);
    showBubble(
      activeCat.name,
      bonus
        ? 'Purrrr... time for a real haircut, shampoo & styling!'
        : `Yay! Cut, wash, blow-dry & style with ${ownerName}!`
    );
  };

  const handleNap = () => {
    if (progress.starCoins < DEN_CARE_COSTS.nap) {
      promptNeedCoins('Cozy Den Nap', DEN_CARE_COSTS.nap);
      return;
    }
    setOpenTray(null);
    setFeatherWandMode(false);
    playBattleSfx('correct');
    onNapPet();
    const bonus = checkCravingBonus('nap');
    setActionTrigger({ id: Date.now(), type: 'nap' });
    showBubble(
      activeCat.name,
      bonus
        ? 'Sweet StarClan dreams in my cozy nest!'
        : 'Yawn... curling up in my cozy mossy nest...'
    );
  };

  const handleCatchReward = (kind: 'bubble' | 'mouse' | 'firefly' | 'wand') => {
    if (kind === 'mouse') {
      playBattleSfx('victory');
      onPetCat();
      showBubble(activeCat.name, 'Got the wind-up mouse! Best pounce ever!');
    } else if (kind === 'firefly') {
      playBattleSfx('correct');
      onPetCat();
      showBubble(activeCat.name, 'Oooh! Caught a glowing StarClan firefly!');
    } else if (kind === 'bubble') {
      playBattleSfx('correct');
      onPetCat();
    } else if (kind === 'wand') {
      playBattleSfx('correct');
      onPetCat();
    }
  };

  const handleResolveActiveEvent = () => {
    if (!activeEvent) return;
    const cost = activeEvent.isIllness ? DEN_CARE_COSTS.healEvent : 0;
    if (progress.starCoins < cost) {
      promptNeedCoins(activeEvent.remedyHerb, cost);
      return;
    }
    playBattleSfx('victory');
    onResolveDenEvent(activeEvent, activeCat.name);
    setActionTrigger({ id: Date.now(), type: activeEvent.isIllness ? 'heal' : 'dance' });
    showBubble(activeCat.name, `${activeEvent.healedLine} (+${activeEvent.bondXp} Growth XP)`);
    setEventModalOpen(false);
    setActiveEvent(null);
  };

  const handleCelebrateGrowth = () => {
    if (!growthPopup) return;
    playBattleSfx('victory');
    onMarkGrowthStageSeen(growthPopup.id, growthPopup.rewardCoins, {
      id: `growth-${growthPopup.id}-${Date.now()}`,
      emoji: growthPopup.id === 'adult' ? '👑' : '🌟',
      title: growthPopup.storyTitle,
      detail: `${activeCat.name} reached ${growthPopup.title}!`,
    });
    setActionTrigger({ id: Date.now(), type: 'dance' });
    showBubble(activeCat.name, `Yay! I’m a ${growthPopup.title} now!`);
    setGrowthPopup(null);
  };

  const handleEnterOuting = (sceneId: Exclude<DenSceneId, 'den'>) => {
    const scene = DEN_OUTING_SCENES.find((s) => s.id === sceneId);
    if (!scene) return;
    playBattleSfx('correct');
    setOpenModal(null);
    setOpenTray(null);
    setArrangeMode(false);
    setFeatherWandMode(false);
    setEventModalOpen(false);
    setActiveScene(sceneId);
    setJessicaSpeech(personalizeOwnerText(scene.jessicaGreeting, ownerName));
    setActionTrigger({ id: Date.now(), type: 'dance' });
    showBubble(activeCat.name, `Yay! Going to ${scene.shortName} with ${ownerName}!`);
  };

  const handleReturnToDen = () => {
    playBattleSfx('correct');
    setActiveScene('den');
    setJessicaSpeech(null);
    showBubble(activeCat.name, `Home sweet Clan Den! That outing with ${ownerName} was awesome!`);
  };

  const handleTriggerOutingAction = (action: OutingSceneAction) => {
    if (!currentOuting) return;
    if (progress.starCoins < action.cost) {
      promptNeedCoins(action.label, action.cost);
      return;
    }
    playBattleSfx(action.healsIllness || action.healsMuddy ? 'victory' : 'correct');
    onOutingAction(currentOuting.name, action, activeCat.name);
    setActionTrigger({ id: Date.now(), type: action.effect, actionId: action.id });
    setJessicaSpeech(personalizeOwnerText(action.jessicaLine, ownerName));

    let extraSuffix = ` (+${action.bondXp} XP)`;
    if (action.healsIllness && activeEvent?.isIllness) {
      setActiveEvent(null);
      extraSuffix = ` · All Healed! (+${action.bondXp} XP)`;
    } else if (action.healsMuddy && activeEvent?.kind === 'muddy') {
      setActiveEvent(null);
      extraSuffix = ` · Sparkly Clean! (+${action.bondXp} XP)`;
    }
    showBubble(
      activeCat.name,
      `${personalizeOwnerText(action.catReply, ownerName)}${extraSuffix}`
    );
    if (
      currentOuting.id === 'spa' &&
      (action.id === 'spa_bubbles' || action.id === 'spa_towel')
    ) {
      setSalonSubject('cat');
    }
  };

  const handleChatAnswerCorrect = (opts: {
    wordId?: string;
    skillId?: string;
    wasFirstTry: boolean;
    bondXp: number;
    bonusCoins: number;
    summaryTitle: string;
  }) => {
    onChatQuizComplete(opts);
    setChatPromptReady(false);
    setActionTrigger({ id: Date.now(), type: 'dance' });
    if (currentOuting) {
      setJessicaSpeech(`Great teamwork! You helped ${activeCat.name} learn a new word!`);
    }
    showBubble(
      activeCat.name,
      `Purrrr! Thanks for teaching me, ${ownerName}! (+${opts.bondXp} XP · +${opts.bonusCoins} Coins)`
    );
  };

  const handleSnapPhoto = () => {
    const canvas = canvasElRef.current;
    if (!canvas) return;
    try {
      playBattleSfx('correct');
      const url = canvas.toDataURL('image/png');
      setPhotoDataUrl(url);
    } catch {
      // Ignore if canvas cannot be exported
    }
  };

  const handleDownloadPhoto = () => {
    if (!photoDataUrl) return;
    const link = document.createElement('a');
    link.href = photoDataUrl;
    link.download = `${activeCat.name.toLowerCase()}-${activeScene}.png`;
    link.click();
  };

  const visibleDecor =
    slotFilter === 'all'
      ? CAT_HOUSE_ITEMS
      : CAT_HOUSE_ITEMS.filter((item) => item.slot === slotFilter);

  const portraitUrl = isBabyKitten ? BABY_KITTEN_IMG : PIXAR_CAT_HERO_IMG;

  return (
    <div className="relative flex h-[calc(100dvh-96px)] min-h-[540px] w-full flex-col overflow-hidden rounded-3xl border border-[#d8c8b4]/70 bg-[#231914] shadow-[0_14px_40px_rgba(32,19,12,0.22)]">
      {/* 100% FULL-BLEED PIXAR CLAN DEN & TOWN OUTING STAGE (HUD FLOATS DIRECTLY OVER THE SCENE!) */}
      <div className="relative flex-1 overflow-hidden">
        <CatHouse3DCanvas
          themeImage={currentOuting ? currentOuting.image : activeTheme.image}
          themeId={catHouse.activeThemeId}
          activeScene={activeScene}
          sceneCatSpot={currentOuting?.catSpot}
          isBabyKitten={isBabyKitten}
          placedDecor={catHouse.placedDecor}
          decorPositions={catHouse.decorPositions}
          arrangeMode={activeScene === 'den' && arrangeMode}
          featherWandMode={activeScene === 'den' && featherWandMode}
          catGrowthScale={growth.current.catScale}
          activeEventKind={activeEvent?.kind || null}
          activeCat={activeCat}
          ownerProfile={ownerProfile}
          equipped={progress.equippedAccessories}
          activeKit={activeKit}
          guestCats={guestCats}
          actionTrigger={actionTrigger}
          onPetCat={handle3DPetTap}
          onTapOwner={() => {
            playBattleSfx('correct');
            setJessicaSpeech(
              `Come here, ${activeCat.name}! Let’s cuddle and play together!`
            );
            showBubble(activeCat.name, `Purrrr! I love playing with ${ownerName}!`);
          }}
          onMoveDecor={(slot, pos) => {
            playBattleSfx('jump');
            onMoveDecor(slot, pos);
          }}
          onInteractDecor={(slot, itemId) => {
            playBattleSfx('correct');
            onPetCat();
            if (slot === 'tower') {
              showBubble(activeCat.name, 'Look at me up on my lookout perch!');
            } else if (slot === 'bed') {
              showBubble(activeCat.name, 'Curling up in my cozy nest...');
            } else if (slot === 'plant') {
              showBubble(
                activeCat.name,
                itemId === 'moonpool_fountain'
                  ? 'Splish splash! StarClan water sparkles!'
                  : 'Mmmm! Fresh catmint makes me so bouncy!'
              );
            } else if (slot === 'rug') {
              showBubble(activeCat.name, 'Knead, knead... this woven rug is so soft!');
            } else if (slot === 'lights') {
              showBubble(activeCat.name, 'Ooh! Jumping to catch the glowing lights!');
            } else if (slot === 'toy') {
              showBubble(
                activeCat.name,
                itemId === 'butterfly_music_box'
                  ? 'Listen to the butterfly music box chime!'
                  : 'Yum! Fresh milk and bouncy yarn!'
              );
            }
          }}
          onCatchReward={handleCatchReward}
          onTapActiveEvent={() => {
            if (activeEvent) {
              playBattleSfx('jump');
              setEventModalOpen(true);
            }
          }}
          onCanvasReady={handleCanvasReady}
        />

        {/* Subtle Top & Bottom Cinematic Scrims so floating frosted-cream controls pop clearly */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#1a110c]/40 via-[#1a110c]/12 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#19100b]/68 via-[#19100b]/24 to-transparent"
        />

        {/* FLOATING TOP DEN HEADER: Live Owner Avatar (click to style!) + Growth Progress + Story + Counters */}
        <div className="pointer-events-none absolute top-3 right-3 left-3 z-10 flex flex-wrap items-center justify-between gap-2 sm:top-4 sm:right-5 sm:left-5">
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/75 bg-[#fff9f2]/95 py-1.5 pr-3.5 pl-2 shadow-[0_8px_24px_rgba(26,15,9,0.22)]">
            <button
              type="button"
              onClick={onOpenWardrobe}
              title={`Customize ${ownerName}'s Look & Name`}
              aria-label={`Customize ${ownerName}'s Look`}
              className="group relative h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-[#f472b6] bg-[#fffdf9] shadow-xs transition-transform hover:scale-105 active:scale-95"
            >
              <OwnerAvatar profile={ownerProfile} variant="portrait" className="h-full w-full" />
            </button>

            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold text-[#6d4c9c]">
                <span>{growth.current.title}</span>
                <span aria-hidden="true">·</span>
                <span className="font-num text-[#257d5c]">
                  {growth.next
                    ? `${petCare.bondXp}/${growth.next.minXp} XP to ${growth.next.title}`
                    : 'Full-Grown Adult Forever'}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-2.5">
                <h1 className="font-display text-sm font-bold leading-tight text-[#292130] sm:text-base">
                  {currentOuting
                    ? `${currentOuting.emoji} ${personalizeOwnerText(currentOuting.name, ownerName)}`
                    : `${ownerName} & ${activeCat.name}`}
                </h1>
                <span className="inline-flex h-2 w-16 overflow-hidden rounded-full bg-[#e6d9c9] sm:w-20">
                  <span
                    className="h-full rounded-full bg-[#2c8a67] transition-all duration-300"
                    style={{ width: `${growth.pct}%` }}
                  />
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setOpenTray(null);
                setOpenModal('diary');
              }}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#e3d5c5] bg-white/95 px-2.5 py-1 text-xs font-bold text-[#6d4c9c] transition-colors hover:border-[#6d4c9c]/50 hover:bg-white"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Story
            </button>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/75 bg-[#fff9f2]/95 px-3.5 py-1.5 text-xs font-bold shadow-[0_8px_24px_rgba(26,15,9,0.22)] sm:gap-2 sm:text-sm">
            <span className="inline-flex items-center gap-1 text-[#d94b75]">
              <Heart className="h-4 w-4 fill-current" />
              <span className="font-num">{catHouse.petHearts}</span>
            </span>
            <span aria-hidden="true" className="text-[#d6cbbd]">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-[#292130]">
              <Sparkles className="h-4 w-4 text-[#c98617]" />
              <span className="font-num">{progress.starCoins}</span>
            </span>
            {onEarnCoinsStudy && (
              <button
                type="button"
                onClick={onEarnCoinsStudy}
                title="Study i-Ready to earn Star Coins!"
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#1e7844] px-2.5 py-1 text-xs font-bold text-white shadow-xs transition-transform hover:bg-[#166534] active:scale-95"
              >
                + Earn Coins
              </button>
            )}
            {onOpenReadingSetup && (
              <button
                type="button"
                onClick={onOpenReadingSetup}
                title={`Switch i-Ready Mode (${getPracticeModeLabel(readingProfile.practiceMode)})`}
                className="hidden items-center gap-1 whitespace-nowrap rounded-full border border-[#1e7844]/35 bg-[#eefaf3] px-2.5 py-1 text-xs font-bold text-[#14532d] transition-colors hover:bg-[#dcfce7] md:inline-flex"
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span className="font-num">{readingProfile.ireadyScore}</span>
              </button>
            )}
            {onStartLevelUpChallenge && challengeReady && (
              <button
                type="button"
                onClick={onStartLevelUpChallenge}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#c98617] px-2.5 py-1 text-xs font-bold text-white shadow-xs transition-transform hover:bg-[#a96e0e] active:scale-95"
              >
                <Trophy className="h-3.5 w-3.5 text-[#fde68a]" />
                Level Up!
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playBattleSfx('correct');
                setOpenTray(null);
                setChatModalOpen(true);
              }}
              className="ml-0.5 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#6d4c9c] px-3 py-1 text-xs font-bold text-white shadow-xs transition-transform hover:bg-[#5a3d85] active:scale-95"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[#fde68a]" />
              Chat
            </button>
            <button
              type="button"
              onClick={() => handleBrush('jessica')}
              title={`Open Real Hair Salon (${DEN_CARE_COSTS.groom} Coins)`}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#d94b75] px-3 py-1 text-xs font-bold text-white shadow-xs transition-transform hover:bg-[#be3b62] active:scale-95"
            >
              <Scissors className="h-3.5 w-3.5 text-[#fde68a]" />
              <span className="hidden sm:inline">Salon</span>
            </button>
            <button
              type="button"
              onClick={handleSnapPhoto}
              aria-label="Take Den photo"
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#e3d5c5] bg-white/95 px-2.5 py-1 text-xs font-bold text-[#292130] transition-colors hover:border-[#d94b75]/50 hover:bg-white"
            >
              <Camera className="h-3.5 w-3.5 text-[#6d4c9c]" />
              <span className="hidden sm:inline">Photo</span>
            </button>
            <button
              type="button"
              onClick={onOpenStudio}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#292130] px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-[#3f334a]"
            >
              <Shirt className="h-3.5 w-3.5 text-[#f9a8d4]" />
              <span className="hidden sm:inline">Cat Look</span>
            </button>
          </div>
        </div>

        {/* FLOATING TOP-CENTER BANNER: Arrange Mode / Feather Wand / Active Care Event / Speech / Chat Invite / Craving */}
        {activeScene === 'den' && arrangeMode ? (
          <div className="absolute top-20 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2.5 rounded-full border-2 border-[#facc15] bg-[#292130]/95 px-4 py-2 text-xs font-bold text-white shadow-xl sm:text-sm">
            <Move className="h-4 w-4 text-[#fde047]" />
            <span>Drag any 3D furniture across the floor!</span>
            <button
              type="button"
              onClick={() => {
                playBattleSfx('correct');
                onResetLayout();
              }}
              className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-bold text-white hover:bg-white/25"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => setArrangeMode(false)}
              className="rounded-full bg-[#d94b75] px-3 py-1 text-xs font-bold text-white hover:bg-[#be3b62]"
            >
              Done
            </button>
          </div>
        ) : activeScene === 'den' && featherWandMode ? (
          <div className="absolute top-20 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2.5 rounded-full border-2 border-[#f472b6] bg-[#292130]/95 px-4 py-2 text-xs font-bold text-white shadow-xl sm:text-sm">
            <Feather className="h-4 w-4 text-[#f9a8d4]" />
            <span>Move your finger to tease {activeCat.name} with the 3D Feather Wand!</span>
            <button
              type="button"
              onClick={() => setFeatherWandMode(false)}
              className="rounded-full bg-[#d94b75] px-3 py-1 text-xs font-bold text-white hover:bg-[#be3b62]"
            >
              Done
            </button>
          </div>
        ) : activeEvent ? (
          <button
            type="button"
            onClick={() => {
              playBattleSfx('jump');
              setEventModalOpen(true);
            }}
            className={`absolute top-20 left-1/2 z-20 flex max-w-md -translate-x-1/2 items-center gap-2.5 rounded-full border-2 px-4 py-2 text-left text-xs font-bold shadow-[0_10px_28px_rgba(24,14,8,0.28)] transition-transform hover:scale-105 active:scale-95 sm:text-sm ${
              activeEvent.isIllness
                ? 'border-[#f43f5e] bg-[#fff5f7]/96 text-[#292130]'
                : 'border-[#facc15] bg-[#fffbeb]/96 text-[#292130]'
            }`}
          >
            <span className="text-xl">{activeEvent.emoji}</span>
            <span className="min-w-0 flex-1">{activeEvent.shortBanner}</span>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold text-white ${
                activeEvent.isIllness ? 'bg-[#d94b75]' : 'bg-[#2c8a67]'
              }`}
            >
              {activeEvent.isIllness ? 'Heal' : 'Open'}
            </span>
          </button>
        ) : speechBubble ? (
          <div className="pointer-events-none absolute top-20 left-1/2 z-20 max-w-sm -translate-x-1/2 rounded-2xl border border-white/85 bg-[#fff9f2]/96 px-5 py-2.5 text-center shadow-[0_10px_26px_rgba(24,14,8,0.24)]">
            <div className="text-xs font-bold text-[#d94b75]">{speechBubble.catName}</div>
            <div className="text-sm font-semibold text-[#292130]">{speechBubble.text}</div>
          </div>
        ) : chatPromptReady ? (
          <button
            type="button"
            onClick={() => {
              playBattleSfx('correct');
              setChatModalOpen(true);
            }}
            className="absolute top-20 left-1/2 z-20 flex max-w-md -translate-x-1/2 items-center gap-2.5 rounded-full border border-white/85 bg-[#fff9f2]/96 py-1.5 pr-2 pl-4 text-left text-xs font-bold text-[#292130] shadow-[0_10px_28px_rgba(24,14,8,0.26)] transition-transform hover:scale-105 active:scale-95 sm:text-sm"
          >
            <MessageCircle className="h-4 w-4 shrink-0 text-[#6d4c9c]" />
            <span>
              {activeCat.name} has {isReadingChatMode ? 'an i-Ready reading riddle' : 'a word question'} for {ownerName}!
            </span>
            <span className="shrink-0 rounded-full bg-[#6d4c9c] px-3 py-1 text-xs font-bold text-white">
              Chat +10 XP
            </span>
          </button>
        ) : (
          activeScene === 'den' &&
          activeCraving && (
            <button
              type="button"
              onClick={() => {
                if (activeCraving.kind === 'eat') setOpenTray('feed');
                else if (activeCraving.kind === 'play') setOpenTray('toys');
                else if (activeCraving.kind === 'brush') handleBrush('cat');
                else handleNap();
              }}
              className="absolute top-20 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/85 bg-[#fff9f2]/96 px-4 py-1.5 text-xs font-bold text-[#292130] shadow-[0_10px_24px_rgba(24,14,8,0.24)] transition-transform hover:scale-105 active:scale-95 sm:text-sm"
            >
              <span className="text-lg">{activeCraving.emoji}</span>
              <span>{activeCraving.label}</span>
            </button>
          )
        )}

        {/* FLOATING OWNER COMPANION SPEECH CARD DURING TOWN OUTINGS */}
        {currentOuting && (
          <div className="pointer-events-auto absolute bottom-20 left-3 z-10 flex max-w-sm items-center gap-3 rounded-2xl border border-white/85 bg-[#fff9f2]/96 px-3 py-2 shadow-[0_10px_28px_rgba(24,14,8,0.28)] sm:bottom-22 sm:left-5">
            <button
              type="button"
              onClick={onOpenWardrobe}
              aria-label={`Customize ${ownerName}'s Look`}
              className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-[#f472b6] bg-[#fffdf9] shadow-xs transition-transform hover:scale-105"
            >
              <OwnerAvatar profile={ownerProfile} variant="portrait" className="h-full w-full" />
            </button>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#d94b75]">
                {ownerName} · {currentOuting.shortName}
              </div>
              <p className="text-xs font-semibold leading-snug text-[#292130]">
                “{jessicaSpeech || personalizeOwnerText(currentOuting.jessicaGreeting, ownerName)}”
              </p>
            </div>
          </div>
        )}

        {/* FLOATING FEEDING BASKET POPOVER */}
        {openTray === 'feed' && (
          <div className="absolute right-3 bottom-20 left-3 z-20 mx-auto max-w-2xl rounded-2xl border border-white/85 bg-[#fff9f2]/98 p-3.5 shadow-2xl sm:bottom-22">
            <div className="mb-2 flex items-center justify-between">
              <div className="font-display text-sm font-bold text-[#292130]">
                Fresh-Kill Prey &amp; Growth Treats
              </div>
              <button
                type="button"
                onClick={() => setOpenTray(null)}
                aria-label="Close food tray"
                className="rounded-lg p-1 text-[#5d5368] hover:bg-[#f3ece2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {PET_FOODS.map((food) => {
                const canAfford = progress.starCoins >= food.cost;
                return (
                  <button
                    key={food.id}
                    type="button"
                    onClick={() => handleFeed(food)}
                    className={`flex flex-col items-center rounded-xl border bg-white p-2.5 text-center transition-all hover:border-[#d94b75] hover:bg-[#fff8fa] ${
                      canAfford ? 'border-[#e6dccf]' : 'border-[#f3d4de] opacity-80'
                    }`}
                  >
                    <span className="text-2xl">{food.emoji}</span>
                    <div className="mt-0.5 text-xs font-bold text-[#292130]">{food.name}</div>
                    <div className="mt-0.5 text-[11px] font-semibold text-[#2c8a67]">
                      +{food.bondXp} Growth XP
                    </div>
                    <div className="mt-0.5 text-[11px] font-bold text-[#d94b75]">
                      {canAfford ? `${food.cost} Coins` : `Need ${food.cost} Coins`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* FLOATING INTERACTIVE TOYBOX POPOVER */}
        {openTray === 'toys' && (
          <div className="absolute right-3 bottom-20 left-3 z-20 mx-auto max-w-2xl rounded-2xl border border-white/85 bg-[#fff9f2]/98 p-3.5 shadow-2xl sm:bottom-22">
            <div className="mb-2 flex items-center justify-between">
              <div className="font-display text-sm font-bold text-[#292130]">
                Playtime Toybox — {DEN_CARE_COSTS.play} Star Coins per Play!
              </div>
              <button
                type="button"
                onClick={() => setOpenTray(null)}
                aria-label="Close toybox"
                className="rounded-lg p-1 text-[#5d5368] hover:bg-[#f3ece2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {[
                { id: 'wand' as const, emoji: '🪶', label: 'Feather Wand', sub: `${DEN_CARE_COSTS.play} Coins` },
                { id: 'bubbles' as const, emoji: '🫧', label: 'Star Bubbles', sub: `${DEN_CARE_COSTS.play} Coins` },
                { id: 'mouse' as const, emoji: '🐭', label: 'Toy Mouse', sub: `${DEN_CARE_COSTS.play} Coins` },
                { id: 'yarn' as const, emoji: '🧶', label: 'Yarn Ball', sub: `${DEN_CARE_COSTS.play} Coins` },
                { id: 'dance' as const, emoji: '🎵', label: 'Dance Party', sub: `${DEN_CARE_COSTS.play} Coins` },
              ].map((toy) => (
                <button
                  key={toy.id}
                  type="button"
                  onClick={() => handlePlayToy(toy.id)}
                  className={`flex flex-col items-center rounded-xl border bg-white p-2.5 text-center transition-all hover:border-[#d94b75] hover:bg-[#fff8fa] active:scale-95 ${
                    progress.starCoins >= DEN_CARE_COSTS.play
                      ? 'border-[#e6dccf]'
                      : 'border-[#f3d4de] opacity-80'
                  }`}
                >
                  <span className="text-2xl">{toy.emoji}</span>
                  <div className="mt-1 text-xs font-bold text-[#292130]">{toy.label}</div>
                  <div className="text-[11px] font-bold text-[#d94b75]">{toy.sub}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* SUBTLE FLOATING INTERACTION TIP ABOVE THE BOTTOM DOCK (Den only) */}
        {activeScene === 'den' && !openTray && !arrangeMode && !featherWandMode && (
          <div className="pointer-events-none absolute bottom-19 left-4 z-10 hidden rounded-full border border-white/15 bg-[#231711]/82 px-3.5 py-1 text-[11px] font-medium text-[#fff6ea] sm:left-5 sm:block">
            Tap anywhere to walk &amp; play · Tap {ownerName} or {activeCat.name} to cuddle · Groom or Salon for real hair styling!
          </div>
        )}

        {/* FLOATING BOTTOM CARE & ACTION DOCK OVER THE 3D WORLD */}
        {currentOuting ? (
          <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-10 flex flex-wrap items-center justify-between gap-2 sm:right-5 sm:bottom-4 sm:left-5">
            <button
              type="button"
              onClick={handleReturnToDen}
              className="pointer-events-auto inline-flex items-center gap-1.5 whitespace-nowrap rounded-2xl border border-white/80 bg-[#fff9f2]/95 px-3.5 py-2.5 text-xs font-bold text-[#292130] shadow-[0_6px_18px_rgba(22,12,8,0.28)] transition-colors hover:bg-white sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4 text-[#d94b75]" />
              Back to Den
            </button>

            <div className="pointer-events-auto flex flex-1 flex-wrap items-center justify-center gap-2">
              {currentOuting.actions.map((action) => {
                const canAfford = progress.starCoins >= action.cost;
                return (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => handleTriggerOutingAction(action)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-2xl border px-3.5 py-2.5 text-xs font-bold text-[#292130] shadow-[0_6px_18px_rgba(22,12,8,0.28)] transition-all hover:bg-white active:scale-95 sm:text-sm ${
                      canAfford
                        ? 'border-white/80 bg-[#fff9f2]/95'
                        : 'border-[#f3c5d4] bg-[#fff5f7]/92 opacity-90'
                    }`}
                  >
                    <span className="text-base">{action.emoji}</span>
                    <span>{action.label}</span>
                    <span className="font-num rounded-full bg-[#fef3c7] px-2 py-0.5 text-[11px] font-bold text-[#b4690e]">
                      {action.cost}c
                    </span>
                  </button>
                );
              })}
              {currentOuting.id === 'spa' && (
                <button
                  type="button"
                  onClick={() => handleBrush('jessica')}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-2xl bg-[#d94b75] px-3.5 py-2.5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(22,12,8,0.28)] transition-transform hover:bg-[#be3b62] active:scale-95 sm:text-sm"
                >
                  <Scissors className="h-4 w-4 text-[#fde68a]" />
                  <span>{ownerName}’s Hair Salon</span>
                  <span className="font-num rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold text-white">
                    {DEN_CARE_COSTS.groom}c
                  </span>
                </button>
              )}
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playBattleSfx('correct');
                  setChatModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-2xl bg-[#6d4c9c] px-3.5 py-2.5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(22,12,8,0.28)] transition-transform hover:bg-[#5a3d85] active:scale-95 sm:text-sm"
              >
                <MessageCircle className="h-4 w-4 text-[#fde68a]" />
                Chat (+10 XP)
              </button>
              <button
                type="button"
                onClick={() => setOpenModal('outings')}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-2xl bg-[#257551] px-3.5 py-2.5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(22,12,8,0.28)] transition-transform hover:bg-[#1e6042] active:scale-95 sm:text-sm"
              >
                <MapPin className="h-4 w-4" />
                Switch Place
              </button>
            </div>
          </div>
        ) : (
          <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-10 flex flex-wrap items-center justify-between gap-2 sm:right-5 sm:bottom-4 sm:left-5">
            {/* 4 Core Pet Care Cards with Live Meters & Coin Prices */}
            <div className="pointer-events-auto grid flex-1 grid-cols-4 gap-2 sm:max-w-md">
              {[
                {
                  key: 'eat',
                  label: 'Feed',
                  costTag: '4c+',
                  pct: petCare.hunger,
                  bar: 'bg-[#e68a19]',
                  active: openTray === 'feed' || activeCraving?.kind === 'eat',
                  Icon: Utensils,
                  onClick: () => {
                    setFeatherWandMode(false);
                    setOpenTray((v) => (v === 'feed' ? null : 'feed'));
                  },
                },
                {
                  key: 'play',
                  label: 'Toys',
                  costTag: `${DEN_CARE_COSTS.play}c`,
                  pct: petCare.happiness,
                  bar: 'bg-[#d94b75]',
                  active: openTray === 'toys' || featherWandMode || activeCraving?.kind === 'play',
                  Icon: Sparkles,
                  onClick: () => {
                    setArrangeMode(false);
                    setOpenTray((v) => (v === 'toys' ? null : 'toys'));
                  },
                },
                {
                  key: 'brush',
                  label: 'Groom',
                  costTag: `${DEN_CARE_COSTS.groom}c`,
                  pct: petCare.cleanliness,
                  bar: 'bg-[#2fa4df]',
                  active: activeCraving?.kind === 'brush',
                  Icon: Scissors,
                  onClick: () => handleBrush('cat'),
                },
                {
                  key: 'nap',
                  label: 'Nap',
                  costTag: `${DEN_CARE_COSTS.nap}c`,
                  pct: petCare.energy,
                  bar: 'bg-[#2c8a67]',
                  active: activeCraving?.kind === 'nap',
                  Icon: Moon,
                  onClick: handleNap,
                },
              ].map(({ key, label, costTag, pct, bar, active, Icon, onClick }) => (
                <button
                  key={key}
                  type="button"
                  onClick={onClick}
                  className={`flex flex-col items-center rounded-2xl border px-2 py-2 shadow-[0_6px_18px_rgba(22,12,8,0.26)] transition-all active:scale-95 ${
                    active
                      ? 'border-[#f472b6] bg-[#fff5f7]'
                      : 'border-white/80 bg-[#fff8ef]/95 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center gap-1 text-xs font-bold text-[#292130]">
                    <Icon className="h-3.5 w-3.5 text-[#d94b75]" />
                    <span>{label}</span>
                    <span className="font-num text-[10px] font-bold text-[#b4690e]">{costTag}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e3d6c6]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>

            {/* Action Triggers: Go Out / Move / Den Decor / Hollows / Clan */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  setOpenTray(null);
                  setArrangeMode(false);
                  setFeatherWandMode(false);
                  setOpenModal('outings');
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-2xl border border-white/25 bg-[#236b49] px-3.5 py-2.5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(20,12,8,0.28)] transition-transform hover:bg-[#1c593c] active:scale-95 sm:text-sm"
              >
                <MapPin className="h-4 w-4 text-[#fde68a]" />
                Go Out
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenTray(null);
                  setFeatherWandMode(false);
                  setArrangeMode((v) => !v);
                }}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-2xl px-3.5 py-2.5 text-xs font-bold shadow-[0_6px_18px_rgba(20,12,8,0.26)] transition-colors sm:text-sm ${
                  arrangeMode
                    ? 'border border-[#facc15]/60 bg-[#292130] text-[#fde047]'
                    : 'border border-white/80 bg-[#fff8ef]/95 text-[#292130] hover:bg-white'
                }`}
              >
                <Move className="h-4 w-4" />
                {arrangeMode ? 'Moving' : 'Move'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenTray(null);
                  setArrangeMode(false);
                  setFeatherWandMode(false);
                  setOpenModal('furniture');
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-2xl border border-white/25 bg-[#cf4670] px-3.5 py-2.5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(20,12,8,0.28)] transition-transform hover:bg-[#b83a60] active:scale-95 sm:text-sm"
              >
                <Home className="h-4 w-4" />
                Den Decor
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenTray(null);
                  setArrangeMode(false);
                  setFeatherWandMode(false);
                  setOpenModal('themes');
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-2xl border border-white/80 bg-[#fff8ef]/95 px-3.5 py-2.5 text-xs font-bold text-[#292130] shadow-[0_6px_18px_rgba(20,12,8,0.26)] transition-colors hover:bg-white sm:text-sm"
              >
                <Palette className="h-4 w-4 text-[#6d4c9c]" />
                Hollows
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenTray(null);
                  setArrangeMode(false);
                  setFeatherWandMode(false);
                  setOpenModal('friends');
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-2xl border border-white/80 bg-[#fff8ef]/95 px-3.5 py-2.5 text-xs font-bold text-[#292130] shadow-[0_6px_18px_rgba(20,12,8,0.26)] transition-colors hover:bg-white sm:text-sm"
              >
                <Users className="h-4 w-4 text-[#2c8a67]" />
                Clan ({guestCats.length}/2)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* GROWTH MILESTONE STORY POP-UP WINDOW (TINY KIT -> APPRENTICE -> YOUNG WARRIOR -> ADULT!) */}
      {growthPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1524]/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#faf6f0] text-[#292130] shadow-2xl">
            <div className="relative bg-gradient-to-br from-[#6d4c9c] via-[#9c5b8c] to-[#d94b75] px-6 py-6 text-center text-white">
              <div className="mx-auto flex items-center justify-center -space-x-3">
                <div className="h-20 w-20 overflow-hidden rounded-full border-4 border-white/90 bg-[#fffdf9] shadow-lg">
                  <OwnerAvatar profile={ownerProfile} variant="portrait" className="h-full w-full" />
                </div>
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white/90 bg-white shadow-lg">
                  {growthPopup.id === 'kit' ? (
                    <img
                      src={BABY_KITTEN_IMG}
                      alt={`Baby ${activeCat.name}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                    />
                  ) : portraitUrl ? (
                    <img
                      src={portraitUrl}
                      alt={activeCat.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <CatAvatar cat={activeCat} className="h-full w-full" />
                  )}
                </div>
              </div>
              <div className="mt-3 text-xs font-bold tracking-wide text-[#fde68a]">
                {ownerName} &amp; {activeCat.name} · Growth Chapter{' '}
                {GROWTH_STAGES.findIndex((s) => s.id === growthPopup.id) + 1} of 4
              </div>
              <h2 className="font-display mt-1 text-2xl font-bold leading-tight">
                {personalizeOwnerText(growthPopup.storyTitle, ownerName)}
              </h2>
            </div>

            <div className="p-6 text-center">
              <p className="text-sm leading-relaxed text-[#4a3f55]">
                {personalizeOwnerText(growthPopup.storyText, ownerName)}
              </p>

              {/* 4-Stage Kitten-to-Adult Visual Timeline */}
              <div className="mt-5 grid grid-cols-4 gap-1.5 rounded-2xl border border-[#e6dccf] bg-white p-2.5 text-center">
                {GROWTH_STAGES.map((st, idx) => {
                  const reached = idx <= growth.stageIndex;
                  const isCurrent = st.id === growthPopup.id;
                  return (
                    <div
                      key={st.id}
                      className={`rounded-xl px-1 py-1.5 text-[11px] font-bold ${
                        isCurrent
                          ? 'bg-[#d94b75] text-white'
                          : reached
                            ? 'bg-[#e6f5ee] text-[#217354]'
                            : 'bg-[#f4ede3] text-[#8d8199]'
                      }`}
                    >
                      {st.title.split(' ').slice(-1)[0]}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleCelebrateGrowth}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2c8a67] px-5 py-3 text-sm font-bold text-white shadow-sm transition-transform hover:bg-[#227154] active:scale-95"
              >
                <Sparkles className="h-4 w-4 text-[#fde047]" />
                {growthPopup.id === 'kit'
                  ? `Welcome Little ${activeCat.name}! (+${growthPopup.rewardCoins} Coins)`
                  : `Celebrate ${growthPopup.title}! (+${growthPopup.rewardCoins} Coins)`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PET CARE EVENT / MEDICINE HERB TREATMENT POP-UP WINDOW */}
      {eventModalOpen && activeEvent && (
        <div
          onClick={() => setEventModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1524]/60 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#faf6f0] text-[#292130] shadow-2xl"
          >
            <div
              className={`relative px-6 py-5 text-white ${
                activeEvent.isIllness
                  ? 'bg-gradient-to-r from-[#be3b62] to-[#d94b75]'
                  : 'bg-gradient-to-r from-[#2c8a67] to-[#3b82f6]'
              }`}
            >
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                aria-label="Close event dialog"
                className="absolute top-3.5 right-3.5 rounded-full bg-black/20 p-1.5 text-white hover:bg-black/35"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 text-3xl">
                  {activeEvent.emoji}
                </span>
                <div>
                  <div className="flex items-center gap-1 text-xs font-bold text-white/90">
                    {activeEvent.isIllness ? (
                      <>
                        <Stethoscope className="h-3.5 w-3.5" />
                        <span>Medicine Cat Care</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Special Den Event</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display text-xl font-bold leading-tight">
                    {activeEvent.title}
                  </h2>
                </div>
              </div>
            </div>

            <div className="p-6">
              <p className="text-sm leading-relaxed text-[#4a3f55]">{activeEvent.story}</p>

              <div className="mt-4 flex items-center justify-between rounded-2xl border border-[#e6dccf] bg-white px-4 py-3 text-xs">
                <div>
                  <div className="font-semibold text-[#6d4c9c]">Care Action</div>
                  <div className="font-bold text-[#292130]">{activeEvent.remedyHerb}</div>
                </div>
                <div className="text-right font-bold text-[#2c8a67]">
                  <div>+{activeEvent.bondXp} Growth XP</div>
                  {activeEvent.isIllness && (
                    <div className="text-[#b4690e]">Cost: {DEN_CARE_COSTS.healEvent} Star Coins</div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleResolveActiveEvent}
                className={`mt-5 w-full rounded-2xl px-5 py-3 text-sm font-bold text-white shadow-sm transition-transform active:scale-95 ${
                  activeEvent.isIllness
                    ? 'bg-[#2c8a67] hover:bg-[#227154]'
                    : 'bg-[#d94b75] hover:bg-[#be3b62]'
                }`}
              >
                {activeEvent.isIllness
                  ? `${activeEvent.remedyLabel} (${DEN_CARE_COSTS.healEvent} Coins)`
                  : activeEvent.remedyLabel}
              </button>

              {activeEvent.isIllness && (
                <button
                  type="button"
                  onClick={() =>
                    handleEnterOuting(activeEvent.kind === 'muddy' ? 'spa' : 'hospital')
                  }
                  className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl border border-[#e6dccf] bg-white px-4 py-2.5 text-xs font-bold text-[#6d4c9c] transition-colors hover:border-[#6d4c9c]/50 hover:bg-[#faf6f0]"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  {activeEvent.kind === 'muddy'
                    ? `🛁 Take to Bubble Spa with ${ownerName}`
                    : `🏥 Visit Whisker Pet Hospital with ${ownerName}`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* POLAROID DEN PHOTO KEEPSAKE POP-UP */}
      {photoDataUrl && (
        <div
          onClick={() => setPhotoDataUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1524]/70 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-[#e6dccf] bg-white p-4 shadow-2xl"
          >
            <div className="overflow-hidden rounded-2xl border border-[#e6dccf] bg-[#292130]">
              <img
                src={photoDataUrl}
                alt={`${activeCat.name}'s Clan Den snapshot`}
                className="h-auto w-full object-contain"
              />
            </div>
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 px-1">
              <div>
                <div className="font-display text-lg font-bold text-[#292130]">
                  {activeCat.name} · {growth.current.title}
                </div>
                <div className="text-xs font-medium text-[#6d4c9c]">
                  {currentOuting ? `${currentOuting.name} with ${ownerName}` : activeTheme.name}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPhoto}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2c8a67] px-4 py-2 text-xs font-bold text-white hover:bg-[#227154]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Save Photo
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoDataUrl(null)}
                  className="rounded-xl bg-[#292130] px-4 py-2 text-xs font-bold text-white hover:bg-[#3f334a]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* POP-UP MODAL WINDOW FOR DEN DECOR, HOLLOWS, CLANMATES & GROWTH DIARY */}
      {openModal && (
        <div
          onClick={() => setOpenModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#292130]/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[84dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#e6dccf] bg-white shadow-2xl"
          >
            {/* Modal Header with Tab Switcher & Close */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0e7db] bg-[#faf6f0] px-5 py-3.5">
              <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#efe7dc] p-1">
                {[
                  { id: 'outings' as const, label: 'Go Out', Icon: MapPin },
                  { id: 'furniture' as const, label: 'Den Decor', Icon: Home },
                  { id: 'themes' as const, label: 'Den Hollows', Icon: Palette },
                  { id: 'friends' as const, label: `Clanmates (${guestCats.length}/2)`, Icon: Users },
                  { id: 'diary' as const, label: 'Growth Story', Icon: BookOpen },
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setOpenModal(id)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                      openModal === id
                        ? 'bg-white text-[#292130] shadow-xs'
                        : 'text-[#5d5368] hover:text-[#292130]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 text-sm font-bold text-[#292130]">
                  <Sparkles className="h-4 w-4 text-[#c98617]" />
                  <span className="font-num">{progress.starCoins}</span> Coins
                </span>
                <button
                  type="button"
                  onClick={() => setOpenModal(null)}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#292130] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#3f334a]"
                >
                  <X className="h-3.5 w-3.5" />
                  Done
                </button>
              </div>
            </div>

            {/* Modal Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {/* TAB 0: GO OUT WITH JESSICA (4 TOWN OUTING SCENES!) */}
              {openModal === 'outings' && (
                <div>
                  <div className="mb-4 flex items-center gap-3 rounded-2xl border border-[#e6dccf] bg-[#faf6f0] p-3.5">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[#f472b6] bg-white shadow-xs">
                      <OwnerAvatar profile={ownerProfile} variant="portrait" className="h-full w-full" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#d94b75]">
                        Outing Adventures with {ownerName}
                      </div>
                      <h3 className="font-display text-base font-bold text-[#292130]">
                        Where should {ownerName} take {activeCat.name} today?
                      </h3>
                      <p className="text-xs text-[#5d5368]">
                        Train with PDST Swim Team or Alpha Diving (201C, 104C, 103C &amp; 401B!), take a cherry-blossom cat walk, shop for treats, visit the vet, or relax at the spa!
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {DEN_OUTING_SCENES.map((scene) => {
                      const isHere = activeScene === scene.id;
                      return (
                        <div
                          key={scene.id}
                          className={`flex flex-col overflow-hidden rounded-2xl border transition-colors ${
                            isHere
                              ? 'border-[#2c8a67] bg-[#f4fbf7]'
                              : 'border-[#e6dccf] bg-[#faf6f0]'
                          }`}
                        >
                          <div className="relative h-36 w-full overflow-hidden bg-[#292130]">
                            <img
                              src={scene.image}
                              alt={personalizeOwnerText(scene.name, ownerName)}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute top-3 left-3 rounded-xl bg-white/92 px-2.5 py-1 text-xs font-bold text-[#292130] shadow-xs">
                              {scene.emoji} {scene.shortName}
                            </span>
                            {isHere && (
                              <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-xl bg-[#2c8a67] px-2.5 py-1 text-xs font-bold text-white">
                                <Check className="h-3.5 w-3.5" />
                                Visiting Now
                              </span>
                            )}
                          </div>
                          <div className="flex flex-1 flex-col justify-between p-4">
                            <div>
                              <h4 className="font-display text-base font-bold text-[#292130]">
                                {personalizeOwnerText(scene.name, ownerName)}
                              </h4>
                              <p className="mt-1 text-xs leading-relaxed text-[#5d5368]">
                                {personalizeOwnerText(scene.subtitle, ownerName)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleEnterOuting(scene.id)}
                              className="mt-3.5 w-full rounded-xl bg-[#2c8a67] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#227154]"
                            >
                              {isHere
                                ? `Stay at ${scene.shortName}`
                                : `Go to ${scene.shortName} with ${ownerName}`}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 1: DEN DECOR (14 100% UNIQUE ITEMS — ZERO DUPLICATES!) */}
              {openModal === 'furniture' && (
                <div>
                  <div className="mb-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSlotFilter('all')}
                      className={`whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        slotFilter === 'all'
                          ? 'bg-[#292130] text-white'
                          : 'border border-[#e6dccf] bg-[#faf6f0] text-[#5d5368] hover:bg-[#f3ece2]'
                      }`}
                    >
                      All ({CAT_HOUSE_ITEMS.length})
                    </button>
                    {(Object.keys(CAT_HOUSE_SLOT_LABELS) as CatHouseSlot[]).map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setSlotFilter(slot)}
                        className={`whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          slotFilter === slot
                            ? 'bg-[#292130] text-white'
                            : 'border border-[#e6dccf] bg-[#faf6f0] text-[#5d5368] hover:bg-[#f3ece2]'
                        }`}
                      >
                        {CAT_HOUSE_SLOT_LABELS[slot]}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    {visibleDecor.map((item) => {
                      const owned = catHouse.ownedDecorIds.includes(item.id);
                      const isPlaced = catHouse.placedDecor[item.slot] === item.id;
                      const canAfford = progress.starCoins >= item.cost;
                      const itemImg = DEN_ITEM_IMAGES[item.id];

                      return (
                        <div
                          key={item.id}
                          className={`flex flex-col justify-between overflow-hidden rounded-2xl border p-3.5 transition-colors ${
                            isPlaced
                              ? 'border-[#d94b75] bg-[#fff5f7]'
                              : 'border-[#e6dccf] bg-[#faf6f0]'
                          }`}
                        >
                          <div>
                            <div className="mb-3 flex h-32 w-full items-center justify-center overflow-hidden rounded-xl border border-[#eee5d9] bg-white p-2">
                              {itemImg ? (
                                <img
                                  src={itemImg}
                                  alt={item.name}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <RugPreviewArt rugId={item.id} />
                              )}
                            </div>

                            <div className="flex items-center justify-between gap-2 text-xs text-[#6d4c9c]">
                              <span className="font-semibold">
                                {CAT_HOUSE_SLOT_LABELS[item.slot]}
                              </span>
                              {isPlaced && (
                                <span className="inline-flex items-center gap-0.5 font-bold text-[#d94b75]">
                                  <Check className="h-3.5 w-3.5" />
                                  In Den
                                </span>
                              )}
                            </div>
                            <h3 className="font-display mt-1 text-base font-bold text-[#292130]">
                              {item.name}
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-[#5d5368]">
                              {item.description}
                            </p>
                          </div>

                          <div className="mt-3">
                            {owned ? (
                              <button
                                type="button"
                                onClick={() => {
                                  playBattleSfx('correct');
                                  onPlaceDecor(item.slot, isPlaced ? null : item.id);
                                }}
                                className={`w-full whitespace-nowrap rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                                  isPlaced
                                    ? 'border border-[#d94b75]/40 bg-white text-[#d94b75] hover:bg-[#fff1f4]'
                                    : 'bg-[#292130] text-white hover:bg-[#3f334a]'
                                }`}
                              >
                                {isPlaced ? 'Put Away' : 'Place in Den'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={!canAfford}
                                onClick={() => {
                                  playBattleSfx('victory');
                                  onBuyDecor(item.id, item.slot, item.cost);
                                }}
                                className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#d94b75] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#be3b62] disabled:bg-[#d6cbbd] disabled:text-[#7f748c]"
                              >
                                {!canAfford && <Lock className="h-3.5 w-3.5" />}
                                Buy &amp; Place ({item.cost} Coins)
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 2: DEN HOLLOWS */}
              {openModal === 'themes' && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {CAT_HOUSE_THEMES.map((theme) => {
                    const owned = catHouse.ownedThemeIds.includes(theme.id);
                    const isActive = catHouse.activeThemeId === theme.id;
                    const canAfford = progress.starCoins >= theme.cost;

                    return (
                      <div
                        key={theme.id}
                        className={`flex flex-col overflow-hidden rounded-2xl border transition-colors ${
                          isActive
                            ? 'border-[#d94b75] bg-[#fff5f7]'
                            : 'border-[#e6dccf] bg-[#faf6f0]'
                        }`}
                      >
                        <div className="relative h-36 w-full overflow-hidden bg-[#292130]">
                          <img
                            src={theme.image}
                            alt={theme.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                          {isActive && (
                            <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg bg-[#d94b75] px-2.5 py-1 text-xs font-bold text-white">
                              <Check className="h-3.5 w-3.5" />
                              Active
                            </span>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col justify-between p-4">
                          <div>
                            <h3 className="font-display text-lg font-bold text-[#292130]">
                              {theme.name}
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-[#5d5368]">
                              {theme.subtitle}
                            </p>
                          </div>
                          <div className="mt-4">
                            {owned ? (
                              <button
                                type="button"
                                disabled={isActive}
                                onClick={() => {
                                  playBattleSfx('correct');
                                  onSelectTheme(theme.id);
                                }}
                                className="w-full whitespace-nowrap rounded-xl bg-[#292130] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#3f334a] disabled:bg-[#e6dccf] disabled:text-[#7f748c]"
                              >
                                {isActive ? 'Current Den' : 'Move Into Den'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={!canAfford}
                                onClick={() => {
                                  playBattleSfx('victory');
                                  onBuyTheme(theme.id, theme.cost);
                                }}
                                className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#d94b75] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#be3b62] disabled:bg-[#d6cbbd] disabled:text-[#7f748c]"
                              >
                                {!canAfford && <Lock className="h-3.5 w-3.5" />}
                                Unlock Den ({theme.cost} Coins)
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB 3: INVITE CLANMATES */}
              {openModal === 'friends' && (
                <div>
                  <p className="mb-4 text-sm text-[#5d5368]">
                    Pick up to <strong>2 Clanmates</strong> to visit {activeCat.name}’s Clan Den!
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                    {ADVENTURE_CATS.filter((c) => c.id !== activeCat.id).map((cat) => {
                      const isVisiting = catHouse.guestCatIds.includes(cat.id);
                      const portrait = CAT_PORTRAIT_IMAGES[cat.id];

                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            playBattleSfx('correct');
                            onToggleGuestCat(cat.id);
                          }}
                          className={`flex flex-col items-center rounded-2xl border p-3 text-center transition-colors ${
                            isVisiting
                              ? 'border-[#d94b75] bg-[#fff5f7]'
                              : 'border-[#e6dccf] bg-[#faf6f0] hover:border-[#d94b75]/50'
                          }`}
                        >
                          <div className="h-14 w-14 overflow-hidden rounded-full border border-[#e6dccf] bg-white p-1">
                            {portrait ? (
                              <img
                                src={portrait}
                                alt={cat.name}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <CatAvatar cat={cat} className="h-full w-full" />
                            )}
                          </div>
                          <div className="font-display mt-1.5 text-sm font-bold text-[#292130]">
                            {cat.name}
                          </div>
                          <div className="text-[11px] font-medium text-[#6d4c9c]">{cat.clan}</div>
                          <div
                            className={`mt-1 text-[11px] font-bold ${
                              isVisiting ? 'text-[#d94b75]' : 'text-[#7f748c]'
                            }`}
                          >
                            {isVisiting ? 'Visiting ✓' : 'Invite'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 4: GROWTH STORYBOOK & MEMORIES DIARY */}
              {openModal === 'diary' && (
                <div className="flex flex-col gap-5">
                  {/* Growth Progress Header */}
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e6dccf] bg-[#faf6f0] p-4">
                    <div>
                      <div className="text-xs font-bold text-[#6d4c9c]">
                        {activeCat.name}’s Life Journey · Forever Healthy &amp; Safe
                      </div>
                      <h3 className="font-display mt-0.5 text-xl font-bold text-[#292130]">
                        Current Stage: {growth.current.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#5d5368]">
                        {growth.next
                          ? `Earn ${growth.next.minXp - petCare.bondXp} more Growth XP by feeding, playing, and healing to reach ${growth.next.title}!`
                          : `${activeCat.name} has reached Full-Grown Adult Warrior and will thrive happily in your Den forever!`}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 text-right">
                      <div className="font-num text-2xl font-bold text-[#2c8a67]">
                        {petCare.bondXp} XP
                      </div>
                      <div className="text-xs font-semibold text-[#5d5368]">Total Care Bond</div>
                      {petCare.bondXp > 0 && onResetCatToKitten && (
                        confirmResetKitten ? (
                          <div className="mt-1 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onResetCatToKitten();
                                setConfirmResetKitten(false);
                                setOpenModal(null);
                              }}
                              className="rounded-lg bg-[#d94b75] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#be3c62]"
                            >
                              Yes, Restart as Kit
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmResetKitten(false)}
                              className="rounded-lg border border-[#d6ccbe] bg-white px-2 py-1 text-[11px] font-semibold text-[#5d5368] hover:bg-[#f5efe6]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmResetKitten(true)}
                            className="mt-1 rounded-lg border border-[#dfd3c3] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#6d4c9c] transition-colors hover:bg-[#f5f0fb]"
                          >
                            Raise Again as Tiny Baby Kit
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {/* 4 Growth Chapters */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {GROWTH_STAGES.map((stage, idx) => {
                      const unlocked = petCare.bondXp >= stage.minXp;
                      const isCurrent = stage.id === growth.current.id;
                      return (
                        <div
                          key={stage.id}
                          className={`rounded-2xl border p-4 ${
                            isCurrent
                              ? 'border-[#d94b75] bg-[#fff5f7]'
                              : unlocked
                                ? 'border-[#cde6d9] bg-[#f4fbf7]'
                                : 'border-[#e6dccf] bg-[#faf6f0] opacity-75'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-[#6d4c9c]">
                              Chapter {idx + 1} · {stage.title}
                            </span>
                            <span className={unlocked ? 'text-[#2c8a67]' : 'text-[#8d8199]'}>
                              {unlocked ? 'Unlocked' : `${stage.minXp} XP`}
                            </span>
                          </div>
                          <h4 className="font-display mt-1 text-base font-bold text-[#292130]">
                            {unlocked
                              ? personalizeOwnerText(stage.storyTitle, ownerName)
                              : 'Locked Growth Chapter'}
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-[#5d5368]">
                            {unlocked
                              ? personalizeOwnerText(stage.storyText, ownerName)
                              : `Keep caring for ${activeCat.name} to unlock this growth milestone!`}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Recent Den Life Events & Care Memories */}
                  <div>
                    <h4 className="font-display mb-2.5 text-base font-bold text-[#292130]">
                      Den Memories &amp; Care Log
                    </h4>
                    {lifeLog.length === 0 ? (
                      <p className="rounded-2xl border border-[#e6dccf] bg-[#faf6f0] p-4 text-xs text-[#5d5368]">
                        Your cat’s special adventures, healed colds, and surprise gifts will appear here!
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {lifeLog.map((entry) => (
                          <div
                            key={entry.id}
                            className="flex items-center gap-3 rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-3.5 py-2.5"
                          >
                            <span className="text-xl">{entry.emoji}</span>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-[#292130]">
                                {entry.title}
                              </div>
                              <div className="truncate text-[11px] text-[#5d5368]">
                                {entry.detail}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* OUT OF COINS -> EARN COINS WITH i-READY PROMPT MODAL */}
      {needCoinsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181122]/65 p-4 backdrop-blur-xs"
          onClick={() => setNeedCoinsModal(null)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#fffdf9] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#1e7844] px-6 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-5 w-5 text-[#fde68a]" />
                <div>
                  <div className="text-xs font-bold text-white/85">Need More Star Coins!</div>
                  <h3 className="font-display text-lg font-bold leading-tight">
                    Study i-Ready to Earn Coins
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNeedCoinsModal(null)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-sm leading-relaxed text-[#4a3f55]">
                <strong className="text-[#292130]">{needCoinsModal.label}</strong> costs{' '}
                <strong className="text-[#b4690e]">{needCoinsModal.cost} Star Coins</strong>, and{' '}
                {ownerName} currently has{' '}
                <strong className="text-[#d94b75]">{progress.starCoins} Coins</strong>. Finish a
                quick i-Ready reading or vocabulary challenge to earn more Star Coins for{' '}
                {activeCat.name}!
              </p>

              <div className="mt-5 flex flex-col gap-2.5">
                {onEarnCoinsStudy && (
                  <button
                    type="button"
                    onClick={() => {
                      setNeedCoinsModal(null);
                      onEarnCoinsStudy();
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1e7844] px-5 py-3 text-sm font-bold text-white shadow-sm transition-transform hover:bg-[#166534] active:scale-95"
                  >
                    <BookOpen className="h-4 w-4 text-[#fde68a]" />
                    Earn +18–35 Coins with i-Ready Now!
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setNeedCoinsModal(null);
                    setChatModalOpen(true);
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-[#6d4c9c]/35 bg-[#f5f0fb] px-5 py-2.5 text-sm font-bold text-[#6d4c9c] transition-colors hover:bg-[#ebe1f7]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Quick Question with {activeCat.name} (+3–10 Coins)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* JESSICA & CAT CONVERSATIONAL i-READY WORD/READING QUIZ MODAL */}
      {chatModalOpen && (
        <CatChatQuizModal
          activeCat={activeCat}
          sceneId={activeScene}
          isBabyKitten={isBabyKitten}
          progress={progress}
          onAnswerCorrect={handleChatAnswerCorrect}
          onRecordMistake={onRecordMistake}
          onOpenModeSwitcher={onOpenReadingSetup}
          onClose={() => setChatModalOpen(false)}
        />
      )}

      {/* REAL INTERACTIVE TOCA-STYLE HAIR & FUR SALON MODAL (JESSICA'S REAL PHOTO + WARRIOR CAT!) */}
      {salonSubject && (
        <InteractiveHairSalonModal
          initialSubject={salonSubject}
          ownerProfile={ownerProfile}
          activeCat={activeCat}
          onCompleteSession={({ subject, actionsCount, xpEarned }) => {
            setSalonSubject(null);
            if (actionsCount > 0 && xpEarned > 0) {
              playBattleSfx('victory');
              if (onSalonComplete) {
                onSalonComplete(xpEarned, subject);
              } else {
                onPetCat();
              }
              setActionTrigger({ id: Date.now(), type: 'dance' });
              if (subject === 'jessica') {
                setJessicaSpeech(`Wow! I love my fresh haircut & style! (+${xpEarned} XP)`);
                showBubble(
                  activeCat.name,
                  `Purrrr! ${ownerName} looks so stylish after the Hair Salon! (+${xpEarned} Growth XP)`
                );
              } else {
                showBubble(
                  activeCat.name,
                  `Purrrr! My fur is washed, blow-dried & glowing! (+${xpEarned} Growth XP)`
                );
              }
            }
          }}
          onClose={() => setSalonSubject(null)}
        />
      )}
    </div>
  );
}
