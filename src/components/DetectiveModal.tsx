import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Loader2,
  Sparkles,
  Square,
  Target,
  Volume2,
} from 'lucide-react';
import { DetectiveLesson, WarriorCat } from '../types';
import {
  playBattleSfx,
  speakSequence,
  speakText,
  stopSpeech,
} from '../utils/audioAndIcon';
import { buildKidLesson, MasteryCheckItem } from '../utils/kidCoach';
import { CatAvatar } from './CatAvatar';
import { WordTheaterAnimation } from './WordTheaterAnimation';

interface DetectiveModalProps {
  lesson: DetectiveLesson | null;
  mentorCat: WarriorCat;
  onCloseAndContinue: () => void;
}

type ModalPhase = 'learn' | 'check' | 'passed';

function shuffleOptions(opts: string[]): string[] {
  const arr = [...opts];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function findFirstDiffPosition(typed: string, target: string): number {
  const a = typed.toLowerCase();
  const b = target.toLowerCase();
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    if (a[i] !== b[i]) return i + 1;
  }
  return len + 1;
}

function SoundwaveBars() {
  const heights = [
    [6, 18, 8, 16, 6],
    [10, 22, 12, 20, 10],
    [14, 8, 22, 10, 14],
    [8, 18, 10, 20, 8],
  ];
  return (
    <span className="inline-flex h-5 items-end gap-[3px]" aria-hidden="true">
      {heights.map((seq, i) => (
        <motion.span
          key={i}
          animate={{ height: seq }}
          transition={{
            duration: 0.75 + i * 0.08,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="w-[3px] rounded-full bg-amber-300"
        />
      ))}
    </span>
  );
}

const OPTION_LETTERS = ['A', 'B', 'C'];

export function DetectiveModal({
  lesson,
  mentorCat,
  onCloseAndContinue,
}: DetectiveModalProps) {
  const [phase, setPhase] = useState<ModalPhase>('learn');
  const [checkIdx, setCheckIdx] = useState(0);
  const [mcOptions, setMcOptions] = useState<string[]>([]);
  const [mcChosen, setMcChosen] = useState<string | null>(null);
  const [mcState, setMcState] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [typedSpell, setTypedSpell] = useState('');
  const [checkFeedback, setCheckFeedback] = useState<string | null>(null);
  const [shakeCount, setShakeCount] = useState(0);

  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeSegment, setActiveSegment] = useState<number>(-1);
  const [hasFinishedReading, setHasFinishedReading] = useState(false);
  const [showTapToHearHint, setShowTapToHearHint] = useState(false);

  const cancelSpeechRef = useRef<(() => void) | null>(null);
  const spellInputRef = useRef<HTMLInputElement | null>(null);
  const advanceTimerRef = useRef<number | null>(null);

  const kidLesson = useMemo(
    () => (lesson ? buildKidLesson(lesson) : null),
    [lesson]
  );

  const currentCheck: MasteryCheckItem | null =
    kidLesson && checkIdx < kidLesson.masteryChecks.length
      ? kidLesson.masteryChecks[checkIdx]
      : null;

  const startReadAloud = useCallback(() => {
    if (!kidLesson) return;

    cancelSpeechRef.current?.();
    setShowTapToHearHint(false);
    setHasFinishedReading(false);
    setActiveSegment(0);

    const cancel = speakSequence(kidLesson.speechSegments, {
      onLoadingChange: (loading) => setIsLoadingAudio(loading),
      onStart: () => {
        setShowTapToHearHint(false);
        setIsSpeaking(true);
      },
      onSegmentStart: (idx) => {
        setIsSpeaking(true);
        setActiveSegment(idx);
      },
      onComplete: () => {
        setIsLoadingAudio(false);
        setIsSpeaking(false);
        setActiveSegment(-1);
        setHasFinishedReading(true);
      },
      onAutoplayBlocked: () => {
        setIsLoadingAudio(false);
        setIsSpeaking(false);
        setActiveSegment(-1);
        setShowTapToHearHint(true);
      },
      onError: () => {
        setIsLoadingAudio(false);
        setIsSpeaking(false);
        setActiveSegment(-1);
        setShowTapToHearHint(true);
      },
    });

    cancelSpeechRef.current = cancel;
  }, [kidLesson]);

  const handleStopReading = useCallback(() => {
    cancelSpeechRef.current?.();
    cancelSpeechRef.current = null;
    stopSpeech();
    setIsLoadingAudio(false);
    setIsSpeaking(false);
    setActiveSegment(-1);
  }, []);

  // Reset modal state & begin streaming voice when a new lesson opens
  useEffect(() => {
    if (!lesson || !kidLesson) return;

    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }

    setPhase('learn');
    setCheckIdx(0);
    setMcChosen(null);
    setMcState('idle');
    setTypedSpell('');
    setCheckFeedback(null);
    setShakeCount(0);
    setHasFinishedReading(false);
    setShowTapToHearHint(false);
    setIsLoadingAudio(false);
    setIsSpeaking(false);
    setActiveSegment(0);

    const first = kidLesson.masteryChecks[0];
    if (first && first.type === 'mc') {
      setMcOptions(first.options);
    } else {
      setMcOptions([]);
    }

    const autoReadTimer = window.setTimeout(() => {
      startReadAloud();
    }, 60);

    return () => {
      window.clearTimeout(autoReadTimer);
      if (advanceTimerRef.current) {
        window.clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
      cancelSpeechRef.current?.();
      cancelSpeechRef.current = null;
      stopSpeech();
    };
  }, [lesson, kidLesson, startReadAloud]);

  // Sync MC options & focus spelling input when entering or advancing check phase
  useEffect(() => {
    if (phase !== 'check' || !currentCheck) return;
    setMcChosen(null);
    setMcState('idle');
    setCheckFeedback(null);
    setTypedSpell('');

    if (currentCheck.type === 'mc') {
      setMcOptions(currentCheck.options);
    } else if (currentCheck.type === 'type-spell') {
      const t = window.setTimeout(() => {
        spellInputRef.current?.focus();
      }, 120);
      return () => window.clearTimeout(t);
    }
  }, [phase, checkIdx, currentCheck]);

  // Block Escape dismissal while not passed
  useEffect(() => {
    if (!lesson) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lesson]);

  if (!lesson || !kidLesson) return null;

  const totalChecks = kidLesson.masteryChecks.length;

  const handleEnterCheck = () => {
    handleStopReading();
    setCheckIdx(0);
    setPhase('check');
    if (kidLesson.isSpell) {
      speakText(kidLesson.targetWord);
    }
  };

  const handleBackToLesson = () => {
    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    setCheckFeedback(null);
    setMcState('idle');
    setMcChosen(null);
    setTypedSpell('');
    setPhase('learn');
  };

  const handleMcPick = (opt: string) => {
    if (!currentCheck || currentCheck.type !== 'mc' || mcState === 'correct') return;
    setMcChosen(opt);

    if (opt === currentCheck.correct) {
      playBattleSfx('correct');
      setMcState('correct');
      setCheckFeedback(null);

      advanceTimerRef.current = window.setTimeout(() => {
        if (checkIdx + 1 < totalChecks) {
          setCheckIdx((prev) => prev + 1);
        } else {
          playBattleSfx('victory');
          setPhase('passed');
        }
      }, 420);
    } else {
      playBattleSfx('hurt');
      setMcState('wrong');
      setShakeCount((c) => c + 1);
      setCheckFeedback(
        'Not quite! Try again, or tap "Review Lesson" to look one more time.'
      );
      // Re-shuffle options after a short flash so blind tapping never works
      advanceTimerRef.current = window.setTimeout(() => {
        setMcChosen(null);
        setMcState('idle');
        setMcOptions((prev) => shuffleOptions(prev));
      }, 650);
    }
  };

  const handleSpellCheckSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCheck || currentCheck.type !== 'type-spell') return;
    const cleaned = typedSpell.trim();
    if (!cleaned) return;

    if (cleaned.toLowerCase() === currentCheck.word.toLowerCase()) {
      playBattleSfx('victory');
      setCheckFeedback(null);
      setPhase('passed');
    } else {
      playBattleSfx('hurt');
      setShakeCount((c) => c + 1);
      const diffPos = findFirstDiffPosition(cleaned, currentCheck.word);
      const lengthHint =
        cleaned.length !== currentCheck.word.length
          ? ` (needs ${currentCheck.word.length} letters)`
          : '';
      setCheckFeedback(
        `Almost! Check letter #${diffPos}${lengthHint} — or tap "Review Lesson" to see it again.`
      );
      spellInputRef.current?.focus();
    }
  };

  const handleContinue = () => {
    handleStopReading();
    onCloseAndContinue();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 p-2.5 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detective-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        className="thin-scroll flex max-h-[94dvh] w-full max-w-[780px] flex-col gap-3 overflow-y-auto rounded-2xl border-[2.5px] border-amber-300 p-4 sm:p-5"
        style={{ background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)' }}
      >
        <AnimatePresence mode="wait">
          {/* =================================================
              PHASE 1: LEARN (Animated LEGO / Voice / Sentence)
          ================================================= */}
          {phase === 'learn' && (
            <motion.div
              key="phase-learn"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.22 }}
              className="flex flex-col gap-3"
            >
              {/* Clean Word + Meaning Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="relative shrink-0">
                    {isSpeaking && (
                      <motion.div
                        animate={{ scale: [1, 1.18, 1], opacity: [0.35, 0.75, 0.35] }}
                        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                        className="pointer-events-none absolute -inset-1.5 rounded-full bg-amber-300/35 blur-sm"
                      />
                    )}
                    <motion.div
                      animate={
                        isSpeaking
                          ? { y: [0, -4, 0, -2, 0], rotate: [0, -2.5, 2.5, 0] }
                          : { y: 0, rotate: 0 }
                      }
                      transition={{
                        duration: 1.5,
                        repeat: isSpeaking ? Infinity : 0,
                        ease: 'easeInOut',
                      }}
                      className="relative z-10"
                    >
                      <CatAvatar
                        cat={mentorCat}
                        className="h-14 w-14 shrink-0 sm:h-16 sm:w-16"
                      />
                    </motion.div>
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2
                        id="detective-modal-title"
                        className="font-display m-0 text-2xl font-black tracking-wide text-amber-300 sm:text-3xl"
                      >
                        {kidLesson.targetWord}
                      </h2>
                      {isSpeaking && <SoundwaveBars />}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5 text-sm font-bold sm:text-base">
                      <span className="text-xs font-black tracking-wide text-emerald-300 uppercase">
                        {kidLesson.answerBadgeLabel}:
                      </span>
                      <span className="text-white">{kidLesson.meaningHeadline}</span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {isLoadingAudio ? (
                    <div className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-amber-300/50 bg-amber-400/15 px-3.5 py-1.5 text-xs font-extrabold text-amber-100 sm:text-sm">
                      <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
                      Loading...
                    </div>
                  ) : isSpeaking ? (
                    <button
                      type="button"
                      onClick={handleStopReading}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-400/60 bg-rose-500/20 px-3.5 py-1.5 text-xs font-extrabold text-rose-100 hover:bg-rose-500/30 sm:text-sm"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                      Stop
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={startReadAloud}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-300/75 bg-sky-500/25 px-3.5 py-1.5 text-xs font-extrabold text-sky-50 shadow-sm hover:bg-sky-500/35 sm:text-sm"
                    >
                      <Volume2 className="h-4 w-4" />
                      {hasFinishedReading ? 'Hear Again' : 'Listen'}
                    </button>
                  )}
                </div>
              </div>

              {/* Mobile Safari Tap-to-Hear Prompt */}
              {showTapToHearHint && !isSpeaking && !isLoadingAudio && (
                <motion.button
                  type="button"
                  animate={{ scale: [1, 1.02, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  onClick={startReadAloud}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-sky-300/75 bg-sky-500/25 px-3 py-2 text-center text-xs font-extrabold text-sky-50 hover:bg-sky-500/35 sm:text-sm"
                >
                  <Volume2 className="h-4 w-4 shrink-0 text-amber-300" />
                  Tap to hear {kidLesson.targetWord} explained!
                </motion.button>
              )}

              {/* Animated Word Theater (LEGO Bricks / Cousins / Flip / Clap) */}
              <WordTheaterAnimation
                kidLesson={kidLesson}
                activeSegment={activeSegment}
                isSpeaking={isSpeaking}
              />

              {/* Example Sentence + Short Memory Tip */}
              <div
                className={`flex flex-col gap-2 rounded-xl border-[1.5px] p-3 transition-all duration-300 ${
                  activeSegment === 1
                    ? 'border-emerald-300 bg-emerald-950/55 shadow-[0_0_0_2px_rgba(52,211,153,0.28)]'
                    : 'border-emerald-400/45 bg-emerald-500/12'
                }`}
              >
                <div
                  className="swap-highlight text-sm leading-relaxed font-bold text-emerald-50 sm:text-base"
                  dangerouslySetInnerHTML={{ __html: kidLesson.exampleSentenceHtml }}
                />
                {kidLesson.memoryTip && (
                  <div className="rounded-lg border border-amber-300/35 bg-amber-400/12 px-2.5 py-1.5 text-xs font-bold text-amber-100 sm:text-sm">
                    💡 {kidLesson.memoryTip}
                  </div>
                )}
              </div>

              {/* Enter Active Double-Check Gate (No 30s timer!) */}
              <button
                type="button"
                onClick={handleEnterCheck}
                className="flex min-h-[54px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-amber-200 px-4 text-base font-black text-slate-950 shadow-[0_4px_18px_rgba(245,158,11,0.4)] transition-transform active:scale-[0.98]"
                style={{ background: 'linear-gradient(135deg, #fbbf24, #f59e0b)' }}
              >
                <Target className="h-5 w-5" />
                {kidLesson.isSpell
                  ? 'Ready! Spell It From Memory ➔'
                  : 'Ready! Quick Check to Pass ➔'}
              </button>
            </motion.div>
          )}

          {/* =================================================
              PHASE 2: DOUBLE-CHECK GATE (Answers Hidden!)
          ================================================= */}
          {phase === 'check' && currentCheck && (
            <motion.div
              key={`phase-check-${checkIdx}`}
              initial={{ opacity: 0, x: 22 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -22 }}
              transition={{ duration: 0.22 }}
              className="flex flex-col gap-4"
            >
              {/* Check Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3">
                <div className="flex items-center gap-3">
                  <CatAvatar cat={mentorCat} className="h-12 w-12 shrink-0" />
                  <div>
                    <div className="flex items-center gap-2">
                      <h2
                        id="detective-modal-title"
                        className="font-display m-0 text-lg font-black text-amber-300 sm:text-xl"
                      >
                        {currentCheck.type === 'type-spell'
                          ? 'Spell It From Memory!'
                          : `Quick Check (${checkIdx + 1} of ${totalChecks})`}
                      </h2>
                      {totalChecks > 1 && (
                        <div className="flex items-center gap-1">
                          {kidLesson.masteryChecks.map((_, idx) => (
                            <span
                              key={idx}
                              className={`h-2.5 w-2.5 rounded-full transition-colors ${
                                idx < checkIdx
                                  ? 'bg-emerald-400'
                                  : idx === checkIdx
                                    ? 'bg-amber-300'
                                    : 'bg-slate-600'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                    <p className="m-0 text-xs font-semibold text-slate-300">
                      Prove you learned it to unlock the next word!
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleBackToLesson}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-sky-400/55 bg-sky-500/18 px-3 py-1.5 text-xs font-extrabold text-sky-100 hover:bg-sky-500/30"
                >
                  <BookOpen className="h-4 w-4" />
                  Review Lesson
                </button>
              </div>

              {/* SPELLING TYPE-FROM-MEMORY CHECK */}
              {currentCheck.type === 'type-spell' && (
                <motion.form
                  key={`spell-form-${shakeCount}`}
                  animate={shakeCount > 0 ? { x: [0, -8, 8, -6, 6, 0] } : undefined}
                  transition={{ duration: 0.35 }}
                  onSubmit={handleSpellCheckSubmit}
                  className="flex flex-col gap-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-400/35 bg-slate-900/90 p-3.5">
                    <div>
                      <div className="text-xs font-black tracking-wide text-sky-300 uppercase">
                        Meaning
                      </div>
                      <div className="mt-0.5 text-base font-extrabold text-white sm:text-lg">
                        {currentCheck.def}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakText(currentCheck.word)}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-sky-300/70 bg-sky-500/25 px-3.5 py-1.5 text-xs font-extrabold text-sky-50 hover:bg-sky-500/35 sm:text-sm"
                    >
                      <Volume2 className="h-4 w-4" />
                      Hear Word
                    </button>
                  </div>

                  {/* Live Letter Slot Boxes */}
                  <div className="flex flex-wrap items-center justify-center gap-1.5 py-1">
                    {currentCheck.word.split('').map((targetCh, idx) => {
                      const typedCh = typedSpell[idx] || '';
                      const isSpace = targetCh === ' ';
                      return (
                        <span
                          key={idx}
                          className={`flex h-11 min-w-[34px] items-center justify-center rounded-xl border-2 px-1.5 text-lg font-black uppercase transition-colors sm:h-12 sm:min-w-[38px] sm:text-xl ${
                            typedCh
                              ? 'border-amber-300 bg-amber-400/20 text-white'
                              : isSpace
                                ? 'border-dashed border-slate-600 bg-slate-900/40 text-slate-500'
                                : 'border-slate-600 bg-slate-900/80 text-slate-500'
                          }`}
                        >
                          {typedCh || (isSpace ? '␣' : '')}
                        </span>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={spellInputRef}
                      type="text"
                      value={typedSpell}
                      onChange={(e) => {
                        setTypedSpell(e.target.value);
                        if (checkFeedback) setCheckFeedback(null);
                      }}
                      placeholder="Type the exact spelling..."
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      className="min-h-[54px] min-w-[200px] flex-1 select-text rounded-xl border-[3px] border-amber-300/80 bg-white px-4 py-2 text-xl font-black tracking-wider text-slate-950 outline-none focus:border-amber-400"
                    />
                    <button
                      type="submit"
                      disabled={!typedSpell.trim()}
                      className="min-h-[54px] cursor-pointer whitespace-nowrap rounded-xl border-2 border-emerald-300 px-6 text-base font-black text-white transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
                      style={{ background: 'linear-gradient(135deg, #16a34a, #15803d)' }}
                    >
                      Check ✓
                    </button>
                  </div>

                  {checkFeedback && (
                    <div className="rounded-xl border border-rose-400/60 bg-rose-500/18 px-3.5 py-2.5 text-sm font-bold text-rose-100">
                      {checkFeedback}
                    </div>
                  )}
                </motion.form>
              )}

              {/* MULTIPLE-CHOICE MORPHEME / MEANING CHECK */}
              {currentCheck.type === 'mc' && (
                <motion.div
                  key={`mc-box-${checkIdx}-${shakeCount}`}
                  animate={shakeCount > 0 ? { x: [0, -7, 7, -5, 5, 0] } : undefined}
                  transition={{ duration: 0.35 }}
                  className="flex flex-col gap-3"
                >
                  <div className="rounded-xl border border-indigo-400/40 bg-slate-900/90 px-4 py-3.5 text-center text-base font-black leading-snug text-white sm:text-lg">
                    {currentCheck.prompt}
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {mcOptions.map((opt, idx) => {
                      const isPicked = mcChosen === opt;
                      const isGood = mcState === 'correct' && isPicked;
                      const isBad = mcState === 'wrong' && isPicked;

                      const btnStyle = isGood
                        ? 'border-emerald-400 bg-emerald-500/25 text-white shadow-[0_0_16px_rgba(52,211,153,0.35)]'
                        : isBad
                          ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                          : 'border-slate-500/70 bg-slate-800/90 text-slate-100 hover:border-amber-300 hover:bg-slate-700/90';

                      const badgeStyle = isGood
                        ? 'bg-emerald-500 text-white'
                        : isBad
                          ? 'bg-rose-500 text-white'
                          : 'bg-slate-700 text-amber-200';

                      return (
                        <button
                          key={`${checkIdx}_${opt}_${idx}`}
                          type="button"
                          disabled={mcState !== 'idle'}
                          onClick={() => handleMcPick(opt)}
                          className={`flex min-h-[54px] cursor-pointer items-center gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left text-sm font-extrabold transition-all active:scale-[0.99] sm:text-base ${btnStyle}`}
                        >
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black ${badgeStyle}`}
                          >
                            {OPTION_LETTERS[idx]}
                          </span>
                          <span className="leading-snug">{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {checkFeedback && (
                    <div className="rounded-xl border border-rose-400/60 bg-rose-500/18 px-3.5 py-2.5 text-sm font-bold text-rose-100">
                      {checkFeedback}
                    </div>
                  )}
                </motion.div>
              )}
            </motion.div>
          )}

          {/* =================================================
              PHASE 3: PASSED CELEBRATION
          ================================================= */}
          {phase === 'passed' && (
            <motion.div
              key="phase-passed"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className="flex flex-col items-center gap-4 py-4 text-center"
            >
              <motion.div
                animate={{ y: [0, -8, 0], rotate: [0, -4, 4, 0] }}
                transition={{ duration: 1.2, repeat: Infinity }}
                className="relative"
              >
                <div className="pointer-events-none absolute -inset-3 rounded-full bg-emerald-400/30 blur-md" />
                <CatAvatar cat={mentorCat} className="relative z-10 h-20 w-20" />
              </motion.div>

              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/60 bg-emerald-500/20 px-3 py-1 text-xs font-black text-emerald-200 uppercase">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  Word Mastered!
                </div>
                <h2
                  id="detective-modal-title"
                  className="font-display mt-2 mb-1 text-2xl font-black text-amber-300 sm:text-3xl"
                >
                  {kidLesson.targetWord}
                </h2>
                <p className="m-0 text-sm font-bold text-slate-100 sm:text-base">
                  {kidLesson.answerBadgeLabel}:{' '}
                  <span className="text-emerald-300">{kidLesson.meaningHeadline}</span>
                </p>
              </div>

              <button
                type="button"
                autoFocus
                onClick={handleContinue}
                className="flex min-h-[54px] w-full max-w-[360px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-emerald-300 px-6 text-base font-black text-white shadow-[0_4px_20px_rgba(22,163,74,0.5)] transition-transform active:scale-[0.98]"
                style={{ background: 'linear-gradient(135deg, #16a34a, #15803d)' }}
              >
                <CheckCircle2 className="h-5 w-5 text-emerald-200" />
                Next Word
                <ArrowRight className="h-5 w-5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
