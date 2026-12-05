import {
  ArrowRight,
  BookOpen,
  Check,
  HelpCircle,
  Sparkles,
  Star,
  Volume2,
  Wand2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  ACCESSORIES,
  AdventureLevel,
  AdventureProgress,
  AdventureWord,
  COMPANION_KITS,
  getWordsForLevel,
} from '../data/adventureData';
import {
  IReadySkillQuestion,
  pickGateSkillQuestion,
} from '../data/ireadySkillBank';
import { WarriorCat } from '../types';
import { playBattleSfx, speakText, unlockSpeechOnGesture } from '../utils/audioAndIcon';
import { DressedCatPortrait } from './DressedCatPortrait';

interface WordGateModalProps {
  level: AdventureLevel;
  starsEarned: number;
  cat: WarriorCat;
  equipped: AdventureProgress['equippedAccessories'];
  answeredSkillIds: Record<string, boolean>;
  onGatePassed: (wordIds: string[], skillQuestionId: string) => void;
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

function renderHighlightedSentence(sentence: string, highlightWord?: string) {
  if (!highlightWord) return sentence;
  const regex = new RegExp(`(${highlightWord})`, 'i');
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

type GateStage = 'memorize' | 'quiz' | 'celebrate';

export function WordGateModal({
  level,
  starsEarned,
  cat,
  equipped,
  answeredSkillIds,
  onGatePassed,
  onGoNextLevel,
  onGoStudio,
  onCloseToMap,
}: WordGateModalProps) {
  const words = useMemo<AdventureWord[]>(() => getWordsForLevel(level), [level]);

  // Pick one fresh i-Ready skill challenge (e.g. -ion verb->noun, roots, multiple-meaning, shades, homophones)
  const [skillQuestion] = useState<IReadySkillQuestion>(() =>
    pickGateSkillQuestion(level.id, answeredSkillIds)
  );

  const [stage, setStage] = useState<GateStage>('memorize');

  // Stage 1: Study 3 words + 1 mini i-Ready Word Power rule card (indices 0, 1, 2 = words; 3 = skill rule card)
  const [studyIdx, setStudyIdx] = useState(0);

  // Stage 2: 4-question trial (0 = Meaning, 1 = Letter-Tile Spelling, 2 = Story Cloze, 3 = i-Ready Skill Challenge)
  const [quizIdx, setQuizIdx] = useState(0);
  const [feedback, setFeedback] = useState<{
    kind: 'idle' | 'wrong' | 'right';
    message: string;
  }>({ kind: 'idle', message: '' });

  const meaningOptions = useMemo(() => {
    const w = words[0];
    if (!w) return [];
    return shuffle([w.kidDef, ...w.distractorDefs]);
  }, [words]);

  const spellWord = words[1]?.word.toLowerCase() ?? 'gentle';
  const [availableTiles, setAvailableTiles] = useState<
    { id: number; ch: string; used: boolean }[]
  >(() =>
    shuffle(spellWord.split('').map((ch, idx) => ({ id: idx, ch, used: false })))
  );
  const [placedTileIds, setPlacedTileIds] = useState<number[]>([]);
  const [showSpellTip, setShowSpellTip] = useState(false);

  const clozeOptions = useMemo(() => {
    const w = words[2];
    if (!w) return [];
    return shuffle([w.word, ...w.distractorWords]);
  }, [words]);

  const skillOptions = useMemo(() => {
    return shuffle([skillQuestion.correctAnswer, ...skillQuestion.distractors]);
  }, [skillQuestion]);

  useEffect(() => {
    setAvailableTiles(
      shuffle(spellWord.split('').map((ch, idx) => ({ id: idx, ch, used: false })))
    );
    setPlacedTileIds([]);
    setShowSpellTip(false);
  }, [spellWord]);

  const currentStudyWord = studyIdx < 3 ? words[studyIdx] : null;
  const unlockedAccessory = level.rewardAccessoryId
    ? ACCESSORIES.find((a) => a.id === level.rewardAccessoryId)
    : null;
  const unlockedKit = level.rewardKitId
    ? COMPANION_KITS.find((k) => k.id === level.rewardKitId)
    : null;

  const handleHear = (text: string) => {
    unlockSpeechOnGesture();
    speakText(text, 0.9);
  };

  const handleNextStudyCard = () => {
    unlockSpeechOnGesture();
    playBattleSfx('correct');
    if (studyIdx < 3) {
      setStudyIdx((i) => i + 1);
    } else {
      setStage('quiz');
      setQuizIdx(0);
      setFeedback({ kind: 'idle', message: '' });
    }
  };

  const advanceQuizOrFinish = () => {
    setTimeout(() => {
      setFeedback({ kind: 'idle', message: '' });
      if (quizIdx < 3) {
        setQuizIdx((q) => q + 1);
      } else {
        playBattleSfx('victory');
        onGatePassed(
          words.map((w) => w.id),
          skillQuestion.id
        );
        setStage('celebrate');
      }
    }, 900);
  };

  const handleMeaningPick = (choice: string) => {
    if (feedback.kind === 'right') return;
    const target = words[0];
    if (choice === target.kidDef) {
      playBattleSfx('correct');
      setFeedback({
        kind: 'right',
        message: `Spot on! You remembered "${target.word}"!`,
      });
      advanceQuizOrFinish();
    } else {
      playBattleSfx('hurt');
      setFeedback({
        kind: 'wrong',
        message: `Almost! Hint: ${target.memoryTrick}`,
      });
    }
  };

  const handlePickTile = (tileId: number) => {
    if (feedback.kind === 'right') return;
    const tile = availableTiles.find((t) => t.id === tileId);
    if (!tile || tile.used) return;

    const nextTiles = availableTiles.map((t) =>
      t.id === tileId ? { ...t, used: true } : t
    );
    const nextPlaced = [...placedTileIds, tileId];
    setAvailableTiles(nextTiles);
    setPlacedTileIds(nextPlaced);
    setFeedback({ kind: 'idle', message: '' });

    if (nextPlaced.length === spellWord.length) {
      const spelled = nextPlaced
        .map((id) => nextTiles.find((t) => t.id === id)?.ch ?? '')
        .join('');
      if (spelled === spellWord) {
        playBattleSfx('correct');
        setFeedback({
          kind: 'right',
          message: `Perfect spelling: ${spellWord.toUpperCase()}!`,
        });
        advanceQuizOrFinish();
      } else {
        playBattleSfx('hurt');
        setFeedback({
          kind: 'wrong',
          message: `Close! Tap any placed letter to remove it. Tip: ${words[1].spellHint}`,
        });
      }
    }
  };

  const handleRemovePlacedTile = (posIdx: number) => {
    if (feedback.kind === 'right') return;
    const removedId = placedTileIds[posIdx];
    setPlacedTileIds((prev) => prev.filter((_, idx) => idx !== posIdx));
    setAvailableTiles((prev) =>
      prev.map((t) => (t.id === removedId ? { ...t, used: false } : t))
    );
    setFeedback({ kind: 'idle', message: '' });
  };

  const handleRevealNextLetter = () => {
    setShowSpellTip(true);
    const currentStr = placedTileIds
      .map((id) => availableTiles.find((t) => t.id === id)?.ch ?? '')
      .join('');
    let prefixLen = 0;
    while (prefixLen < currentStr.length && currentStr[prefixLen] === spellWord[prefixLen]) {
      prefixLen += 1;
    }
    const keptIds = placedTileIds.slice(0, prefixLen);
    const keptSet = new Set(keptIds);
    const neededChar = spellWord[prefixLen];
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

    if (nextPlaced.length === spellWord.length) {
      playBattleSfx('correct');
      setFeedback({
        kind: 'right',
        message: `Perfect spelling: ${spellWord.toUpperCase()}!`,
      });
      advanceQuizOrFinish();
    }
  };

  const handleClozePick = (wordChoice: string) => {
    if (feedback.kind === 'right') return;
    const target = words[2];
    if (wordChoice === target.word) {
      playBattleSfx('correct');
      setFeedback({
        kind: 'right',
        message: `Great fit! One last Word Power question to open the gate!`,
      });
      advanceQuizOrFinish();
    } else {
      playBattleSfx('hurt');
      setFeedback({
        kind: 'wrong',
        message: `Try again! Remember: "${target.word}" means ${target.kidDef}`,
      });
    }
  };

  const handleSkillPick = (choice: string) => {
    if (feedback.kind === 'right') return;
    if (choice === skillQuestion.correctAnswer) {
      playBattleSfx('correct');
      setFeedback({
        kind: 'right',
        message: `Brilliant! ${skillQuestion.explanation}`,
      });
      advanceQuizOrFinish();
    } else {
      playBattleSfx('hurt');
      setFeedback({
        kind: 'wrong',
        message: `Not quite! Remember: ${skillQuestion.ruleSummary} (${skillQuestion.ruleExample})`,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#292130]/65 p-4 backdrop-blur-sm">
      <div className="anim-pop-in max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#e6dccf] bg-[#faf6f0] p-6 shadow-2xl sm:p-8">
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-4 border-b border-[#e6dccf] pb-4">
          <div className="flex items-center gap-3">
            <DressedCatPortrait cat={cat} equipped={equipped} className="h-14 w-14" />
            <div>
              <div className="text-xs font-semibold text-[#6d4c9c]">
                Level {level.id} · StarClan Word Gate
              </div>
              <h2 className="font-display text-xl font-bold text-[#292130]">
                {stage === 'memorize'
                  ? studyIdx < 3
                    ? 'Learn the Gate Words'
                    : 'Word Power Rule'
                  : stage === 'quiz'
                    ? 'Pass the Gate Trial to Unlock Next Level'
                    : 'StarClan Gate Unlocked!'}
              </h2>
            </div>
          </div>

          {stage !== 'celebrate' && (
            <div className="font-num text-sm font-bold text-[#5d5368]">
              {stage === 'memorize' ? `${studyIdx + 1}/4` : `${quizIdx + 1}/4`}
            </div>
          )}
        </div>

        {/* STAGE 1: MEMORIZE 3 WORDS + 1 WORD POWER RULE CARD */}
        {stage === 'memorize' && (
          <div className="mt-6">
            {currentStudyWord ? (
              <div className="rounded-2xl border border-[#e6dccf] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-[#7f748c]">
                      Word {studyIdx + 1} of 3 ·{' '}
                      <span className="font-num">{currentStudyWord.syllables}</span>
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

                  <div className="rounded-xl bg-[#faf6f0] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#6d4c9c]">
                        Warrior Cat Story
                      </span>
                      <button
                        type="button"
                        onClick={() => handleHear(currentStudyWord.storyFull)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#6d4c9c] hover:underline"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Read Aloud
                      </button>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-[#292130]">
                      {currentStudyWord.storyFull}
                    </p>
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
            ) : (
              /* Card 4: Mini i-Ready Word Power Rule Lesson */
              <div className="rounded-2xl border border-[#e6dccf] bg-white p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6d4c9c]">
                    <Wand2 className="h-4 w-4" />
                    {skillQuestion.skillBadge}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleHear(
                        `${skillQuestion.ruleTitle}. ${skillQuestion.ruleSummary}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-3.5 py-2 text-xs font-semibold text-[#292130] hover:bg-[#f3ece2]"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#d94b75]" />
                    Read Rule
                  </button>
                </div>

                <h3 className="font-display mt-3 text-2xl font-bold text-[#292130]">
                  {skillQuestion.ruleTitle}
                </h3>
                <p className="mt-2 text-base leading-relaxed text-[#5d5368]">
                  {skillQuestion.ruleSummary}
                </p>

                <div className="mt-5 rounded-xl bg-[#faf6f0] p-4">
                  <div className="text-xs font-semibold text-[#7f748c]">Example</div>
                  <div className="mt-1 text-base font-bold text-[#d94b75]">
                    {skillQuestion.ruleExample}
                  </div>
                </div>
              </div>
            )}

            <div className="mt-5 flex items-center justify-between gap-3">
              <div className="text-xs font-medium text-[#7f748c]">
                {studyIdx < 3
                  ? `${words.map((w) => w.word).join(' · ')} · Word Rule`
                  : 'Ready for the 4-question gate trial!'}
              </div>

              <button
                type="button"
                onClick={handleNextStudyCard}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#d94b75] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#be3b62]"
              >
                <Check className="h-4 w-4" />
                {studyIdx < 2
                  ? 'Got It! Next Word'
                  : studyIdx === 2
                    ? 'See Word Power Rule'
                    : 'Start Gate Trial'}
              </button>
            </div>
          </div>
        )}

        {/* STAGE 2: 4-QUESTION GATE TRIAL */}
        {stage === 'quiz' && (
          <div className="mt-6">
            {/* Q1: Meaning Match */}
            {quizIdx === 0 && (
              <div className="rounded-2xl border border-[#e6dccf] bg-white p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs font-semibold text-[#6d4c9c]">
                    Question 1 of 4 · Word Meaning
                  </div>
                  <button
                    type="button"
                    onClick={() => handleHear(words[0].word)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6dccf] px-3 py-1.5 text-xs font-semibold text-[#292130] hover:bg-[#faf6f0]"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#d94b75]" />
                    Hear Word
                  </button>
                </div>

                <h3 className="font-display mt-3 text-2xl font-bold text-[#292130]">
                  What does "{words[0].word}" mean?
                </h3>

                <div className="mt-5 grid grid-cols-1 gap-3">
                  {meaningOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleMeaningPick(opt)}
                      className="rounded-2xl border border-[#e6dccf] bg-[#faf6f0] px-4 py-3.5 text-left text-sm font-semibold text-[#292130] transition-colors hover:border-[#d94b75] hover:bg-[#fff5f7]"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Q2: Letter-Tile Spelling */}
            {quizIdx === 1 && (
              <div className="rounded-2xl border border-[#e6dccf] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-semibold text-[#6d4c9c]">
                    Question 2 of 4 · Spell the Word
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleHear(words[1].word)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6dccf] px-3 py-1.5 text-xs font-semibold text-[#292130] hover:bg-[#faf6f0]"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[#d94b75]" />
                      Hear Word
                    </button>
                    <button
                      type="button"
                      onClick={handleRevealNextLetter}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6dccf] px-3 py-1.5 text-xs font-semibold text-[#6d4c9c] hover:bg-[#faf6f0]"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      Hint Letter
                    </button>
                  </div>
                </div>

                <h3 className="font-display mt-3 text-xl font-bold text-[#292130]">
                  Spell the word that means: "{words[1].kidDef}"
                </h3>

                {showSpellTip && (
                  <p className="mt-2 text-xs font-medium text-[#6d4c9c]">
                    {words[1].spellHint}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {Array.from({ length: spellWord.length }).map((_, idx) => {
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
                        disabled={!tile}
                        className={`font-num flex h-12 w-11 items-center justify-center rounded-xl border-2 text-xl font-bold uppercase transition-transform active:scale-95 ${
                          tile
                            ? 'border-[#d94b75] bg-[#fff5f7] text-[#292130]'
                            : 'border-dashed border-[#d6cbbd] bg-[#faf6f0] text-transparent'
                        }`}
                      >
                        {tile ? tile.ch : '_'}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                  {availableTiles.map((tile) => (
                    <button
                      key={tile.id}
                      type="button"
                      disabled={tile.used}
                      onClick={() => handlePickTile(tile.id)}
                      className={`font-num flex h-12 w-12 items-center justify-center rounded-xl border-2 text-xl font-bold uppercase transition-transform active:scale-95 ${
                        tile.used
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

            {/* Q3: Story Fill-in-the-Blank */}
            {quizIdx === 2 && (
              <div className="rounded-2xl border border-[#e6dccf] bg-white p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs font-semibold text-[#6d4c9c]">
                    Question 3 of 4 · Story Clues
                  </div>
                  <button
                    type="button"
                    onClick={() => handleHear(words[2].storyCloze)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6dccf] px-3 py-1.5 text-xs font-semibold text-[#292130] hover:bg-[#faf6f0]"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#d94b75]" />
                    Read Aloud
                  </button>
                </div>

                <h3 className="font-display mt-3 text-xl font-bold leading-snug text-[#292130]">
                  {words[2].storyCloze}
                </h3>
                <p className="mt-1.5 text-xs text-[#7f748c]">
                  Pick the best word to finish the Warrior Cat story.
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  {clozeOptions.map((wordOpt) => (
                    <button
                      key={wordOpt}
                      type="button"
                      onClick={() => handleClozePick(wordOpt)}
                      className="rounded-2xl border border-[#e6dccf] bg-[#faf6f0] px-4 py-4 text-center text-base font-bold text-[#292130] transition-colors hover:border-[#d94b75] hover:bg-[#fff5f7]"
                    >
                      {wordOpt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Q4: i-Ready Word Power Skill Boss Question! */}
            {quizIdx === 3 && (
              <div className="rounded-2xl border border-[#e6dccf] bg-white p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs font-semibold text-[#6d4c9c]">
                    Question 4 of 4 · {skillQuestion.skillBadge}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleHear(
                        `${skillQuestion.prompt} ${skillQuestion.sentence || ''}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6dccf] px-3 py-1.5 text-xs font-semibold text-[#292130] hover:bg-[#faf6f0]"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#d94b75]" />
                    Read Aloud
                  </button>
                </div>

                <h3 className="font-display mt-3 text-xl font-bold leading-snug text-[#292130]">
                  {skillQuestion.prompt}
                </h3>

                {skillQuestion.sentence && (
                  <p className="mt-3 rounded-xl bg-[#faf6f0] p-3.5 text-sm leading-relaxed text-[#292130]">
                    {renderHighlightedSentence(
                      skillQuestion.sentence,
                      skillQuestion.highlightWord
                    )}
                  </p>
                )}

                <div className="mt-5 grid grid-cols-1 gap-3">
                  {skillOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSkillPick(opt)}
                      className="rounded-2xl border border-[#e6dccf] bg-[#faf6f0] px-4 py-3.5 text-left text-sm font-semibold text-[#292130] transition-colors hover:border-[#d94b75] hover:bg-[#fff5f7]"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {feedback.kind !== 'idle' && (
              <div
                className={`mt-4 rounded-2xl border p-4 text-sm font-semibold ${
                  feedback.kind === 'right'
                    ? 'border-[#2c8a67]/40 bg-[#ecfdf5] text-[#1e5c45]'
                    : 'border-[#d94b75]/40 bg-[#fff1f4] text-[#9f264b]'
                }`}
              >
                {feedback.message}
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
              {level.id < 12
                ? `Level ${level.id + 1} Unlocked!`
                : 'StarClan Champion!'}
            </h3>

            <p className="mt-2 text-sm text-[#5d5368]">
              You mastered {words.map((w) => w.word).join(', ')}, aced{' '}
              {skillQuestion.skillBadge}, and earned +{level.rewardCoins} Star Coins!
            </p>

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
              {level.id < 12 && (
                <button
                  type="button"
                  onClick={onGoNextLevel}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#d94b75] px-6 py-3 text-sm font-bold text-white hover:bg-[#be3b62]"
                >
                  Play Level {level.id + 1}
                  <ArrowRight className="h-4 w-4" />
                </button>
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
                Home Stage
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
