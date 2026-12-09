import {
  BookOpen,
  Check,
  CheckCircle2,
  Highlighter,
  MessageCircle,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_GATE_WORDS,
  AdventureProgress,
  AdventureWord,
} from '../data/adventureData';
import { BABY_KITTEN_IMG, DenSceneId, PIXAR_CAT_HERO_IMG } from '../data/catHouseData';
import {
  MiniReadingChatItem,
  pickMiniReadingChat,
} from '../data/ireadyReadingBank';
import { ALL_IREADY_SKILL_QUESTIONS, IReadySkillQuestion } from '../data/ireadySkillBank';
import { WarriorCat } from '../types';
import {
  playBattleSfx,
  speakText,
  stopSpeech,
  stripHtml,
  unlockSpeechOnGesture,
} from '../utils/audioAndIcon';
import { CatAvatar } from './CatAvatar';
import { OwnerAvatar } from './OwnerAvatar';

interface CatChatQuizModalProps {
  activeCat: WarriorCat;
  sceneId: DenSceneId;
  isBabyKitten: boolean;
  progress: AdventureProgress;
  onAnswerCorrect: (opts: {
    wordId?: string;
    skillId?: string;
    wasFirstTry: boolean;
    bondXp: number;
    bonusCoins: number;
    summaryTitle: string;
  }) => void;
  onRecordMistake: (wordId?: string, skillId?: string) => void;
  onOpenModeSwitcher?: () => void;
  onClose: () => void;
}

type ChatQuestion =
  | {
      kind: 'word';
      id: string;
      wordObj: AdventureWord;
      badge: string;
      catLead: string;
      prompt: string;
      sentence: string;
      correctAnswer: string;
      options: string[];
      hint: string;
      speakPhrase: string;
      explanation: string;
    }
  | {
      kind: 'skill';
      id: string;
      skillObj: IReadySkillQuestion;
      badge: string;
      catLead: string;
      prompt: string;
      sentence?: string;
      correctAnswer: string;
      options: string[];
      hint: string;
      speakPhrase: string;
      explanation: string;
    }
  | {
      kind: 'reading_tap';
      id: string;
      readingItem: MiniReadingChatItem;
      badge: string;
      catLead: string;
      prompt: string;
      correctSentenceIndex: number;
      hint: string;
      speakPhrase: string;
      explanation: string;
    }
  | {
      kind: 'reading_choice';
      id: string;
      readingItem: MiniReadingChatItem;
      badge: string;
      catLead: string;
      prompt: string;
      correctAnswer: string;
      options: string[];
      hint: string;
      speakPhrase: string;
      explanation: string;
    };

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getSceneLead(
  sceneId: DenSceneId,
  catName: string,
  isBaby: boolean,
  ownerName: string,
  isReadingMode: boolean
): string {
  const who = isBaby ? 'squeaks' : 'purrs';
  if (isReadingMode) {
    if (sceneId === 'swim') {
      return `${catName} ${who}: "Splash! While we float in the sunny pool together, ${ownerName}, let’s read this short i-Ready page!"`;
    }
    if (sceneId === 'dive') {
      return `${catName} ${who}: "Before our next big cannonball dive, ${ownerName}, let’s solve this quick i-Ready reading page together!"`;
    }
    if (sceneId === 'walk') {
      return `${catName} ${who}: "${ownerName}! Look at the park sign along our cat walk path — let’s read this short story together!"`;
    }
    if (sceneId === 'hospital') {
      return `${catName} ${who}: "${ownerName}! I found a short page in the vet waiting room — let’s read it together!"`;
    }
    if (sceneId === 'shop') {
      return `${catName} ${who}: "${ownerName}! Look at this fun story card at the pet market — can you help me solve it?"`;
    }
    if (sceneId === 'park') {
      return `${catName} ${who}: "${ownerName}! Let’s read a short i-Ready page under the cherry blossoms together!"`;
    }
    if (sceneId === 'spa') {
      return `${catName} ${who}: "Splash! While my lavender bubbles warm up, read this quick story with me, ${ownerName}!"`;
    }
    return `${catName} ${who}: "${ownerName}! I brought a short i-Ready reading page to our Clan Den — can you find the answer?"`;
  }

  if (sceneId === 'swim') {
    return `${catName} ${who}: "Splash! While we float in the sunny pool together, ${ownerName}, can you help me with this cool word?"`;
  }
  if (sceneId === 'dive') {
    return `${catName} ${who}: "Before our next big cannonball dive, ${ownerName}, let’s solve this fun word together!"`;
  }
  if (sceneId === 'walk') {
    return `${catName} ${who}: "${ownerName}! Look at the park sign along our cat walk path — can you help me figure out this tricky word?"`;
  }
  if (sceneId === 'hospital') {
    return `${catName} ${who}: "${ownerName}! The vet doctor wrote this tricky word on my checkup chart — can you help me read it?"`;
  }
  if (sceneId === 'shop') {
    return `${catName} ${who}: "Ooh ${ownerName}! Look at the label on this fancy cat food tin — what does this mean?"`;
  }
  if (sceneId === 'park') {
    return `${catName} ${who}: "${ownerName}! A golden butterfly dropped a reading riddle under the cherry blossoms! Let’s solve it!"`;
  }
  if (sceneId === 'spa') {
    return `${catName} ${who}: "Splash! While my lavender bubbles warm up, can you teach me this sparkly word, ${ownerName}?"`;
  }
  return `${catName} ${who}: "${ownerName}! I heard Spottedleaf use a big Warrior word today — can you help me figure it out?"`;
}

