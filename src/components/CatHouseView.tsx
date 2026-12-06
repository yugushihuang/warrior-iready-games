import {
  Check,
  Heart,
  Home,
  Lock,
  Moon,
  Palette,
  Shirt,
  Sparkles,
  Users,
  Utensils,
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
  onToggleGuestCat: (catId: string) => void;
  onPetCat: () => void;
  onFeedPet: (food: PetFoodItem) => void;
  onPlayWithPet: () => void;
  onBrushPet: () => void;
  onNapPet: () => void;
  onOpenStudio: () => void;
}

export function CatHouseView({
  progress,
  activeCat,
  onBuyTheme,
  onSelectTheme,
  onBuyDecor,
  onPlaceDecor,
  onToggleGuestCat,
  onPetCat,
  onFeedPet,
  onPlayWithPet,
  onBrushPet,
  onNapPet,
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

  const [shopTab, setShopTab] = useState<'furniture' | 'themes' | 'friends'>('furniture');
  const [slotFilter, setSlotFilter] = useState<'all' | CatHouseSlot>('all');
  const [showFeedTray, setShowFeedTray] = useState(false);
  const [speechBubble, setSpeechBubble] = useState<{ catName: string; text: string } | null>(null);
  const [actionTrigger, setActionTrigger] = useState<PetActionTrigger | null>(null);

  const speechTimerRef = useRef<number | null>(null);
  const speechIdxRef = useRef(0);

  useEffect(() => {
    return () => {
      if (speechTimerRef.current !== null) {
        window.clearTimeout(speechTimerRef.current);
      }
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
    setActionTrigger({ id: Date.now(), type: 'eat', color: food.bowlColor });
    showBubble(activeCat.name, `Nom nom! ${food.name} is delicious! (+${food.bondXp} Bond)`);
    setShowFeedTray(false);
  };

  const handlePlayYarn = () => {
    playBattleSfx('correct');
    onPlayWithPet();
    setActionTrigger({ id: Date.now(), type: 'play' });
    showBubble(activeCat.name, 'Wheee! Watch me pounce on that yarn ball!');
  };

  const handleBrush = () => {
    playBattleSfx('correct');
    onBrushPet();
    setActionTrigger({ id: Date.now(), type: 'brush' });
    showBubble(activeCat.name, 'Purrrrr... my fur feels so soft and shiny!');
  };

  const handleNap = () => {
    playBattleSfx('correct');
    onNapPet();
    setActionTrigger({ id: Date.now(), type: 'nap' });
    showBubble(activeCat.name, 'Yawn... curling up in my cozy nest for a catnap...');
  };

  const visibleDecor =
    slotFilter === 'all'
      ? CAT_HOUSE_ITEMS
      : CAT_HOUSE_ITEMS.filter((item) => item.slot === slotFilter);

  const statMeters = [
    { label: 'Belly', value: petCare.hunger, color: 'bg-[#f59e0b]' },
    { label: 'Joy', value: petCare.happiness, color: 'bg-[#d94b75]' },
    { label: 'Fur', value: petCare.cleanliness, color: 'bg-[#38bdf8]' },
    { label: 'Energy', value: petCare.energy, color: 'bg-[#2c8a67]' },
  ];

  return (
    <div className="flex w-full flex-1 flex-col gap-5 pb-6">
      {/* Live 3D Interactive Pet Cat House */}
      <section className="overflow-hidden rounded-3xl border border-[#e6dccf] bg-white shadow-sm">
        {/* Top Bar: Cat Name, Bond Level, Star Coins, Dress Up */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0e7db] px-5 py-3.5 sm:px-7">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 text-xs font-semibold text-[#6d4c9c]">
              <span>{activeTheme.name}</span>
              <span aria-hidden="true">·</span>
              <span>
                Bond Lv.{bondInfo.level} ({bondInfo.title})
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold text-[#292130]">
              {activeCat.name}’s Cat House
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#d94b75]">
              <Heart className="h-4 w-4 fill-current" />
              <span className="font-num">{catHouse.petHearts}</span>
            </span>
            <span aria-hidden="true" className="text-[#d6cbbd]">
              ·
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-[#292130]">
              <Sparkles className="h-4 w-4 text-[#c98617]" />
              <span className="font-num">{progress.starCoins}</span> Star Coins
            </span>
            <button
              type="button"
              onClick={onOpenStudio}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-3.5 py-2 text-xs font-bold text-[#292130] transition-colors hover:border-[#d94b75]/50 hover:bg-white"
            >
              <Shirt className="h-3.5 w-3.5 text-[#d94b75]" />
              Dress Up Cat
            </button>
          </div>
        </div>

        {/* 3D Warrior Cat Over Hand-Painted Storybook Room */}
        <div className="relative w-full overflow-hidden">
          <CatHouse3DCanvas
            themeImage={activeTheme.image}
            themeId={catHouse.activeThemeId}
            placedDecor={catHouse.placedDecor}
            activeCat={activeCat}
            equipped={progress.equippedAccessories}
            activeKit={activeKit}
            guestCats={guestCats}
            actionTrigger={actionTrigger}
            onPetCat={handle3DPetTap}
          />

          {speechBubble && (
            <div className="pointer-events-none absolute top-4 left-1/2 z-20 max-w-md -translate-x-1/2 rounded-2xl border border-[#e6dccf] bg-white/95 px-5 py-2.5 text-center shadow-lg backdrop-blur-xs">
              <div className="text-xs font-bold text-[#d94b75]">{speechBubble.catName}</div>
              <div className="text-sm font-semibold text-[#292130]">{speechBubble.text}</div>
            </div>
          )}

          <div className="pointer-events-none absolute bottom-3 left-4 z-10 rounded-xl bg-[#292130]/70 px-3 py-1 text-xs font-medium text-white/95 backdrop-blur-xs">
            Tap cat to pet · Tap anywhere on the wooden floor to call your cat
          </div>
        </div>

        {/* Virtual Pet Care Bar (Stats + Feed / Play / Brush / Nap) */}
        <div className="border-t border-[#f0e7db] bg-[#faf6f0] px-5 py-4 sm:px-7">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* 4 Pet Care Meters */}
            <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
              {statMeters.map((m) => (
                <div key={m.label} className="rounded-xl border border-[#e6dccf] bg-white px-3 py-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#4a3f55]">
                    <span>{m.label}</span>
                    <span className="font-num text-[#292130]">{m.value}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#efe7dc]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${m.color}`}
                      style={{ width: `${m.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* 4 Interactive Pet Care Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowFeedTray((v) => !v)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-bold shadow-xs transition-transform active:scale-95 ${
                  showFeedTray
                    ? 'bg-[#292130] text-white'
                    : 'bg-[#d94b75] text-white hover:bg-[#be3b62]'
                }`}
              >
                <Utensils className="h-4 w-4" />
                Feed Cat
              </button>

              <button
                type="button"
                onClick={handlePlayYarn}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#6d4c9c] px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-transform hover:bg-[#593c82] active:scale-95"
              >
                <Sparkles className="h-4 w-4" />
                Toss Yarn
              </button>

              <button
                type="button"
                onClick={handleBrush}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e6dccf] bg-white px-4 py-2.5 text-sm font-bold text-[#292130] shadow-xs transition-transform hover:border-[#d94b75]/50 active:scale-95"
              >
                <Heart className="h-4 w-4 text-[#d94b75]" />
                Brush Fur
              </button>

              <button
                type="button"
                onClick={handleNap}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e6dccf] bg-white px-4 py-2.5 text-sm font-bold text-[#292130] shadow-xs transition-transform hover:border-[#6d4c9c]/50 active:scale-95"
              >
                <Moon className="h-4 w-4 text-[#6d4c9c]" />
                Cozy Nap
              </button>
            </div>
          </div>

          {/* Expandable Treat Feeding Tray */}
          {showFeedTray && (
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#e6dccf] pt-4 sm:grid-cols-4">
              {PET_FOODS.map((food) => {
                const canAfford = progress.starCoins >= food.cost;
                return (
                  <button
                    key={food.id}
                    type="button"
                    disabled={!canAfford}
                    onClick={() => handleFeed(food)}
                    className="flex flex-col items-center rounded-2xl border border-[#e6dccf] bg-white p-3 text-center transition-all hover:border-[#d94b75] hover:shadow-xs disabled:opacity-50"
                  >
                    <span className="text-2xl">{food.emoji}</span>
                    <div className="font-display mt-1 text-sm font-bold text-[#292130]">
                      {food.name}
                    </div>
                    <div className="mt-0.5 text-xs text-[#5d5368]">
                      +{food.hungerGain} Belly · +{food.joyGain} Joy
                    </div>
                    <div className="mt-2 rounded-lg bg-[#fff5f7] px-3 py-1 text-xs font-bold text-[#d94b75]">
                      {food.cost === 0 ? 'Free Treat' : `${food.cost} Star Coins`}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 3D Room Decorating Shop & Friends Panel */}
      <section className="rounded-3xl border border-[#e6dccf] bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f3ece2] pb-4">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#f3ece2] p-1">
            {[
              { id: 'furniture' as const, label: 'Furniture Shop', Icon: Home },
              { id: 'themes' as const, label: 'Room Themes', Icon: Palette },
              { id: 'friends' as const, label: `Invite Cats (${guestCats.length}/2)`, Icon: Users },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setShopTab(id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  shopTab === id
                    ? 'bg-white text-[#292130] shadow-xs'
                    : 'text-[#5d5368] hover:text-[#292130]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* TAB 1: 3D FURNITURE SHOP */}
        {shopTab === 'furniture' && (
          <div className="mt-5">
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

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleDecor.map((item) => {
                const owned = catHouse.ownedDecorIds.includes(item.id);
                const isPlaced = catHouse.placedDecor[item.slot] === item.id;
                const canAfford = progress.starCoins >= item.cost;

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                      isPlaced
                        ? 'border-[#d94b75] bg-[#fff5f7]'
                        : 'border-[#e6dccf] bg-[#faf6f0]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#6d4c9c]">
                        <span className="font-semibold">
                          {CAT_HOUSE_SLOT_LABELS[item.slot]}
                        </span>
                        {isPlaced && (
                          <span className="inline-flex items-center gap-0.5 font-bold text-[#d94b75]">
                            <Check className="h-3.5 w-3.5" />
                            In Room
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

                    <div className="mt-4">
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
                          {isPlaced ? 'Put Away' : 'Place in Room'}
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

        {/* TAB 2: ROOM THEMES */}
        {shopTab === 'themes' && (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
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
                          {isActive ? 'Currently Selected' : 'Move Into This Room'}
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
                          Unlock Room ({theme.cost} Coins)
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: INVITE 3D CLANMATES */}
        {shopTab === 'friends' && (
          <div className="mt-5">
            <p className="mb-4 text-sm text-[#5d5368]">
              Pick up to <strong>2 Clanmates</strong> to hang out inside {activeCat.name}’s room!
            </p>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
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
                    <div className="h-16 w-16 overflow-hidden rounded-full border border-[#e6dccf] bg-white p-1">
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
                    <div className="font-display mt-2 text-sm font-bold text-[#292130]">
                      {cat.name}
                    </div>
                    <div className="text-[11px] font-medium text-[#6d4c9c]">{cat.clan}</div>
                    <div
                      className={`mt-1.5 text-[11px] font-bold ${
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
      </section>
    </div>
  );
}
