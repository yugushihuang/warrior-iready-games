import {
  ArrowRight,
  BookOpen,
  Check,
  Flame,
  Gift,
  HelpCircle,
  Puzzle,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  Wand2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  ACCESSORIES,
  ALL_GATE_WORDS,
  AdventureLevel,
  AdventureProgress,
  AdventureWord,
  COMPANION_KITS,
  pickSmartGateWords,
} from '../data/adventureData';
import { ChallengeRankInfo } from '../data/ireadyReadingBank';
import {
  ALL_IREADY_SKILL_QUESTIONS,
  IReadySkillQuestion,
  pickFreshGateSkills,
} from '../data/ireadySkillBank';
import { WordMemoryRecord } from '../data/memoryEngine';
import { WarriorCat } from '../types';
import {
  playBattleSfx,
  speakText,
  stopSpeech,
  unlockSpeechOnGesture,
} from '../utils/audioAndIcon';
import { DressedCatPortrait } from './DressedCatPortrait';

interface WordGateModalProps {
  level: AdventureLevel;
  starsEarned: number;
  isDailyChallenge?: boolean;
  isFromDen?: boolean;
  isBossChallenge?: boolean;
  challengeRank?: ChallengeRankInfo;
  realmChestAwarded?: boolean;
  cat: WarriorCat;
  equipped: AdventureProgress['equippedAccessories'];
  seenWordIds: Record<string, boolean>;
  wordMemory: Record<string, WordMemoryRecord>;
  targetTier: 1 | 2 | 3;
  answeredSkillIds: Record<string, boolean>;
  onMarkLearned: (wordIds: string[], skillIds: string[]) => void;
  onWordMemoryResult?: (wordId: string, wasFirstTryCorrect: boolean) => void;
  onRecordMistake?: (wordId?: string, skillId?: string) => void;
  onGatePassed: (
    wordIds: string[],
    skillQuestionIds: string[],
    streakBonusCoins: number
  ) => void;
  onOpenModeSwitcher?: () => void;
  onGoNextLevel: () => void;
  onGoStudio: () => void;
  onCloseToMap: () => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlightedSentence(sentence: string, highlightWord?: string) {
  if (!highlightWord) return sentence;
  const regex = new RegExp(`(${escapeRegExp(highlightWord)})`, 'i');
  const parts = sentence.split(regex);
  return parts.map((part, idx) =>
    part.toLowerCase() === highlightWord.toLowerCase() ? (
      <span
        key={idx}
        className="font-bold text-[#d94b75] underline decoration-[#d94b75]/60 decoration-2 underline-offset-4"
      >
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

/**
 * Checks whether a tapped word token in the story matches the target study word
 * (case-insensitive, stripping punctuation, and accepting close stems like brave/bravely or glow/glowed).
 */
function tokenMatchesTarget(rawToken: string, targetWord: string): boolean {
  const cleanToken = rawToken.toLowerCase().replace(/[^a-z'-]/g, '');
  const cleanTarget = targetWord.toLowerCase().replace(/[^a-z'-]/g, '');
  if (!cleanToken || !cleanTarget) return false;
  if (cleanToken === cleanTarget) return true;
  if (cleanTarget.length >= 4 && cleanToken.startsWith(cleanTarget.slice(0, cleanTarget.length - 1))) {
    return true;
  }
  if (cleanToken.length >= 4 && cleanTarget.startsWith(cleanToken)) {
    return true;
  }
  return false;
}

type GateStage = 'memorize' | 'quiz' | 'celebrate';

type QuizStep =
  | { uid: string; isReplacement?: boolean; kind: 'meaning'; word: AdventureWord; options: string[] }
  | { uid: string; isReplacement?: boolean; kind: 'spell'; word: AdventureWord }
  | { uid: string; isReplacement?: boolean; kind: 'cloze'; word: AdventureWord; options: string[] }
  | { uid: string; isReplacement?: boolean; kind: 'skill'; skill: IReadySkillQuestion; options: string[] };

function buildInitialQuizSteps(
  words: AdventureWord[],
  skills: IReadySkillQuestion[]
): QuizStep[] {
  const w0 = words[0];
  const w1 = words[1] || w0;
  const w2 = words[2] || w0;
  const w3 = words[3] || w1;
  const s0 = skills[0];
  const s1 = skills[1] || s0;
  const s2 = skills[2] || s0;
  const s3 = skills[3] || s1;

  return [
    { uid: 'q0', kind: 'meaning', word: w0, options: shuffle([w0.kidDef, ...w0.distractorDefs]) },
    { uid: 'q1', kind: 'spell', word: w1 },
    { uid: 'q2', kind: 'cloze', word: w2, options: shuffle([w2.word, ...w2.distractorWords]) },
    {
      uid: 'q3',
      kind: 'skill',
      skill: s0,
      options: shuffle([s0.correctAnswer, ...s0.distractors]),
    },
    { uid: 'q4', kind: 'meaning', word: w3, options: shuffle([w3.kidDef, ...w3.distractorDefs]) },
    { uid: 'q5', kind: 'spell', word: w0 },
    {
      uid: 'q6',
      kind: 'skill',
      skill: s1,
      options: shuffle([s1.correctAnswer, ...s1.distractors]),
    },
    {
      uid: 'q7',
      kind: 'skill',
      skill: s2,
      options: shuffle([s2.correctAnswer, ...s2.distractors]),
    },
    {
      uid: 'q8',
      kind: 'skill',
      skill: s3,
      options: shuffle([s3.correctAnswer, ...s3.distractors]),
    },
  ];
}

function buildReplacementQuizStep(
  failedStep: QuizStep,
  usedWordIds: Set<string>,
  usedSkillIds: Set<string>,
  uid: string
): QuizStep {
  if (failedStep.kind === 'skill') {
    const freshSkills = ALL_IREADY_SKILL_QUESTIONS.filter(
      (s) => !usedSkillIds.has(s.id) && s.id !== failedStep.skill.id
    );
    const pool =
      freshSkills.length > 0
        ? freshSkills
        : ALL_IREADY_SKILL_QUESTIONS.filter((s) => s.id !== failedStep.skill.id);
    const nextSkill = pool[Math.floor(Math.random() * pool.length)] || failedStep.skill;
    usedSkillIds.add(nextSkill.id);
    return {
      uid,
      isReplacement: true,
      kind: 'skill',
      skill: nextSkill,
      options: shuffle([nextSkill.correctAnswer, ...nextSkill.distractors]),
    };
  }

  const freshWords = ALL_GATE_WORDS.filter(
    (w) => !usedWordIds.has(w.id) && w.id !== failedStep.word.id
  );
  const pool =
    freshWords.length > 0
      ? freshWords
      : ALL_GATE_WORDS.filter((w) => w.id !== failedStep.word.id);
  const nextWord = pool[Math.floor(Math.random() * pool.length)] || failedStep.word;
  usedWordIds.add(nextWord.id);

  if (failedStep.kind === 'meaning') {
    return {
      uid,
      isReplacement: true,
      kind: 'meaning',
      word: nextWord,
      options: shuffle([nextWord.kidDef, ...nextWord.distractorDefs]),
    };
  }
  if (failedStep.kind === 'cloze') {
    return {
      uid,
      isReplacement: true,
      kind: 'cloze',
      word: nextWord,
      options: shuffle([nextWord.word, ...nextWord.distractorWords]),
    };
  }
  return {
    uid,
    isReplacement: true,
    kind: 'spell',
    word: nextWord,
  };
}

export function WordGateModal({
  level,
  starsEarned,
  isDailyChallenge = false,
  isFromDen = false,
  isBossChallenge = false,
  challengeRank,
  realmChestAwarded = false,
  cat,
  equipped,
  seenWordIds,
  wordMemory,
  targetTier,
  answeredSkillIds,
  onMarkLearned,
  onWordMemoryResult,
  onRecordMistake,
  onGatePassed,
  onOpenModeSwitcher,
  onGoNextLevel,
  onGoStudio,
  onCloseToMap,
}: WordGateModalProps) {
  // Snapshot 4 smart words (blending Ebbinghaus forgetting-curve due reviews + adaptive new words)
  const [{ words, reviewWordIds }] = useState(() =>
    pickSmartGateWords(level, wordMemory, seenWordIds, targetTier, 4)
  );
  const [skills] = useState<IReadySkillQuestion[]>(() =>
    pickFreshGateSkills(level.id, answeredSkillIds, 4)
  );

  // Dynamic quiz queue — 2 wrong tries locks the question and adds a brand-new replacement question!
  const [quizQueue, setQuizQueue] = useState<QuizStep[]>(() =>
    buildInitialQuizSteps(words, skills)
  );
  const usedWordIdsRef = useRef<Set<string>>(new Set(words.map((w) => w.id)));
  const usedSkillIdsRef = useRef<Set<string>>(new Set(skills.map((s) => s.id)));
  const solvedWordIdsRef = useRef<Set<string>>(new Set());
  const solvedSkillIdsRef = useRef<Set<string>>(new Set());
  const replacementNonceRef = useRef(0);

  const [stage, setStage] = useState<GateStage>('memorize');

  // Stage 1: Study 4 fresh words + 2 Word Power rule cards = 6 interactive study cards
  const totalStudyCards = words.length + Math.min(2, skills.length);
  const [studyIdx, setStudyIdx] = useState(0);
  const [studyUnlocked, setStudyUnlocked] = useState(false);
  const [studyWrongTap, setStudyWrongTap] = useState<string | null>(null);

  // Stage 2: Engaged, anti-spam quiz trial (strict 2-strike rule)
  const [quizIdx, setQuizIdx] = useState(0);
  const [firstTryOnCurrent, setFirstTryOnCurrent] = useState(true);
  const [eliminatedOptions, setEliminatedOptions] = useState<string[]>([]);
  const [failedOut, setFailedOut] = useState(false);
  const [spellWrongTries, setSpellWrongTries] = useState(0);
  const [spellHintUses, setSpellHintUses] = useState(0);
  const [readingLock, setReadingLock] = useState(false);
  const [hintPause, setHintPause] = useState(false);
  const [awaitingManualNext, setAwaitingManualNext] = useState(false);
  const [streak, setStreak] = useState(0);
  const [streakBonusCoins, setStreakBonusCoins] = useState(0);
  const streakCoinsRef = useRef(0);
  const advanceTimerRef = useRef<number | null>(null);
  const readLockTimerRef = useRef<number | null>(null);
  const hintPauseTimerRef = useRef<number | null>(null);

  const [feedback, setFeedback] = useState<{
    kind: 'idle' | 'wrong' | 'failed_out' | 'right';
    message: string;
  }>({ kind: 'idle', message: '' });

  const currentQuiz = quizQueue[quizIdx];
  const currentSpellWord =
    currentQuiz?.kind === 'spell' ? currentQuiz.word.word.toLowerCase() : '';

  const [availableTiles, setAvailableTiles] = useState<
    { id: number; ch: string; used: boolean }[]
  >([]);
  const [placedTileIds, setPlacedTileIds] = useState<number[]>([]);
  const [showSpellTip, setShowSpellTip] = useState(false);

  // Clean up speech & pending timers on unmount
  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) window.clearTimeout(advanceTimerRef.current);
      if (readLockTimerRef.current !== null) window.clearTimeout(readLockTimerRef.current);
      if (hintPauseTimerRef.current !== null) window.clearTimeout(hintPauseTimerRef.current);
      stopSpeech();
    };
  }, []);

  // Reset study mini-challenge lock whenever advancing to a new study card
  useEffect(() => {
    setStudyUnlocked(false);
    setStudyWrongTap(null);
  }, [studyIdx]);

  // Brief "Read the question first" focus moment on each multiple-choice question (prevents blind clicking!)
  useEffect(() => {
    if (readLockTimerRef.current !== null) {
      window.clearTimeout(readLockTimerRef.current);
      readLockTimerRef.current = null;
    }
    if (hintPauseTimerRef.current !== null) {
      window.clearTimeout(hintPauseTimerRef.current);
      hintPauseTimerRef.current = null;
    }

    setEliminatedOptions([]);
    setFailedOut(false);
    setSpellWrongTries(0);
    setSpellHintUses(0);
    setHintPause(false);
    setAwaitingManualNext(false);

    if (stage === 'quiz' && currentQuiz && currentQuiz.kind !== 'spell') {
      setReadingLock(true);
      readLockTimerRef.current = window.setTimeout(() => {
        setReadingLock(false);
      }, 1100);
    } else {
      setReadingLock(false);
    }
  }, [stage, quizIdx, currentQuiz?.uid]);

  // Re-initialize letter tiles whenever entering a spelling question
  useEffect(() => {
    if (currentSpellWord) {
      setAvailableTiles(
        shuffle(
          currentSpellWord.split('').map((ch, idx) => ({ id: idx, ch, used: false }))
        )
      );
      setPlacedTileIds([]);
      setShowSpellTip(false);
    }
  }, [currentSpellWord, quizIdx]);

  const currentStudyWord = studyIdx < words.length ? words[studyIdx] : null;
  const currentStudySkill =
    studyIdx >= words.length ? skills[studyIdx - words.length] || skills[0] : null;

  const studyStoryTokens = currentStudyWord ? currentStudyWord.storyFull.split(/\s+/) : [];
  const storyHasTargetToken = currentStudyWord
    ? studyStoryTokens.some((tok) => tokenMatchesTarget(tok, currentStudyWord.word))
    : false;

  const unlockedAccessory =
    !isDailyChallenge && !isFromDen && level.rewardAccessoryId
      ? ACCESSORIES.find((a) => a.id === level.rewardAccessoryId)
      : null;
  const unlockedKit =
    !isDailyChallenge && !isFromDen && level.rewardKitId
      ? COMPANION_KITS.find((k) => k.id === level.rewardKitId)
      : null;

  const bonusPerFirstTry = isDailyChallenge ? 6 : 3;

  const handleHear = (text: string) => {
    unlockSpeechOnGesture();
    speakText(text, 0.9);
  };

  const handleTapStudyToken = (token: string) => {
    if (!currentStudyWord || studyUnlocked) return;
    unlockSpeechOnGesture();
    if (tokenMatchesTarget(token, currentStudyWord.word)) {
      playBattleSfx('correct');
      setStudyUnlocked(true);
      setStudyWrongTap(null);
      speakText(currentStudyWord.word, 0.9);
    } else {
      playBattleSfx('hurt');
      const cleaned = token.replace(/[^a-zA-Z'-]/g, '');
      setStudyWrongTap(cleaned || token);
    }
  };

  const handleUnlockStudySkill = () => {
    if (!currentStudySkill || studyUnlocked) return;
    unlockSpeechOnGesture();
    playBattleSfx('correct');
    setStudyUnlocked(true);
    speakText(`${currentStudySkill.ruleTitle}. ${currentStudySkill.ruleExample}`, 0.92);
  };

  const handleNextStudyCard = () => {
    if (!studyUnlocked) return;
    unlockSpeechOnGesture();
    playBattleSfx('correct');
    if (studyIdx < totalStudyCards - 1) {
      setStudyIdx((i) => i + 1);
    } else {
      setStage('quiz');
      setQuizIdx(0);
      setFirstTryOnCurrent(true);
      setFeedback({ kind: 'idle', message: '' });
    }
  };

  const triggerHintPause = () => {
    if (hintPauseTimerRef.current !== null) {
      window.clearTimeout(hintPauseTimerRef.current);
    }
    setHintPause(true);
    hintPauseTimerRef.current = window.setTimeout(() => {
      setHintPause(false);
    }, 2200);
  };

  const handleMissRecordOnly = (wordId?: string, skillId?: string) => {
    if (firstTryOnCurrent) {
      setFirstTryOnCurrent(false);
      setStreak(0);
      onRecordMistake?.(wordId, skillId);
    }
  };

  const handleTwoStrikesOut = (answerReveal: string) => {
    if (hintPauseTimerRef.current !== null) {
      window.clearTimeout(hintPauseTimerRef.current);
      hintPauseTimerRef.current = null;
    }
    setHintPause(false);
    setFailedOut(true);
    setFirstTryOnCurrent(false);
    setStreak(0);

    replacementNonceRef.current += 1;
    const replacementStep = buildReplacementQuizStep(
      currentQuiz,
      usedWordIdsRef.current,
      usedSkillIdsRef.current,
      `rep-${replacementNonceRef.current}-${Date.now()}`
    );
    setQuizQueue((prev) => [...prev, replacementStep]);

    setFeedback({
      kind: 'failed_out',
      message: `2 wrong tries! ${answerReveal} Let's try a brand-new question next!`,
    });
    setAwaitingManualNext(true);
  };

  const moveToNextQuestion = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    setFeedback({ kind: 'idle', message: '' });
    setAwaitingManualNext(false);
    if (quizIdx < quizQueue.length - 1) {
      setQuizIdx((q) => q + 1);
      setFirstTryOnCurrent(true);
    } else {
      playBattleSfx('victory');
      onGatePassed(
        Array.from(solvedWordIdsRef.current),
        Array.from(solvedSkillIdsRef.current),
        streakCoinsRef.current
      );
      setStage('celebrate');
    }
  };

  const advanceQuizOrFinish = (solvedWordId?: string, solvedSkillId?: string) => {
    const gotFirstTry = firstTryOnCurrent;

    if (solvedWordId) solvedWordIdsRef.current.add(solvedWordId);
    if (solvedSkillId) solvedSkillIdsRef.current.add(solvedSkillId);

    if (gotFirstTry) {
      setStreak((s) => s + 1);
      streakCoinsRef.current += bonusPerFirstTry;
      setStreakBonusCoins(streakCoinsRef.current);
    }

    if (solvedWordId && !currentQuiz?.isReplacement) {
      onWordMemoryResult?.(solvedWordId, gotFirstTry);
    }

    if (solvedWordId || solvedSkillId) {
      onMarkLearned(
        solvedWordId ? [solvedWordId] : [],
        solvedSkillId ? [solvedSkillId] : []
      );
    }

    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
    }

    if (gotFirstTry) {
      advanceTimerRef.current = window.setTimeout(() => {
        moveToNextQuestion();
      }, 900);
    } else {
      setAwaitingManualNext(true);
    }
  };

  const handleMeaningPick = (choice: string) => {
    if (
      feedback.kind === 'right' ||
      failedOut ||
      readingLock ||
      hintPause ||
      eliminatedOptions.includes(choice) ||
      currentQuiz.kind !== 'meaning'
    ) {
      return;
    }
    const target = currentQuiz.word;
    if (choice === target.kidDef) {
      playBattleSfx('correct');
      setFeedback({
        kind: 'right',
        message: firstTryOnCurrent
          ? `Spot on! First-try bonus +${bonusPerFirstTry} Star Coins!`
          : `Nice recovery! "${target.word}" means: ${target.kidDef}`,
      });
      advanceQuizOrFinish(target.id);
    } else {
      playBattleSfx('hurt');
      const nextEliminated = [...eliminatedOptions, choice];
      setEliminatedOptions(nextEliminated);
      handleMissRecordOnly(target.id);
      if (nextEliminated.length >= 2) {
        handleTwoStrikesOut(`"${target.word}" means: "${target.kidDef}".`);
      } else {
        triggerHintPause();
        setFeedback({
          kind: 'wrong',
          message: `1 try left! ${cat.name} whispers: "${target.memoryTrick}"`,
        });
      }
    }
  };

  const handlePickTile = (tileId: number) => {
    if (feedback.kind === 'right' || failedOut || currentQuiz.kind !== 'spell') return;
    const tile = availableTiles.find((t) => t.id === tileId);
    if (!tile || tile.used) return;

    const nextTiles = availableTiles.map((t) =>
      t.id === tileId ? { ...t, used: true } : t
    );
    const nextPlaced = [...placedTileIds, tileId];
    setAvailableTiles(nextTiles);
    setPlacedTileIds(nextPlaced);
    setFeedback({ kind: 'idle', message: '' });

    if (nextPlaced.length === currentSpellWord.length) {
      const spelled = nextPlaced
        .map((id) => nextTiles.find((t) => t.id === id)?.ch ?? '')
        .join('');
      if (spelled === currentSpellWord) {
        playBattleSfx('correct');
        setFeedback({
          kind: 'right',
          message: firstTryOnCurrent
            ? `Perfect spelling: ${currentSpellWord.toUpperCase()}! +${bonusPerFirstTry} Bonus Coins!`
            : `Great recovery! You spelled ${currentSpellWord.toUpperCase()}!`,
        });
        advanceQuizOrFinish(currentQuiz.word.id);
      } else {
        playBattleSfx('hurt');
        const nextWrong = spellWrongTries + 1;
        setSpellWrongTries(nextWrong);
        handleMissRecordOnly(currentQuiz.word.id);
        if (nextWrong >= 2) {
          handleTwoStrikesOut(`The correct spelling is "${currentSpellWord.toUpperCase()}".`);
        } else {
          setFeedback({
            kind: 'wrong',
            message: `1 try left! Tap any placed letter to fix it. Tip: ${currentQuiz.word.spellHint}`,
          });
        }
      }
    }
  };

  const handleRemovePlacedTile = (posIdx: number) => {
    if (feedback.kind === 'right' || failedOut) return;
    const removedId = placedTileIds[posIdx];
    setPlacedTileIds((prev) => prev.filter((_, idx) => idx !== posIdx));
    setAvailableTiles((prev) =>
      prev.map((t) => (t.id === removedId ? { ...t, used: false } : t))
    );
    setFeedback({ kind: 'idle', message: '' });
  };

  const handleRevealNextLetter = () => {
    if (feedback.kind === 'right' || failedOut || currentQuiz.kind !== 'spell') return;
    if (spellHintUses >= 2) {
      setFeedback({
        kind: 'wrong',
        message: `You already used 2 hint letters — try placing the rest yourself! Tip: ${currentQuiz.word.spellHint}`,
      });
      return;
    }
    setSpellHintUses((n) => n + 1);
    setShowSpellTip(true);
    if (firstTryOnCurrent) {
      setFirstTryOnCurrent(false);
      setStreak(0);
    }
    const currentStr = placedTileIds
      .map((id) => availableTiles.find((t) => t.id === id)?.ch ?? '')
      .join('');
    let prefixLen = 0;
    while (
      prefixLen < currentStr.length &&
      currentStr[prefixLen] === currentSpellWord[prefixLen]
    ) {
      prefixLen += 1;
    }
    const keptIds = placedTileIds.slice(0, prefixLen);
    const keptSet = new Set(keptIds);
    const neededChar = currentSpellWord[prefixLen];
    const matchingTile = availableTiles.find(
      (t) => t.ch === neededChar && !keptSet.has(t.id)
    );
    if (!matchingTile) return;

    const nextPlaced = [...keptIds, matchingTile.id];
    const nextUsedSet = new Set(nextPlaced);
    const nextTiles = availableTiles.map((t) => ({
      ...t,
      used: nextUsedSet.has(t.id),
    }));
    setAvailableTiles(nextTiles);
    setPlacedTileIds(nextPlaced);
    setFeedback({ kind: 'idle', message: '' });

    if (nextPlaced.length === currentSpellWord.length) {
      playBattleSfx('correct');
      setFeedback({
        kind: 'right',
        message: `Spelled it: ${currentSpellWord.toUpperCase()}!`,
      });
      advanceQuizOrFinish(currentQuiz.word.id);
    }
  };

  const handleClozePick = (wordChoice: string) => {
    if (
      feedback.kind === 'right' ||
      failedOut ||
      readingLock ||
      hintPause ||
      eliminatedOptions.includes(wordChoice) ||
      currentQuiz.kind !== 'cloze'
    ) {
      return;
    }
    const target = currentQuiz.word;
    if (wordChoice === target.word) {
      playBattleSfx('correct');
      setFeedback({
        kind: 'right',
        message: firstTryOnCurrent
          ? `Great fit! "${target.word}" completes the story! +${bonusPerFirstTry} Bonus Coins!`
          : `Great fit! "${target.word}" means ${target.kidDef}.`,
      });
      advanceQuizOrFinish(target.id);
    } else {
      playBattleSfx('hurt');
      const nextEliminated = [...eliminatedOptions, wordChoice];
      setEliminatedOptions(nextEliminated);
      handleMissRecordOnly(target.id);
      if (nextEliminated.length >= 2) {
        handleTwoStrikesOut(`The right word was "${target.word}" (${target.kidDef}).`);
      } else {
        triggerHintPause();
        setFeedback({
          kind: 'wrong',
          message: `1 try left! ${cat.name} whispers: Look for the word that means "${target.kidDef}".`,
        });
      }
    }
  };

  const handleSkillPick = (choice: string) => {
    if (
      feedback.kind === 'right' ||
      failedOut ||
      readingLock ||
      hintPause ||
      eliminatedOptions.includes(choice) ||
      currentQuiz.kind !== 'skill'
    ) {
      return;
    }
    const targetSkill = currentQuiz.skill;
    if (choice === targetSkill.correctAnswer) {
      playBattleSfx('correct');
      setFeedback({
        kind: 'right',
        message: firstTryOnCurrent
          ? `Brilliant! +${bonusPerFirstTry} Bonus Coins! ${targetSkill.explanation}`
          : `Brilliant! ${targetSkill.explanation}`,
      });
      advanceQuizOrFinish(undefined, targetSkill.id);
    } else {
      playBattleSfx('hurt');
      const nextEliminated = [...eliminatedOptions, choice];
      setEliminatedOptions(nextEliminated);
      handleMissRecordOnly(undefined, targetSkill.id);
      if (nextEliminated.length >= 2) {
        handleTwoStrikesOut(
          `The right answer was "${targetSkill.correctAnswer}". ${targetSkill.explanation}`
        );
      } else {
        triggerHintPause();
        setFeedback({
          kind: 'wrong',
          message: `1 try left! ${cat.name} whispers: Remember "${targetSkill.ruleTitle}" — ${targetSkill.ruleSummary} (${targetSkill.ruleExample})`,
        });
      }
    }
  };

  const quizProgressPct =
    stage === 'quiz'
      ? Math.round(((quizIdx + (feedback.kind === 'right' ? 1 : 0)) / quizQueue.length) * 100)
      : Math.round(((studyIdx + (studyUnlocked ? 1 : 0.4)) / totalStudyCards) * 100);

  const baseCoins = isDailyChallenge ? level.rewardCoins * 2 : level.rewardCoins;
  const totalCoinsEarned = baseCoins + streakBonusCoins + (realmChestAwarded ? 50 : 0);
  const comebackCount = Math.max(0, quizQueue.length - 9);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#292130]/65 p-3 backdrop-blur-sm sm:p-6">
      <div className="anim-pop-in max-h-[94dvh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-[#e6dccf] bg-[#faf6f0] p-6 shadow-2xl sm:p-9">
        {/* Header Bar */}
        <div className="border-b border-[#e6dccf] pb-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <DressedCatPortrait cat={cat} equipped={equipped} className="h-14 w-14" />
              <div>
                <div className="text-xs font-semibold text-[#6d4c9c]">
                  {isBossChallenge
                    ? `Level-Up Challenge · Lv.${challengeRank?.level ?? 1} Vocabulary Trial`
                    : isFromDen
                      ? 'Clan Den Study Break · StarClan Word & Skill Gate'
                      : isDailyChallenge
                        ? 'Daily StarClan Challenge (2× Coins) · Word & Skill Gate'
                        : `Level ${level.id} · StarClan Word & Skill Gate`}
                </div>
                <h2 className="font-display text-xl font-bold text-[#292130]">
                  {stage === 'memorize'
                    ? studyIdx < words.length
                      ? 'Word Detective Study'
                      : 'Word Power Rule'
                    : stage === 'quiz'
                      ? currentQuiz?.isReplacement
                        ? 'New Replacement Question!'
                        : isBossChallenge
                          ? 'Level-Up Vocabulary Boss Trial'
                          : 'Pass the Gate Trial'
                      : isBossChallenge
                        ? 'Level Up Unlocked!'
                        : isFromDen
                          ? 'Clan Den Reading Quest Complete!'
                          : isDailyChallenge
                            ? 'Daily Challenge Complete!'
                            : 'StarClan Gate Unlocked!'}
                </h2>
              </div>
            </div>

            {stage !== 'celebrate' && (
              <div className="flex items-center gap-2.5">
                {onOpenModeSwitcher && (
                  <button
                    type="button"
                    onClick={onOpenModeSwitcher}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#e6dccf] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1e7844] hover:bg-[#eefaf3]"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Switch Mode
                  </button>
                )}
                {stage === 'quiz' && streak >= 2 && (
                  <span className="inline-flex items-center gap-1 rounded-xl bg-[#fef3c7] px-3 py-1 text-xs font-bold text-[#b4690e]">
                    <Flame className="h-3.5 w-3.5 fill-[#f59e0b] text-[#d97706]" />
                    {streak} Streak
                  </span>
                )}
                {stage === 'quiz' && streakBonusCoins > 0 && (
                  <span className="font-num text-xs font-bold text-[#c98617]">
                    +{streakBonusCoins} Coins
                  </span>
                )}
                <div className="font-num text-sm font-bold text-[#5d5368]">
                  {stage === 'memorize'
                    ? `Study ${studyIdx + 1}/${totalStudyCards}`
                    : `Q ${quizIdx + 1}/${quizQueue.length}`}
                </div>
              </div>
            )}
          </div>

          {/* Slim Progress Track */}
          {stage !== 'celebrate' && (
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#e6dccf]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  stage === 'memorize' ? 'bg-[#6d4c9c]' : 'bg-[#d94b75]'
                }`}
                style={{ width: `${quizProgressPct}%` }}
              />
            </div>
          )}
        </div>

        {/* STAGE 1: INTERACTIVE WORD DETECTIVE STUDY (4 WORDS + 2 WORD POWER RULES) */}
        {stage === 'memorize' && (
          <div className="mt-6">
            {currentStudyWord ? (
              <div className="rounded-2xl border border-[#e6dccf] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-[#7f748c]">
                      {reviewWordIds[currentStudyWord.id] ? (
                        <span className="font-bold text-[#6d4c9c]">
                          Review Word {studyIdx + 1} of {words.length}
                        </span>
                      ) : (
                        <span>
                          New Word {studyIdx + 1} of {words.length}
                        </span>
                      )}{' '}
                      · <span className="font-num">{currentStudyWord.syllables}</span>
                    </div>
                    <div className="font-display mt-1 text-4xl font-bold tracking-tight text-[#292130]">
                      {currentStudyWord.word}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleHear(currentStudyWord.word)}
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-4 py-2.5 text-sm font-semibold text-[#292130] transition-colors hover:bg-[#f3ece2]"
                  >
                    <Volume2 className="h-4 w-4 text-[#d94b75]" />
                    Hear Word
                  </button>
                </div>

                <div className="mt-5 space-y-3 border-t border-[#f3ece2] pt-4">
                  <div>
                    <div className="text-xs font-semibold text-[#7f748c]">Meaning</div>
                    <p className="mt-0.5 text-base font-medium text-[#292130]">
                      {currentStudyWord.kidDef}
                    </p>
                  </div>

                  {currentStudyWord.wordParts && (
                    <div className="flex items-start gap-2.5 rounded-xl bg-[#f5f0ff] p-3.5 text-sm text-[#4c2e83]">
                      <Puzzle className="mt-0.5 h-4 w-4 shrink-0 text-[#6d4c9c]" />
                      <div>
                        <span className="font-bold">Word Parts (i-Ready Secret): </span>
                        {currentStudyWord.wordParts}
                      </div>
                    </div>
                  )}

                  {/* Interactive Word Detective Story — must spot & tap the target word to unlock Next! */}
                  <div
                    className={`rounded-xl border-2 p-4 transition-colors ${
                      studyUnlocked
                        ? 'border-[#2c8a67]/50 bg-[#f1fbf6]'
                        : 'border-[#d94b75]/45 bg-[#fff8fa]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6d4c9c]">
                        <Search className="h-3.5 w-3.5 text-[#d94b75]" />
                        {studyUnlocked
                          ? `Awesome! You spotted "${currentStudyWord.word}" in the story!`
                          : storyHasTargetToken
                            ? `Word Detective: Tap "${currentStudyWord.word}" in the story below to unlock Next!`
                            : `Tap "${currentStudyWord.word}" below to hear & unlock Next!`}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleHear(currentStudyWord.storyFull)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#6d4c9c] hover:underline"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Read Story
                      </button>
                    </div>

                    {storyHasTargetToken ? (
                      <div className="mt-2.5 flex flex-wrap gap-1.5 leading-relaxed">
                        {studyStoryTokens.map((tok, idx) => {
                          const isMatch = tokenMatchesTarget(tok, currentStudyWord.word);
                          return (
                            <button
                              key={`${idx}-${tok}`}
                              type="button"
                              onClick={() => handleTapStudyToken(tok)}
                              className={`rounded-lg px-2 py-1 text-sm font-semibold transition-all active:scale-95 ${
                                studyUnlocked && isMatch
                                  ? 'bg-[#2c8a67] text-white shadow-xs'
                                  : 'bg-white text-[#292130] shadow-2xs ring-1 ring-[#e6dccf] hover:bg-[#ffeef3] hover:ring-[#d94b75]'
                              }`}
                            >
                              {tok}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="mt-2.5 space-y-2.5">
                        <p className="text-sm leading-relaxed text-[#292130]">
                          {currentStudyWord.storyFull}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleTapStudyToken(currentStudyWord.word)}
                          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
                            studyUnlocked
                              ? 'bg-[#2c8a67] text-white'
                              : 'bg-[#d94b75] text-white hover:bg-[#be3b62]'
                          }`}
                        >
                          <Volume2 className="h-4 w-4" />
                          {studyUnlocked
                            ? `Unlocked "${currentStudyWord.word}"!`
                            : `Say & Unlock "${currentStudyWord.word}"`}
                        </button>
                      </div>
                    )}

                    {studyWrongTap && !studyUnlocked && (
                      <div className="mt-2 text-xs font-bold text-[#be3b62]">
                        Close! &ldquo;{studyWrongTap}&rdquo; isn&rsquo;t it — look closely for{' '}
                        <span className="underline">{currentStudyWord.word}</span>!
                      </div>
                    )}
                  </div>

                  <div className="flex items-start gap-2.5 rounded-xl bg-[#ecfdf5] p-3.5 text-sm text-[#1e5c45]">
                    <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#2c8a67]" />
                    <div>
                      <span className="font-bold">Memory Trick: </span>
                      {currentStudyWord.memoryTrick}
                    </div>
                  </div>
                </div>
              </div>
            ) : currentStudySkill ? (
              <div className="rounded-2xl border border-[#e6dccf] bg-white p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6d4c9c]">
                    <Wand2 className="h-4 w-4" />
                    {currentStudySkill.skillBadge}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleHear(
                        `${currentStudySkill.ruleTitle}. ${currentStudySkill.ruleSummary}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-3.5 py-2 text-xs font-semibold text-[#292130] hover:bg-[#f3ece2]"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#d94b75]" />
                    Read Rule
                  </button>
                </div>

                <h3 className="font-display mt-3 text-2xl font-bold text-[#292130]">
                  {currentStudySkill.ruleTitle}
                </h3>
                <p className="mt-2 text-base leading-relaxed text-[#5d5368]">
                  {currentStudySkill.ruleSummary}
                </p>

                {/* Interactive Rule Example Activation */}
                <button
                  type="button"
                  onClick={handleUnlockStudySkill}
                  className={`mt-5 w-full rounded-xl border-2 p-4 text-left transition-all active:scale-[0.99] ${
                    studyUnlocked
                      ? 'border-[#2c8a67] bg-[#f1fbf6]'
                      : 'border-[#d94b75]/55 bg-[#fff8fa] hover:border-[#d94b75]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span className={studyUnlocked ? 'text-[#2c8a67]' : 'text-[#6d4c9c]'}>
                      {studyUnlocked
                        ? '✓ Word Power Activated!'
                        : '✨ Tap this Example Card to activate your Word Power!'}
                    </span>
                    <Volume2 className="h-4 w-4 text-[#d94b75]" />
                  </div>
                  <div className="mt-1.5 text-base font-bold text-[#d94b75]">
                    {currentStudySkill.ruleExample}
                  </div>
                </button>
              </div>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-medium text-[#7f748c]">
                {!studyUnlocked
                  ? currentStudyWord
                    ? `Spot & tap "${currentStudyWord.word}" in the story above to continue!`
                    : 'Tap the Example Card above to activate this Word Power!'
                  : studyIdx < totalStudyCards - 1
                    ? words.map((w) => w.word).join(' · ')
                    : `Answer right on your 1st try for +${bonusPerFirstTry} Coins each! Missed ones come back at the end.`}
              </div>

              <button
                type="button"
                disabled={!studyUnlocked}
                onClick={handleNextStudyCard}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#d94b75] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#be3b62] disabled:cursor-not-allowed disabled:bg-[#d6cbbd] disabled:text-[#7f748c]"
              >
                <Check className="h-4 w-4" />
                {studyIdx < words.length - 1
                  ? 'Got It! Next Word'
                  : studyIdx < totalStudyCards - 1
                    ? 'Next Word Power Rule'
                    : 'Start Gate Trial'}
              </button>
            </div>
          </div>
        )}

        {/* STAGE 2: ENGAGED, ANTI-SPAM GATE TRIAL WITH COMEBACK MASTERY */}
        {stage === 'quiz' && currentQuiz && (
          <div className="mt-6">
            {currentQuiz.isReplacement && (
              <div className="mb-3 flex items-center gap-2 rounded-2xl border border-[#6d4c9c]/35 bg-[#f5f0ff] px-4 py-2.5 text-xs font-bold text-[#4c2e83]">
                <RotateCcw className="h-4 w-4 shrink-0 text-[#6d4c9c]" />
                <span>
                  New Replacement Question! Take your time — you have 2 tries to nail this fresh question!
                </span>
              </div>
            )}

            {/* Gentle Read-First indicator (no visible countdown clocks!) */}
            {readingLock && (
              <div className="mb-3 flex items-center gap-2 rounded-xl bg-[#f5f0ff] px-3.5 py-2 text-xs font-bold text-[#6d4c9c]">
                <BookOpen className="h-4 w-4 shrink-0 animate-pulse" />
                <span>Read the question carefully before choosing...</span>
              </div>
            )}

            {/* Meaning Match */}
            {currentQuiz.kind === 'meaning' && (
              <div className="rounded-2xl border border-[#e6dccf] bg-white p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs font-semibold text-[#6d4c9c]">
                    Question {quizIdx + 1} of {quizQueue.length} · Word Meaning
                  </div>
                  <button
                    type="button"
                    onClick={() => handleHear(currentQuiz.word.word)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6dccf] px-3 py-1.5 text-xs font-semibold text-[#292130] hover:bg-[#faf6f0]"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#d94b75]" />
                    Hear Word
                  </button>
                </div>

                <h3 className="font-display mt-3 text-2xl font-bold text-[#292130]">
                  What does &ldquo;{currentQuiz.word.word}&rdquo; mean?
                </h3>

                <div className="mt-5 grid grid-cols-1 gap-3">
                  {currentQuiz.options.map((opt) => {
                    const isWrong = eliminatedOptions.includes(opt);
                    const isRight =
                      (feedback.kind === 'right' || failedOut) && opt === currentQuiz.word.kidDef;
                    const disabled =
                      feedback.kind === 'right' || failedOut || readingLock || hintPause || isWrong;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleMeaningPick(opt)}
                        className={`rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-semibold transition-all ${
                          isRight
                            ? 'border-[#2c8a67] bg-[#e6f5ee] text-[#175941]'
                            : isWrong
                              ? 'border-[#e6dccf] bg-[#f4ede3] text-[#9b8fa6] line-through opacity-60'
                              : !failedOut && (readingLock || hintPause)
                                ? 'cursor-wait border-[#ece3d6] bg-[#faf6f0] text-[#7f748c] opacity-70'
                                : 'border-[#e6dccf] bg-[#faf6f0] text-[#292130] hover:border-[#d94b75] hover:bg-[#fff5f7]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Interactive Letter-Tile Spelling */}
            {currentQuiz.kind === 'spell' && (
              <div className="rounded-2xl border border-[#e6dccf] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-semibold text-[#6d4c9c]">
                    Question {quizIdx + 1} of {quizQueue.length} · Spell the Word
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleHear(currentQuiz.word.word)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6dccf] px-3 py-1.5 text-xs font-semibold text-[#292130] hover:bg-[#faf6f0]"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[#d94b75]" />
                      Hear Word
                    </button>
                    <button
                      type="button"
                      disabled={failedOut || feedback.kind === 'right' || spellHintUses >= 2}
                      onClick={handleRevealNextLetter}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6dccf] px-3 py-1.5 text-xs font-semibold text-[#6d4c9c] hover:bg-[#faf6f0] disabled:opacity-45"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      Hint Letter ({Math.max(0, 2 - spellHintUses)})
                    </button>
                  </div>
                </div>

                <h3 className="font-display mt-3 text-xl font-bold text-[#292130]">
                  Spell the word that means: &ldquo;{currentQuiz.word.kidDef}&rdquo;
                </h3>

                {showSpellTip && (
                  <p className="mt-2 text-xs font-medium text-[#6d4c9c]">
                    {currentQuiz.word.spellHint}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {Array.from({ length: currentSpellWord.length }).map((_, idx) => {
                    const tileId = placedTileIds[idx];
                    const tile =
                      tileId !== undefined
                        ? availableTiles.find((t) => t.id === tileId)
                        : null;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => tile && handleRemovePlacedTile(idx)}
                        disabled={!tile || feedback.kind === 'right' || failedOut}
                        className={`font-num flex h-12 w-11 items-center justify-center rounded-xl border-2 text-xl font-bold uppercase transition-transform active:scale-95 ${
                          failedOut
                            ? 'border-[#2c8a67] bg-[#ecfdf5] text-[#14532d]'
                            : tile
                              ? 'border-[#d94b75] bg-[#fff5f7] text-[#292130]'
                              : 'border-dashed border-[#d6cbbd] bg-[#faf6f0] text-transparent'
                        }`}
                      >
                        {failedOut ? currentSpellWord[idx] : tile ? tile.ch : '_'}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                  {availableTiles.map((tile) => (
                    <button
                      key={tile.id}
                      type="button"
                      disabled={tile.used || feedback.kind === 'right' || failedOut}
                      onClick={() => handlePickTile(tile.id)}
                      className={`font-num flex h-12 w-12 items-center justify-center rounded-xl border-2 text-xl font-bold uppercase transition-transform active:scale-95 ${
                        tile.used || failedOut
                          ? 'border-[#e6dccf] bg-[#f3ece2] text-[#b6aa9d] opacity-40'
                          : 'border-[#6d4c9c]/40 bg-white text-[#292130] shadow-xs hover:border-[#d94b75] hover:bg-[#fff5f7]'
                      }`}
                    >
                      {tile.ch}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Story Cloze */}
            {currentQuiz.kind === 'cloze' && (
              <div className="rounded-2xl border border-[#e6dccf] bg-white p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs font-semibold text-[#6d4c9c]">
                    Question {quizIdx + 1} of {quizQueue.length} · Story Clues
                  </div>
                  <button
                    type="button"
                    onClick={() => handleHear(currentQuiz.word.storyCloze)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6dccf] px-3 py-1.5 text-xs font-semibold text-[#292130] hover:bg-[#faf6f0]"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#d94b75]" />
                    Read Aloud
                  </button>
                </div>

                <h3 className="font-display mt-3 text-xl font-bold leading-snug text-[#292130]">
                  {currentQuiz.word.storyCloze}
                </h3>
                <p className="mt-1.5 text-xs text-[#7f748c]">
                  Pick the best word to finish the Warrior Cat story.
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  {currentQuiz.options.map((wordOpt) => {
                    const isWrong = eliminatedOptions.includes(wordOpt);
                    const isRight =
                      (feedback.kind === 'right' || failedOut) && wordOpt === currentQuiz.word.word;
                    const disabled =
                      feedback.kind === 'right' || failedOut || readingLock || hintPause || isWrong;
                    return (
                      <button
                        key={wordOpt}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleClozePick(wordOpt)}
                        className={`rounded-2xl border-2 px-4 py-4 text-center text-base font-bold transition-all ${
                          isRight
                            ? 'border-[#2c8a67] bg-[#e6f5ee] text-[#175941]'
                            : isWrong
                              ? 'border-[#e6dccf] bg-[#f4ede3] text-[#9b8fa6] line-through opacity-60'
                              : !failedOut && (readingLock || hintPause)
                                ? 'cursor-wait border-[#ece3d6] bg-[#faf6f0] text-[#7f748c] opacity-70'
                                : 'border-[#e6dccf] bg-[#faf6f0] text-[#292130] hover:border-[#d94b75] hover:bg-[#fff5f7]'
                        }`}
                      >
                        {wordOpt}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* i-Ready Word Power Skill Question */}
            {currentQuiz.kind === 'skill' && (
              <div className="rounded-2xl border border-[#e6dccf] bg-white p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs font-semibold text-[#6d4c9c]">
                    Question {quizIdx + 1} of {quizQueue.length} ·{' '}
                    {currentQuiz.skill.skillBadge}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleHear(
                        `${currentQuiz.skill.prompt} ${currentQuiz.skill.sentence || ''}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6dccf] px-3 py-1.5 text-xs font-semibold text-[#292130] hover:bg-[#faf6f0]"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#d94b75]" />
                    Read Aloud
                  </button>
                </div>

                <h3 className="font-display mt-3 text-xl font-bold leading-snug text-[#292130]">
                  {currentQuiz.skill.prompt}
                </h3>

                {currentQuiz.skill.sentence && (
                  <p className="mt-3 rounded-xl bg-[#faf6f0] p-3.5 text-sm leading-relaxed text-[#292130]">
                    {renderHighlightedSentence(
                      currentQuiz.skill.sentence,
                      currentQuiz.skill.highlightWord
                    )}
                  </p>
                )}

                <div className="mt-5 grid grid-cols-1 gap-3">
                  {currentQuiz.options.map((opt) => {
                    const isWrong = eliminatedOptions.includes(opt);
                    const isRight =
                      (feedback.kind === 'right' || failedOut) && opt === currentQuiz.skill.correctAnswer;
                    const disabled =
                      feedback.kind === 'right' || failedOut || readingLock || hintPause || isWrong;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleSkillPick(opt)}
                        className={`rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-semibold transition-all ${
                          isRight
                            ? 'border-[#2c8a67] bg-[#e6f5ee] text-[#175941]'
                            : isWrong
                              ? 'border-[#e6dccf] bg-[#f4ede3] text-[#9b8fa6] line-through opacity-60'
                              : !failedOut && (readingLock || hintPause)
                                ? 'cursor-wait border-[#ece3d6] bg-[#faf6f0] text-[#7f748c] opacity-70'
                                : 'border-[#e6dccf] bg-[#faf6f0] text-[#292130] hover:border-[#d94b75] hover:bg-[#fff5f7]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Feedback Banner + Intentional Continue on Recovered / Replacement Answers */}
            {feedback.kind !== 'idle' && (
              <div
                className={`mt-4 rounded-2xl border p-4 text-sm font-semibold ${
                  feedback.kind === 'right'
                    ? 'border-[#2c8a67]/40 bg-[#ecfdf5] text-[#1e5c45]'
                    : feedback.kind === 'failed_out'
                      ? 'border-[#fda4af] bg-[#fff1f2] text-[#9f1239]'
                      : 'border-[#f59e0b]/45 bg-[#fffbeb] text-[#92400e]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex-1">
                    {feedback.message}
                    {feedback.kind === 'wrong' && hintPause && (
                      <div className="mt-1.5 text-xs font-bold text-[#b4690e]">
                        🐾 Read the hint first — 1 last try unlocks in a moment!
                      </div>
                    )}
                  </div>
                  {awaitingManualNext && (
                    <button
                      type="button"
                      onClick={moveToNextQuestion}
                      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors ${
                        failedOut
                          ? 'bg-[#be123c] hover:bg-[#9f1239]'
                          : 'bg-[#2c8a67] hover:bg-[#227154]'
                      }`}
                    >
                      {failedOut
                        ? currentQuiz.kind === 'spell'
                          ? 'Spell a New Word'
                          : 'Answer a New Question'
                        : 'Got It! Next'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STAGE 3: CELEBRATE */}
        {stage === 'celebrate' && (
          <div className="mt-6 text-center">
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

            <h3 className="font-display mt-3 text-3xl font-bold text-[#292130]">
              {isBossChallenge
                ? `Level Up! Lv.${(challengeRank?.level ?? 1) + 1} Unlocked!`
                : isFromDen
                  ? 'Back to Clan Den!'
                  : isDailyChallenge
                    ? 'Daily Challenge Conquered!'
                    : level.id < 12
                      ? `Level ${level.id + 1} Unlocked!`
                      : 'StarClan Champion!'}
            </h3>

            {isBossChallenge && challengeRank && (
              <div className="mx-auto mt-4 flex max-w-md items-center justify-center gap-2 rounded-2xl border border-[#f59e0b]/45 bg-[#fffbeb] px-5 py-3 text-sm font-bold text-[#92400e]">
                <Trophy className="h-5 w-5 text-[#c98617]" />
                Unlocked {challengeRank.unlockLabel} · +{challengeRank.scoreBoost} i-Ready Score!
              </div>
            )}

            <p className="mt-2 text-sm text-[#5d5368]">
              You mastered {words.map((w) => w.word).join(', ')}, solved 4 i-Ready
              Reading &amp; Word Power challenges
              {comebackCount > 0
                ? ` (plus ${comebackCount} fresh replacement ${comebackCount === 1 ? 'question' : 'questions'}!)`
                : ''}
              , and earned{' '}
              <span className="font-bold text-[#c98617]">
                +{isBossChallenge && challengeRank ? challengeRank.rewardCoins + streakBonusCoins : totalCoinsEarned} Star Coins
              </span>
              {isFromDen ? ' + 14 Cat Growth XP' : ''}
              {streakBonusCoins > 0 ? ` (including +${streakBonusCoins} First-Try Bonus!)` : '!'}
            </p>

            {realmChestAwarded && (
              <div className="mx-auto mt-4 flex max-w-md items-center justify-center gap-2 rounded-2xl border border-[#2c8a67]/40 bg-[#ecfdf5] px-5 py-3 text-sm font-bold text-[#1e5c45]">
                <Gift className="h-5 w-5 text-[#2c8a67]" />
                Realm Champion Chest Opened! +50 Bonus Star Coins!
              </div>
            )}

            {(unlockedAccessory || unlockedKit) && (
              <div className="mx-auto mt-5 max-w-md rounded-2xl border border-[#e6dccf] bg-white p-5">
                <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#c98617]">
                  <Sparkles className="h-4 w-4" />
                  New Gift Unlocked
                </div>
                {unlockedAccessory && (
                  <div className="mt-2">
                    <div className="font-display text-lg font-bold text-[#292130]">
                      {unlockedAccessory.name}
                    </div>
                    <p className="mt-1 text-xs text-[#5d5368]">
                      {unlockedAccessory.description}
                    </p>
                  </div>
                )}
                {unlockedKit && (
                  <div className="mt-2">
                    <div className="font-display text-lg font-bold text-[#292130]">
                      {unlockedKit.name}
                    </div>
                    <p className="mt-1 text-xs text-[#5d5368]">{unlockedKit.trait}</p>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {isBossChallenge ? (
                <button
                  type="button"
                  onClick={onGoNextLevel}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#c98617] px-6 py-3 text-sm font-bold text-white hover:bg-[#a96e0e]"
                >
                  <Trophy className="h-4 w-4 text-[#fde68a]" />
                  Try On Unlocked Gift!
                </button>
              ) : isFromDen ? (
                <button
                  type="button"
                  onClick={onGoNextLevel}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#2c8a67] px-6 py-3 text-sm font-bold text-white hover:bg-[#227154]"
                >
                  Back to Clan Den
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                !isDailyChallenge &&
                level.id < 12 && (
                  <button
                    type="button"
                    onClick={onGoNextLevel}
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#d94b75] px-6 py-3 text-sm font-bold text-white hover:bg-[#be3b62]"
                  >
                    Play Level {level.id + 1}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )
              )}
              <button
                type="button"
                onClick={onGoStudio}
                className="whitespace-nowrap rounded-xl border border-[#e6dccf] bg-white px-5 py-3 text-sm font-semibold text-[#292130] hover:bg-[#f3ece2]"
              >
                Dress Up Cat
              </button>
              <button
                type="button"
                onClick={onCloseToMap}
                className="whitespace-nowrap rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-5 py-3 text-sm font-semibold text-[#5d5368] hover:bg-[#f3ece2]"
              >
                {isFromDen ? 'Back to Den' : 'Home Stage'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
