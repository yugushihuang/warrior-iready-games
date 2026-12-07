import { Check, Home, Lock, Sparkles } from 'lucide-react';
import { useState } from 'react';
import {
  ACCESSORIES,
  ADVENTURE_CATS,
  AdventureProgress,
  CAT_PORTRAIT_IMAGES,
  COMPANION_KITS,
  CompanionKitItem,
} from '../data/adventureData';
import { ClanName, WarriorCat } from '../types';
import { playBattleSfx } from '../utils/audioAndIcon';
import { CatAvatar } from './CatAvatar';
import { DressedCatPortrait } from './DressedCatPortrait';
import { OwnerAvatar } from './OwnerAvatar';

interface CatStudioViewProps {
  progress: AdventureProgress;
  activeCat: WarriorCat;
  onSelectCat: (catId: string) => void;
  onEquipAccessory: (slot: 'head' | 'neck' | 'back', id: string | null) => void;
  onBuyAccessory: (id: string, cost: number) => void;
  onSelectKit: (id: string | null) => void;
  onBuyKit: (id: string, cost: number) => void;
  onOpenHouse?: () => void;
  onOpenWardrobe?: () => void;
}

function CuteKitSvg({ kit }: { kit: CompanionKitItem }) {
  return (
    <svg viewBox="0 0 96 96" className="h-16 w-16" aria-label={kit.name}>
      <circle cx="48" cy="54" r="30" fill={kit.fur} stroke={kit.accent} strokeWidth="2.5" />
      <polygon points="24,34 22,12 40,26" fill={kit.fur} stroke={kit.accent} strokeWidth="2.2" />
      <polygon points="72,34 74,12 56,26" fill={kit.fur} stroke={kit.accent} strokeWidth="2.2" />
      <circle cx="38" cy="50" r="5" fill={kit.eye} />
      <circle cx="58" cy="50" r="5" fill={kit.eye} />
      <circle cx="37" cy="48.5" r="1.8" fill="#ffffff" />
      <circle cx="57" cy="48.5" r="1.8" fill="#ffffff" />
      <ellipse cx="48" cy="58" rx="4" ry="2.8" fill="#d94b75" />
      <path d="M 43 63 Q 48 67 53 63" stroke="#5d5368" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function CatStudioView({
  progress,
  activeCat,
  onSelectCat,
  onEquipAccessory,
  onBuyAccessory,
  onSelectKit,
  onBuyKit,
  onOpenHouse,
  onOpenWardrobe,
}: CatStudioViewProps) {
  const { lang } = progress;
  const ownerName = progress.ownerProfile.name || 'Jessica';
  const [tab, setTab] = useState<'cats' | 'accessories' | 'kits'>('cats');
  const [clanFilter, setClanFilter] = useState<'All' | ClanName>('All');

  const clanOptions: ('All' | ClanName)[] = [
    'All',
    'ThunderClan',
    'RiverClan',
    'WindClan',
    'ShadowClan',
    'SkyClan',
  ];

  const visibleCats =
    clanFilter === 'All'
      ? ADVENTURE_CATS
      : ADVENTURE_CATS.filter((c) => c.clan === clanFilter);

  const activeKit = progress.activeKitId
    ? COMPANION_KITS.find((k) => k.id === progress.activeKitId)
    : null;

  return (
    <div className="flex w-full flex-1 flex-col pb-4">
      <div className="grid flex-1 grid-cols-1 items-stretch gap-6 lg:grid-cols-[360px_1fr]">
        {/* Left Live Dress-Up Preview Card */}
        <div className="rounded-3xl border border-[#e6dccf] bg-white p-7 text-center">
          <div className="text-xs font-semibold text-[#6d4c9c]">
            {lang === 'bi' ? 'Warrior Cat Studio · 猫咪装扮小屋' : 'Warrior Cat Studio'}
          </div>
          <h2 className="font-display mt-1 text-2xl font-bold text-[#292130]">
            {activeCat.name}
          </h2>
          <p className="mt-1 text-xs text-[#7f748c]">
            {activeCat.clan} · {activeCat.trait}
          </p>

          <div className="relative mx-auto mt-6 flex items-end justify-center gap-2 py-2">
            <DressedCatPortrait
              cat={activeCat}
              equipped={progress.equippedAccessories}
              className="anim-float h-44 w-44"
            />
            {activeKit && (
              <div className="-ml-6 mb-1 text-center">
                <CuteKitSvg kit={activeKit} />
                <div className="text-xs font-bold text-[#292130]">{activeKit.name}</div>
              </div>
            )}
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#5d5368]">
            {activeCat.bookNote}
          </p>

          <div className="mt-5 flex items-center justify-center gap-2 border-t border-[#f3ece2] pt-4 text-sm font-semibold text-[#292130]">
            <Sparkles className="h-4 w-4 text-[#c98617]" />
            <span>
              <span className="font-num text-[#c98617]">{progress.starCoins}</span>{' '}
              Star Coins
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            {onOpenWardrobe && (
              <button
                type="button"
                onClick={onOpenWardrobe}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-[#f472b6]/40 bg-[#fff5f7] px-4 py-2.5 text-sm font-bold text-[#d94b75] transition-colors hover:bg-[#ffe8ee]"
              >
                <span className="h-6 w-6 overflow-hidden rounded-full border border-[#f472b6] bg-white">
                  <OwnerAvatar
                    profile={progress.ownerProfile}
                    variant="portrait"
                    className="h-full w-full"
                  />
                </span>
                Style {ownerName}’s Hair &amp; Outfits
              </button>
            )}
            {onOpenHouse && (
              <button
                type="button"
                onClick={onOpenHouse}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-[#e6dccf] bg-[#faf6f0] px-4 py-2.5 text-sm font-bold text-[#6d4c9c] transition-colors hover:border-[#6d4c9c]/50 hover:bg-[#f3ecff]"
              >
                <Home className="h-4 w-4" />
                Visit {activeCat.name}’s Clan Den
              </button>
            )}
          </div>
        </div>

        {/* Right Wardrobe & Roster Selector */}
        <div className="rounded-3xl border border-[#e6dccf] bg-white p-6 sm:p-7">
          {/* Interactive Segmented Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f3ece2] pb-4">
            <div className="inline-flex items-center gap-1 rounded-xl bg-[#f3ece2] p-1">
              {[
                { id: 'accessories' as const, en: 'Accessories', zh: '配饰装扮' },
                { id: 'cats' as const, en: 'Warrior Cats', zh: '选择武士猫' },
                { id: 'kits' as const, en: 'Companion Kits', zh: '小猫伙伴' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                    tab === t.id
                      ? 'bg-white text-[#292130] shadow-xs'
                      : 'text-[#5d5368] hover:text-[#292130]'
                  }`}
                >
                  {lang === 'bi' ? `${t.en} · ${t.zh}` : t.en}
                </button>
              ))}
            </div>
          </div>

          {/* TAB 1: Wearable Accessories */}
          {tab === 'accessories' && (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {ACCESSORIES.map((item) => {
                const owned = progress.ownedAccessories.includes(item.id);
                const isEquipped = progress.equippedAccessories[item.slot] === item.id;
                const canAfford = progress.starCoins >= item.cost;

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                      isEquipped
                        ? 'border-[#d94b75] bg-[#fff5f7]'
                        : 'border-[#e6dccf] bg-[#faf6f0]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-[#7f748c]">
                        <span className="capitalize">
                          {item.slot} ·{' '}
                          {item.unlockLevel
                            ? lang === 'bi'
                              ? `Free at Level ${item.unlockLevel}`
                              : `Free at Level ${item.unlockLevel}`
                            : 'Shop'}
                        </span>
                        {isEquipped && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#d94b75]">
                            <Check className="h-3.5 w-3.5" />
                            {lang === 'bi' ? 'Wearing · 穿戴中' : 'Wearing'}
                          </span>
                        )}
                      </div>
                      <h3 className="font-display mt-1.5 text-base font-bold text-[#292130]">
                        {lang === 'bi' ? `${item.name} · ${item.zhName}` : item.name}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#5d5368]">
                        {lang === 'bi' ? item.zhDescription : item.description}
                      </p>
                    </div>

                    <div className="mt-4">
                      {owned ? (
                        <button
                          type="button"
                          onClick={() => {
                            playBattleSfx('correct');
                            onEquipAccessory(item.slot, isEquipped ? null : item.id);
                          }}
                          className={`w-full whitespace-nowrap rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                            isEquipped
                              ? 'border border-[#d94b75]/40 bg-white text-[#d94b75] hover:bg-[#fff1f4]'
                              : 'bg-[#292130] text-white hover:bg-[#3f334a]'
                          }`}
                        >
                          {isEquipped
                            ? lang === 'bi'
                              ? 'Take Off · 取下'
                              : 'Take Off'
                            : lang === 'bi'
                              ? 'Wear Now · 戴上'
                              : 'Wear Now'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            playBattleSfx('victory');
                            onBuyAccessory(item.id, item.cost);
                          }}
                          className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#d94b75] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#be3b62] disabled:bg-[#d6cbbd] disabled:text-[#7f748c]"
                        >
                          {!canAfford && <Lock className="h-3.5 w-3.5" />}
                          {lang === 'bi'
                            ? `Unlock Early (${item.cost} Coins)`
                            : `Unlock (${item.cost} Coins)`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 2: Warrior Cats Roster (All 5 Clans) */}
          {tab === 'cats' && (
            <div className="mt-5">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {clanOptions.map((clan) => {
                  const count =
                    clan === 'All'
                      ? ADVENTURE_CATS.length
                      : ADVENTURE_CATS.filter((c) => c.clan === clan).length;
                  const active = clanFilter === clan;
                  return (
                    <button
                      key={clan}
                      type="button"
                      onClick={() => setClanFilter(clan)}
                      className={`whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#292130] text-white'
                          : 'border border-[#e6dccf] bg-[#faf6f0] text-[#5d5368] hover:bg-[#f3ece2]'
                      }`}
                    >
                      {clan === 'All' ? `All Clans (${count})` : `${clan} (${count})`}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {visibleCats.map((cat) => {
                  const isSelected = cat.id === activeCat.id;
                  const pencilUrl = CAT_PORTRAIT_IMAGES[cat.id];
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        playBattleSfx('correct');
                        onSelectCat(cat.id);
                      }}
                      className={`flex flex-col items-center rounded-2xl border p-3.5 text-center transition-colors ${
                        isSelected
                          ? 'border-[#d94b75] bg-[#fff5f7]'
                          : 'border-[#e6dccf] bg-[#faf6f0] hover:border-[#d94b75]/50'
                      }`}
                    >
                      <div className="h-24 w-24 overflow-hidden rounded-full border border-[#e6dccf] bg-white p-1">
                        {pencilUrl ? (
                          <img
                            src={pencilUrl}
                            alt={cat.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <CatAvatar cat={cat} className="h-full w-full" />
                        )}
                      </div>
                      <div className="font-display mt-2.5 text-sm font-bold text-[#292130]">
                        {cat.name}
                      </div>
                      <div className="text-xs font-medium text-[#6d4c9c]">{cat.clan}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: Companion Kits */}
          {tab === 'kits' && (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {COMPANION_KITS.map((kit) => {
                const owned = progress.ownedKits.includes(kit.id);
                const isActive = progress.activeKitId === kit.id;
                const canAfford = progress.starCoins >= kit.cost;

                return (
                  <div
                    key={kit.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 ${
                      isActive
                        ? 'border-[#d94b75] bg-[#fff5f7]'
                        : 'border-[#e6dccf] bg-[#faf6f0]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <CuteKitSvg kit={kit} />
                      <div>
                        <div className="text-xs text-[#7f748c]">
                          {kit.unlockLevel ? `Free at Level ${kit.unlockLevel}` : 'Nursery'}
                        </div>
                        <h3 className="font-display text-base font-bold text-[#292130]">
                          {lang === 'bi' ? `${kit.name} · ${kit.zhName}` : kit.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#5d5368]">
                          {lang === 'bi' ? kit.zhTrait : kit.trait}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4">
                      {owned ? (
                        <button
                          type="button"
                          onClick={() => {
                            playBattleSfx('correct');
                            onSelectKit(isActive ? null : kit.id);
                          }}
                          className={`w-full whitespace-nowrap rounded-xl px-4 py-2 text-xs font-bold ${
                            isActive
                              ? 'border border-[#d94b75]/40 bg-white text-[#d94b75]'
                              : 'bg-[#292130] text-white hover:bg-[#3f334a]'
                          }`}
                        >
                          {isActive
                            ? lang === 'bi'
                              ? 'Rest in Nursery · 休息'
                              : 'Rest in Nursery'
                            : lang === 'bi'
                              ? 'Bring Along · 带上冒险'
                              : 'Bring Along'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            playBattleSfx('victory');
                            onBuyKit(kit.id, kit.cost);
                          }}
                          className="w-full whitespace-nowrap rounded-xl bg-[#d94b75] px-4 py-2 text-xs font-bold text-white hover:bg-[#be3b62] disabled:bg-[#d6cbbd] disabled:text-[#7f748c]"
                        >
                          {lang === 'bi'
                            ? `Adopt Early (${kit.cost} Coins)`
                            : `Adopt (${kit.cost} Coins)`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
