import {
  BookOpen,
  Check,
  Coins,
  KeyRound,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AdventureProgress } from '../data/adventureData';
import {
  getScoreBandLabel,
  LearningPracticeMode,
} from '../data/ireadyReadingBank';
import { playBattleSfx } from '../utils/audioAndIcon';

export interface ParentControlsConfig {
  resetCoinsOnLogin: boolean;
  parentPin: string; // empty = adult multiplication check; 4-digit string = PIN gate
}

export const PARENT_CONFIG_KEY = 'starclan_parent_controls_v1';

export const DEFAULT_PARENT_CONFIG: ParentControlsConfig = {
  resetCoinsOnLogin: true,
  parentPin: '',
};

export function loadParentConfig(): ParentControlsConfig {
  try {
    const raw = localStorage.getItem(PARENT_CONFIG_KEY);
    if (!raw) return DEFAULT_PARENT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ParentControlsConfig>;
    return {
      resetCoinsOnLogin:
        typeof parsed.resetCoinsOnLogin === 'boolean'
          ? parsed.resetCoinsOnLogin
          : true,
      parentPin: typeof parsed.parentPin === 'string' ? parsed.parentPin : '',
    };
  } catch {
    return DEFAULT_PARENT_CONFIG;
  }
}

export function saveParentConfig(cfg: ParentControlsConfig): void {
  try {
    localStorage.setItem(PARENT_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage quota errors
  }
}

interface ParentDashboardModalProps {
  progress: AdventureProgress;
  parentConfig: ParentControlsConfig;
  onUpdateParentConfig: (next: ParentControlsConfig) => void;
  onSetStarCoins: (coins: number) => void;
  onUpdateReadingSettings: (score: number, mode: LearningPracticeMode) => void;
  onOpenMistakes: () => void;
  onResetAllProgress: () => void;
  onClose: () => void;
}

export function ParentDashboardModal({
  progress,
  parentConfig,
  onUpdateParentConfig,
  onSetStarCoins,
  onUpdateReadingSettings,
  onOpenMistakes,
  onResetAllProgress,
  onClose,
}: ParentDashboardModalProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [gateInput, setGateInput] = useState('');
  const [gateError, setGateError] = useState('');
  const [useMathFallback, setUseMathFallback] = useState(!parentConfig.parentPin);

  const [mathChallenge] = useState(() => {
    const a = 12 + Math.floor(Math.random() * 8); // 12..19
    const b = 6 + Math.floor(Math.random() * 4); // 6..9
    return { a, b, answer: a * b };
  });

  // Editable controls inside dashboard
  const [customCoinInput, setCustomCoinInput] = useState(String(progress.starCoins));
  const [draftScore, setDraftScore] = useState(progress.readingProfile.ireadyScore);
  const [draftMode, setDraftMode] = useState<LearningPracticeMode>(
    progress.readingProfile.practiceMode
  );
  const [newPin, setNewPin] = useState(parentConfig.parentPin);
  const [pinSavedMsg, setPinSavedMsg] = useState(false);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  const stats = useMemo(() => {
    const wordsMastered = Object.values(progress.masteredWords).filter(Boolean).length;
    const skillsMastered = Object.values(progress.answeredSkillIds).filter(Boolean).length;
    const mistakesCount =
      Object.values(progress.missedWordIds).filter(Boolean).length +
      Object.values(progress.missedSkillIds).filter(Boolean).length;
    const passagesCompleted = progress.readingProfile.completedPassageIds.length;
    return {
      wordsMastered,
      skillsMastered,
      mistakesCount,
      passagesCompleted,
    };
  }, [progress]);

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = gateInput.trim();
    const isPinMode = Boolean(parentConfig.parentPin) && !useMathFallback;

    if (isPinMode) {
      if (cleaned === parentConfig.parentPin) {
        playBattleSfx('correct');
        setUnlocked(true);
        setGateError('');
      } else {
        playBattleSfx('hurt');
        setGateError('Incorrect PIN. Try again or use the parent math check.');
      }
      return;
    }

    if (Number(cleaned) === mathChallenge.answer) {
      playBattleSfx('correct');
      setUnlocked(true);
      setGateError('');
    } else {
      playBattleSfx('hurt');
      setGateError('Not quite — please enter the product to open Parent Controls.');
    }
  };

  const applyCoins = (nextCoins: number) => {
    const clamped = Math.max(0, Math.min(9999, Math.round(nextCoins)));
    playBattleSfx('correct');
    onSetStarCoins(clamped);
    setCustomCoinInput(String(clamped));
  };

  const handleSavePin = () => {
    const digitsOnly = newPin.replace(/\D/g, '').slice(0, 4);
    if (digitsOnly.length > 0 && digitsOnly.length < 4) return;
    playBattleSfx('correct');
    setNewPin(digitsOnly);
    onUpdateParentConfig({ ...parentConfig, parentPin: digitsOnly });
    setPinSavedMsg(true);
    window.setTimeout(() => setPinSavedMsg(false), 1800);
  };

  const ownerName = progress.ownerProfile.name || 'Jessica';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1524]/70 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-controls-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#faf6f0] text-[#292130] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#ece3d6] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#292130] text-white">
              <ShieldCheck className="h-5 w-5 text-[#fde68a]" />
            </div>
            <div>
              <div className="text-[11px] font-bold tracking-wide text-[#6d4c9c] uppercase">
                Grown-Up Gate
              </div>
              <h2
                id="parent-controls-title"
                className="font-display text-lg font-bold text-[#292130]"
              >
                Parent Controls · {ownerName}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-xl bg-[#efe7dc] px-3 py-2 text-xs font-bold text-[#292130] transition-colors hover:bg-[#e4d7c7]"
          >
            <X className="h-4 w-4" />
            Close
          </button>
        </div>

        {/* Body */}
        {!unlocked ? (
          <form onSubmit={handleUnlockSubmit} className="space-y-4 p-6">
            <div className="rounded-2xl border border-[#e6dccf] bg-white p-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f5effa] text-[#6d4c9c]">
                <Lock className="h-6 w-6" />
              </div>
              <h3 className="font-display mt-3 text-base font-bold text-[#292130]">
                {parentConfig.parentPin && !useMathFallback
                  ? 'Enter Your 4-Digit Parent PIN'
                  : 'Quick Grown-Up Check'}
              </h3>
              <p className="mt-1 text-xs text-[#5d5368]">
                {parentConfig.parentPin && !useMathFallback
                  ? 'Enter your saved Parent PIN to manage Star Coins, learning settings, and cache.'
                  : `Solve to enter Parent Controls: What is ${mathChallenge.a} × ${mathChallenge.b}?`}
              </p>

              <div className="mx-auto mt-4 flex max-w-xs items-center gap-2">
                <input
                  type={parentConfig.parentPin && !useMathFallback ? 'password' : 'number'}
                  inputMode="numeric"
                  autoFocus
                  value={gateInput}
                  onChange={(e) => {
                    setGateInput(e.target.value);
                    if (gateError) setGateError('');
                  }}
                  placeholder={
                    parentConfig.parentPin && !useMathFallback ? '4-digit PIN' : 'Answer'
                  }
                  className="font-num w-full rounded-xl border border-[#d6cbbd] bg-[#faf6f0] px-4 py-2.5 text-center text-base font-bold text-[#292130] focus:border-[#6d4c9c] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-xl bg-[#292130] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#3f334a]"
                >
                  Unlock
                </button>
              </div>

              {gateError && (
                <p className="mt-2.5 text-xs font-bold text-[#be3b62]">{gateError}</p>
              )}

              {parentConfig.parentPin && (
                <button
                  type="button"
                  onClick={() => {
                    setUseMathFallback((v) => !v);
                    setGateInput('');
                    setGateError('');
                  }}
                  className="mt-3 text-xs font-bold text-[#6d4c9c] underline hover:text-[#292130]"
                >
                  {useMathFallback
                    ? 'Use 4-digit Parent PIN instead'
                    : 'Forgot PIN? Use parent math check'}
                </button>
              )}
            </div>
          </form>
        ) : (
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {/* 1. Star Coins & Login Reset Controls */}
            <div className="rounded-2xl border border-[#e6dccf] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#292130]">
                  <Coins className="h-4.5 w-4.5 text-[#c98617]" />
                  Star Coins &amp; Login Policy
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#fff8e7] px-3 py-1 text-xs font-bold text-[#a16207]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Current: <span className="font-num">{progress.starCoins}</span> Coins
                </span>
              </div>

              {/* Auto-Reset on Login Toggle */}
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#ece3d6] bg-[#faf6f0] px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#292130]">
                    Reset Star Coins to 50 on every login
                  </div>
                  <div className="text-[11px] text-[#5d5368]">
                    {parentConfig.resetCoinsOnLogin
                      ? 'ON: Every fresh login starts cleanly at 50 Star Coins — old leftover coins are cleared (wardrobe, cats & study progress stay saved).'
                      : 'OFF: Leftover Star Coins carry over in browser local cache across visits.'}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={parentConfig.resetCoinsOnLogin}
                  onClick={() => {
                    playBattleSfx('correct');
                    onUpdateParentConfig({
                      ...parentConfig,
                      resetCoinsOnLogin: !parentConfig.resetCoinsOnLogin,
                    });
                  }}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                    parentConfig.resetCoinsOnLogin ? 'bg-[#1e7844]' : 'bg-[#cbbba8]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                      parentConfig.resetCoinsOnLogin ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Manual Coin Adjusters */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => applyCoins(50)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#fde68a] bg-[#fffbeb] px-3 py-2 text-xs font-bold text-[#a16207] hover:bg-[#fef3c7]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset to 50
                </button>
                <button
                  type="button"
                  onClick={() => applyCoins(0)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#f4c6d4] bg-[#fff5f7] px-3 py-2 text-xs font-bold text-[#be3b62] hover:bg-[#ffe8ef]"
                >
                  Clear to 0
                </button>
                <button
                  type="button"
                  onClick={() => applyCoins(progress.starCoins - 10)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#e6dccf] bg-white px-2.5 py-2 text-xs font-bold text-[#292130] hover:bg-[#faf6f0]"
                >
                  <Minus className="h-3.5 w-3.5" />
                  10
                </button>
                <button
                  type="button"
                  onClick={() => applyCoins(progress.starCoins + 50)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#e6dccf] bg-white px-2.5 py-2 text-xs font-bold text-[#1e7844] hover:bg-[#eefaf3]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  50
                </button>

                <div className="ml-auto flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={9999}
                    value={customCoinInput}
                    onChange={(e) => setCustomCoinInput(e.target.value)}
                    aria-label="Set exact Star Coins"
                    className="font-num w-20 rounded-xl border border-[#d6cbbd] bg-[#faf6f0] px-2.5 py-1.5 text-center text-xs font-bold text-[#292130]"
                  />
                  <button
                    type="button"
                    onClick={() => applyCoins(Number(customCoinInput) || 0)}
                    className="rounded-xl bg-[#292130] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#3f334a]"
                  >
                    Set
                  </button>
                </div>
              </div>
            </div>

            {/* 2. Study Progress Snapshot & i-Ready Controls */}
            <div className="rounded-2xl border border-[#e6dccf] bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#292130]">
                  <BookOpen className="h-4.5 w-4.5 text-[#1e7844]" />
                  i-Ready Learning Progress &amp; Focus
                </div>
                {stats.mistakesCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMistakes();
                    }}
                    className="rounded-lg bg-[#fff5f7] px-2.5 py-1 text-[11px] font-bold text-[#be3b62] hover:bg-[#ffe8ef]"
                  >
                    Review {stats.mistakesCount} Mistake{stats.mistakesCount === 1 ? '' : 's'} →
                  </button>
                )}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-xl bg-[#faf6f0] p-2.5 text-center">
                  <div className="font-num text-lg font-bold text-[#1e7844]">
                    {stats.passagesCompleted}
                  </div>
                  <div className="text-[11px] font-semibold text-[#5d5368]">Passages Read</div>
                </div>
                <div className="rounded-xl bg-[#faf6f0] p-2.5 text-center">
                  <div className="font-num text-lg font-bold text-[#6d4c9c]">
                    {stats.wordsMastered}
                  </div>
                  <div className="text-[11px] font-semibold text-[#5d5368]">Words Mastered</div>
                </div>
                <div className="rounded-xl bg-[#faf6f0] p-2.5 text-center">
                  <div className="font-num text-lg font-bold text-[#c98617]">
                    {stats.skillsMastered}
                  </div>
                  <div className="text-[11px] font-semibold text-[#5d5368]">Skills Cleared</div>
                </div>
                <div className="rounded-xl bg-[#faf6f0] p-2.5 text-center">
                  <div className="font-num text-lg font-bold text-[#d94b75]">
                    {progress.dailyStreak}
                  </div>
                  <div className="text-[11px] font-semibold text-[#5d5368]">Day Streak</div>
                </div>
              </div>

              {/* Score & Practice Focus */}
              <div className="mt-3.5 space-y-3 border-t border-[#f0e6d8] pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#5d5368]">
                    Target i-Ready Score ({getScoreBandLabel(draftScore)})
                  </span>
                  <span className="font-num rounded-lg bg-[#eefaf3] px-2.5 py-0.5 text-xs font-bold text-[#14532d]">
                    {draftScore}
                  </span>
                </div>
                <input
                  type="range"
                  min={360}
                  max={660}
                  step={5}
                  value={draftScore}
                  onChange={(e) => setDraftScore(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer accent-[#1e7844]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['mixed', 'All Mix'],
                        ['informational', 'Informational'],
                        ['literature', 'Literature'],
                        ['vocabulary', 'Vocabulary'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setDraftMode(id)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                          draftMode === id
                            ? 'border-[#1e7844] bg-[#eefaf3] text-[#14532d]'
                            : 'border-[#e6dccf] bg-[#faf6f0] text-[#5d5368]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playBattleSfx('correct');
                      onUpdateReadingSettings(draftScore, draftMode);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#1e7844] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#166035]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Apply
                  </button>
                </div>
              </div>
            </div>

            {/* 3. Custom Parent PIN & Local Cache Storage Info */}
            <div className="rounded-2xl border border-[#e6dccf] bg-white p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#292130]">
                <KeyRound className="h-4.5 w-4.5 text-[#6d4c9c]" />
                Parent PIN &amp; Local Cache Storage
              </div>
              <p className="mt-1 text-xs text-[#5d5368]">
                All progress is saved locally in this browser’s cache (<code>localStorage</code>).
                Set an optional 4-digit Parent PIN below, or clear local data to start completely fresh.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="Optional 4-digit PIN"
                  className="font-num w-44 rounded-xl border border-[#d6cbbd] bg-[#faf6f0] px-3 py-2 text-xs font-bold text-[#292130]"
                />
                <button
                  type="button"
                  disabled={newPin.length > 0 && newPin.length < 4}
                  onClick={handleSavePin}
                  className="rounded-xl bg-[#6d4c9c] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#583b82] disabled:opacity-45"
                >
                  {newPin ? 'Save PIN' : 'Use Math Check'}
                </button>
                {pinSavedMsg && (
                  <span className="text-xs font-bold text-[#1e7844]">Saved!</span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e6d8] pt-3">
                {!confirmResetAll ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetAll(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#f4c6d4] bg-[#fff5f7] px-3 py-2 text-xs font-bold text-[#be3b62] hover:bg-[#ffe8ef]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Reset All Local Save Data
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#be3b62]">
                      Clear all coins, wardrobe, cats &amp; progress on this browser?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playBattleSfx('hurt');
                        onResetAllProgress();
                        setConfirmResetAll(false);
                        onClose();
                      }}
                      className="rounded-xl bg-[#be3b62] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#9f264b]"
                    >
                      Yes, Reset Everything
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetAll(false)}
                      className="rounded-xl border border-[#e6dccf] bg-white px-3 py-1.5 text-xs font-bold text-[#5d5368]"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
