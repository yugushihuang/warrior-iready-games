import { Volume2 } from 'lucide-react';
import { VocabCategory, VocabQuestion } from '../types';
import { speakText } from '../utils/audioAndIcon';

export type QuestFilter = 'all' | VocabCategory | 'review';

interface WordQuestViewProps {
  question: VocabQuestion;
  options: string[];
  locked: boolean;
  chosenOption: string | null;
  filter: QuestFilter;
  missedCount: number;
  onChangeFilter: (filter: QuestFilter) => void;
  onAnswer: (option: string) => void;
}

const FILTER_TABS: { id: Exclude<QuestFilter, 'review'>; label: string }[] = [
  { id: 'all', label: 'Adaptive Mix' },
  { id: 'context', label: 'Context Clues' },
  { id: 'prefix', label: 'Prefixes' },
  { id: 'suffix', label: 'Suffixes' },
  { id: 'roots', label: 'Roots' },
  { id: 'synant', label: 'Syn & Ant' },
];

const LETTERS = ['A', 'B', 'C', 'D'];

export function WordQuestView({
  question,
  options,
  locked,
  chosenOption,
  filter,
  missedCount,
  onChangeFilter,
  onAnswer,
}: WordQuestViewProps) {
  const starLabel =
    question.tier === 1 ? '★' : question.tier === 2 ? '★★' : '★★★';

  const handleReadAloud = () => {
    speakText(`${question.prompt}. ${question.sentence}`);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between gap-2">
      {/* Top filter controls & Read Aloud */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id;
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
                {tab.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onChangeFilter('review')}
            disabled={missedCount === 0 && filter !== 'review'}
            className="min-h-[34px] cursor-pointer whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-extrabold transition-colors duration-150 disabled:cursor-default disabled:opacity-50"
            style={{
              background: filter === 'review' ? 'rgba(253, 224, 71, 0.2)' : 'rgba(30, 41, 59, 0.85)',
              borderColor: filter === 'review' ? '#fde047' : 'rgba(255, 255, 255, 0.18)',
              color: filter === 'review' ? '#fde047' : '#cbd5e1',
            }}
          >
            ⭐ Missed ({missedCount})
          </button>
        </div>

        <button
          type="button"
          onClick={handleReadAloud}
          className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-400/55 bg-sky-500/20 px-3 py-1.5 text-xs font-extrabold text-sky-100 transition-colors hover:bg-sky-500/30"
        >
          <Volume2 className="h-4 w-4" />
          Read Aloud
        </button>
      </div>

      {/* Green i-Ready Prompt Banner */}
      <div
        className="flex shrink-0 items-center justify-between gap-3 rounded-xl border-[1.5px] border-emerald-400 px-3.5 py-2.5 text-white"
        style={{ background: 'linear-gradient(90deg, #15803d 0%, #166534 100%)' }}
      >
        <span
          className="iready-prompt-text font-extrabold leading-snug"
          style={{ fontSize: 'clamp(0.95rem, 1.6vw, 1.15rem)' }}
          dangerouslySetInnerHTML={{ __html: question.prompt }}
        />
        <span className="shrink-0 whitespace-nowrap text-xs font-extrabold text-amber-200">
          {question.skill} · {starLabel}
        </span>
      </div>

      {/* High-Contrast Passage Card */}
      <div
        className="iready-passage-text flex min-h-0 flex-1 items-center rounded-xl border-2 border-slate-300 bg-slate-50 px-4 py-3 font-semibold leading-relaxed text-slate-900"
        style={{ fontSize: 'clamp(1rem, 1.7vw, 1.22rem)' }}
      >
        <div
          className="w-full"
          dangerouslySetInnerHTML={{ __html: question.sentence }}
        />
      </div>

      {/* A/B/C/D Option Tiles */}
      <div className="grid shrink-0 grid-cols-1 gap-2 sm:grid-cols-2">
        {options.map((optText, idx) => {
          const isCorrect = optText === question.correctAnswer;
          const isChosen = chosenOption === optText;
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
              onClick={() => onAnswer(optText)}
              className={`flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-xl border-[2.5px] px-3 py-2 text-left font-extrabold transition-all duration-150 active:translate-y-[1px] disabled:cursor-default ${stateClass}`}
              style={{ fontSize: 'clamp(0.9rem, 1.45vw, 1.05rem)' }}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm font-black ${letterClass}`}
              >
                {LETTERS[idx]}
              </span>
              <span className="leading-snug">{optText}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