export function CatChatQuizModal({
  activeCat,
  sceneId,
  isBabyKitten,
  progress,
  onAnswerCorrect,
  onRecordMistake,
  onOpenModeSwitcher,
  onClose,
}: CatChatQuizModalProps) {
  const ownerName = progress.ownerProfile.name || 'Jessica';
  const practiceMode = progress.readingProfile.practiceMode;
  const ireadyScore = progress.readingProfile.ireadyScore;

  const [roundNonce, setRoundNonce] = useState(0);
  const [wrongAttempts, setWrongAttempts] = useState<string[]>([]);
  const [wrongSentences, setWrongSentences] = useState<number[]>([]);
  const [selectedSentenceIdx, setSelectedSentenceIdx] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);
  const [failedOut, setFailedOut] = useState(false);
  const [readingLock, setReadingLock] = useState(true);
  const [hintPause, setHintPause] = useState(false);
  const readTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const seenIdsRef = useRef<string[]>([]);

  const question: ChatQuestion = useMemo(() => {
    // Choose question type matching user's active i-Ready Practice Mode!
    let targetType: 'informational' | 'literature' | 'word' | 'skill';
    if (practiceMode === 'informational') {
      targetType = 'informational';
    } else if (practiceMode === 'literature') {
      targetType = 'literature';
    } else if (practiceMode === 'vocabulary') {
      targetType = roundNonce % 2 === 0 ? 'word' : 'skill';
    } else {
      // 'mixed': rotate Informational -> Literature -> Word -> Skill
      const cycle: ('informational' | 'literature' | 'word' | 'skill')[] = [
        'informational',
        'literature',
        'word',
        'skill',
      ];
      targetType = cycle[roundNonce % cycle.length];
    }

    const isReading = targetType === 'informational' || targetType === 'literature';
    const catLead = getSceneLead(sceneId, activeCat.name, isBabyKitten, ownerName, isReading);

    if (targetType === 'informational' || targetType === 'literature') {
      const item = pickMiniReadingChat(targetType, ireadyScore, roundNonce, seenIdsRef.current);
      const passageText = item.sentences.join(' ');
      if (item.kind === 'tap_sentence') {
        return {
          kind: 'reading_tap',
          id: item.id,
          readingItem: item,
          badge: item.badge,
          catLead,
          prompt: item.prompt,
          correctSentenceIndex: item.correctSentenceIndex ?? 0,
          hint: item.hint,
          speakPhrase: `${item.title}. ${passageText} ${item.prompt}`,
          explanation: item.explanation,
        };
      }
      const opts = item.options || ['', '', '', ''];
      const correctAns = opts[item.correctOptionIndex ?? 0];
      return {
        kind: 'reading_choice',
        id: item.id,
        readingItem: item,
        badge: item.badge,
        catLead,
        prompt: item.prompt,
        correctAnswer: correctAns,
        options: shuffle([...opts]),
        hint: item.hint,
        speakPhrase: `${item.title}. ${passageText} ${item.prompt}`,
        explanation: item.explanation,
      };
    }

    if (targetType === 'word') {
      const seenSet = new Set(seenIdsRef.current);
      const unmasteredFresh = ALL_GATE_WORDS.filter(
        (w) => !progress.masteredWords[w.id] && !seenSet.has(w.id)
      );
      const anyFresh = ALL_GATE_WORDS.filter((w) => !seenSet.has(w.id));
      const pool =
        unmasteredFresh.length > 0
          ? unmasteredFresh
          : anyFresh.length > 0
            ? anyFresh
            : ALL_GATE_WORDS;
      const wordObj = pool[Math.floor(Math.random() * pool.length)];
      const useCloze = Math.random() < 0.45 && wordObj.distractorWords.length === 3;

      if (useCloze) {
        return {
          kind: 'word',
          id: wordObj.id,
          wordObj,
          badge: 'Story Word Fill-In',
          catLead,
          prompt: `Which word fits best in the blank?`,
          sentence: wordObj.storyCloze,
          correctAnswer: wordObj.word,
          options: shuffle([wordObj.word, ...wordObj.distractorWords]),
          hint: `Hint: ${wordObj.kidDef}. (${wordObj.memoryTrick})`,
          speakPhrase: `${wordObj.storyFull}`,
          explanation: wordObj.memoryTrick,
        };
      }

      return {
        kind: 'word',
        id: wordObj.id,
        wordObj,
        badge: `Word Meaning · ${wordObj.syllables}`,
        catLead,
        prompt: `What does the word "${wordObj.word}" mean?`,
        sentence: wordObj.storyFull,
        correctAnswer: wordObj.kidDef,
        options: shuffle([wordObj.kidDef, ...wordObj.distractorDefs]),
        hint: `Memory Trick: ${wordObj.memoryTrick}`,
        speakPhrase: `${wordObj.word}. ${wordObj.storyFull}`,
        explanation: wordObj.memoryTrick,
      };
    }

    const seenSet = new Set(seenIdsRef.current);
    const unansweredFresh = ALL_IREADY_SKILL_QUESTIONS.filter(
      (q) => !progress.answeredSkillIds[q.id] && !seenSet.has(q.id)
    );
    const anyFreshSkills = ALL_IREADY_SKILL_QUESTIONS.filter((q) => !seenSet.has(q.id));
    const pool =
      unansweredFresh.length > 0
        ? unansweredFresh
        : anyFreshSkills.length > 0
          ? anyFreshSkills
          : ALL_IREADY_SKILL_QUESTIONS;
    const skillObj = pool[Math.floor(Math.random() * pool.length)];
    return {
      kind: 'skill',
      id: skillObj.id,
      skillObj,
      badge: skillObj.skillBadge,
      catLead,
      prompt: stripHtml(skillObj.prompt),
      sentence: skillObj.sentence ? stripHtml(skillObj.sentence) : undefined,
      correctAnswer: skillObj.correctAnswer,
      options: shuffle([skillObj.correctAnswer, ...skillObj.distractors]),
      hint: `${skillObj.ruleTitle}: ${skillObj.ruleSummary}`,
      speakPhrase: `${stripHtml(skillObj.prompt)} ${skillObj.sentence ? stripHtml(skillObj.sentence) : ''}`,
      explanation: skillObj.explanation,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundNonce, sceneId, activeCat.id, isBabyKitten, practiceMode, ireadyScore]);

  const catPortrait = isBabyKitten ? BABY_KITTEN_IMG : PIXAR_CAT_HERO_IMG;

  // Brief read-first moment when each question opens so kids read before tapping
  useEffect(() => {
    if (readTimerRef.current !== null) window.clearTimeout(readTimerRef.current);
    if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    setHintPause(false);
    setReadingLock(true);
    setSelectedSentenceIdx(null);
    setWrongAttempts([]);
    setWrongSentences([]);
    setSolved(false);
    setFailedOut(false);
    readTimerRef.current = window.setTimeout(() => {
      setReadingLock(false);
    }, 1150);
  }, [roundNonce, practiceMode]);

  useEffect(() => {
    if (!seenIdsRef.current.includes(question.id)) {
      seenIdsRef.current = [...seenIdsRef.current, question.id].slice(-12);
    }
  }, [question.id]);

  useEffect(() => {
    return () => {
      if (readTimerRef.current !== null) window.clearTimeout(readTimerRef.current);
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
      stopSpeech();
    };
  }, []);

  const triggerHintPause = () => {
    setHintPause(true);
    if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => {
      setHintPause(false);
    }, 2000);
  };

  const lockOutTwoStrikes = () => {
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
    setHintPause(false);
    setFailedOut(true);
  };

  const handleSelectOption = (option: string) => {
    if (
      question.kind === 'reading_tap' ||
      solved ||
      failedOut ||
      readingLock ||
      hintPause ||
      wrongAttempts.includes(option)
    ) {
      return;
    }
    if (option === question.correctAnswer) {
      playBattleSfx('victory');
      setSolved(true);
      const wasFirstTry = wrongAttempts.length === 0;
      onAnswerCorrect({
        wordId: question.kind === 'word' ? question.id : undefined,
        skillId: question.kind === 'skill' ? question.id : undefined,
        wasFirstTry,
        bondXp: wasFirstTry ? 10 : 4,
        bonusCoins: wasFirstTry ? 10 : 3,
        summaryTitle:
          question.kind === 'word'
            ? `Taught ${activeCat.name} "${question.wordObj.word}"`
            : question.kind === 'reading_choice'
              ? `Read "${question.readingItem.title}" with ${activeCat.name}`
              : `Solved ${question.badge} with ${activeCat.name}`,
      });
    } else {
      playBattleSfx('hurt');
      const nextWrong = [...wrongAttempts, option];
      setWrongAttempts(nextWrong);
      if (question.kind === 'word' || question.kind === 'skill') {
        onRecordMistake(
          question.kind === 'word' ? question.id : undefined,
          question.kind === 'skill' ? question.id : undefined
        );
      }
      if (nextWrong.length >= 2) {
        lockOutTwoStrikes();
      } else {
        triggerHintPause();
      }
    }
  };

  const handleCheckTappedSentence = () => {
    if (
      question.kind !== 'reading_tap' ||
      selectedSentenceIdx === null ||
      solved ||
      failedOut ||
      readingLock ||
      hintPause
    ) {
      return;
    }
    if (selectedSentenceIdx === question.correctSentenceIndex) {
      playBattleSfx('victory');
      setSolved(true);
      const wasFirstTry = wrongSentences.length === 0;
      onAnswerCorrect({
        wasFirstTry,
        bondXp: wasFirstTry ? 10 : 4,
        bonusCoins: wasFirstTry ? 10 : 4,
        summaryTitle: `Found evidence in "${question.readingItem.title}" with ${activeCat.name}`,
      });
    } else {
      playBattleSfx('hurt');
      const nextWrong = wrongSentences.includes(selectedSentenceIdx)
        ? wrongSentences
        : [...wrongSentences, selectedSentenceIdx];
      setWrongSentences(nextWrong);
      setSelectedSentenceIdx(null);
      if (nextWrong.length >= 2) {
        lockOutTwoStrikes();
      } else {
        triggerHintPause();
      }
    }
  };

  const handleClose = () => {
    stopSpeech();
    onClose();
  };

  const handleNextChat = () => {
    stopSpeech();
    playBattleSfx('correct');
    setRoundNonce((n) => n + 1);
  };

  const totalWrongs = wrongAttempts.length + wrongSentences.length;
  const isReadingQuestion =
    question.kind === 'reading_tap' || question.kind === 'reading_choice';

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1524]/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cat-chat-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#e6dccf] bg-[#faf6f0] text-[#292130] shadow-2xl"
      >
        {/* Top Conversation Header */}
        <div
          className={`relative px-5 py-4 text-white ${
            isReadingQuestion
              ? 'bg-gradient-to-r from-[#14532d] via-[#1e7844] to-[#2c8a67]'
              : 'bg-gradient-to-r from-[#6d4c9c] via-[#9c5b8c] to-[#d94b75]'
          }`}
        >
          <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
            {onOpenModeSwitcher && (
              <button
                type="button"
                onClick={onOpenModeSwitcher}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-white/25"
              >
                <SlidersHorizontal className="h-3 w-3" />
                Mode
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close chat"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/20 text-white transition-colors hover:bg-black/35"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-3.5 pr-24">
            <div className="flex shrink-0 -space-x-2">
              <div className="h-12 w-12 overflow-hidden rounded-full border-2 border-white bg-[#fffdf9] shadow-sm">
                <OwnerAvatar
                  profile={progress.ownerProfile}
                  variant="portrait"
                  className="h-full w-full"
                />
              </div>
              <div className="h-12 w-12 overflow-hidden rounded-full border-2 border-white bg-white p-0.5 shadow-sm">
                {catPortrait ? (
                  <img
                    src={catPortrait}
                    alt={activeCat.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <CatAvatar cat={activeCat} className="h-full w-full" />
                )}
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#fde68a]">
                <MessageCircle className="h-3.5 w-3.5" />
                <span>
                  {ownerName} &amp; {activeCat.name}
                </span>
                <span aria-hidden="true">·</span>
                <span>{question.badge}</span>
              </div>
              <h2 id="cat-chat-title" className="font-display text-lg font-bold leading-snug">
                {isReadingQuestion
                  ? `i-Ready Reading with ${activeCat.name}`
                  : `Help ${activeCat.name} Learn & Grow!`}
              </h2>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6">
          <div className="rounded-2xl border border-[#e6dccf] bg-white p-4 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-bold text-[#1e7844]">{question.catLead}</p>
              <button
                type="button"
                onClick={() => {
                  unlockSpeechOnGesture();
                  speakText(question.speakPhrase);
                }}
                aria-label="Listen aloud"
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-2.5 py-1.5 text-xs font-bold text-[#292130] transition-colors hover:border-[#1e7844] hover:bg-white"
              >
                <Volume2 className="h-3.5 w-3.5 text-[#1e7844]" />
                Listen
              </button>
            </div>

            {/* Interactive Mini i-Ready Reading Book Page (for Informational & Literature!) */}
            {isReadingQuestion ? (
              <div className="mt-3 rounded-2xl border border-[#e5dbc8] bg-[#f7f3ea] p-4">
                <div className="mb-2 flex items-center justify-between gap-2 text-xs font-bold text-[#1e7844]">
                  <span>{question.readingItem.title}</span>
                  {question.kind === 'reading_tap' && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#b4690e]">
                      <Highlighter className="h-3.5 w-3.5" />
                      Tap a sentence below!
                    </span>
                  )}
                </div>

                {question.kind === 'reading_tap' ? (
                  <div className="space-y-1.5">
                    {question.readingItem.sentences.map((sent, idx) => {
                      const isRight = (solved || failedOut) && idx === question.correctSentenceIndex;
                      const isWrong = wrongSentences.includes(idx);
                      const isSelected = selectedSentenceIdx === idx;
                      const disabled = solved || failedOut || readingLock || hintPause || isWrong;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            playBattleSfx('correct');
                            setSelectedSentenceIdx(idx);
                          }}
                          className={`block w-full rounded-xl border-2 px-3 py-2 text-left text-sm leading-relaxed transition-all ${
                            isRight
                              ? 'border-[#1e7844] bg-[#dcfce7] font-semibold text-[#14532d]'
                              : isWrong
                                ? 'border-transparent bg-[#ece5d7] text-[#9c9282] line-through opacity-65'
                                : isSelected
                                  ? 'border-[#f59e0b] bg-[#fef3c7] font-semibold text-[#292130]'
                                  : !failedOut && (readingLock || hintPause)
                                    ? 'cursor-wait border-transparent bg-white/50 text-[#6d6278]'
                                    : 'border-transparent bg-white/85 text-[#221d1a] hover:border-[#1e7844]/40 hover:bg-[#fffef9]'
                          }`}
                        >
                          {sent}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm leading-relaxed text-[#221d1a]">
                    {question.readingItem.sentences.join(' ')}
                  </p>
                )}
              </div>
            ) : (
              question.sentence && (
                <p className="mt-2.5 rounded-xl bg-[#faf6f0] px-3.5 py-2.5 text-sm font-medium leading-relaxed text-[#292130]">
                  “{question.sentence}”
                </p>
              )
            )}

            <p className="font-display mt-3 text-base font-bold text-[#292130]">
              {question.prompt}
            </p>
          </div>

          {/* Gentle Read-First Indicator */}
          {readingLock && !solved && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#eefaf3] px-3.5 py-2 text-xs font-bold text-[#1e7844]">
              <BookOpen className="h-4 w-4 shrink-0 animate-pulse" />
              <span>Read carefully with {activeCat.name} first...</span>
            </div>
          )}

          {/* Gentle Cat Hint after 1st wrong attempt (1 try left!) */}
          {totalWrongs === 1 && !solved && !failedOut && (
            <div className="mt-3 rounded-2xl border border-[#f59e0b]/40 bg-[#fffbeb] px-4 py-2.5 text-xs font-semibold text-[#92400e]">
              🐾 <strong>1 try left!</strong> {activeCat.name} whispers: “{question.hint}”
              {hintPause
                ? ' Read this clue first — try again in a moment!'
                : ` Think carefully, ${ownerName}!`}
            </div>
          )}

          {/* Action area: Either "Check My Sentence" for tap_sentence OR Choice buttons */}
          {question.kind === 'reading_tap' ? (
            !solved &&
            !failedOut && (
              <div className="mt-4">
                <button
                  type="button"
                  disabled={selectedSentenceIdx === null || readingLock || hintPause}
                  onClick={handleCheckTappedSentence}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1e7844] px-5 py-3.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#166035] disabled:cursor-not-allowed disabled:bg-[#d6cbbd] disabled:text-[#7f748c]"
                >
                  <Check className="h-4 w-4" />
                  {selectedSentenceIdx !== null
                    ? 'Check My Highlighted Sentence'
                    : 'Tap ONE Sentence Above First'}
                </button>
              </div>
            )
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {question.options.map((opt) => {
                const isWrong = wrongAttempts.includes(opt);
                const isRight = (solved || failedOut) && opt === question.correctAnswer;
                const isPaused = !solved && !failedOut && !isWrong && (readingLock || hintPause);
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={solved || failedOut || isWrong || readingLock || hintPause}
                    onClick={() => handleSelectOption(opt)}
                    className={`flex min-h-[52px] items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-left text-sm font-bold transition-all active:scale-[0.99] ${
                      isRight
                        ? 'border-[#2c8a67] bg-[#e6f5ee] text-[#175941]'
                        : isWrong
                          ? 'border-[#e6dccf] bg-[#f4ede3] text-[#9b8fa6] line-through opacity-65'
                          : isPaused
                            ? 'cursor-wait border-[#ece3d6] bg-[#faf6f0] text-[#7f748c] opacity-70'
                            : 'border-[#e6dccf] bg-white text-[#292130] hover:border-[#1e7844] hover:bg-[#eefaf3]'
                    }`}
                  >
                    <span className="leading-snug">{opt}</span>
                    {isRight && <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2c8a67]" />}
                  </button>
                );
              })}
            </div>
          )}

          {/* 2-Strike Lockout -> Must Answer a Brand-New Question! */}
          {failedOut && (
            <div className="mt-4 rounded-2xl border border-[#fda4af] bg-[#fff1f2] p-4">
              <div className="text-sm font-bold text-[#9f1239]">
                2 wrong tries — read the highlighted right answer above, then try a brand-new question!
              </div>
              <div className="mt-1 text-xs font-semibold text-[#881337]">
                {question.explanation}
              </div>
              <div className="mt-3.5">
                <button
                  type="button"
                  onClick={handleNextChat}
                  className="w-full whitespace-nowrap rounded-xl bg-[#be123c] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#9f1239]"
                >
                  Answer a New Question →
                </button>
              </div>
            </div>
          )}

          {/* Celebration Reply after Correct Answer */}
          {solved && (
            <div className="mt-4 rounded-2xl border border-[#2c8a67]/35 bg-[#e6f5ee] p-4">
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#2c8a67]" />
                <div className="text-sm">
                  <div className="font-bold text-[#175941]">
                    {activeCat.name}: “Purrrr! Thank you, {ownerName}! You’re a reading star!”
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-[#217354]">
                    {question.explanation}
                  </div>
                  <div className="mt-1.5 text-xs font-bold text-[#b4690e]">
                    +{totalWrongs === 0 ? 10 : 4} Growth XP · +{totalWrongs === 0 ? 10 : 3} Star
                    Coins
                    {totalWrongs === 0 ? ' (1st-Try Bonus · +2 i-Ready!)' : '!'}
                  </div>
                </div>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleNextChat}
                  className="flex-1 whitespace-nowrap rounded-xl bg-[#1e7844] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#166035]"
                >
                  One More Question (+10 XP)
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="whitespace-nowrap rounded-xl bg-[#292130] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#3f334a]"
                >
                  Back to Playing
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
