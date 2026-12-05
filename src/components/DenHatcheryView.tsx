import { Check, Download, Lock } from 'lucide-react';
import { useState } from 'react';
import {
  CLANS,
  DEN_ITEMS,
  EGG_TYPES,
  RARE_DEN_RELICS,
  RARITY_META,
} from '../data/clansAndCats';
import { ActiveEgg, ClanName, HatchedKit } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface DenHatcheryViewProps {
  clanName: ClanName;
  coins: number;
  ownedFurniture: string[];
  ownedRelics: string[];
  activeEgg: ActiveEgg | null;
  hatchedKits: HatchedKit[];
  onBuyFurniture: (itemId: string) => void;
  onBuyEgg: (eggId: string) => void;
  onDownloadIcon: () => boolean;
}

export function DenHatcheryView({
  clanName,
  coins,
  ownedFurniture,
  ownedRelics,
  activeEgg,
  hatchedKits,
  onBuyFurniture,
  onBuyEgg,
  onDownloadIcon,
}: DenHatcheryViewProps) {
  const [iconSaved, setIconSaved] = useState(false);
  const clanInfo = CLANS[clanName];

  const activeEggSpec = activeEgg ? EGG_TYPES.find((e) => e.id === activeEgg.id) : null;

  const handleSaveIcon = () => {
    const ok = onDownloadIcon();
    if (ok) {
      setIconSaved(true);
      window.setTimeout(() => setIconSaved(false), 2400);
    }
  };

  return (
    <div className="grid min-h-0 flex-1 grid-rows-[138px_1fr] gap-2.5">
      {/* Den Scene Stage */}
      <div
        className="relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 px-3.5 py-2.5"
        style={{
          borderColor: clanInfo.border,
          background: 'radial-gradient(circle at 50% 25%, var(--clan-bg-top) 0%, #090d16 90%)',
        }}
      >
        <img
          src={clanInfo.bgImage}
          alt={`${clanName} den territory`}
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(7, 11, 20, 0.72) 0%, rgba(7, 11, 20, 0.55) 60%, rgba(7, 11, 20, 0.85) 100%)',
          }}
        />
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="text-sm font-black text-amber-300">
            {clanInfo.icon} {clanName} Warrior Den
          </span>
          <div className="flex items-center gap-2">
            <PWAInstallButton />
            <button
              type="button"
              onClick={handleSaveIcon}
              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-400/55 bg-sky-500/20 px-3 py-1 text-xs font-extrabold text-sky-100 transition-colors hover:bg-sky-500/30"
            >
              {iconSaved ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                  Icon Downloaded!
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  Save App Icon
                </>
              )}
            </button>
          </div>
        </div>

        {/* Owned Furniture, Battle Relics & Hatched Kits */}
        <div className="relative z-10 flex flex-wrap items-end justify-center gap-2 pb-0.5">
          {ownedFurniture.map((id) => {
            const item = DEN_ITEMS.find((d) => d.id === id);
            if (!item) return null;
            return (
              <div
                key={`owned_${id}`}
                className="flex flex-col items-center rounded-xl border border-white/15 bg-slate-900/75 px-2.5 py-1.5"
              >
                <span className="text-2xl leading-none">{item.icon}</span>
                <span className="mt-1 text-[11px] font-bold text-slate-200">{item.name}</span>
              </div>
            );
          })}

          {ownedRelics.map((id) => {
            const relic = RARE_DEN_RELICS.find((r) => r.id === id);
            if (!relic) return null;
            const rMeta = RARITY_META[relic.rarity];
            return (
              <div
                key={`relic_${id}`}
                title={`${relic.name}: ${relic.description}`}
                className="flex flex-col items-center rounded-xl border bg-slate-900/90 px-2.5 py-1.5"
                style={{
                  borderColor: rMeta.color,
                  boxShadow: `0 0 10px ${rMeta.color}44`,
                }}
              >
                <span className="text-2xl leading-none">{relic.icon}</span>
                <span className="mt-1 text-[11px] font-extrabold" style={{ color: rMeta.color }}>
                  {relic.name}
                </span>
              </div>
            );
          })}

          {hatchedKits.map((kit, i) => (
            <div
              key={`kit_${kit.name}_${i}`}
              className="flex flex-col items-center rounded-xl border border-amber-300/45 bg-amber-950/50 px-2.5 py-1.5"
            >
              <span className="text-2xl leading-none">{kit.icon}</span>
              <span className="mt-1 text-[11px] font-extrabold text-amber-200">{kit.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Shop, Battle Relics & Egg Hatchery Grid */}
      <div className="thin-scroll grid min-h-0 grid-cols-1 gap-2.5 overflow-y-auto md:grid-cols-3">
        {/* Furniture Shop */}
        <div className="flex flex-col gap-2 rounded-2xl border border-slate-400/25 bg-slate-900/80 p-3">
          <div className="border-b border-white/10 pb-1.5 text-xs font-black text-sky-300">
            🏡 Decorate Your Den (StarCoins)
          </div>
          <div className="flex flex-col gap-1.5">
            {DEN_ITEMS.map((item) => {
              const owned = ownedFurniture.includes(item.id);
              const canAfford = coins >= item.cost;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-800/85 px-2.5 py-1.5 text-xs"
                >
                  <div className="flex items-center gap-2 font-bold text-slate-100">
                    <span className="text-base">{item.icon}</span>
                    <span>{item.name}</span>
                  </div>
                  <button
                    type="button"
                    disabled={owned || !canAfford}
                    onClick={() => onBuyFurniture(item.id)}
                    className="min-h-[30px] cursor-pointer whitespace-nowrap rounded-lg border px-2.5 py-0.5 text-xs font-black transition-colors disabled:cursor-default"
                    style={{
                      background: owned
                        ? '#1e293b'
                        : canAfford
                          ? '#d97706'
                          : '#334155',
                      borderColor: owned
                        ? '#22c55e'
                        : canAfford
                          ? '#fef08a'
                          : '#475569',
                      color: owned ? '#86efac' : canAfford ? '#090d16' : '#94a3b8',
                    }}
                  >
                    {owned ? 'Owned ✓' : `🪙 ${item.cost}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rare Battle Loot Relics */}
        <div className="flex flex-col gap-2 rounded-2xl border border-slate-400/25 bg-slate-900/80 p-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-1.5 text-xs font-black text-amber-300">
            <span>⚔️ Rare Battle Loot</span>
            <span className="font-num text-slate-300">
              {ownedRelics.length} / {RARE_DEN_RELICS.length}
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            {RARE_DEN_RELICS.map((relic) => {
              const unlocked = ownedRelics.includes(relic.id);
              const rMeta = RARITY_META[relic.rarity];
              return (
                <div
                  key={relic.id}
                  className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs ${
                    unlocked ? 'bg-slate-800/95' : 'bg-slate-900/60 opacity-65'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-base shrink-0">
                      {unlocked ? relic.icon : <Lock className="h-3.5 w-3.5 text-slate-400" />}
                    </span>
                    <div className="truncate">
                      <div className="truncate font-bold text-slate-100">
                        {unlocked ? relic.name : 'Mystery Battle Relic'}
                      </div>
                      <div className="text-[10px] font-bold" style={{ color: rMeta.color }}>
                        {rMeta.icon} {rMeta.label} Drop
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-[11px] font-extrabold ${
                      unlocked ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    {unlocked ? 'Won ✓' : 'Battle'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* StarClan Egg Hatchery */}
        <div className="flex flex-col gap-2 rounded-2xl border border-slate-400/25 bg-slate-900/80 p-3">
          <div className="border-b border-white/10 pb-1.5 text-xs font-black text-sky-300">
            🥚 StarClan Kit Hatchery (5 Words)
          </div>

          {activeEgg && activeEggSpec ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border-[1.5px] border-sky-400/50 bg-slate-800/90 p-3 text-center">
              <div className="text-4xl">{activeEggSpec.icon}</div>
              <div className="mt-1.5 text-sm font-black text-amber-300">{activeEggSpec.name}</div>
              <div className="mt-0.5 text-xs font-semibold text-slate-300">
                Incubating <span className="font-bold text-white">{activeEggSpec.kitName}</span> —
                solve words to warm your egg!
              </div>
              <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, (activeEgg.progress / 5) * 100)}%`,
                    background: 'linear-gradient(90deg, #f97316, #fde047)',
                  }}
                />
              </div>
              <div className="font-num mt-1.5 text-xs font-extrabold text-amber-200">
                Warmth: {activeEgg.progress} / 5 Words
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <p className="m-0 text-xs font-semibold text-slate-300">
                Pick a StarClan Egg to incubate your next companion kit:
              </p>
              {EGG_TYPES.map((egg) => {
                const canAfford = coins >= egg.cost;
                return (
                  <div
                    key={egg.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-slate-800/85 px-2.5 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{egg.icon}</span>
                      <div>
                        <div className="font-extrabold text-slate-100">{egg.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {egg.kitIcon} {egg.kitName}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyEgg(egg.id)}
                      className="min-h-[30px] cursor-pointer whitespace-nowrap rounded-lg border px-2.5 py-0.5 text-xs font-black transition-colors disabled:cursor-default"
                      style={{
                        background: canAfford ? '#d97706' : '#334155',
                        borderColor: canAfford ? '#fef08a' : '#475569',
                        color: canAfford ? '#090d16' : '#94a3b8',
                      }}
                    >
                      🪙 {egg.cost}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {hatchedKits.length > 0 && (
            <div className="mt-auto rounded-xl border border-amber-300/25 bg-slate-950/60 px-2.5 py-1.5 text-[11px] font-bold text-amber-200">
              Hatched Kits ({hatchedKits.length}):{' '}
              {hatchedKits.map((k) => `${k.icon} ${k.name}`).join(' · ')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
