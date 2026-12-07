import { BookOpen, CheckCircle2, MessageCircle, Sparkles, Volume2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_GATE_WORDS,
  AdventureProgress,
  AdventureWord,
  CAT_PORTRAIT_IMAGES,
} from '../data/adventureData';
import { DenSceneId } from '../data/catHouseData';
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
  ownerName: string
): string {
  const who = isBaby ? 'squeaks' : 'purrs';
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
  onClose,
}: CatChatQuizModalProps) {
  const ownerName = progress.ownerProfile.name || 'Jessica';
  const [roundNonce, setRoundNonce] = useState(0);
  const [wrongAttempts, setWrongAttempts] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [readingLock, setReadingLock] = useState(true);
  const [hintPause, setHintPause] = useState(false);
  const readTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);

  const question: ChatQuestion = useMemo(() => {
    // Alternate between i-Ready vocabulary and i-Ready reading/word-study skills!
    const pickWord = roundNonce % 2 === 0;
    const catLead = getSceneLead(sceneId, activeCat.name, isBabyKitten, ownerName);

    if (pickWord) {
      const unmastered = ALL_GATE_WORDS.filter((w) => !progress.masteredWords[w.id]);
      const pool = unmastered.length > 0 ? unmastered : ALL_GATE_WORDS;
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
      };
    }

    const unanswered = ALL_IREADY_SKILL_QUESTIONS.filter(
      (q) => !progress.answeredSkillIds[q.id]
    );
    const pool = unanswered.length > 0 ? unanswered : ALL_IREADY_SKILL_QUESTIONS;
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
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundNonce, sceneId, activeCat.id, isBabyKitten]);

  const catPortrait = CAT_PORTRAIT_IMAGES[activeCat.id];

  // Brief read-first moment when each question opens so kids read the cat's message before tapping
  useEffect(() => {
    if (readTimerRef.current !== null) window.clearTimeout(readTimerRef.current);
    if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    setHintPause(false);
    setReadingLock(true);
    readTimerRef.current = window.setTimeout(() => {
      setReadingLock(false);
    }, 1050);
  }, [roundNonce]);

  useEffect(() => {
    return () => {
      if (readTimerRef.current !== null) window.clearTimeout(readTimerRef.current);
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
      stopSpeech();
    };
  }, []);

  const handleSelectOption = (option: string) => {
    if (solved || readingLock || hintPause || wrongAttempts.includes(option)) return;
    if (option === question.correctAnswer) {
      playBattleSfx('victory');
      setSolved(true);
      const wasFirstTry = wrongAttempts.length === 0;
      onAnswerCorrect({
        wordId: question.kind === 'word' ? question.id : undefined,
        skillId: question.kind === 'skill' ? question.id : undefined,
        wasFirstTry,
        bondXp: wasFirstTry ? 25 : 10,
        bonusCoins: wasFirstTry ? 10 : 3,
        summaryTitle:
          question.kind === 'word'
            ? `Taught ${activeCat.name} "${question.wordObj.word}"`
            : `Solved ${question.badge} with ${activeCat.name}`,
      });
    } else {
      playBattleSfx('hurt');
      setWrongAttempts((prev) => [...prev, option]);
      setHintPause(true);
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = window.setTimeout(() => {
        setHintPause(false);
      }, 2000);
      onRecordMistake(
        question.kind === 'word' ? question.id : undefined,
        question.kind === 'skill' ? question.id : undefined
      );
    }
  };

  const handleClose = () => {
    stopSpeech();
    onClose();
  };

  const handleNextChat = () => {
    stopSpeech();
    playBattleSfx('correct');
    setWrongAttempts([]);
    setSolved(false);
    setRoundNonce((n) => n + 1);
  };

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
        className="w-full max-w-xl overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#faf6f0] text-[#292130] shadow-2xl"
      >
        {/* Top Conversation Header: Jessica & Her Cat side-by-side */}
        <div className="relative bg-gradient-to-r from-[#6d4c9c] via-[#9c5b8c] to-[#d94b75] px-5 py-4 text-white">
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close chat"
            className="absolute top-3.5 right-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-black/20 text-white transition-colors hover:bg-black/35"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-3.5 pr-10">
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
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#fde68a]">
                <MessageCircle className="h-3.5 w-3.5" />
                <span>
                  {ownerName} &amp; {activeCat.name} Chat
                </span>
                <span aria-hidden="true">·</span>
                <span>{question.badge}</span>
              </div>
              <h2 id="cat-chat-title" className="font-display text-lg font-bold leading-snug">
                Help {activeCat.name} Learn &amp; Grow!
              </h2>
            </div>
          </div>
        </div>

        {/* Body: Cat Speech Bubble + Interactive Replies */}
        <div className="p-5 sm:p-6">
          {/* Cat's Chat Bubble */}
          <div className="rounded-2xl border border-[#e6dccf] bg-white p-4 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-bold text-[#6d4c9c]">{question.catLead}</p>
              <button
                type="button"
                onClick={() => {
                  unlockSpeechOnGesture();
                  speakText(question.speakPhrase);
                }}
                aria-label="Listen aloud"
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-2.5 py-1.5 text-xs font-bold text-[#292130] transition-colors hover:border-[#6d4c9c] hover:bg-white"
              >
                <Volume2 className="h-3.5 w-3.5 text-[#6d4c9c]" />
                Listen
              </button>
            </div>

            {question.sentence && (
              <p className="mt-2.5 rounded-xl bg-[#faf6f0] px-3.5 py-2.5 text-sm font-medium leading-relaxed text-[#292130]">
                “{question.sentence}”
              </p>
            )}

            <p className="font-display mt-3 text-base font-bold text-[#292130]">
              {question.prompt}
            </p>
          </div>

          {/* Gentle Read-First Indicator */}
          {readingLock && !solved && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#f5f0ff] px-3.5 py-2 text-xs font-bold text-[#6d4c9c]">
              <BookOpen className="h-4 w-4 shrink-0 animate-pulse" />
              <span>Read {activeCat.name}’s question carefully first...</span>
            </div>
          )}

          {/* Gentle Cat Hint if wrong attempt */}
          {wrongAttempts.length > 0 && !solved && (
            <div className="mt-3 rounded-2xl border border-[#f59e0b]/40 bg-[#fffbeb] px-4 py-2.5 text-xs font-semibold text-[#92400e]">
              🐾 {activeCat.name} whispers: “{question.hint}”
              {hintPause
                ? ' Read this clue first — choices unlock in a moment!'
                : ` Try another answer, ${ownerName}!`}
            </div>
          )}

          {/* Owner's Reply Choices */}
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {question.options.map((opt) => {
              const isWrong = wrongAttempts.includes(opt);
              const isRight = solved && opt === question.correctAnswer;
              const isPaused = !solved && !isWrong && (readingLock || hintPause);
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={solved || isWrong || readingLock || hintPause}
                  onClick={() => handleSelectOption(opt)}
                  className={`flex min-h-[52px] items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-left text-sm font-bold transition-all active:scale-[0.99] ${
                    isRight
                      ? 'border-[#2c8a67] bg-[#e6f5ee] text-[#175941]'
                      : isWrong
                        ? 'border-[#e6dccf] bg-[#f4ede3] text-[#9b8fa6] line-through opacity-65'
                        : isPaused
                          ? 'cursor-wait border-[#ece3d6] bg-[#faf6f0] text-[#7f748c] opacity-70'
                          : 'border-[#e6dccf] bg-white text-[#292130] hover:border-[#d94b75] hover:bg-[#fff8fa]'
                  }`}
                >
                  <span className="leading-snug">{opt}</span>
                  {isRight && <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2c8a67]" />}
                </button>
              );
            })}
          </div>

          {/* Celebration Reply after Correct Answer */}
          {solved && (
            <div className="mt-4 rounded-2xl border border-[#2c8a67]/35 bg-[#e6f5ee] p-4">
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#2c8a67]" />
                <div className="text-sm">
                  <div className="font-bold text-[#175941]">
                    {activeCat.name}: “Purrrr! Thank you, {ownerName}! You’re the best teacher ever!”
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-[#217354]">
                    {question.kind === 'word'
                      ? question.wordObj.memoryTrick
                      : question.skillObj.explanation}
                  </div>
                  <div className="mt-1.5 text-xs font-bold text-[#b4690e]">
                    +{wrongAttempts.length === 0 ? 25 : 10} Growth XP · +
                    {wrongAttempts.length === 0 ? 10 : 3} Star Coins
                    {wrongAttempts.length === 0 ? ' (1st-Try Bonus!)' : '!'}
                  </div>
                </div>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleNextChat}
                  className="flex-1 whitespace-nowrap rounded-xl bg-[#2c8a67] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#227154]"
                >
                  Chat One More (+25 XP)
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
