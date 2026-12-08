import {
  BookOpen,
  CheckCircle2,
  Puzzle,
  RotateCw,
  Sparkles,
  Volume2,
  Wand2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_GATE_WORDS, AdventureProgress, AdventureWord } from '../data/adventureData';
import {
  ALL_IREADY_SKILL_QUESTIONS,
  IREADY_CHEAT_CARDS,
  IReadySkillCategory,
  IReadySkillQuestion,
  SKILL_CATEGORY_META,
} from '../data/ireadySkillBank';
import { computeAdaptiveProfile, MEMORY_STAGE_LABELS } from '../data/memoryEngine';
import {
  playBattleSfx,
  speakText,
  stopSpeech,
  unlockSpeechOnGesture,
} from '../utils/audioAndIcon';

interface WordBookViewProps {
  progress: AdventureProgress;
  initialSection?: 'skills' | 'diary' | 'mistakes';
  onSkillAnswered: (skillId: string, earnedBonusCoins: number) => void;
  onResolveMistake?: (kind: 'word' | 'skill', id: string, bonusCoins: number) => void;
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

function highlightWordInSentence(sentence: string, highlightWord?: string) {
  if (!highlightWord) return sentence;
  const regex = new RegExp(`(${escapeRegExp(highlightWord)})`, 'i');
  return sentence.split(regex).map((part, idx) =>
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

const SKILL_CATEGORIES: { id: 'all' | IReadySkillCategory; label: string }[] = [
  { id: 'all', label: 'All Skills (540–600)' },
  { id: 'comprehension', label: 'Reading Comprehension' },
  { id: 'context_clues', label: 'Context Clues' },
  { id: 'figurative', label: 'Figurative Language' },
  { id: 'word_transform', label: 'Suffixes (-ion, -ness, -ly)' },
  { id: 'prefix', label: 'Prefixes' },
  { id: 'roots', label: 'Greek & Latin Roots' },
  { id: 'multiple_meaning', label: 'Multiple Meaning' },
  { id: 'shades_of_meaning', label: 'Word Strength' },
  { id: 'homophones', label: 'Homophones' },
  { id: 'syn_ant', label: 'Synonyms & Antonyms' },
];

type MistakeItem =
  | { kind: 'word'; id: string; word: AdventureWord }
  | { kind: 'skill'; id: string; skill: IReadySkillQuestion };

export function WordBookView({
  progress,
  initialSection = 'skills',
  onSkillAnswered,
  onResolveMistake,
}: WordBookViewProps) {
  const { masteredWords, wordMemory, answeredSkillIds, missedWordIds, missedSkillIds } = progress;
  const [section, setSection] = useState<'skills' | 'diary' | 'mistakes'>(initialSection);
  const mistakeTimerRef = useRef<number | null>(null);

  const adaptiveProfile = useMemo(
    () => computeAdaptiveProfile(wordMemory, Object.keys(answeredSkillIds).length),
    [wordMemory, answeredSkillIds]
  );

  useEffect(() => {
    return () => {
      if (mistakeTimerRef.current !== null) {
        window.clearTimeout(mistakeTimerRef.current);
      }
      stopSpeech();
    };
  }, []);

  // Skill Practice State (strict 2-strike rule)
  const [skillCategory, setSkillCategory] = useState<'all' | IReadySkillCategory>('all');
  const [questionIdx, setQuestionIdx] = useState(0);
  const [skillWrongChoices, setSkillWrongChoices] = useState<string[]>([]);
  const [skillSolved, setSkillSolved] = useState(false);
  const [skillFailedOut, setSkillFailedOut] = useState(false);
  const [showRuleCards, setShowRuleCards] = useState(true);

  const skillPool = useMemo<IReadySkillQuestion[]>(() => {
    if (skillCategory === 'all') return ALL_IREADY_SKILL_QUESTIONS;
    return ALL_IREADY_SKILL_QUESTIONS.filter((q) => q.category === skillCategory);
  }, [skillCategory]);

  const currentSkillQ =
    skillPool.length > 0 ? skillPool[questionIdx % skillPool.length] : null;
  const currentOptions = useMemo(() => {
    if (!currentSkillQ) return [];
    return shuffle([currentSkillQ.correctAnswer, ...currentSkillQ.distractors]);
  }, [currentSkillQ]);

  // Mistake Den State (strict 2-strike rule + guarded resolution timer)
  const mistakeItems = useMemo<MistakeItem[]>(() => {
    const items: MistakeItem[] = [];
    for (const w of ALL_GATE_WORDS) {
      if (missedWordIds[w.id]) items.push({ kind: 'word', id: w.id, word: w });
    }
    for (const s of ALL_IREADY_SKILL_QUESTIONS) {
      if (missedSkillIds[s.id]) items.push({ kind: 'skill', id: s.id, skill: s });
    }
    return items;
  }, [missedWordIds, missedSkillIds]);

  const [mistakeIdx, setMistakeIdx] = useState(0);
  const [mistakeWrongChoices, setMistakeWrongChoices] = useState<string[]>([]);
  const [mistakeSolved, setMistakeSolved] = useState(false);
  const [mistakeFailedOut, setMistakeFailedOut] = useState(false);
  const [mistakeMsg, setMistakeMsg] = useState<string>('');

  const activeMistake =
    mistakeItems.length > 0 ? mistakeItems[mistakeIdx % mistakeItems.length] : null;

  const activeMistakeOptions = useMemo(() => {
    if (!activeMistake) return [];
    if (activeMistake.kind === 'word') {
      return shuffle([activeMistake.word.kidDef, ...activeMistake.word.distractorDefs]);
    }
    return shuffle([activeMistake.skill.correctAnswer, ...activeMistake.skill.distractors]);
  }, [activeMistake]);

  // Word Diary State
  const [wordFilter, setWordFilter] = useState<'all' | 'mastered' | 'upcoming'>('all');
  const [flashIdx, setFlashIdx] = useState(0);
  const [showBack, setShowBack] = useState(false);

  const filteredWords = useMemo(() => {
    if (wordFilter === 'mastered') {
      return ALL_GATE_WORDS.filter((w) => masteredWords[w.id]);
    }
    if (wordFilter === 'upcoming') {
      return ALL_GATE_WORDS.filter((w) => !masteredWords[w.id]);
    }
    return ALL_GATE_WORDS;
  }, [wordFilter, masteredWords]);

  const practicePool = useMemo(() => {
    const known = ALL_GATE_WORDS.filter((w) => masteredWords[w.id]);
    return known.length > 0 ? known : ALL_GATE_WORDS.slice(0, 12);
  }, [masteredWords]);

  const currentFlash = practicePool[flashIdx % practicePool.length];

  const handleSpeak = (text: string) => {
    unlockSpeechOnGesture();
    speakText(text, 0.9);
  };

  const clearMistakeTimer = () => {
    if (mistakeTimerRef.current !== null) {
      window.clearTimeout(mistakeTimerRef.current);
      mistakeTimerRef.current = null;
    }
  };

  const resetSkillAttemptState = () => {
    setSkillWrongChoices([]);
    setSkillSolved(false);
    setSkillFailedOut(false);
  };

  const resetMistakeAttemptState = () => {
    clearMistakeTimer();
    setMistakeWrongChoices([]);
    setMistakeSolved(false);
    setMistakeFailedOut(false);
    setMistakeMsg('');
  };

  const handleAnswerSkill = (choice: string) => {
    if (
      !currentSkillQ ||
      skillSolved ||
      skillFailedOut ||
      skillWrongChoices.includes(choice)
    ) {
      return;
    }
    if (choice === currentSkillQ.correctAnswer) {
      playBattleSfx('correct');
      setSkillSolved(true);
      const isFirstTime = !answeredSkillIds[currentSkillQ.id];
      const earned = skillWrongChoices.length === 0 && isFirstTime ? 5 : 2;
      onSkillAnswered(currentSkillQ.id, earned);
    } else {
      playBattleSfx('hurt');
      const nextWrong = [...skillWrongChoices, choice];
      setSkillWrongChoices(nextWrong);
      if (nextWrong.length >= 2) {
        setSkillFailedOut(true);
      }
    }
  };

  const handleNextSkillQuestion = () => {
    resetSkillAttemptState();
    if (skillPool.length > 0) {
      setQuestionIdx((i) => (i + 1) % skillPool.length);
    }
  };

  const handleAnswerMistake = (choice: string) => {
    if (
      !activeMistake ||
      mistakeSolved ||
      mistakeFailedOut ||
      mistakeWrongChoices.includes(choice)
    ) {
      return;
    }
    const correctAns =
      activeMistake.kind === 'word'
        ? activeMistake.word.kidDef
        : activeMistake.skill.correctAnswer;

    if (choice === correctAns) {
      playBattleSfx('victory');
      setMistakeSolved(true);
      setMistakeMsg('Conquered! +5 Star Coins earned!');
      clearMistakeTimer();
      const targetKind = activeMistake.kind;
      const targetId = activeMistake.id;
      mistakeTimerRef.current = window.setTimeout(() => {
        onResolveMistake?.(targetKind, targetId, 5);
        setMistakeWrongChoices([]);
        setMistakeSolved(false);
        setMistakeFailedOut(false);
        setMistakeMsg('');
        setMistakeIdx(0);
      }, 950);
    } else {
      playBattleSfx('hurt');
      const nextWrong = [...mistakeWrongChoices, choice];
      setMistakeWrongChoices(nextWrong);
      if (nextWrong.length >= 2) {
        setMistakeFailedOut(true);
        setMistakeMsg(
          activeMistake.kind === 'word'
            ? `2 wrong tries! "${activeMistake.word.word}" means: "${activeMistake.word.kidDef}". (${activeMistake.word.memoryTrick})`
            : `2 wrong tries! The right answer was "${activeMistake.skill.correctAnswer}". ${activeMistake.skill.explanation}`
        );
      } else {
        setMistakeMsg(
          activeMistake.kind === 'word'
            ? `1 try left! Hint: ${activeMistake.word.memoryTrick}`
            : `1 try left! Rule: ${activeMistake.skill.ruleSummary} (${activeMistake.skill.ruleExample})`
        );
      }
    }
  };

  const handleNextAfterMistakeFail = () => {
    resetMistakeAttemptState();
    if (mistakeItems.length > 1) {
      setMistakeIdx((i) => (i + 1) % mistakeItems.length);
    } else {
      // Only 1 mistake left — move to a brand-new Skill Practice question instead of repeating the same one!
      setSection('skills');
      handleNextSkillQuestion();
    }
  };

  return (
    <div className="flex w-full flex-1 flex-col space-y-5 pb-4">
      {/* Top Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#e6dccf] bg-white px-6 py-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#292130]">
            Warrior iReady Skill Book
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#5d5368]">
            <span>
              Est. i-Ready Level:{' '}
              <span className="font-num font-bold text-[#d94b75]">
                {adaptiveProfile.estimatedIReadyScore}
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <span className="font-num font-bold text-[#2c8a67]">
                {adaptiveProfile.strongMasteredCount}
              </span>{' '}
              Long-Term Mastered
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <span className="font-num font-bold text-[#6d4c9c]">
                {Object.keys(masteredWords).length}/{ALL_GATE_WORDS.length}
              </span>{' '}
              Words Learned
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <span className="font-num font-bold text-[#b4690e]">
                {adaptiveProfile.dueReviewCount}
              </span>{' '}
              Ready to Review
            </span>
          </div>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#f3ece2] p-1">
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              clearMistakeTimer();
              setSection('skills');
            }}
            className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              section === 'skills'
                ? 'bg-white text-[#292130] shadow-xs'
                : 'text-[#5d5368] hover:text-[#292130]'
            }`}
          >
            Word Power Practice
          </button>
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              resetMistakeAttemptState();
              setSection('mistakes');
            }}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              section === 'mistakes'
                ? 'bg-white text-[#d94b75] shadow-xs'
                : 'text-[#5d5368] hover:text-[#292130]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Mistake Den ({mistakeItems.length})
          </button>
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              clearMistakeTimer();
              setSection('diary');
            }}
            className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              section === 'diary'
                ? 'bg-white text-[#292130] shadow-xs'
                : 'text-[#5d5368] hover:text-[#292130]'
            }`}
          >
            Word Diary ({ALL_GATE_WORDS.length})
          </button>
        </div>
      </div>

      {/* TAB 1: I-READY SKILL PRACTICE + SUFFIX RULE GUIDE */}
      {section === 'skills' && currentSkillQ && (
        <div className="space-y-6">
          {/* Category Filter Strip */}
          <div className="flex flex-wrap items-center gap-2">
            {SKILL_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSkillCategory(cat.id);
                  setQuestionIdx(0);
                  resetSkillAttemptState();
                }}
                className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  skillCategory === cat.id
                    ? 'bg-[#292130] text-white'
                    : 'border border-[#e6dccf] bg-white text-[#5d5368] hover:bg-[#f3ece2]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Interactive Skill Practice Card */}
          <section className="rounded-3xl border border-[#e6dccf] bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#6d4c9c]">
                <Wand2 className="h-4 w-4" />
                <span>{currentSkillQ.skillBadge}</span>
                <span aria-hidden="true">·</span>
                <span className="font-num text-[#7f748c]">
                  {(questionIdx % skillPool.length) + 1}/{skillPool.length}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#c98617]">
                  <Sparkles className="h-3.5 w-3.5" />
                  +5 Star Coins
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleSpeak(
                      `${currentSkillQ.prompt} ${currentSkillQ.sentence || ''}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-3.5 py-1.5 text-xs font-semibold text-[#292130] hover:bg-[#f3ece2]"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#d94b75]" />
                  Read Aloud
                </button>
              </div>
            </div>

            <h2 className="font-display mt-3 text-2xl font-bold leading-snug text-[#292130]">
              {currentSkillQ.prompt}
            </h2>

            {currentSkillQ.sentence && (
              <p className="mt-3 rounded-2xl bg-[#faf6f0] p-4 text-base leading-relaxed text-[#292130]">
                {highlightWordInSentence(
                  currentSkillQ.sentence,
                  currentSkillQ.highlightWord
                )}
              </p>
            )}

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {currentOptions.map((opt) => {
                const isWrong = skillWrongChoices.includes(opt);
                const isRight = (skillSolved || skillFailedOut) && opt === currentSkillQ.correctAnswer;
                const disabled = skillSolved || skillFailedOut || isWrong;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleAnswerSkill(opt)}
                    className={`rounded-2xl border px-4 py-4 text-left text-sm font-semibold transition-colors ${
                      isRight
                        ? 'border-[#2c8a67] bg-[#ecfdf5] text-[#1e5c45]'
                        : isWrong
                          ? 'border-[#e6dccf] bg-[#f4ede3] text-[#9b8fa6] line-through opacity-65'
                          : 'border-[#e6dccf] bg-[#faf6f0] text-[#292130] hover:border-[#d94b75] hover:bg-[#fff5f7]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {(skillSolved || skillFailedOut || skillWrongChoices.length > 0) && (
              <div
                className={`mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 ${
                  skillSolved
                    ? 'border-[#2c8a67]/40 bg-[#ecfdf5] text-[#1e5c45]'
                    : skillFailedOut
                      ? 'border-[#fda4af] bg-[#fff1f2] text-[#9f1239]'
                      : 'border-[#f59e0b]/45 bg-[#fffbeb] text-[#92400e]'
                }`}
              >
                <div className="text-sm font-semibold">
                  {skillSolved
                    ? `Awesome! ${currentSkillQ.explanation}`
                    : skillFailedOut
                      ? `2 wrong tries! The right answer was "${currentSkillQ.correctAnswer}". ${currentSkillQ.explanation}`
                      : `1 try left! Rule: ${currentSkillQ.ruleSummary} (${currentSkillQ.ruleExample})`}
                </div>
                {(skillSolved || skillFailedOut) && (
                  <button
                    type="button"
                    onClick={handleNextSkillQuestion}
                    className={`whitespace-nowrap shrink-0 rounded-xl px-5 py-2.5 text-sm font-bold text-white ${
                      skillFailedOut
                        ? 'bg-[#be123c] hover:bg-[#9f1239]'
                        : 'bg-[#2c8a67] hover:bg-[#227053]'
                    }`}
                  >
                    {skillFailedOut ? 'Answer a New Question →' : 'Next Question'}
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Word Transformer Rule Guide */}
          <section className="rounded-3xl border border-[#e6dccf] bg-white p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#292130]">
                  Suffix Transformer Guide
                </h3>
                <p className="text-xs text-[#7f748c]">
                  {SKILL_CATEGORY_META.word_transform.shortDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRuleCards((s) => !s)}
                className="whitespace-nowrap text-xs font-semibold text-[#6d4c9c] hover:underline"
              >
                {showRuleCards ? 'Hide Guide' : 'Show Guide'}
              </button>
            </div>

            {showRuleCards && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {IREADY_CHEAT_CARDS.map((card) => (
                  <div
                    key={card.id}
                    className="rounded-2xl border border-[#e6dccf] bg-[#faf6f0] p-4"
                  >
                    <div className="text-sm font-bold text-[#d94b75]">{card.pattern}</div>
                    <p className="mt-1 text-xs leading-relaxed text-[#5d5368]">
                      {card.meaning}
                    </p>
                    <div className="mt-2 border-t border-[#e6dccf] pt-2 text-xs font-medium text-[#292130]">
                      {card.examples}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: SMART MISTAKE DEN REVIEW */}
      {section === 'mistakes' && (
        <div className="space-y-5">
          {!activeMistake ? (
            <section className="rounded-3xl border border-[#2c8a67]/30 bg-[#ecfdf5] p-10 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#2c8a67]" />
              <h2 className="font-display mt-3 text-2xl font-bold text-[#1e5c45]">
                Your Mistake Den is Sparkly Clean!
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#2c6648]">
                Any word or i-Ready Reading question you miss on the first try during a StarClan
                Word Gate automatically appears here so you can practice and conquer it for +5 Star
                Coins!
              </p>
            </section>
          ) : (
            <section className="rounded-3xl border border-[#e6dccf] bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-bold uppercase tracking-wide text-[#d94b75]">
                  Mistake Review {(mistakeIdx % mistakeItems.length) + 1} of{' '}
                  {mistakeItems.length} · Conquer for +5 Star Coins!
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleSpeak(
                      activeMistake.kind === 'word'
                        ? activeMistake.word.word
                        : `${activeMistake.skill.prompt} ${activeMistake.skill.sentence || ''}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-3.5 py-1.5 text-xs font-semibold text-[#292130] hover:bg-[#f3ece2]"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#d94b75]" />
                  Read Aloud
                </button>
              </div>

              {activeMistake.kind === 'word' ? (
                <>
                  <h2 className="font-display mt-3 text-3xl font-bold text-[#292130]">
                    What does &ldquo;{activeMistake.word.word}&rdquo; mean?
                  </h2>
                  {activeMistake.word.wordParts && (
                    <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6d4c9c]">
                      <Puzzle className="h-3.5 w-3.5" />
                      {activeMistake.word.wordParts}
                    </div>
                  )}
                  <p className="mt-3 rounded-xl bg-[#faf6f0] p-3.5 text-sm text-[#5d5368]">
                    Story Clue: {activeMistake.word.storyFull}
                  </p>
                </>
              ) : (
                <>
                  <div className="mt-2 text-xs font-semibold text-[#6d4c9c]">
                    {activeMistake.skill.skillBadge}
                  </div>
                  <h2 className="font-display mt-1 text-2xl font-bold text-[#292130]">
                    {activeMistake.skill.prompt}
                  </h2>
                  {activeMistake.skill.sentence && (
                    <p className="mt-3 rounded-xl bg-[#faf6f0] p-3.5 text-sm leading-relaxed text-[#292130]">
                      {highlightWordInSentence(
                        activeMistake.skill.sentence,
                        activeMistake.skill.highlightWord
                      )}
                    </p>
                  )}
                </>
              )}

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {activeMistakeOptions.map((opt) => {
                  const correctAns =
                    activeMistake.kind === 'word'
                      ? activeMistake.word.kidDef
                      : activeMistake.skill.correctAnswer;
                  const isWrong = mistakeWrongChoices.includes(opt);
                  const isRight = (mistakeSolved || mistakeFailedOut) && opt === correctAns;
                  const disabled = mistakeSolved || mistakeFailedOut || isWrong;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleAnswerMistake(opt)}
                      className={`rounded-2xl border px-4 py-4 text-left text-sm font-semibold transition-colors ${
                        isRight
                          ? 'border-[#2c8a67] bg-[#ecfdf5] text-[#1e5c45]'
                          : isWrong
                            ? 'border-[#e6dccf] bg-[#f4ede3] text-[#9b8fa6] line-through opacity-65'
                            : 'border-[#e6dccf] bg-[#faf6f0] text-[#292130] hover:border-[#d94b75] hover:bg-[#fff5f7]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {mistakeMsg && (
                <div
                  className={`mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 text-sm font-semibold ${
                    mistakeSolved
                      ? 'border-[#2c8a67]/40 bg-[#ecfdf5] text-[#1e5c45]'
                      : mistakeFailedOut
                        ? 'border-[#fda4af] bg-[#fff1f2] text-[#9f1239]'
                        : 'border-[#f59e0b]/45 bg-[#fffbeb] text-[#92400e]'
                  }`}
                >
                  <div className="flex-1">{mistakeMsg}</div>
                  {mistakeFailedOut && (
                    <button
                      type="button"
                      onClick={handleNextAfterMistakeFail}
                      className="whitespace-nowrap shrink-0 rounded-xl bg-[#be123c] px-4 py-2 text-xs font-bold text-white hover:bg-[#9f1239]"
                    >
                      Answer a New Question →
                    </button>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* TAB 3: WORD DIARY & FLASHCARDS */}
      {section === 'diary' && (
        <div className="space-y-6">
          {currentFlash && (
            <section className="rounded-3xl border border-[#e6dccf] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-[#7f748c]">
                    Flashcard Review · Level {currentFlash.levelId}
                  </div>
                  <div className="font-display mt-1 text-3xl font-bold text-[#292130]">
                    {currentFlash.word}{' '}
                    <span className="font-num text-sm font-medium text-[#7f748c]">
                      ({currentFlash.syllables})
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSpeak(currentFlash.word)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-4 py-2 text-sm font-semibold text-[#292130] hover:bg-[#f3ece2]"
                  >
                    <Volume2 className="h-4 w-4 text-[#d94b75]" />
                    Hear Word
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBack((b) => !b)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-4 py-2 text-sm font-semibold text-[#6d4c9c] hover:bg-[#f3ece2]"
                  >
                    <RotateCw className="h-4 w-4" />
                    {showBack ? 'Hide Meaning' : 'Show Meaning'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowBack(false);
                      setFlashIdx((i) => (i + 1) % practicePool.length);
                    }}
                    className="whitespace-nowrap rounded-xl bg-[#d94b75] px-4 py-2 text-sm font-bold text-white hover:bg-[#be3b62]"
                  >
                    Next Card
                  </button>
                </div>
              </div>

              {showBack && (
                <div className="mt-4 border-t border-[#f3ece2] pt-4 text-sm text-[#292130]">
                  <p className="font-semibold">{currentFlash.kidDef}</p>
                  {currentFlash.wordParts && (
                    <p className="mt-1 text-xs font-semibold text-[#6d4c9c]">
                      Word Parts: {currentFlash.wordParts}
                    </p>
                  )}
                  <p className="mt-1 text-[#5d5368]">{currentFlash.storyFull}</p>
                  <p className="mt-1 text-xs font-medium text-[#2c8a67]">
                    {currentFlash.memoryTrick}
                  </p>
                </div>
              )}
            </section>
          )}

          <div className="inline-flex items-center gap-1 rounded-xl bg-[#f3ece2] p-1">
            {[
              { id: 'all' as const, label: `All ${ALL_GATE_WORDS.length} Words` },
              { id: 'mastered' as const, label: 'Mastered' },
              { id: 'upcoming' as const, label: 'To Learn' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setWordFilter(f.id)}
                className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  wordFilter === f.id
                    ? 'bg-white text-[#292130] shadow-xs'
                    : 'text-[#5d5368] hover:text-[#292130]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredWords.length === 0 ? (
            <div className="rounded-2xl border border-[#e6dccf] bg-white p-8 text-center text-sm text-[#5d5368]">
              Play a level and open its StarClan Word Gate to collect mastered words here.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredWords.map((w) => {
                const mem = wordMemory[w.id];
                const isMastered = Boolean(masteredWords[w.id]);
                const stageLabel = mem
                  ? MEMORY_STAGE_LABELS[mem.stage] || 'Learning'
                  : isMastered
                    ? 'Familiar'
                    : null;
                return (
                  <div
                    key={w.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#e6dccf] bg-white p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#7f748c]">
                        <span>
                          Tier {w.levelId <= 4 ? '1 (540)' : w.levelId <= 8 ? '2 (570)' : '3 (600)'} ·{' '}
                          <span className="font-num">{w.syllables}</span>
                        </span>
                        {stageLabel && (
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              (mem?.stage ?? 2) >= 4
                                ? 'text-[#2c8a67]'
                                : mem?.stage === 0
                                  ? 'text-[#d94b75]'
                                  : 'text-[#6d4c9c]'
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {stageLabel}
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <h3 className="font-display text-xl font-bold text-[#292130]">
                          {w.word}
                        </h3>
                        <button
                          type="button"
                          onClick={() => handleSpeak(w.word)}
                          aria-label={`Hear ${w.word}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#e6dccf] bg-[#faf6f0] text-[#d94b75] hover:bg-[#f3ece2]"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      </div>

                      <p className="mt-2 text-sm leading-relaxed text-[#5d5368]">
                        {w.kidDef}
                      </p>
                      {w.wordParts && (
                        <p className="mt-1.5 text-xs font-semibold text-[#6d4c9c]">
                          {w.wordParts}
                        </p>
                      )}
                    </div>

                    <p className="mt-3 border-t border-[#f3ece2] pt-3 text-xs text-[#7f748c]">
                      {w.storyFull}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
