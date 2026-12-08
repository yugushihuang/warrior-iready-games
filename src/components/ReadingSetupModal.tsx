import {
  Award,
  BookOpen,
  Check,
  FileText,
  Layers,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  CHALLENGE_RANKS,
  getChallengeRank,
  getScoreBandLabel,
  LearningPracticeMode,
  ReadingProfile,
} from '../data/ireadyReadingBank';
import { playBattleSfx } from '../utils/audioAndIcon';

interface ReadingSetupModalProps {
  readingProfile: ReadingProfile;
  ownerName: string;
  isLaunchScreen?: boolean;
  onSaveProfile: (updates: {
    ireadyScore: number;
    practiceMode: LearningPracticeMode;
  }) => void;
  onLaunchChallenge?: () => void;
  onClose: () => void;
}

/** Official Curriculum Associates i-Ready Diagnostic Reading grade-level benchmarks */
const SCORE_PRESETS = [
  { score: 410, label: '410', sub: 'Grade K' },
  { score: 465, label: '465', sub: 'Grade 1' },
  { score: 515, label: '515', sub: 'Grade 2' },
  { score: 550, label: '550', sub: 'Grade 3' },
  { score: 585, label: '585', sub: 'Grade 4' },
  { score: 615, label: '615', sub: 'Grade 5+' },
];

const MODE_OPTIONS: {
  id: LearningPracticeMode;
  title: string;
  desc: string;
  accent: string;
  Icon: typeof FileText;
}[] = [
  {
    id: 'informational',
    title: 'Informational Text Reading',
    desc: 'Real-world science & history 3-page passages with “Click ONE sentence” text evidence.',
    accent: '#1e7844',
    Icon: FileText,
  },
  {
    id: 'literature',
    title: 'Literature Reading',
    desc: 'Warrior Cat & kid fiction 3-page stories testing character feelings, theme & evidence.',
    accent: '#6d4c9c',
    Icon: BookOpen,
  },
  {
    id: 'vocabulary',
    title: 'Vocabulary & Word Power',
    desc: 'Adaptive i-Ready vocabulary, spelling tiles, word parts, prefixes & context clues.',
    accent: '#d94b75',
    Icon: Sparkles,
  },
  {
    id: 'mixed',
    title: 'All i-Ready Mix',
    desc: 'Rotates across Informational Text, Literature Reading & Vocabulary every session.',
    accent: '#b4690e',
    Icon: Layers,
  },
];

