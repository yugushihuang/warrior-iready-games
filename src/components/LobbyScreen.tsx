import { useState } from 'react';
import { CATS, CLANS, CLAN_ORDER, RARITY_META } from '../data/clansAndCats';
import { TOTAL_UNIQUE_POOL } from '../data/ireadyWords';
import { ClanName, WarriorCat } from '../types';
import { CatAvatar } from './CatAvatar';
import { PWAInstallButton } from './PWAInstallButton';

interface LobbyScreenProps {
  selectedClan: ClanName;
  selectedCat: WarriorCat;
  power: number;
  solvedCount: number;
  onSelectClan: (clan: ClanName) => void;
  onSelectCat: (catId: string) => void;
  onEnterArena: () => void;
}

type RosterFilter = ClanName | 'ALL';

export function LobbyScreen({
  selectedClan,
  selectedCat,
  power,
  solvedCount,
  onSelectClan,
  onSelectCat,
  onEnterArena,
}: LobbyScreenProps) {
  const [rosterTab, setRosterTab] = useState<RosterFilter>(selectedClan);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  const clanInfo = CLANS[selectedClan];
  const selectedRarity = RARITY_META[selectedCat.rarity];

  const visibleCats =
    rosterTab === 'ALL' ? CATS : CATS.filter((c) => c.clan === rosterTab);

  const handleTabClick = (tab: RosterFilter) => {
    setRosterTab(tab);
    if (tab !== 'ALL') {
      onSelectClan(tab);
    }
  };

  return (
    <section
      className="fixed inset-0 z-25 flex flex-col px-4 md:px-8"
      style={{
        paddingTop: 'calc(12px + var(--safe-top))',
        paddingBottom: 'calc(12px + var(--safe-bottom))',
        background:
          'radial-gradient(circle at 50% 8%, var(--clan-bg-top) 0%, rgba(7, 11, 20, 0.96) 75%)',
      }}
    >
      <div className="mx-auto flex h-full w-full max-w-5xl flex-col gap-2.5">
        {/* Header */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img
              src="/pwa-192x192.png"
              alt="Warrior Quest app icon"
              referrerPolicy="no-referrer"
              className="h-11 w-11 shrink-0 rounded-xl border border-amber-300/60 object-cover shadow-md"
            />
            <div className="text-left">
              <h1
                className="font-display m-0 font-black tracking-wide text-balance"
                style={{
                  fontSize: 'clamp(1.15rem, 2.4vw, 1.85rem)',
                  background: 'linear-gradient(180deg, #fef08a 0%, #eab308 55%, #b45309 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                WARRIOR QUEST: VOCAB &amp; SPELLING RPG
              </h1>
              <p className="mt-0.5 text-xs text-slate-300 sm:text-sm">
                <span className="font-num font-bold text-amber-300">{CATS.length}</span> Warrior Cats ·{' '}
                <span className="font-num font-bold text-amber-300">
                  {TOTAL_UNIQUE_POOL.toLocaleString()}
                </span>{' '}
                Quests · Warrior Power:{' '}
                <span className="font-num font-bold text-sky-300">{power}</span> · Solved:{' '}
                <span className="font-num font-bold text-emerald-300">{solvedCount}</span>
              </p>
            </div>
          </div>

          <PWAInstallButton />
        </header>

        {/* Clan Tabs + All 40 Cats Filter */}
        <div
          className="flex shrink-0 flex-wrap items-center justify-center gap-1.5"
          role="tablist"
          aria-label="Choose a Warrior Clan"
        >
          {CLAN_ORDER.map((clan) => {
            const c = CLANS[clan];
            const isActive = rosterTab === clan;
            const count = CATS.filter((cat) => cat.clan === clan).length;
            return (
              <button
                key={clan}
                role="tab"
                aria-selected={isActive}
                onClick={() => handleTabClick(clan)}
                className="min-h-[38px] cursor-pointer whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-extrabold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 sm:text-sm"
                style={{
                  background: isActive ? c.primary : 'rgba(15, 23, 42, 0.84)',
                  borderColor: isActive ? '#fef08a' : 'rgba(255, 255, 255, 0.2)',
                  color: isActive ? '#ffffff' : '#e2e8f0',
                  boxShadow: isActive ? `0 0 14px ${c.primary}88` : 'none',
                }}
              >
                {c.icon} {clan} ({count})
              </button>
            );
          })}

          <button
            type="button"
            role="tab"
            aria-selected={rosterTab === 'ALL'}
            onClick={() => handleTabClick('ALL')}
            className="min-h-[38px] cursor-pointer whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-extrabold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 sm:text-sm"
            style={{
              background: rosterTab === 'ALL' ? '#d97706' : 'rgba(15, 23, 42, 0.84)',
              borderColor: rosterTab === 'ALL' ? '#fef08a' : 'rgba(255, 255, 255, 0.2)',
              color: rosterTab === 'ALL' ? '#ffffff' : '#fde68a',
            }}
          >
            All Cats ({CATS.length})
          </button>
        </div>

        {/* Selected Warrior Book-Cover Spotlight Banner */}
        <div
          className="relative flex shrink-0 items-center gap-4 overflow-hidden rounded-2xl border-2 px-4 py-2.5"
          style={{
            borderColor: clanInfo.border,
            background: `linear-gradient(120deg, ${clanInfo.bgTop} 0%, #0b1120 100%)`,
          }}
        >
          {!imgFailed[clanInfo.bgImage] && (
            <img
              src={clanInfo.bgImage}
              alt={`${selectedClan} painted territory landscape`}
              referrerPolicy="no-referrer"
              onError={() =>
                setImgFailed((prev) => ({ ...prev, [clanInfo.bgImage]: true }))
              }
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
            />
          )}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(6, 10, 20, 0.92) 0%, rgba(6, 10, 20, 0.72) 55%, rgba(6, 10, 20, 0.88) 100%)',
            }}
          />

          <div className="relative z-10 shrink-0">
            <CatAvatar
              cat={selectedCat}
              variant="portrait"
              className="h-20 w-20 sm:h-24 sm:w-24 drop-shadow-[0_6px_14px_rgba(0,0,0,0.75)]"
            />
          </div>

          <div className="relative z-10 min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <h2 className="font-display m-0 text-lg font-black text-white sm:text-xl">
                {selectedCat.name}
              </h2>
              <span className="text-xs font-extrabold" style={{ color: clanInfo.secondary }}>
                {selectedCat.clan}
              </span>
              <span className="text-slate-500" aria-hidden="true">
                ·
              </span>
              <span
                className="text-xs font-extrabold"
                style={{ color: selectedRarity.color }}
              >
                {selectedRarity.icon} {selectedRarity.label}
              </span>
            </div>
            <p className="mt-0.5 text-xs font-bold text-amber-200 sm:text-sm">
              {selectedCat.trait}
            </p>
            <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-slate-200">
              {selectedCat.bookNote}
            </p>
          </div>

          <div className="relative z-10 hidden max-w-[260px] text-right md:block">
            <div className="text-xs font-bold leading-snug text-slate-200">
              {clanInfo.desc}
            </div>
          </div>
        </div>

        {/* Warrior Cat Roster Grid (8 per Clan / 40 Total) */}
        <div className="thin-scroll grid min-h-0 flex-1 grid-cols-2 gap-2.5 overflow-y-auto px-1 py-1 sm:grid-cols-4">
          {visibleCats.map((cat) => {
            const isSelected = cat.id === selectedCat.id;
            const catClan = CLANS[cat.clan];
            const rarity = RARITY_META[cat.rarity];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCat(cat.id)}
                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 px-2.5 py-2.5 text-center transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                style={{
                  borderColor: isSelected ? '#fde047' : 'rgba(148, 163, 184, 0.24)',
                  background: isSelected
                    ? 'linear-gradient(180deg, rgba(69, 45, 10, 0.92) 0%, rgba(17, 24, 39, 0.98) 100%)'
                    : 'linear-gradient(180deg, rgba(24, 33, 52, 0.92) 0%, rgba(12, 18, 32, 0.97) 100%)',
                  boxShadow: isSelected ? '0 0 18px rgba(253, 224, 71, 0.42)' : 'none',
                  transform: isSelected ? 'translateY(-2px)' : 'none',
                }}
              >
                <CatAvatar
                  cat={cat}
                  variant="portrait"
                  className="h-24 w-24 sm:h-26 sm:w-26"
                />
                <div className="mt-1.5 text-sm font-black text-white sm:text-base">
                  {cat.name}
                </div>
                <div className="mt-0.5 text-[11px] font-bold text-slate-300">
                  <span style={{ color: catClan.badgeText }}>{cat.clan}</span>
                  <span className="mx-1 text-slate-500" aria-hidden="true">
                    ·
                  </span>
                  <span style={{ color: rarity.color }}>{rarity.label}</span>
                </div>
                <div className="mt-0.5 line-clamp-1 text-[11px] leading-snug text-slate-300">
                  {cat.trait}
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer CTA */}
        <div className="flex shrink-0 justify-center pt-1">
          <button
            type="button"
            onClick={onEnterArena}
            className="min-h-[52px] w-full max-w-lg cursor-pointer rounded-2xl border-2 border-amber-200 px-6 text-base font-black tracking-wide text-slate-950 transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
            style={{
              background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
              boxShadow: '0 6px 20px rgba(245, 158, 11, 0.45)',
            }}
          >
            ENTER {selectedClan.toUpperCase()} WITH {selectedCat.name.toUpperCase()} ➔
          </button>
        </div>
      </div>
    </section>
  );
}
