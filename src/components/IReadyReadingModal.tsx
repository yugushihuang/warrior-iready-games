import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Gift,
  Highlighter,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AdventureProgress } from '../data/adventureData';
import {
  ChallengeRankInfo,
  IReadyReadingPassage,
  MiniReadingChatItem,
  pickReplacementMiniReading,
  ReadingQuestion,
} from '../data/ireadyReadingBank';
import { WarriorCat } from '../types';
import {
  playBattleSfx,
  speakText,
  stopSpeech,
  unlockSpeechOnGesture,
} from '../utils/audioAndIcon';
import { DressedCatPortrait } from './DressedCatPortrait';
import { OwnerAvatar } from './OwnerAvatar';

interface IReadyReadingModalProps {
  passage: IReadyReadingPassage;
  cat: WarriorCat;
  progress: AdventureProgress;
  /** Context determines header & rewards: game gate, den study break, free practice, or Level-Up Challenge! */
  context: 'game_gate' | 'den_break' | 'practice' | 'level_up_challenge';
  levelTitle?: string;
  starsEarned?: number;
  isDailyChallenge?: boolean;
  realmChestAwarded?: boolean;
  challengeRank?: ChallengeRankInfo;
  onComplete: (result: {
    passageId: string;
    correctCount: number;
    firstTryCount: number;
    totalInitialQuestions: number;
    bonusCoins: number;
    scoreDelta: number;
    passedChallenge: boolean;
  }) => void;
  onOpenModeSwitcher?: () => void;
  onGoNextAction?: () => void;
  nextActionLabel?: string;
  onClose: () => void;
}

type ModalStage = 'read' | 'questions' | 'celebrate';

type QueuedQuestion = ReadingQuestion & {
  uid: string;
  isReplacement?: boolean;
  shuffledOptions?: { text: string; isCorrect: boolean }[];
  standalonePassage?: {
    title: string;
    topicTag: string;
    sentences: string[];
  };
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQueuedQuestion(
  q: ReadingQuestion,
  uid: string,
  isReplacement = false
): QueuedQuestion {
  if (q.kind === 'choice') {
    const shuffledOptions = shuffle(
      q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }))
    );
    return { ...q, uid, isReplacement, shuffledOptions };
  }
  return { ...q, uid, isReplacement };
}

function buildReplacementReadingQuestion(
  item: MiniReadingChatItem,
  uid: string
): QueuedQuestion {
  const standalonePassage = {
    title: item.title,
    topicTag: item.badge,
    sentences: item.sentences,
  };
  if (item.kind === 'tap_sentence') {
    return {
      id: item.id,
      uid,
      isReplacement: true,
      kind: 'tap_sentence',
      skillTag: item.badge,
      targetPage: 1,
      rereadLabel: `Read "${item.title}" carefully.`,
      prompt: item.prompt,
      correctSentenceIndex: item.correctSentenceIndex ?? 0,
      hint: item.hint,
      explanation: item.explanation,
      standalonePassage,
    };
  }
  const opts = item.options || ['', '', '', ''];
  const correctIdx = item.correctOptionIndex ?? 0;
  const shuffledOptions = shuffle(
    opts.map((text, idx) => ({ text, isCorrect: idx === correctIdx }))
  );
  return {
    id: item.id,
    uid,
    isReplacement: true,
    kind: 'choice',
    skillTag: item.badge,
    targetPage: 1,
    rereadLabel: `Read "${item.title}" carefully.`,
    prompt: item.prompt,
    options: opts,
    correctIndex: correctIdx,
    hint: item.hint,
    explanation: item.explanation,
    shuffledOptions,
    standalonePassage,
  };
}

