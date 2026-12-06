import {
  Check,
  Heart,
  Home,
  Lock,
  Moon,
  Move,
  Palette,
  RotateCcw,
  Shirt,
  Sparkles,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  ADVENTURE_CATS,
  AdventureProgress,
  CAT_PORTRAIT_IMAGES,
  COMPANION_KITS,
  getCatById,
} from '../data/adventureData';
import {
  CAT_HOUSE_ITEMS,
  CAT_HOUSE_PURR_LINES,
  CAT_HOUSE_SLOT_LABELS,
  CAT_HOUSE_THEMES,
  CatHouseSlot,
  DecorPosition,
  DEN_PROP_IMAGES,
  getCatHouseTheme,
  getPetBondInfo,
  PET_FOODS,
  PetFoodItem,
} from '../data/catHouseData';
import { WarriorCat } from '../types';
import { playBattleSfx } from '../utils/audioAndIcon';
import { CatAvatar } from './CatAvatar';
import { CatHouse3DCanvas, PetActionTrigger } from './CatHouse3DCanvas';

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
  onEarnBonusCoins?: (coins: number) => void;
  onOpenStudio: () => void;
}

type CravingKind = 'eat' | 'play' | 'brush' | 'nap';

const CRAVINGS: { kind: CravingKind; label: string; emoji: string }[] = [
  { kind: 'eat', label: 'Hungry for fresh-kill prey!', emoji: '🐟' },
  { kind: 'play', label: 'Want to pounce on yarn!', emoji: '🧶' },
  { kind: 'brush', label: 'Groom my fluffy fur?', emoji: '✨' },
  { kind: 'nap', label: 'Ready for a cozy den nap...', emoji: '🌙' },
];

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
  onEarnBonusCoins,
  onOpenStudio,
}: CatHouseViewProps) {
  const { catHouse } = progress;
  const { petCare } = catHouse;
  const activeTheme = getCatHouseTheme(catHouse.activeThemeId);
  const bondInfo = getPetBondInfo(petCare.bondXp);

  const activeKit = progress.activeKitId
    ? COMPANION_KITS.find((k) => k.id === progress.activeKitId) || null
    : null;
  const guestCats = catHouse.guestCatIds
    .filter((id) => id !== activeCat.id)
    .slice(0, 2)
    .map((id) => getCatById(id));

  // Pop-up modal window state (ZERO scrolling down needed!)
  const [openModal, setOpenModal] = useState<null | 'furniture' | 'themes' | 'friends'>(null);
  const [slotFilter, setSlotFilter] = useState<'all' | CatHouseSlot>('all');
  const [showFeedTray, setShowFeedTray] = useState(false);
  const [arrangeMode, setArrangeMode] = useState(false);
  const [speechBubble, setSpeechBubble] = useState<{ catName: string; text: string } | null>(null);
  const [actionTrigger, setActionTrigger] = useState<PetActionTrigger | null>(null);
  const [activeCraving, setActiveCraving] = useState<(typeof CRAVINGS)[number] | null>(null);

  const speechTimerRef = useRef<number | null>(null);
  const speechIdxRef = useRef(0);

  useEffect(() => {
    return () => {
      if (speechTimerRef.current !== null) {
        window.clearTimeout(speechTimerRef.current);
      }
    };
  }, []);

  // Talking-Tom / Purrfect-Tale style periodic cat wish bubbles!
  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveCraving((prev) => {
        if (prev) return prev;
        return CRAVINGS[Math.floor(Math.random() * CRAVINGS.length)];
      });
    }, 11_000);
    // Show first cute craving shortly after entering the Den
    const firstId = window.setTimeout(() => {
      setActiveCraving(CRAVINGS[0]);
    }, 4500);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(firstId);
    };
  }, []);

  const showBubble = (catName: string, text: string) => {
    setSpeechBubble({ catName, text });
    if (speechTimerRef.current !== null) {
      window.clearTimeout(speechTimerRef.current);
    }
    speechTimerRef.current = window.setTimeout(() => {
      setSpeechBubble(null);
    }, 3000);
  };

  const checkCravingBonus = (kind: CravingKind): boolean => {
    if (activeCraving && activeCraving.kind === kind) {
      setActiveCraving(null);
      onEarnBonusCoins?.(5);
      return true;
    }
    return false;
  };

  const handle3DPetTap = (cat: WarriorCat) => {
    playBattleSfx('correct');
    onPetCat();
    const line = CAT_HOUSE_PURR_LINES[speechIdxRef.current % CAT_HOUSE_PURR_LINES.length];
    speechIdxRef.current += 1;
    showBubble(cat.name, line);
  };

  const handleFeed = (food: PetFoodItem) => {
    if (progress.starCoins < food.cost) return;
    playBattleSfx('victory');
    onFeedPet(food);
    const bonus = checkCravingBonus('eat');
    setActionTrigger({ id: Date.now(), type: 'eat', color: food.bowlColor });
    showBubble(
      activeCat.name,
      bonus
        ? `Yum! Just what I craved! +5 Bonus Star Coins!`
        : `Nom nom! ${food.name} tastes amazing!`
    );
    setShowFeedTray(false);
  };

  const handlePlayYarn = () => {
    setShowFeedTray(false);
    playBattleSfx('correct');
    onPlayWithPet();
    const bonus = checkCravingBonus('play');
    setActionTrigger({ id: Date.now(), type: 'play' });
    showBubble(
      activeCat.name,
      bonus ? 'Best pounce ever! +5 Bonus Star Coins!' : 'Wheee! Watch me catch that yarn!'
    );
  };

  const handleBrush = () => {
    setShowFeedTray(false);
    playBattleSfx('correct');
    onBrushPet();
    const bonus = checkCravingBonus('brush');
    setActionTrigger({ id: Date.now(), type: 'brush' });
    showBubble(
      activeCat.name,
      bonus
        ? 'Purrrr... my coat is glowing! +5 Bonus Star Coins!'
        : 'Purrrrr... my fur feels so soft and shiny!'
    );
  };

  const handleNap = () => {
    setShowFeedTray(false);
    playBattleSfx('correct');
    onNapPet();
    const bonus = checkCravingBonus('nap');
    setActionTrigger({ id: Date.now(), type: 'nap' });
    showBubble(
      activeCat.name,
      bonus
        ? 'Sweet StarClan dreams! +5 Bonus Star Coins!'
        : 'Yawn... curling up in my cozy mossy nest...'
    );
  };

  const visibleDecor =
    slotFilter === 'all'
      ? CAT_HOUSE_ITEMS
      : CAT_HOUSE_ITEMS.filter((item) => item.slot === slotFilter);

  return (
    <div className="relative flex h-[calc(100dvh-96px)] min-h-[540px] w-full flex-col overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#292130] shadow-md">
      {/* FULL-BLEED LIVING CLAN DEN STAGE (100% SINGLE SCREEN — ZERO PAGE SCROLLING!) */}
      <div className="relative flex-1 overflow-hidden">
        <CatHouse3DCanvas
          themeImage={activeTheme.image}
          themeId={catHouse.activeThemeId}
          placedDecor={catHouse.placedDecor}
          decorPositions={catHouse.decorPositions}
          arrangeMode={arrangeMode}
          activeCat={activeCat}
          equipped={progress.equippedAccessories}
          activeKit={activeKit}
          guestCats={guestCats}
          actionTrigger={actionTrigger}
          onPetCat={handle3DPetTap}
          onMoveDecor={(slot, pos) => {
            playBattleSfx('jump');
            onMoveDecor(slot, pos);
          }}
          onInteractDecor={(slot, itemId) => {
            playBattleSfx('correct');
            onPlayWithPet();
            if (slot === 'tower') {
              showBubble(activeCat.name, 'Look at me up on my lookout perch!');
            } else if (slot === 'bed') {
              showBubble(activeCat.name, 'Curling up in my cozy mossy nest...');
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
              showBubble(activeCat.name, 'Ooh! Jumping to catch the glowing fireflies!');
            } else if (slot === 'toy') {
              showBubble(
                activeCat.name,
                itemId === 'milk_fish_bowl'
                  ? 'Yum! Fresh milk and RiverClan trout!'
                  : 'Wheee! Watch me pounce on my favorite toy!'
              );
            }
          }}
        />

        {/* FLOATING TOP DEN HEADER */}
        <div className="pointer-events-none absolute top-3 right-3 left-3 z-10 flex flex-wrap items-center justify-between gap-2 sm:top-4 sm:right-5 sm:left-5">
          <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/50 bg-white/88 px-4 py-2 shadow-sm backdrop-blur-md">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#6d4c9c]">
                <span>{activeTheme.name}</span>
                <span aria-hidden="true">·</span>
                <span>
                  Bond Lv.{bondInfo.level} ({bondInfo.title})
                </span>
              </div>
              <h1 className="font-display text-lg font-bold leading-tight text-[#292130] sm:text-xl">
                {activeCat.name}’s Clan Den
              </h1>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-white/50 bg-white/88 px-3.5 py-2 text-xs font-bold shadow-sm backdrop-blur-md sm:text-sm">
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
            <button
              type="button"
              onClick={onOpenStudio}
              className="ml-1 inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-[#292130] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#3f334a]"
            >
              <Shirt className="h-3.5 w-3.5 text-[#f9a8d4]" />
              Dress Up
            </button>
          </div>
        </div>

        {/* ARRANGE MODE BANNER OR SPEECH / CRAVING BUBBLE */}
        {arrangeMode ? (
          <div className="absolute top-20 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2.5 rounded-2xl border-2 border-[#facc15] bg-[#292130]/92 px-4 py-2 text-xs font-bold text-white shadow-xl backdrop-blur-md sm:text-sm">
            <Move className="h-4 w-4 text-[#fde047]" />
            <span>Drag any furniture to move it!</span>
            <button
              type="button"
              onClick={() => {
                playBattleSfx('correct');
                onResetLayout();
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-2.5 py-1 text-xs font-bold text-white hover:bg-white/25"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => setArrangeMode(false)}
              className="rounded-xl bg-[#d94b75] px-3 py-1 text-xs font-bold text-white hover:bg-[#be3b62]"
            >
              Done
            </button>
          </div>
        ) : speechBubble ? (
          <div className="pointer-events-none absolute top-20 left-1/2 z-20 max-w-sm -translate-x-1/2 rounded-2xl border border-[#e6dccf] bg-white/95 px-5 py-2.5 text-center shadow-lg backdrop-blur-xs">
            <div className="text-xs font-bold text-[#d94b75]">{speechBubble.catName}</div>
            <div className="text-sm font-semibold text-[#292130]">{speechBubble.text}</div>
          </div>
        ) : (
          activeCraving && (
            <button
              type="button"
              onClick={() => {
                if (activeCraving.kind === 'eat') setShowFeedTray(true);
                else if (activeCraving.kind === 'play') handlePlayYarn();
                else if (activeCraving.kind === 'brush') handleBrush();
                else handleNap();
              }}
              className="absolute top-20 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-2xl border-2 border-[#facc15] bg-white/95 px-4 py-2 text-xs font-bold text-[#292130] shadow-lg transition-transform hover:scale-105 active:scale-95 sm:text-sm"
            >
              <span className="text-lg">{activeCraving.emoji}</span>
              <span>{activeCraving.label}</span>
              <span className="text-[#c98617]">+5 ★</span>
            </button>
          )
        )}

        {/* FLOATING FRESH-KILL PREY FEEDING POPOVER (NO SCROLLING!) */}
        {showFeedTray && (
          <div className="absolute right-3 bottom-3 left-3 z-20 mx-auto max-w-2xl rounded-2xl border border-[#e6dccf] bg-white/96 p-3.5 shadow-xl backdrop-blur-md">
            <div className="mb-2 flex items-center justify-between">
              <div className="font-display text-sm font-bold text-[#292130]">
                Fresh-Kill Prey &amp; Treats Basket
              </div>
              <button
                type="button"
                onClick={() => setShowFeedTray(false)}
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
                    disabled={!canAfford}
                    onClick={() => handleFeed(food)}
                    className="flex flex-col items-center rounded-xl border border-[#e6dccf] bg-[#faf6f0] p-2.5 text-center transition-all hover:border-[#d94b75] hover:bg-white disabled:opacity-50"
                  >
                    <span className="text-2xl">{food.emoji}</span>
                    <div className="mt-0.5 text-xs font-bold text-[#292130]">{food.name}</div>
                    <div className="mt-1 text-[11px] font-bold text-[#d94b75]">
                      {food.cost === 0 ? 'Free' : `${food.cost} Coins`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* SUBTLE INTERACTION TIP */}
        {!showFeedTray && !arrangeMode && (
          <div className="pointer-events-none absolute bottom-2.5 left-4 z-10 hidden rounded-xl bg-[#292130]/60 px-3 py-1 text-[11px] font-medium text-white/95 backdrop-blur-xs sm:block">
            Tap or rub {activeCat.name} to purr · Drag any furniture to move it
          </div>
        )}
      </div>

      {/* SINGLE-ROW BOTTOM CARE & DEN POP-UP DOCK (MY TALKING TOM / NEKO ATSUME STYLE!) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#e6dccf] bg-[#faf6f0] px-4 py-2.5 sm:px-6">
        {/* 4 Pet Care Actions with Built-In Care Meters */}
        <div className="grid flex-1 grid-cols-4 gap-2 sm:max-w-lg">
          {[
            {
              key: 'eat',
              label: 'Feed',
              pct: petCare.hunger,
              bar: 'bg-[#f59e0b]',
              active: showFeedTray || activeCraving?.kind === 'eat',
              Icon: Utensils,
              onClick: () => setShowFeedTray((v) => !v),
            },
            {
              key: 'play',
              label: 'Yarn',
              pct: petCare.happiness,
              bar: 'bg-[#d94b75]',
              active: activeCraving?.kind === 'play',
              Icon: Sparkles,
              onClick: handlePlayYarn,
            },
            {
              key: 'brush',
              label: 'Groom',
              pct: petCare.cleanliness,
              bar: 'bg-[#38bdf8]',
              active: activeCraving?.kind === 'brush',
              Icon: Heart,
              onClick: handleBrush,
            },
            {
              key: 'nap',
              label: 'Nap',
              pct: petCare.energy,
              bar: 'bg-[#2c8a67]',
              active: activeCraving?.kind === 'nap',
              Icon: Moon,
              onClick: handleNap,
            },
          ].map(({ key, label, pct, bar, active, Icon, onClick }) => (
            <button
              key={key}
              type="button"
              onClick={onClick}
              className={`flex flex-col items-center rounded-2xl border px-2 py-2 transition-all active:scale-95 ${
                active
                  ? 'border-[#d94b75] bg-[#fff5f7] shadow-xs'
                  : 'border-[#e6dccf] bg-white hover:border-[#d94b75]/50'
              }`}
            >
              <div className="flex items-center gap-1 text-xs font-bold text-[#292130]">
                <Icon className="h-3.5 w-3.5 text-[#d94b75]" />
                <span>{label}</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#efe7dc]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${bar}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </button>
          ))}
        </div>

        {/* Pop-Up Window Triggers + Move Furniture Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowFeedTray(false);
              setArrangeMode((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs font-bold transition-colors sm:text-sm ${
              arrangeMode
                ? 'bg-[#292130] text-[#fde047] shadow-xs'
                : 'border border-[#e6dccf] bg-white text-[#292130] hover:border-[#c98617]/60'
            }`}
          >
            <Move className="h-4 w-4" />
            {arrangeMode ? 'Moving' : 'Move'}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowFeedTray(false);
              setArrangeMode(false);
              setOpenModal('furniture');
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#d94b75] px-3.5 py-2.5 text-xs font-bold text-white shadow-xs transition-transform hover:bg-[#be3b62] active:scale-95 sm:text-sm"
          >
            <Home className="h-4 w-4" />
            Den Decor
          </button>
          <button
            type="button"
            onClick={() => {
              setShowFeedTray(false);
              setArrangeMode(false);
              setOpenModal('themes');
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e6dccf] bg-white px-3.5 py-2.5 text-xs font-bold text-[#292130] transition-colors hover:border-[#6d4c9c]/50 sm:text-sm"
          >
            <Palette className="h-4 w-4 text-[#6d4c9c]" />
            Hollows
          </button>
          <button
            type="button"
            onClick={() => {
              setShowFeedTray(false);
              setArrangeMode(false);
              setOpenModal('friends');
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e6dccf] bg-white px-3.5 py-2.5 text-xs font-bold text-[#292130] transition-colors hover:border-[#d94b75]/50 sm:text-sm"
          >
            <Users className="h-4 w-4 text-[#2c8a67]" />
            Clanmates ({guestCats.length}/2)
          </button>
        </div>
      </div>

      {/* POP-UP MODAL WINDOW FOR DEN DECOR, HOLLOWS & CLANMATES (NO PAGE SCROLLING!) */}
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
              <div className="inline-flex items-center gap-1 rounded-xl bg-[#efe7dc] p-1">
                {[
                  { id: 'furniture' as const, label: 'Den Decor', Icon: Home },
                  { id: 'themes' as const, label: 'Den Hollows', Icon: Palette },
                  { id: 'friends' as const, label: `Clanmates (${guestCats.length}/2)`, Icon: Users },
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setOpenModal(id)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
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
              {/* TAB 1: DEN DECOR */}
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
                      const propImg =
                        item.slot !== 'rug'
                          ? DEN_PROP_IMAGES[item.slot as keyof typeof DEN_PROP_IMAGES]
                          : null;

                      const rugSwatch =
                        item.id === 'daisy_rug'
                          ? 'radial-gradient(circle at 40% 35%, #fff9ee, #f0dcba 65%, #d6b888)'
                          : item.id === 'heart_petal_rug'
                            ? 'radial-gradient(circle at 40% 35%, #fde2ec, #f3a4c0 60%, #c95c84)'
                            : 'radial-gradient(circle at 40% 35%, #5a4a94, #352b63 65%, #201942)';

                      const thumbTint =
                        item.id === 'marigold_cushion'
                          ? 'sepia(0.35) saturate(1.45) hue-rotate(-10deg)'
                          : item.id === 'rose_canopy_bed' || item.id === 'blossom_tower'
                            ? 'hue-rotate(285deg) saturate(1.25) brightness(1.04)'
                            : item.id === 'starclan_hammock' ||
                                item.id === 'moonbeam_perch' ||
                                item.id === 'starlight_chandelier'
                              ? 'hue-rotate(210deg) saturate(1.15) brightness(1.02)'
                              : item.id === 'moonpool_fountain'
                                ? 'hue-rotate(155deg) saturate(1.35) brightness(1.06)'
                                : item.id === 'butterfly_music_box'
                                  ? 'hue-rotate(260deg) saturate(1.2)'
                                  : undefined;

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
                            {/* Visual 3D Furniture Preview Thumbnail */}
                            <div className="mb-3 flex h-28 w-full items-center justify-center overflow-hidden rounded-xl border border-[#eee5d9] bg-white p-2">
                              {propImg ? (
                                <img
                                  src={propImg}
                                  alt={item.name}
                                  referrerPolicy="no-referrer"
                                  style={thumbTint ? { filter: thumbTint } : undefined}
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <div
                                  className="flex h-16 w-40 items-center justify-center rounded-full border-2 border-dashed border-[#e8d5b3] shadow-sm"
                                  style={{ background: rugSwatch }}
                                >
                                  <span className="text-lg">
                                    {item.id === 'daisy_rug'
                                      ? '🌼'
                                      : item.id === 'heart_petal_rug'
                                        ? '🌸'
                                        : '✨'}
                                  </span>
                                </div>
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
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
