import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getRankInfo } from '../data/clansAndCats';

interface ScoreSyncModalProps {
  open: boolean;
  currentPower: number;
  solvedCount: number;
  totalPool: number;
  onSavePower: (newPower: number) => void;
  onResetAll: () => void;
  onClose: () => void;
}

export function ScoreSyncModal({
  open,
  currentPower,
  solvedCount,
  totalPool,
  onSavePower,
  onResetAll,
  onClose,
}: ScoreSyncModalProps) {
  const [draftPower, setDraftPower] = useState(currentPower);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (open) {
      setDraftPower(currentPower);
      setConfirmReset(false);
    }
  }, [open, currentPower]);

  if (!open) return null;

  const previewRank = getRankInfo(draftPower);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="power-modal-title"
    >
      <div
        className="flex w-full max-w-[460px] flex-col gap-3.5 rounded-2xl border-[2.5px] border-amber-300 p-5"
        style={{ background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)' }}
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-2.5">
          <h2 id="power-modal-title" className="font-display m-0 text-lg font-black text-amber-300">
            Warrior Power &amp; Progress
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close power settings"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-slate-800 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="m-0 text-sm leading-relaxed text-slate-300">
          Adjust your Warrior Power to change challenge difficulty or start a fresh adventure.
        </p>

        <div className="rounded-xl border border-sky-400/30 bg-slate-900/80 p-3.5">
          <div className="flex items-center justify-between text-sm font-extrabold">
            <span className="text-sky-300">
              ⚡ Power: <span className="font-num text-base text-white">{draftPower}</span>
            </span>
            <span className="text-xs text-amber-300">{previewRank.rank}</span>
          </div>

          <input
            type="range"
            min={0}
            max={100}
            value={Math.min(100, draftPower)}
            onChange={(e) => setDraftPower(Number(e.target.value))}
            className="mt-3 w-full accent-amber-400"
          />

          <div className="font-num mt-1 flex justify-between text-[11px] font-bold text-slate-400">
            <span>0 (Apprentice)</span>
            <span>30 (Warrior)</span>
            <span>65+ (Leader)</span>
          </div>
        </div>

        <div className="text-xs font-semibold text-slate-400">
          Unique quests solved:{' '}
          <span className="font-num font-bold text-emerald-300">
            {solvedCount} / {totalPool.toLocaleString()}
          </span>
        </div>

        {confirmReset ? (
          <div className="flex flex-col gap-2 rounded-xl border border-red-400/50 bg-red-950/40 p-3">
            <div className="text-xs font-bold text-red-200">
              Reset Warrior Power to 0, coins to 20, Den items, Battle Relics, eggs, and solved history?
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[36px] cursor-pointer rounded-lg border border-slate-500 bg-slate-800 px-3 py-1 text-xs font-extrabold text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                  onClose();
                }}
                className="min-h-[36px] cursor-pointer rounded-lg border border-red-300 bg-red-600 px-3 py-1 text-xs font-black text-white"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[42px] cursor-pointer rounded-xl border border-red-400/60 bg-red-500/15 px-3.5 text-xs font-extrabold text-red-300 hover:bg-red-500/25"
            >
              Reset All Progress
            </button>

            <button
              type="button"
              onClick={() => {
                onSavePower(draftPower);
                onClose();
              }}
              className="min-h-[42px] cursor-pointer rounded-xl border-2 border-emerald-300 px-5 text-sm font-black text-white"
              style={{ background: 'linear-gradient(135deg, #16a34a, #15803d)' }}
            >
              Save Power ✓
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