export function IReadyReadingModal({
  passage,
  cat,
  progress,
  context,
  levelTitle,
  starsEarned = 3,
  isDailyChallenge = false,
  realmChestAwarded = false,
  challengeRank,
  onComplete,
  onOpenModeSwitcher,
  onGoNextAction,
  nextActionLabel,
  onClose,
}: IReadyReadingModalProps) {
  const ownerName = progress.ownerProfile.name || 'Jessica';
  const isBossChallenge = context === 'level_up_challenge';
  const canDismiss = context === 'practice' || context === 'level_up_challenge';

  const [stage, setStage] = useState<ModalStage>('read');
  const [pageIdx, setPageIdx] = useState(0); // 0-indexed into passage.pages
  const [visitedPages, setVisitedPages] = useState<Record<number, boolean>>({ 0: true });
  const [pageReadSettling, setPageReadSettling] = useState(true);

  // Question queue (appends a brand-new replacement question whenever a child misses 2 tries!)
  const [questionQueue, setQuestionQueue] = useState<QueuedQuestion[]>(() =>
    passage.questions.map((q, idx) => buildQueuedQuestion(q, `rq-${idx}`, false))
  );
  const usedReplacementIdsRef = useRef<Set<string>>(new Set());
  const replacementNonceRef = useRef(0);

  const [qIdx, setQIdx] = useState(0);
  const [firstTryOnCurrent, setFirstTryOnCurrent] = useState(true);
  const [firstTryCount, setFirstTryCount] = useState(0);
  const firstTryCountRef = useRef(0);
  const solvedCountRef = useRef(0);
  const [streak, setStreak] = useState(0);
  const [bonusCoins, setBonusCoins] = useState(0);
  const bonusCoinsRef = useRef(0);

  // Interactive evidence selection for `tap_sentence` questions
  const [selectedSentenceIdx, setSelectedSentenceIdx] = useState<number | null>(null);
  const [wrongSentenceIdxs, setWrongSentenceIdxs] = useState<number[]>([]);
  // Eliminated options for `choice` questions
  const [eliminatedChoices, setEliminatedChoices] = useState<string[]>([]);
  // Locked out after 2 wrong tries -> must answer a brand-new replacement question!
  const [failedOut, setFailedOut] = useState(false);

  // Anti-spam protection (read-first brief focus + hint-reading pause — ZERO visible countdown clocks)
  const [readingLock, setReadingLock] = useState(false);
  const [hintPause, setHintPause] = useState(false);
  const [awaitingManualNext, setAwaitingManualNext] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: 'idle' | 'wrong' | 'failed_out' | 'right';
    message: string;
  }>({ kind: 'idle', message: '' });

  const [finalOutcome, setFinalOutcome] = useState<{
    scoreDelta: number;
    totalCoins: number;
    passedChallenge: boolean;
  } | null>(null);

  const settleTimerRef = useRef<number | null>(null);
  const readLockTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const advanceTimerRef = useRef<number | null>(null);

  const currentQ = questionQueue[qIdx];
  const isStandaloneReplacement = stage === 'questions' && Boolean(currentQ?.standalonePassage);
  const currentPage =
    isStandaloneReplacement && currentQ?.standalonePassage
      ? {
          pageNumber: 1,
          heading: currentQ.standalonePassage.title,
          sentences: currentQ.standalonePassage.sentences,
        }
      : passage.pages[pageIdx] || passage.pages[0];
  const allPagesVisited = passage.pages.every((_, idx) => visitedPages[idx]);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
      if (readLockTimerRef.current !== null) window.clearTimeout(readLockTimerRef.current);
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
      if (advanceTimerRef.current !== null) window.clearTimeout(advanceTimerRef.current);
      stopSpeech();
    };
  }, []);

  // Gentle 1.0s reading settle whenever turning a page in Read Stage so kids actually glance at each page
  useEffect(() => {
    if (stage !== 'read') return;
    if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
    setPageReadSettling(true);
    settleTimerRef.current = window.setTimeout(() => {
      setPageReadSettling(false);
    }, 950);
  }, [stage, pageIdx]);

  // Auto-navigate book to the question's target page & apply brief Read-First lock on new question
  useEffect(() => {
    if (stage !== 'questions' || !currentQ) return;
    if (readLockTimerRef.current !== null) window.clearTimeout(readLockTimerRef.current);
    if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);

    if (!currentQ.standalonePassage && typeof currentQ.targetPage === 'number') {
      const targetIdx = Math.max(0, Math.min(passage.pages.length - 1, currentQ.targetPage - 1));
      setPageIdx(targetIdx);
    }

    setSelectedSentenceIdx(null);
    setWrongSentenceIdxs([]);
    setEliminatedChoices([]);
    setFailedOut(false);
    setHintPause(false);
    setAwaitingManualNext(false);
    setFeedback({ kind: 'idle', message: '' });

    setReadingLock(true);
    readLockTimerRef.current = window.setTimeout(() => {
      setReadingLock(false);
    }, 1050);
  }, [stage, qIdx, currentQ?.uid, passage.pages.length]);

  const handleTurnPage = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(passage.pages.length - 1, nextIdx));
    stopSpeech();
    setPageIdx(clamped);
    setVisitedPages((prev) => ({ ...prev, [clamped]: true }));
    if (stage === 'questions') {
      setSelectedSentenceIdx(null);
    }
  };

  const handleSpeak = (text: string) => {
    unlockSpeechOnGesture();
    speakText(text, 0.92);
  };

  const handleStartQuestions = () => {
    if (!allPagesVisited || pageReadSettling) return;
    stopSpeech();
    playBattleSfx('correct');
    setStage('questions');
    setQIdx(0);
    setFirstTryOnCurrent(true);
  };

  const triggerHintPause = () => {
    if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    setHintPause(true);
    hintTimerRef.current = window.setTimeout(() => {
      setHintPause(false);
    }, 2200);
  };

  const handleTwoStrikesOut = () => {
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
    setHintPause(false);
    setFailedOut(true);
    setStreak(0);
    setFirstTryOnCurrent(false);

    // Queue a brand-new replacement reading question so guessing can never pass!
    replacementNonceRef.current += 1;
    const replacementItem = pickReplacementMiniReading(
      passage.genre,
      progress.readingProfile.ireadyScore,
      usedReplacementIdsRef.current,
      replacementNonceRef.current + Math.floor(Math.random() * 7),
      currentQ?.id
    );
    const replacementQ = buildReplacementReadingQuestion(
      replacementItem,
      `rep-${replacementNonceRef.current}-${Date.now()}`
    );
    setQuestionQueue((prev) => [...prev, replacementQ]);

    const rightAnswerLabel =
      currentQ.kind === 'choice'
        ? currentQ.options[currentQ.correctIndex]
        : currentPage.sentences[currentQ.correctSentenceIndex] || '';

    setFeedback({
      kind: 'failed_out',
      message: `2 wrong tries! The right answer was: "${rightAnswerLabel}" — ${currentQ.explanation}`,
    });
    setAwaitingManualNext(true);
  };

  const moveToNextQuestion = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    stopSpeech();
    setAwaitingManualNext(false);
    setFeedback({ kind: 'idle', message: '' });

    if (qIdx < questionQueue.length - 1) {
      setQIdx((i) => i + 1);
      setFirstTryOnCurrent(true);
    } else {
      playBattleSfx('victory');
      const totalInitial = passage.questions.length;
      const firstTries = firstTryCountRef.current;
      const passedChallenge = isBossChallenge
        ? firstTries >= Math.max(1, totalInitial - 1)
        : true;
      const scoreDelta = isBossChallenge
        ? passedChallenge
          ? challengeRank?.scoreBoost || 10
          : 4
        : firstTries >= totalInitial
          ? 5
          : 3;
      const totalCoins =
        bonusCoinsRef.current +
        (isBossChallenge
          ? passedChallenge
            ? challengeRank?.rewardCoins || 45
            : 18
          : isDailyChallenge
            ? 50
            : context === 'practice'
              ? 50
              : 18);

      setFinalOutcome({ scoreDelta, totalCoins, passedChallenge });
      onComplete({
        passageId: passage.id,
        correctCount: Math.max(totalInitial, solvedCountRef.current),
        firstTryCount: firstTries,
        totalInitialQuestions: totalInitial,
        bonusCoins: bonusCoinsRef.current,
        scoreDelta,
        passedChallenge,
      });
      setStage('celebrate');
    }
  };

  const handleCorrectAnswer = (explanation: string) => {
    playBattleSfx('correct');
    solvedCountRef.current += 1;
    const gotFirstTry = firstTryOnCurrent;
    const perFirstTry = isBossChallenge ? 8 : isDailyChallenge ? 8 : 5;

    if (gotFirstTry) {
      if (!currentQ.isReplacement) {
        firstTryCountRef.current += 1;
        setFirstTryCount(firstTryCountRef.current);
      }
      setStreak((s) => s + 1);
      bonusCoinsRef.current += perFirstTry;
      setBonusCoins(bonusCoinsRef.current);
      setFeedback({
        kind: 'right',
        message: `Spot on! +${perFirstTry} Star Coins! ${explanation}`,
      });
      advanceTimerRef.current = window.setTimeout(() => {
        moveToNextQuestion();
      }, 1250);
    } else {
      setFeedback({
        kind: 'right',
        message: `Nice recovery on your 2nd try! ${explanation}`,
      });
      setAwaitingManualNext(true);
    }
  };

  const handleCheckTappedSentence = () => {
    if (
      !currentQ ||
      currentQ.kind !== 'tap_sentence' ||
      selectedSentenceIdx === null ||
      feedback.kind === 'right' ||
      failedOut ||
      readingLock ||
      hintPause
    ) {
      return;
    }
    const isOnRightPage = isStandaloneReplacement || currentPage.pageNumber === currentQ.targetPage;
    if (!isOnRightPage) {
      handleTurnPage(currentQ.targetPage - 1);
      return;
    }
    if (selectedSentenceIdx === currentQ.correctSentenceIndex) {
      handleCorrectAnswer(currentQ.explanation);
    } else {
      playBattleSfx('hurt');
      const nextWrong = wrongSentenceIdxs.includes(selectedSentenceIdx)
        ? wrongSentenceIdxs
        : [...wrongSentenceIdxs, selectedSentenceIdx];
      setWrongSentenceIdxs(nextWrong);
      setSelectedSentenceIdx(null);
      setFirstTryOnCurrent(false);
      setStreak(0);

      if (nextWrong.length >= 2) {
        handleTwoStrikesOut();
      } else {
        triggerHintPause();
        setFeedback({
          kind: 'wrong',
          message: `1 try left! ${cat.name} whispers: "${currentQ.hint}"`,
        });
      }
    }
  };

  const handlePickChoice = (opt: { text: string; isCorrect: boolean }) => {
    if (
      !currentQ ||
      currentQ.kind !== 'choice' ||
      feedback.kind === 'right' ||
      failedOut ||
      readingLock ||
      hintPause ||
      eliminatedChoices.includes(opt.text)
    ) {
      return;
    }
    if (opt.isCorrect) {
      handleCorrectAnswer(currentQ.explanation);
    } else {
      playBattleSfx('hurt');
      const nextEliminated = [...eliminatedChoices, opt.text];
      setEliminatedChoices(nextEliminated);
      setFirstTryOnCurrent(false);
      setStreak(0);

      if (nextEliminated.length >= 2) {
        handleTwoStrikesOut();
      } else {
        triggerHintPause();
        setFeedback({
          kind: 'wrong',
          message: `1 try left! ${cat.name} whispers: "${currentQ.hint}"`,
        });
      }
    }
  };

  const genreLabel =
    passage.genre === 'informational' ? 'Informational Text' : 'Literature Reading';
  const isTapSentenceOnTargetPage =
    stage === 'questions' &&
    currentQ?.kind === 'tap_sentence' &&
    (isStandaloneReplacement || currentPage.pageNumber === currentQ.targetPage);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231b]/75 p-2.5 backdrop-blur-xs sm:p-5">
      <div className="anim-pop-in flex max-h-[95dvh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-[#2d8553]/40 bg-[#1e7844] text-white shadow-2xl">
        {/* Top Reading Studio Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 bg-[#165d34] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex shrink-0 -space-x-2">
              <div className="h-10 w-10 overflow-hidden rounded-full border-2 border-white bg-[#fffdf9]">
                <OwnerAvatar
                  profile={progress.ownerProfile}
                  variant="portrait"
                  className="h-full w-full"
                />
              </div>
              <div className="h-10 w-10 overflow-hidden rounded-full border-2 border-white bg-[#fffdf9] p-0.5">
                <DressedCatPortrait
                  cat={cat}
                  equipped={progress.equippedAccessories}
                  className="h-full w-full"
                />
              </div>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-x-2 text-xs font-bold text-[#bbf7d0]">
                <span>
                  {isBossChallenge
                    ? `Level-Up Challenge · Rank Lv.${challengeRank?.level || 1}`
                    : context === 'den_break'
                      ? 'Clan Den Reading Break'
                      : context === 'game_gate'
                        ? `${levelTitle || 'Adventure'} · i-Ready Gate`
                        : 'i-Ready Reading Practice'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{genreLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-num">i-Ready ~{passage.approxScore}</span>
              </div>
              <h2 className="font-display text-base font-bold text-white sm:text-lg">
                {isStandaloneReplacement && currentQ?.standalonePassage
                  ? currentQ.standalonePassage.title
                  : passage.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {stage === 'questions' && streak >= 2 && (
              <span className="inline-flex items-center gap-1 rounded-xl bg-[#fef3c7] px-2.5 py-1 text-xs font-bold text-[#92400e]">
                <Flame className="h-3.5 w-3.5 fill-[#f59e0b] text-[#d97706]" />
                {streak} Streak
              </span>
            )}
            {stage !== 'celebrate' && (
              <span className="font-num text-xs font-bold text-white/90">
                {stage === 'read'
                  ? `Page ${currentPage.pageNumber}/${passage.pages.length}`
                  : `Q ${qIdx + 1}/${questionQueue.length}`}
              </span>
            )}
            {onOpenModeSwitcher && stage !== 'celebrate' && (
              <button
                type="button"
                onClick={onOpenModeSwitcher}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-white/25"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Switch Mode
              </button>
            )}
            {canDismiss && stage !== 'celebrate' && (
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  onClose();
                }}
                aria-label="Close reading modal"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/20 text-white hover:bg-black/35"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* STAGE 1 & 2: AUTHENTIC SPLIT-SCREEN i-READY BOOK READER + PROMPT PANEL */}
        {stage !== 'celebrate' ? (
          <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 lg:grid-cols-[1.15fr_0.85fr] lg:overflow-hidden sm:p-5">
            {/* LEFT BOOK PAGE CARD (Directly inspired by real i-Ready Reading Diagnostic!) */}
            <div className="flex flex-col justify-between rounded-3xl bg-[#f7f4ec] p-5 text-[#1e1b24] shadow-xl sm:p-7">
              <div className="overflow-y-auto">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5dfd2] pb-3">
                  <div>
                    <div className="text-xs font-bold text-[#1e7844]">
                      {isStandaloneReplacement && currentQ?.standalonePassage
                        ? `New Replacement Passage · ${currentQ.standalonePassage.topicTag}`
                        : `Page ${currentPage.pageNumber} of ${passage.pages.length} · ${passage.topicTag}`}
                    </div>
                    {currentPage.heading && (
                      <h3 className="font-display mt-0.5 text-lg font-bold text-[#1e1b24]">
                        {currentPage.heading}
                      </h3>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleSpeak(
                        `${currentPage.heading ? currentPage.heading + '. ' : ''}${currentPage.sentences.join(' ')}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#dcd4c4] bg-white px-3 py-1.5 text-xs font-bold text-[#1e1b24] transition-colors hover:border-[#1e7844] hover:text-[#1e7844]"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#1e7844]" />
                    Read Page
                  </button>
                </div>

                {/* Hint bar when tapping evidence sentences */}
                {isTapSentenceOnTargetPage && feedback.kind !== 'right' && !failedOut && (
                  <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-[#fef9c3] px-3 py-2 text-xs font-bold text-[#854d0e]">
                    <Highlighter className="h-3.5 w-3.5 shrink-0 text-[#ca8a04]" />
                    <span>Tap any sentence below to highlight your evidence, then click Check!</span>
                  </div>
                )}

                {/* Passage Text (Each sentence individually interactive during tap_sentence!) */}
                <div className="mt-4 text-lg leading-[1.85] font-normal text-[#1e1b24] sm:text-[19px]">
                  {currentPage.sentences.map((sentence, sIdx) => {
                    const isSelected = isTapSentenceOnTargetPage && selectedSentenceIdx === sIdx;
                    const isWrong = isTapSentenceOnTargetPage && wrongSentenceIdxs.includes(sIdx);
                    const isRight =
                      isTapSentenceOnTargetPage &&
                      (feedback.kind === 'right' || failedOut) &&
                      currentQ?.kind === 'tap_sentence' &&
                      sIdx === currentQ.correctSentenceIndex;

                    if (isTapSentenceOnTargetPage) {
                      const disabled =
                        feedback.kind === 'right' || failedOut || readingLock || hintPause || isWrong;
                      return (
                        <button
                          key={sIdx}
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            if (disabled) return;
                            playBattleSfx('correct');
                            setSelectedSentenceIdx(sIdx);
                          }}
                          className={`mr-1.5 inline cursor-pointer rounded-lg px-1.5 py-0.5 text-left transition-colors ${
                            isRight
                              ? 'bg-[#bbf7d0] font-semibold text-[#14532d] ring-2 ring-[#16a34a]'
                              : isSelected
                                ? 'bg-[#fef08a] font-semibold text-[#1e1b24] ring-2 ring-[#d97706]'
                                : isWrong
                                  ? 'bg-[#efeae0] text-[#9b9286] line-through opacity-65'
                                  : readingLock || hintPause
                                    ? 'cursor-wait opacity-80'
                                    : 'hover:bg-[#fde68a]/45'
                          }`}
                        >
                          {sentence}
                        </button>
                      );
                    }

                    return (
                      <span key={sIdx} className="mr-1.5 inline">
                        {sentence}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Authentic Bottom Page Switcher (< 1 2 3 >) matching the i-Ready screenshot */}
              {!isStandaloneReplacement && (
                <div className="mt-6 flex items-center justify-between border-t border-[#e5dfd2] pt-4">
                  <button
                    type="button"
                    disabled={pageIdx === 0}
                    onClick={() => handleTurnPage(pageIdx - 1)}
                    aria-label="Previous page"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1e1b24] text-white transition-opacity hover:bg-[#373242] disabled:bg-[#d6cfc2] disabled:text-[#8f877b]"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>

                  <div className="flex items-center gap-3">
                    {passage.pages.map((p, idx) => {
                      const active = idx === pageIdx;
                      const visited = visitedPages[idx];
                      return (
                        <button
                          key={p.pageNumber}
                          type="button"
                          onClick={() => handleTurnPage(idx)}
                          className={`font-num flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition-all ${
                            active
                              ? 'bg-[#1e1b24] text-white shadow-xs'
                              : visited
                                ? 'bg-[#e6dfd1] text-[#1e1b24] hover:bg-[#d8cfc0]'
                                : 'text-[#6e675e] hover:bg-[#e6dfd1]'
                          }`}
                        >
                          {p.pageNumber}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={pageIdx >= passage.pages.length - 1}
                    onClick={() => handleTurnPage(pageIdx + 1)}
                    aria-label="Next page"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1e1b24] text-white transition-opacity hover:bg-[#373242] disabled:bg-[#d6cfc2] disabled:text-[#8f877b]"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              )}
            </div>

            {/* RIGHT INTERACTIVE PROMPT & COACHING PANEL */}
            <div className="flex flex-col justify-between gap-4 overflow-y-auto rounded-3xl bg-[#166237] p-5 shadow-inner sm:p-6">
              {stage === 'read' ? (
                <div className="flex flex-1 flex-col justify-between gap-5">
                  <div className="space-y-4">
                    {isBossChallenge && challengeRank && (
                      <div className="rounded-2xl border border-[#fde68a]/40 bg-[#114b2a] p-4">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#fde68a]">
                          <Award className="h-4 w-4" />
                          <span>
                            Rank Lv.{challengeRank.level} → Lv.{Math.min(10, challengeRank.level + 1)} Boss
                            Challenge
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-white">
                          Read carefully and nail the questions to boost your i-Ready score by{' '}
                          <span className="text-[#fde68a]">+{challengeRank.scoreBoost} pts</span> and unlock:{' '}
                          <span className="underline">{challengeRank.unlockLabel}</span>!
                        </p>
                      </div>
                    )}

                    <div className="rounded-2xl bg-[#eef6f0] p-5 text-[#1e1b24] shadow-md">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#1e7844]">
                        <BookOpen className="h-4 w-4" />
                        <span>Step 1 · Read All {passage.pages.length} Pages</span>
                      </div>
                      <h3 className="font-display mt-2 text-xl font-bold text-[#1e1b24]">
                        Read with {cat.name} before answering!
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#46424d]">
                        Flip through Pages 1, 2, and 3 on the left. You can tap{' '}
                        <strong>Read Page</strong> anytime to hear the story aloud, and you can always flip
                        back to check evidence during the questions!
                      </p>

                      {/* Page Checkmarks */}
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        {passage.pages.map((p, idx) => {
                          const seen = Boolean(visitedPages[idx]);
                          return (
                            <button
                              key={p.pageNumber}
                              type="button"
                              onClick={() => handleTurnPage(idx)}
                              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                                seen
                                  ? 'bg-[#dcfce7] text-[#166534]'
                                  : 'bg-white text-[#64606b] ring-1 ring-[#d6d3cb] hover:bg-[#f7f4ec]'
                              }`}
                            >
                              {seen && <Check className="h-3.5 w-3.5" />}
                              Page {p.pageNumber}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {!allPagesVisited ? (
                      <button
                        type="button"
                        disabled={pageReadSettling}
                        onClick={() => handleTurnPage(pageIdx + 1)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#f59e0b] px-5 py-3.5 text-base font-bold text-[#1e1b24] shadow-md transition-transform hover:bg-[#fbbf24] active:scale-[0.99] disabled:opacity-60"
                      >
                        {pageReadSettling
                          ? `Reading Page ${currentPage.pageNumber}...`
                          : `Turn to Page ${currentPage.pageNumber + 1}`}
                        <ArrowRight className="h-5 w-5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={pageReadSettling}
                        onClick={handleStartQuestions}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#fde047] px-5 py-3.5 text-base font-bold text-[#1e1b24] shadow-md transition-transform hover:bg-[#fef08a] active:scale-[0.99] disabled:opacity-60"
                      >
                        <Sparkles className="h-5 w-5 text-[#b45309]" />
                        {pageReadSettling
                          ? `Finishing Page ${currentPage.pageNumber}...`
                          : `Start ${passage.questions.length} i-Ready Questions`}
                        <ArrowRight className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                </div>
              ) : currentQ ? (
                /* STAGE 2: QUESTIONS PANEL */
                <div className="flex flex-1 flex-col justify-between gap-4">
                  <div className="space-y-3.5">
                    {currentQ.isReplacement && (
                      <div className="flex items-center gap-2 rounded-2xl bg-[#fef3c7] px-3.5 py-2.5 text-xs font-bold text-[#92400e]">
                        <RotateCcw className="h-4 w-4 shrink-0" />
                        <span>New Replacement Question! Read the fresh passage on the left carefully.</span>
                      </div>
                    )}

                    {/* Authentic Light Prompt Box (Just like the i-Ready screenshot!) */}
                    <div className="rounded-2xl bg-[#eaf3ec] p-5 text-[#1e1b24] shadow-md">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#166534]">
                          {currentQ.skillTag}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleSpeak(
                              `${currentQ.rereadLabel ? currentQ.rereadLabel + ' ' : ''}${currentQ.prompt}`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-[#1e7844] shadow-2xs hover:bg-[#f7f4ec]"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Listen
                        </button>
                      </div>

                      {currentQ.rereadLabel && (
                        <div className="mt-2 text-base font-bold text-[#1e1b24]">
                          {currentQ.rereadLabel}
                        </div>
                      )}
                      <p className="mt-1.5 text-base font-semibold leading-snug text-[#1e1b24] sm:text-lg">
                        {currentQ.prompt}
                      </p>

                      {readingLock && (
                        <div className="mt-3 flex items-center gap-1.5 text-xs font-bold text-[#1e7844]">
                          <BookOpen className="h-3.5 w-3.5 animate-pulse" />
                          <span>Read the question and check the text carefully...</span>
                        </div>
                      )}
                    </div>

                    {/* Interactive Answer Area */}
                    {currentQ.kind === 'tap_sentence' ? (
                      <div className="space-y-3">
                        {!isStandaloneReplacement && currentPage.pageNumber !== currentQ.targetPage ? (
                          <button
                            type="button"
                            onClick={() => handleTurnPage(currentQ.targetPage - 1)}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#fde047] px-4 py-3 text-sm font-bold text-[#1e1b24] hover:bg-[#fef08a]"
                          >
                            Jump to Page {currentQ.targetPage} to Tap a Sentence
                          </button>
                        ) : (
                          <>
                            <div className="rounded-2xl border border-white/20 bg-white/10 p-3.5 text-sm text-white">
                              <div className="text-xs font-bold text-[#bbf7d0]">
                                Your Selected Sentence:
                              </div>
                              <p className="mt-1 font-medium leading-relaxed text-white">
                                {selectedSentenceIdx !== null
                                  ? `“${currentPage.sentences[selectedSentenceIdx]}”`
                                  : isStandaloneReplacement
                                    ? 'Tap ONE sentence in the passage on the left to highlight it here.'
                                    : `Tap ONE sentence on Page ${currentQ.targetPage} to highlight it here.`}
                              </p>
                            </div>

                            {feedback.kind !== 'right' && !failedOut && (
                              <button
                                type="button"
                                disabled={
                                  selectedSentenceIdx === null || readingLock || hintPause
                                }
                                onClick={handleCheckTappedSentence}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#fde047] px-5 py-3.5 text-base font-bold text-[#1e1b24] shadow-md transition-transform hover:bg-[#fef08a] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-white/25 disabled:text-white/60"
                              >
                                <Check className="h-5 w-5" />
                                Check My Sentence
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    ) : (
                      /* Multiple Choice Question with Page Still Open on Left */
                      <div className="space-y-2.5">
                        {(currentQ.shuffledOptions || []).map((opt) => {
                          const isWrong = eliminatedChoices.includes(opt.text);
                          const isRight = (feedback.kind === 'right' || failedOut) && opt.isCorrect;
                          const isPaused = !failedOut && !isWrong && !isRight && (readingLock || hintPause);
                          return (
                            <button
                              key={opt.text}
                              type="button"
                              disabled={
                                feedback.kind === 'right' ||
                                failedOut ||
                                isWrong ||
                                readingLock ||
                                hintPause
                              }
                              onClick={() => handlePickChoice(opt)}
                              className={`w-full rounded-2xl border-2 px-4 py-3 text-left text-sm font-bold transition-all ${
                                isRight
                                  ? 'border-[#86efac] bg-[#dcfce7] text-[#14532d]'
                                  : isWrong
                                    ? 'border-white/15 bg-black/20 text-white/45 line-through'
                                    : isPaused
                                      ? 'cursor-wait border-white/20 bg-white/80 text-[#5d5368] opacity-75'
                                      : 'border-white/80 bg-white text-[#1e1b24] shadow-xs hover:border-[#fde047] hover:bg-[#fefce8]'
                              }`}
                            >
                              {opt.text}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Cat Coaching Hint / 2-Strike Lockout / Correct Explanation Banner */}
                  {feedback.kind !== 'idle' && (
                    <div
                      className={`rounded-2xl border p-4 text-sm font-semibold ${
                        feedback.kind === 'right'
                          ? 'border-[#86efac] bg-[#dcfce7] text-[#14532d]'
                          : feedback.kind === 'failed_out'
                            ? 'border-[#fda4af] bg-[#fff1f2] text-[#9f1239]'
                            : 'border-[#fcd34d] bg-[#fef3c7] text-[#92400e]'
                      }`}
                    >
                      <div>{feedback.message}</div>
                      {feedback.kind === 'wrong' && hintPause && (
                        <div className="mt-1 text-xs font-bold text-[#b45309]">
                          🐾 Read {cat.name}’s hint carefully — 1 last try unlocks in a moment!
                        </div>
                      )}
                      {awaitingManualNext && (
                        <button
                          type="button"
                          onClick={moveToNextQuestion}
                          className={`mt-3 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white ${
                            failedOut
                              ? 'bg-[#be123c] hover:bg-[#9f1239]'
                              : 'bg-[#166534] hover:bg-[#14532d]'
                          }`}
                        >
                          {failedOut ? 'Answer a New Question' : 'Got It! Continue'}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          /* STAGE 3: CELEBRATE PASSAGE COMPLETION / LEVEL-UP UNLOCK! */
          <div className="overflow-y-auto bg-[#faf6f0] p-6 text-center text-[#292130] sm:p-10">
            <div className="mx-auto max-w-xl">
              <div className="flex justify-center gap-2">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`h-9 w-9 ${
                      n <= starsEarned
                        ? 'fill-[#f59e0b] text-[#d97706]'
                        : 'fill-transparent text-[#d6cbbd]'
                    }`}
                  />
                ))}
              </div>

              <div className="mt-3 text-xs font-bold text-[#1e7844]">
                {genreLabel} Complete · {firstTryCount}/{passage.questions.length} First-Try Mastery
              </div>

              <h3 className="font-display mt-1 text-3xl font-bold text-[#292130]">
                {isBossChallenge && finalOutcome?.passedChallenge
                  ? `Level Up! Welcome to Rank Lv.${Math.min(10, (challengeRank?.level || 1) + 1)}!`
                  : isBossChallenge
                    ? `Great Effort, ${ownerName}!`
                    : `Awesome Reading, ${ownerName}!`}
              </h3>

              <p className="mt-2 text-sm text-[#5d5368]">
                You read <strong>“{passage.title}”</strong>, cited text evidence like a real i-Ready
                pro, and boosted your i-Ready Reading Score by{' '}
                <span className="font-num font-bold text-[#1e7844]">
                  +{finalOutcome?.scoreDelta || 4} pts
                </span>{' '}
                (now <span className="font-num font-bold">{progress.readingProfile.ireadyScore}</span>)!
              </p>

              {/* Level-Up Reward Treasure Box */}
              {isBossChallenge && finalOutcome?.passedChallenge && challengeRank && (
                <div className="mt-5 rounded-2xl border-2 border-[#f59e0b]/50 bg-[#fffbeb] p-5 text-center shadow-xs">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#b45309]">
                    <Gift className="h-4 w-4" />
                    LEVEL-UP TREASURE UNLOCKED!
                  </div>
                  <div className="font-display mt-1 text-xl font-bold text-[#292130]">
                    {challengeRank.unlockLabel}
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#785a28]">
                    Also earned +{challengeRank.rewardCatXp} Cat Growth XP for {cat.name}!
                  </div>
                </div>
              )}

              {isBossChallenge && !finalOutcome?.passedChallenge && (
                <div className="mt-4 rounded-2xl border border-[#6d4c9c]/30 bg-[#f5f0ff] p-4 text-xs font-semibold text-[#4c2e83]">
                  To Level Up, aim for at least {Math.max(1, passage.questions.length - 1)} first-try
                  answers! You still earned +{finalOutcome?.totalCoins || 18} Star Coins &amp; +4 i-Ready
                  points — try the Level-Up Challenge again whenever you’re ready!
                </div>
              )}

              {realmChestAwarded && (
                <div className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-[#2c8a67]/40 bg-[#ecfdf5] px-4 py-2.5 text-sm font-bold text-[#1e5c45]">
                  <Gift className="h-4 w-4 text-[#2c8a67]" />
                  Realm Champion Chest Opened! +50 Bonus Star Coins!
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {onGoNextAction && (
                  <button
                    type="button"
                    onClick={onGoNextAction}
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#1e7844] px-6 py-3 text-sm font-bold text-white hover:bg-[#165d34]"
                  >
                    {nextActionLabel || 'Continue Adventure'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="whitespace-nowrap rounded-xl border border-[#e6dccf] bg-white px-5 py-3 text-sm font-semibold text-[#292130] hover:bg-[#f3ece2]"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
