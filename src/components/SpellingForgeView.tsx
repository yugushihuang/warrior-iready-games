import { Lightbulb, RotateCcw, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { shuffleArray } from '../data/ireadyWords';
import { SpellMode, SpellQuestion } from '../types';
import { speakText } from '../utils/audioAndIcon';

export type SpellFilter = 'all' | SpellMode;

interface SpellingForgeViewProps {
  question: SpellQuestion;
  filter: SpellFilter;
  locked: boolean;
  chosenOption: string | null;
  totalSpellCount: number;
  isActiveView: boolean;
  onChangeFilter: (filter: SpellFilter) => void;
  onResult: (isCorrect: boolean, userAnswer: string) => void;
}

interface TileChunk {
  id: number;
  txt: string;
}

const SPELL_TABS: { id: SpellFilter; label: string }[] = [
  { id: 'all', label: 'All Spelling' },
  { id: 'sp-mc', label: '🔍 Proofread MC' },
  { id: 'sp-type', label: '🎙️ Listen & Type' },
  { id: 'sp-tiles', label: '🧱 Syllable Tiles' },
  { id: 'sp-fix', label: '🐛 Fix Sentence' },
];

const MODE_PROMPTS: Record<SpellMode, string> = {
  'sp-mc': 'Proofread · Pick the CORRECT spelling:',
  'sp-type': 'Listen & Spell · Hear the word and type the exact spelling:',
  'sp-tiles': 'Syllable Builder · Tap tiles in order to build the word:',
  'sp-fix': 'Patrol Fix-It · Type the correct spelling of the underlined word:',
};

const LETTERS = ['A', 'B', 'C', 'D'];

export function SpellingForgeView({
  question,
  filter,
  locked,
  chosenOption,
  totalSpellCount,
  isActiveView,
  onChangeFilter,
  onResult,
}: SpellingForgeViewProps) {
  const [typedValue, setTypedValue] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [pickedIds, setPickedIds] = useState<number[]>([]);
  const [tileFeedback, setTileFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const mcOptions = useMemo(() => {
    if (question.mode !== 'sp-mc') return [];
    return shuffleArray([question.word, ...question.mis]);
  }, [question]);

  const scrambledTiles = useMemo<TileChunk[]>(() => {
    if (question.mode !== 'sp-tiles') return [];
    const rawChunks = question.syl.split('-');
    const chunks =
      rawChunks.length > 1 ? rawChunks : question.word.match(/.{1,2}/g) || [question.word];
    return shuffleArray(chunks.map((txt, id) => ({ id, txt })));
  }, [question]);

  useEffect(() => {
    setTypedValue('');
    setShowHint(false);
    setPickedIds([]);
    setTileFeedback('idle');

    if (isActiveView && (question.mode === 'sp-type' || question.mode === 'sp-tiles')) {
      const t = window.setTimeout(() => {
        speakText(`${question.word}. ${question.cloze.replace('____', question.word)}`);
      }, 160);
      return () => window.clearTimeout(t);
    }
  }, [question, isActiveView]);

  useEffect(() => {
    if (isActiveView && !locked && (question.mode === 'sp-type' || question.mode === 'sp-fix')) {
      inputRef.current?.focus();
    }
  }, [question, isActiveView, locked]);

  const tierLabel =
    question.tier === 1
      ? 'Spelling · ★'
      : question.tier === 2
        ? 'Spelling · ★★'
        : 'Spelling · ★★★';

  const handleHearWord = () => {
    const sentenceWithWord = question.cloze.replace('____', question.word);
    speakText(`${question.word}. ${sentenceWithWord}`);
  };

  const handleMcClick = (opt: string) => {
    if (locked) return;
    onResult(opt.toLowerCase() === question.word.toLowerCase(), opt);
  };

  const handleTypedSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (locked) return;
    const cleaned = typedValue.trim();
    if (!cleaned) return;
    const isCorrect = cleaned.toLowerCase() === question.word.toLowerCase();
    onResult(isCorrect, cleaned);
  };

  const handleTileTap = (tileId: number) => {
    if (locked) return;
    if (pickedIds.includes(tileId)) return;
    setPickedIds((prev) => [...prev, tileId]);
  };

  const handleRemovePicked = (idxToRemove: number) => {
    if (locked) return;
    setPickedIds((prev) => prev.filter((_, idx) => idx !== idxToRemove));
  };

  const handleSubmitTiles = () => {
    if (locked || pickedIds.length === 0) return;
    const built = pickedIds
      .map((id) => scrambledTiles.find((t) => t.id === id)?.txt ?? '')
      .join('');
    const isCorrect = built.toLowerCase() === question.word.toLowerCase();
    setTileFeedback(isCorrect ? 'correct' : 'wrong');
    onResult(isCorrect, built);
  };

  const syllableCount = question.syl.split('-').length;
  const hintText = `Starts with "${question.word[0].toUpperCase()}" · ${question.word.length} letters · ${syllableCount} ${syllableCount === 1 ? 'syllable' : 'syllables'}`;

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between gap-2">
      {/* Mode Filters + Hear Word */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {SPELL_TABS.map((tab) => {
            const active = filter === tab.id;
            const label = tab.id === 'all' ? `${tab.label} (${totalSpellCount})` : tab.label;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeFilter(tab.id)}
                className="min-h-[34px] cursor-pointer whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-extrabold transition-colors duration-150"
                style={{
                  background: active ? 'rgba(253, 224, 71, 0.2)' : 'rgba(30, 41, 59, 0.85)',
                  borderColor: active ? '#fde047' : 'rgba(255, 255, 255, 0.18)',
                  color: active ? '#fde047' : '#cbd5e1',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleHearWord}
          className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-400/55 bg-sky-500/20 px-3 py-1.5 text-xs font-extrabold text-sky-100 transition-colors hover:bg-sky-500/30"
        >
          <Volume2 className="h-4 w-4" />
          Hear Word
        </button>
      </div>

      {/* Prompt Banner */}
      <div
        className="flex shrink-0 items-center justify-between gap-3 rounded-xl border-[1.5px] border-emerald-400 px-3.5 py-2.5 text-white"
        style={{ background: 'linear-gradient(90deg, #15803d 0%, #166534 100%)' }}
      >
        <span className="font-extrabold leading-snug" style={{ fontSize: 'clamp(0.95rem, 1.6vw, 1.15rem)' }}>
          {MODE_PROMPTS[question.mode]}
        </span>
        <span className="shrink-0 whitespace-nowrap text-xs font-extrabold text-amber-200">
          {tierLabel}
        </span>
      </div>

      {/* Passage / Clue Box */}
      <div
        className="iready-passage-text flex min-h-0 flex-1 items-center rounded-xl border-2 border-slate-300 bg-slate-50 px-4 py-3 font-semibold leading-relaxed text-slate-900"
        style={{ fontSize: 'clamp(0.98rem, 1.65vw, 1.18rem)' }}
      >
        {question.mode === 'sp-fix' ? (
          <div className="space-y-1">
            <div dangerouslySetInnerHTML={{ __html: question.misSentence }} />
            <div className="text-sm font-medium text-slate-600">
              Hint meaning: <span className="font-bold text-slate-800">{question.def}</span>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div>
              <span className="font-extrabold text-emerald-800">Meaning:</span> {question.def}
            </div>
            <div>
              <span className="font-extrabold text-slate-700">Sentence:</span> {question.cloze}
            </div>
          </div>
        )}
      </div>

      {/* Mode-Specific Interaction Area */}
      <div className="shrink-0">
        {question.mode === 'sp-mc' && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {mcOptions.map((opt, idx) => {
              const isCorrect = opt.toLowerCase() === question.word.toLowerCase();
              const isChosen = chosenOption?.toLowerCase() === opt.toLowerCase();

              let stateClass =
                'bg-white text-slate-900 border-slate-300 shadow-[0_3px_0_#94a3b8] hover:border-amber-400 hover:bg-amber-50/40';
              let letterClass = 'bg-slate-200 text-slate-700';

              if (locked) {
                if (isCorrect) {
                  stateClass =
                    'bg-emerald-100 text-emerald-950 border-emerald-600 shadow-[0_3px_0_#15803d]';
                  letterClass = 'bg-emerald-600 text-white';
                } else if (isChosen) {
                  stateClass = 'bg-red-100 text-red-950 border-red-600 shadow-[0_3px_0_#b91c1c]';
                  letterClass = 'bg-red-600 text-white';
                }
              }

              return (
                <button
                  key={`${question.id}_${idx}`}
                  type="button"
                  disabled={locked}
                  onClick={() => handleMcClick(opt)}
                  className={`flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-xl border-[2.5px] px-3 py-2 text-left text-lg font-extrabold tracking-wide transition-all duration-150 active:translate-y-[1px] disabled:cursor-default ${stateClass}`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm font-black ${letterClass}`}
                  >
                    {LETTERS[idx]}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
        )}

        {question.mode === 'sp-tiles' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-300">
                Tap tiles in order to build the{' '}
                <span className="font-num text-amber-300">{question.word.length}</span>-letter word
                (tap a built tile to remove it):
              </span>
              <button
                type="button"
                disabled={locked || pickedIds.length === 0}
                onClick={() => setPickedIds([])}
                className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg border border-slate-500/50 bg-slate-800 px-2.5 py-1 text-xs font-extrabold text-slate-200 hover:border-amber-300 disabled:opacity-45"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>

            {/* Built Tray */}
            <div
              className="flex min-h-[52px] flex-wrap items-center gap-2 rounded-xl border-2 border-dashed px-3 py-2 transition-colors"
              style={{
                borderColor:
                  tileFeedback === 'correct'
                    ? '#22c55e'
                    : tileFeedback === 'wrong'
                      ? '#ef4444'
                      : 'rgba(148, 163, 184, 0.45)',
                background:
                  tileFeedback === 'correct'
                    ? 'rgba(22, 163, 74, 0.18)'
                    : tileFeedback === 'wrong'
                      ? 'rgba(220, 38, 38, 0.18)'
                      : 'rgba(15, 23, 42, 0.78)',
              }}
            >
              {pickedIds.length === 0 ? (
                <span className="text-xs font-semibold text-slate-400">
                  Your spelled word appears here...
                </span>
              ) : (
                pickedIds.map((id, idx) => {
                  const tile = scrambledTiles.find((t) => t.id === id);
                  if (!tile) return null;
                  return (
                    <button
                      key={`built_${id}_${idx}`}
                      type="button"
                      disabled={locked}
                      onClick={() => handleRemovePicked(idx)}
                      className="cursor-pointer rounded-xl border-2 border-amber-500 bg-amber-100 px-3.5 py-1.5 text-lg font-black text-slate-950 shadow-[0_3px_0_#d97706] transition-transform active:translate-y-[1px]"
                    >
                      {tile.txt}
                    </button>
                  );
                })
              )}
            </div>

            {/* Pool Tray + Submit */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-h-[52px] flex-1 flex-wrap items-center gap-2 rounded-xl border-2 border-dashed border-slate-500/40 bg-slate-900/80 px-3 py-2">
                {scrambledTiles.map((tile) => {
                  const isUsed = pickedIds.includes(tile.id);
                  return (
                    <button
                      key={`pool_${tile.id}`}
                      type="button"
                      disabled={locked || isUsed}
                      onClick={() => handleTileTap(tile.id)}
                      className={`rounded-xl border-2 px-3.5 py-1.5 text-lg font-black transition-all ${
                        isUsed
                          ? 'cursor-default border-slate-600 bg-slate-800 text-slate-500 opacity-35'
                          : 'cursor-pointer border-sky-400 bg-white text-slate-950 shadow-[0_3px_0_#0284c7] hover:bg-sky-50 active:translate-y-[1px]'
                      }`}
                    >
                      {tile.txt}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={locked || pickedIds.length === 0}
                onClick={handleSubmitTiles}
                className="min-h-[52px] cursor-pointer whitespace-nowrap rounded-xl border-2 border-amber-200 px-5 text-sm font-black text-slate-950 transition-transform active:scale-[0.98] disabled:cursor-default disabled:opacity-45"
                style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}
              >
                Submit Word ✓
              </button>
            </div>
          </div>
        )}

        {(question.mode === 'sp-type' || question.mode === 'sp-fix') && (
          <form onSubmit={handleTypedSubmit} className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowHint((prev) => !prev)}
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-sky-400/40 bg-slate-800 px-3 py-1 text-xs font-extrabold text-sky-200 hover:border-sky-300"
              >
                <Lightbulb className="h-3.5 w-3.5 text-amber-300" />
                {showHint ? 'Hide Hint' : 'Hint (First Letter & Syllables)'}
              </button>
              {showHint && (
                <span className="text-xs font-extrabold text-sky-300">{hintText}</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={typedValue}
                disabled={locked}
                onChange={(e) => setTypedValue(e.target.value)}
                placeholder="Type exact spelling here..."
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                className={`min-h-[52px] min-w-[200px] flex-1 select-text rounded-xl border-[3px] bg-white px-4 py-2 text-xl font-black tracking-wider text-slate-950 outline-none transition-colors ${
                  locked
                    ? chosenOption?.toLowerCase() === question.word.toLowerCase()
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                      : 'border-red-500 bg-red-50 text-red-950'
                    : 'border-slate-400 focus:border-amber-500'
                }`}
              />
              <button
                type="submit"
                disabled={locked || !typedValue.trim()}
                className="min-h-[52px] cursor-pointer whitespace-nowrap rounded-xl border-2 border-amber-200 px-6 text-base font-black text-slate-950 transition-transform active:scale-[0.98] disabled:cursor-default disabled:opacity-45"
                style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}
              >
                Check Spelling ✓
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
