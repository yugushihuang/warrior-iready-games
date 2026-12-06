import {
  CheckCircle2,
  RotateCw,
  Sparkles,
  Volume2,
  Wand2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ALL_GATE_WORDS, AdventureProgress } from '../data/adventureData';
import {
  ALL_IREADY_SKILL_QUESTIONS,
  IREADY_CHEAT_CARDS,
  IReadySkillCategory,
  IReadySkillQuestion,
  SKILL_CATEGORY_META,
} from '../data/ireadySkillBank';
import { playBattleSfx, speakText, unlockSpeechOnGesture } from '../utils/audioAndIcon';

interface WordBookViewProps {
  progress: AdventureProgress;
  onSkillAnswered: (skillId: string, earnedBonusCoins: number) => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function highlightWordInSentence(sentence: string, highlightWord?: string) {
  if (!highlightWord) return sentence;
  const regex = new RegExp(`(${highlightWord})`, 'i');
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
  { id: 'all', label: 'All Skills' },
  { id: 'word_transform', label: 'Suffixes (-ion, -ness, -ly)' },
  { id: 'prefix', label: 'Prefixes' },
  { id: 'roots', label: 'Roots' },
  { id: 'multiple_meaning', label: 'Multiple Meaning' },
  { id: 'shades_of_meaning', label: 'Word Strength' },
  { id: 'homophones', label: 'Homophones' },
  { id: 'syn_ant', label: 'Synonyms & Antonyms' },
];

export function WordBookView({ progress, onSkillAnswered }: WordBookViewProps) {
  const { masteredWords, answeredSkillIds } = progress;
  const [section, setSection] = useState<'skills' | 'diary'>('skills');

  // Skill Practice State
  const [skillCategory, setSkillCategory] = useState<'all' | IReadySkillCategory>(
    'word_transform'
  );
  const [questionIdx, setQuestionIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [showRuleCards, setShowRuleCards] = useState(true);

  const skillPool = useMemo<IReadySkillQuestion[]>(() => {
    if (skillCategory === 'all') return ALL_IREADY_SKILL_QUESTIONS;
    return ALL_IREADY_SKILL_QUESTIONS.filter((q) => q.category === skillCategory);
  }, [skillCategory]);

  const currentSkillQ = skillPool[questionIdx % skillPool.length];
  const currentOptions = useMemo(() => {
    if (!currentSkillQ) return [];
    return shuffle([currentSkillQ.correctAnswer, ...currentSkillQ.distractors]);
  }, [currentSkillQ]);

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

  const handleAnswerSkill = (choice: string) => {
    if (!currentSkillQ || selectedChoice === currentSkillQ.correctAnswer) return;
    setSelectedChoice(choice);
    if (choice === currentSkillQ.correctAnswer) {
      playBattleSfx('correct');
      const isFirstTime = !answeredSkillIds[currentSkillQ.id];
      onSkillAnswered(currentSkillQ.id, isFirstTime ? 5 : 2);
    } else {
      playBattleSfx('hurt');
    }
  };

  const handleNextSkillQuestion = () => {
    setSelectedChoice(null);
    setQuestionIdx((i) => (i + 1) % skillPool.length);
  };

  const isCorrect =
    currentSkillQ && selectedChoice === currentSkillQ.correctAnswer;

  return (
    <div className="flex w-full flex-1 flex-col space-y-5 pb-4">
      {/* Top Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#e6dccf] bg-white px-6 py-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#292130]">
            Warrior iReady Skill Book
          </h1>
          <div className="mt-1 text-sm text-[#5d5368]">
            <span className="font-num font-bold text-[#2c8a67]">
              {Object.keys(answeredSkillIds).length}/{ALL_IREADY_SKILL_QUESTIONS.length}
            </span>{' '}
            Skills Mastered ·{' '}
            <span className="font-num font-bold text-[#6d4c9c]">
              {Object.keys(masteredWords).length}/{ALL_GATE_WORDS.length}
            </span>{' '}
            Words Learned
          </div>
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl bg-[#f3ece2] p-1">
          <button
            type="button"
            onClick={() => setSection('skills')}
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
            onClick={() => setSection('diary')}
            className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              section === 'diary'
                ? 'bg-white text-[#292130] shadow-xs'
                : 'text-[#5d5368] hover:text-[#292130]'
            }`}
          >
            Word Diary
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
                  setSelectedChoice(null);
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
                const picked = selectedChoice === opt;
                const rightChoice = opt === currentSkillQ.correctAnswer;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleAnswerSkill(opt)}
                    className={`rounded-2xl border px-4 py-4 text-left text-sm font-semibold transition-colors ${
                      picked && rightChoice
                        ? 'border-[#2c8a67] bg-[#ecfdf5] text-[#1e5c45]'
                        : picked && !rightChoice
                          ? 'border-[#d94b75] bg-[#fff1f4] text-[#9f264b]'
                          : 'border-[#e6dccf] bg-[#faf6f0] text-[#292130] hover:border-[#d94b75] hover:bg-[#fff5f7]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {selectedChoice && (
              <div
                className={`mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 ${
                  isCorrect
                    ? 'border-[#2c8a67]/40 bg-[#ecfdf5] text-[#1e5c45]'
                    : 'border-[#d94b75]/40 bg-[#fff1f4] text-[#9f264b]'
                }`}
              >
                <div className="text-sm font-semibold">
                  {isCorrect
                    ? `Awesome! ${currentSkillQ.explanation}`
                    : `Try again! Rule: ${currentSkillQ.ruleSummary} (${currentSkillQ.ruleExample})`}
                </div>
                {isCorrect && (
                  <button
                    type="button"
                    onClick={handleNextSkillQuestion}
                    className="whitespace-nowrap shrink-0 rounded-xl bg-[#2c8a67] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#227053]"
                  >
                    Next Question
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

      {/* TAB 2: WORD DIARY & FLASHCARDS */}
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
                const isMastered = Boolean(masteredWords[w.id]);
                return (
                  <div
                    key={w.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#e6dccf] bg-white p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#7f748c]">
                        <span>
                          Level {w.levelId} · <span className="font-num">{w.syllables}</span>
                        </span>
                        {isMastered && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#2c8a67]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mastered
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