export function ReadingSetupModal({
  readingProfile,
  ownerName,
  isLaunchScreen = false,
  onSaveProfile,
  onLaunchChallenge,
  onClose,
}: ReadingSetupModalProps) {
  const [draftScore, setDraftScore] = useState(readingProfile.ireadyScore);
  const [draftMode, setDraftMode] = useState<LearningPracticeMode>(
    readingProfile.practiceMode
  );

  const currentRank = getChallengeRank(readingProfile.challengeLevel);

  const handleSave = () => {
    playBattleSfx('correct');
    const clamped = Math.max(360, Math.min(680, Math.round(draftScore || 515)));
    onSaveProfile({
      ireadyScore: clamped,
      practiceMode: draftMode,
    });
    onClose();
  };

  return (
    <div
      onClick={isLaunchScreen && !readingProfile.scoreConfigured ? undefined : onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1524]/70 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-setup-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#faf6f0] text-[#292130] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#ece3d6] bg-white px-5 py-4 sm:px-6">
          <div>
            <div className="text-xs font-bold text-[#1e7844]">
              {isLaunchScreen
                ? 'Welcome to Warrior iReady Games · Today’s Practice Setup'
                : 'i-Ready Reading Level & Practice Mode'}
            </div>
            <h2
              id="reading-setup-title"
              className="font-display text-lg font-bold text-[#292130] sm:text-xl"
            >
              {isLaunchScreen
                ? `Hi ${ownerName}! Pick Your i-Ready Score & Practice Mode`
                : `Personalize ${ownerName}’s i-Ready Practice`}
            </h2>
          </div>
          {(!isLaunchScreen || readingProfile.scoreConfigured) && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f4ede3] text-[#5d5368] hover:bg-[#e6dccf]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="space-y-6 overflow-y-auto p-5 sm:p-6">
          {/* 1. Official i-Ready Diagnostic Reading Scale Score Picker */}
          <div className="rounded-2xl border border-[#e6dccf] bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#292130]">
                <Target className="h-4 w-4 text-[#1e7844]" />
                <span>1. What is your i-Ready Reading score?</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={360}
                  max={680}
                  value={draftScore}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isNaN(val)) setDraftScore(val);
                  }}
                  onBlur={() =>
                    setDraftScore((s) => Math.max(360, Math.min(680, Math.round(s || 515))))
                  }
                  aria-label="Exact i-Ready Reading Score"
                  className="font-num w-20 rounded-xl border border-[#1e7844]/40 bg-[#eefaf2] px-2.5 py-1 text-center text-lg font-bold text-[#14532d] focus:border-[#1e7844] focus:outline-none"
                />
                <span className="text-xs font-bold text-[#1e7844]">
                  {getScoreBandLabel(draftScore)}
                </span>
              </div>
            </div>

            <div className="mt-3">
              <input
                type="range"
                min={360}
                max={660}
                step={1}
                value={Math.max(360, Math.min(660, draftScore))}
                onChange={(e) => setDraftScore(Number(e.target.value))}
                aria-label="i-Ready Reading Score Slider"
                className="h-2.5 w-full cursor-pointer accent-[#1e7844]"
              />
              <div className="mt-1 flex justify-between text-[11px] font-semibold text-[#7f748c]">
                <span>362 (Gr. K)</span>
                <span>434 (Gr. 1)</span>
                <span>489 (Gr. 2)</span>
                <span>545 (Gr. 3)</span>
                <span>579 (Gr. 4)</span>
                <span>609+ (Gr. 5+)</span>
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {SCORE_PRESETS.map((preset) => {
                const active = Math.abs(draftScore - preset.score) <= 12;
                return (
                  <button
                    key={preset.score}
                    type="button"
                    onClick={() => {
                      playBattleSfx('correct');
                      setDraftScore(preset.score);
                    }}
                    className={`rounded-xl border px-2.5 py-2 text-center transition-colors ${
                      active
                        ? 'border-[#1e7844] bg-[#eefaf2] text-[#14532d]'
                        : 'border-[#e6dccf] bg-[#faf6f0] text-[#5d5368] hover:border-[#1e7844]/50'
                    }`}
                  >
                    <div className="font-num text-sm font-bold">{preset.label}</div>
                    <div className="text-[11px] font-medium">{preset.sub}</div>
                  </button>
                );
              })}
            </div>
            <p className="mt-2.5 text-[11px] text-[#7f748c]">
              Based on official Curriculum Associates i-Ready Diagnostic Reading placement cutoffs
              (e.g., 489–512 Early Gr. 2 · 513–536 Mid Gr. 2 · 545–560 Mid Gr. 3 · 579–602 Mid Gr. 4).
            </p>
          </div>

          {/* 2. Practice Mode Selector */}
          <div>
            <div className="text-sm font-bold text-[#292130]">
              2. What do you want to practice in Games &amp; Clan Den?
            </div>
            <p className="mt-0.5 text-xs text-[#5d5368]">
              Both mini-game gates and chatting with your Warrior Cat will match your chosen mode!
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {MODE_OPTIONS.map(({ id, title, desc, accent, Icon }) => {
                const selected = draftMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      playBattleSfx('correct');
                      setDraftMode(id);
                    }}
                    className={`flex flex-col justify-between rounded-2xl border-2 p-4 text-left transition-all ${
                      selected
                        ? 'border-[#1e7844] bg-[#f1fbf4] shadow-xs'
                        : 'border-[#e6dccf] bg-white hover:border-[#1e7844]/45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-xl text-white"
                          style={{ backgroundColor: accent }}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="font-display text-sm font-bold text-[#292130]">
                          {title}
                        </span>
                      </div>
                      {selected && <Check className="h-4 w-4 shrink-0 text-[#1e7844]" />}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#5d5368]">{desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Challenge Rank & Unlock Ladder Preview */}
          <div className="rounded-2xl border border-[#e6dccf] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#292130]">
                <Trophy className="h-4 w-4 text-[#c98617]" />
                <span>
                  Challenge Rank: Lv.{readingProfile.challengeLevel} · {currentRank.title}
                </span>
              </div>
              <span className="text-xs font-semibold text-[#6d4c9c]">
                Next Unlock: {currentRank.unlockLabel}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {CHALLENGE_RANKS.slice(0, 5).map((r) => {
                const cleared = readingProfile.challengeLevel > r.level;
                const current = readingProfile.challengeLevel === r.level;
                return (
                  <div
                    key={r.level}
                    className={`rounded-xl border px-2.5 py-2 text-xs ${
                      cleared
                        ? 'border-[#2c8a67]/40 bg-[#ecfdf5] text-[#175941]'
                        : current
                          ? 'border-[#d94b75] bg-[#fff5f7] text-[#292130]'
                          : 'border-[#ece3d6] bg-[#faf6f0] text-[#7f748c]'
                    }`}
                  >
                    <div className="font-num font-bold">
                      Lv.{r.level} {cleared ? '✓' : ''}
                    </div>
                    <div className="truncate text-[11px] font-medium">{r.title}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ece3d6] bg-white px-5 py-3.5 sm:px-6">
          {onLaunchChallenge ? (
            <button
              type="button"
              onClick={() => {
                onSaveProfile({ ireadyScore: draftScore, practiceMode: draftMode });
                onClose();
                onLaunchChallenge();
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#c98617]/40 bg-[#fffbeb] px-4 py-2.5 text-xs font-bold text-[#92400e] hover:bg-[#fef3c7]"
            >
              <Award className="h-4 w-4 text-[#d97706]" />
              Save &amp; Take Level-Up Challenge
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#1e7844] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#165d34]"
          >
            <Check className="h-4 w-4" />
            {isLaunchScreen ? 'Start Playing!' : 'Save Score & Mode'}
          </button>
        </div>
      </div>
    </div>
  );
}
