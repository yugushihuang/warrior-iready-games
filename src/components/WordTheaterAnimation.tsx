import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RefreshCw, Search, Sparkles, Volume2 } from 'lucide-react';
import { KidCoachLesson, ParsedWordBlock } from '../utils/kidCoach';
import { speakText } from '../utils/audioAndIcon';

interface WordTheaterAnimationProps {
  kidLesson: KidCoachLesson;
  activeSegment: number;
  isSpeaking: boolean;
}

function getLegoStyles(role: ParsedWordBlock['role']) {
  if (role === 'prefix') {
    return {
      brick:
        'border-rose-300/90 bg-gradient-to-b from-rose-500/90 to-rose-700/95 text-white shadow-[0_6px_0_rgba(136,19,55,0.85)]',
      stud: 'bg-rose-400 border-rose-200/80',
      tag: 'bg-rose-950/60 text-rose-100',
      glow: 'rgba(251, 113, 133, 0.5)',
    };
  }
  if (role === 'suffix') {
    return {
      brick:
        'border-sky-300/90 bg-gradient-to-b from-sky-500/90 to-sky-700/95 text-white shadow-[0_6px_0_rgba(12,74,110,0.85)]',
      stud: 'bg-sky-400 border-sky-200/80',
      tag: 'bg-sky-950/60 text-sky-100',
      glow: 'rgba(56, 189, 248, 0.5)',
    };
  }
  return {
    brick:
      'border-amber-300/95 bg-gradient-to-b from-amber-500/90 to-amber-700/95 text-white shadow-[0_6px_0_rgba(120,53,15,0.85)]',
    stud: 'bg-amber-400 border-amber-200/85',
    tag: 'bg-amber-950/60 text-amber-100',
    glow: 'rgba(251, 191, 36, 0.5)',
  };
}

function MorphemeDetailCards({ blocks }: { blocks: ParsedWordBlock[] }) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {blocks.map((block, idx) => {
        const tone =
          block.role === 'prefix'
            ? 'border-rose-400/50 bg-rose-500/12'
            : block.role === 'suffix'
              ? 'border-sky-400/50 bg-sky-500/12'
              : 'border-amber-400/50 bg-amber-500/12';
        const pill =
          block.role === 'prefix'
            ? 'bg-rose-500/35 text-rose-100'
            : block.role === 'suffix'
              ? 'bg-sky-500/35 text-sky-100'
              : 'bg-amber-500/35 text-amber-100';

        return (
          <motion.div
            key={`detail_${block.rawText}_${idx}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 * idx }}
            className={`rounded-xl border p-3 ${tone}`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-black tracking-wide uppercase ${pill}`}
              >
                {block.roleLabel}
              </span>
              <span className="text-base font-black text-white">{block.piece}</span>
              {block.meaning && (
                <span className="text-xs font-extrabold text-amber-200">
                  = {block.meaning}
                </span>
              )}
            </div>

            <p className="mt-1.5 mb-0 text-xs leading-relaxed text-slate-100 sm:text-sm">
              {block.kidExplain}
            </p>

            {block.cousins.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-black tracking-wide text-slate-300 uppercase">
                  Same piece:
                </span>
                {block.cousins.slice(0, 3).map((cousin) => (
                  <motion.button
                    key={cousin.word}
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.93 }}
                    onClick={() => speakText(`${cousin.word}. ${cousin.gloss}.`)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/20 bg-slate-900/80 px-2 py-1 text-[11px] font-bold text-slate-100 hover:border-amber-300/70"
                  >
                    <Volume2 className="h-3 w-3 text-sky-300" />
                    <span className="font-black text-white">{cousin.word}</span>
                    <span className="text-slate-300">({cousin.gloss})</span>
                  </motion.button>
                ))}
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

function LegoWordTheater({
  kidLesson,
  activeSegment,
}: {
  kidLesson: KidCoachLesson;
  activeSegment: number;
}) {
  const [snapped, setSnapped] = useState(false);
  const [focusedBlockIdx, setFocusedBlockIdx] = useState<number>(0);

  useEffect(() => {
    setSnapped(false);
    setFocusedBlockIdx(0);

    const count = kidLesson.wordBlocks.length;
    const timers: number[] = [];

    for (let i = 1; i < count; i++) {
      timers.push(window.setTimeout(() => setFocusedBlockIdx(i), i * 1900));
    }
    timers.push(
      window.setTimeout(() => {
        setFocusedBlockIdx(-1);
        setSnapped(true);
      }, count * 1900 + 600)
    );

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [kidLesson]);

  useEffect(() => {
    if (activeSegment >= 1) {
      setSnapped(true);
      setFocusedBlockIdx(-1);
    }
  }, [activeSegment]);

  const blocks = kidLesson.wordBlocks;

  return (
    <div className="flex flex-col gap-3">
      {/* Animated Word LEGO Assembly Stage */}
      <div className="relative overflow-hidden rounded-xl border border-indigo-400/35 bg-slate-950/80 px-3 py-4">
        <motion.div
          animate={{ opacity: snapped ? [0.22, 0.6, 0.25] : 0.14 }}
          transition={{ duration: 1.8, repeat: snapped ? Infinity : 0 }}
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(253,224,71,0.22), transparent 65%)',
          }}
        />

        <div className="relative z-10 mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-black tracking-wide text-amber-200 uppercase">
            {snapped ? `✨ ${kidLesson.targetWord}` : '🧩 Word Parts'}
          </span>
          <button
            type="button"
            onClick={() => {
              setFocusedBlockIdx(-1);
              setSnapped((s) => !s);
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-300/50 bg-amber-400/15 px-2.5 py-1 text-[11px] font-extrabold text-amber-100 transition hover:bg-amber-400/25 active:scale-95"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            {snapped ? 'Split Parts' : 'Snap Together'}
          </button>
        </div>

        {/* LEGO Bricks */}
        <div className="relative z-10 flex min-h-[112px] flex-col items-center justify-center">
          <div
            className={`flex flex-wrap items-stretch justify-center transition-all duration-500 ${
              snapped ? 'gap-0' : 'gap-2.5 sm:gap-3'
            }`}
          >
            {blocks.map((block, idx) => {
              const styles = getLegoStyles(block.role);
              const isFocused = !snapped && focusedBlockIdx === idx;
              const isFirst = idx === 0;
              const isLast = idx === blocks.length - 1;
              const cornerClass = snapped
                ? isFirst && isLast
                  ? 'rounded-xl'
                  : isFirst
                    ? 'rounded-l-xl rounded-r-none'
                    : isLast
                      ? 'rounded-r-xl rounded-l-none'
                      : 'rounded-none'
                : 'rounded-xl';

              return (
                <div key={`${block.rawText}_${idx}`} className="flex items-center">
                  <motion.button
                    type="button"
                    layout
                    initial={{ opacity: 0, y: -22, scale: 0.85 }}
                    animate={{
                      opacity: 1,
                      y: isFocused ? -7 : 0,
                      scale: isFocused ? 1.07 : snapped ? 1.02 : 1,
                    }}
                    transition={{
                      type: 'spring',
                      stiffness: 300,
                      damping: 20,
                      delay: idx * 0.14,
                    }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setFocusedBlockIdx(idx);
                      speakText(
                        `${block.piece.replace(/-/g, '')}, means ${block.meaning || block.piece}`
                      );
                    }}
                    className={`relative mt-2 flex min-w-[106px] cursor-pointer flex-col items-center border-2 px-3.5 pt-2.5 pb-2 text-center transition-[border-radius] duration-300 ${styles.brick} ${cornerClass}`}
                    style={{
                      boxShadow: isFocused
                        ? `0 0 22px ${styles.glow}, 0 6px 0 rgba(15,23,42,0.75)`
                        : undefined,
                    }}
                  >
                    <div className="pointer-events-none absolute -top-[8px] flex gap-2">
                      {[0, 1, 2].map((studIdx) => (
                        <span
                          key={studIdx}
                          className={`h-[7px] w-3.5 rounded-t-sm border-x border-t ${styles.stud}`}
                        />
                      ))}
                    </div>

                    <span
                      className={`mb-1 rounded px-1.5 py-0.5 text-[9px] font-black tracking-wider uppercase ${styles.tag}`}
                    >
                      {block.roleShort}
                    </span>
                    <span className="text-base font-black tracking-wide text-white sm:text-lg">
                      {block.piece}
                    </span>
                    {block.meaning && (
                      <span className="mt-0.5 text-[11px] leading-tight font-bold text-white/95">
                        = {block.meaning}
                      </span>
                    )}
                  </motion.button>

                  {!snapped && idx < blocks.length - 1 && (
                    <motion.span
                      initial={{ opacity: 0, scale: 0.4 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="ml-2 text-lg font-black text-amber-300 sm:ml-2.5"
                    >
                      +
                    </motion.span>
                  )}
                </div>
              );
            })}
          </div>

          <AnimatePresence>
            {snapped && (
              <motion.div
                key="snap-result"
                initial={{ opacity: 0, scale: 0.75, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.85 }}
                transition={{ type: 'spring', stiffness: 280, damping: 18 }}
                className="mt-3.5 flex items-center gap-2 rounded-xl border border-emerald-300/70 bg-emerald-500/20 px-4 py-1.5"
              >
                <span className="text-sm font-black text-white sm:text-base">
                  {kidLesson.targetWord} = {kidLesson.meaningHeadline}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Prefix / Root / Suffix Meanings + Familiar Cousin Words */}
      <MorphemeDetailCards blocks={blocks} />
    </div>
  );
}

function AntonymFlipTheater({ kidLesson }: { kidLesson: KidCoachLesson }) {
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    setFlipped(false);
    const t = window.setTimeout(() => setFlipped(true), 1500);
    return () => window.clearTimeout(t);
  }, [kidLesson]);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative overflow-hidden rounded-xl border border-indigo-400/35 bg-slate-950/80 px-3 py-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-black tracking-wide text-amber-200 uppercase">
            Opposite
          </span>
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-300/50 bg-sky-500/20 px-2.5 py-1 text-[11px] font-extrabold text-sky-100 hover:bg-sky-500/30"
          >
            <RefreshCw className="h-3 w-3" />
            Flip
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <motion.div
            animate={{ scale: flipped ? 0.96 : 1.05 }}
            className="rounded-xl border-2 border-amber-300/75 bg-amber-500/20 px-4 py-2.5 text-center"
          >
            <div className="text-base font-black text-white sm:text-lg">
              {kidLesson.targetWord}
            </div>
          </motion.div>

          <motion.div
            animate={{ rotate: flipped ? 180 : 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 16 }}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-rose-300/60 bg-rose-500/25 text-lg font-black text-rose-100"
          >
            ⇄
          </motion.div>

          <motion.div
            animate={{ rotateY: flipped ? 0 : 180, scale: flipped ? 1.07 : 0.92 }}
            transition={{ type: 'spring', stiffness: 180, damping: 16 }}
            className="rounded-xl border-2 border-emerald-300/85 bg-emerald-500/25 px-4 py-2.5 text-center shadow-[0_0_20px_rgba(16,185,129,0.28)]"
          >
            <div className="text-[10px] font-black tracking-wider text-emerald-200 uppercase">
              Opposite
            </div>
            <div className="text-base font-black text-white sm:text-lg">
              {kidLesson.meaningHeadline}
            </div>
          </motion.div>
        </div>
      </div>

      {kidLesson.wordBlocks.length > 0 && (
        <MorphemeDetailCards blocks={kidLesson.wordBlocks} />
      )}
    </div>
  );
}

function SynonymTwinTheater({ kidLesson }: { kidLesson: KidCoachLesson }) {
  const [joined, setJoined] = useState(false);

  useEffect(() => {
    setJoined(false);
    const t = window.setTimeout(() => setJoined(true), 1100);
    return () => window.clearTimeout(t);
  }, [kidLesson]);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative overflow-hidden rounded-xl border border-indigo-400/35 bg-slate-950/80 px-3 py-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-black tracking-wide text-amber-200 uppercase">
            Same Meaning
          </span>
          <button
            type="button"
            onClick={() => setJoined((j) => !j)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-300/50 bg-amber-400/15 px-2.5 py-1 text-[11px] font-extrabold text-amber-100 hover:bg-amber-400/25"
          >
            <Sparkles className="h-3 w-3" />
            {joined ? 'Split' : 'Match'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          <motion.div
            animate={{ x: joined ? 4 : -18 }}
            transition={{ type: 'spring', stiffness: 240, damping: 18 }}
            className="rounded-xl border-2 border-sky-300/80 bg-sky-500/20 px-4 py-2.5 text-center"
          >
            <div className="text-base font-black text-white sm:text-lg">
              {kidLesson.targetWord}
            </div>
          </motion.div>

          <motion.div
            animate={{ scale: joined ? [1, 1.22, 1] : 0.85 }}
            transition={{ duration: 1.2, repeat: joined ? Infinity : 0 }}
            className="rounded-full border-2 border-amber-300 bg-amber-400/25 px-3 py-1 text-xs font-black text-amber-100"
          >
            = SAME
          </motion.div>

          <motion.div
            animate={{ x: joined ? -4 : 18 }}
            transition={{ type: 'spring', stiffness: 240, damping: 18 }}
            className="rounded-xl border-2 border-emerald-300/85 bg-emerald-500/25 px-4 py-2.5 text-center shadow-[0_0_20px_rgba(16,185,129,0.28)]"
          >
            <div className="text-base font-black text-white sm:text-lg">
              {kidLesson.meaningHeadline}
            </div>
          </motion.div>
        </div>
      </div>

      {kidLesson.wordBlocks.length > 0 && (
        <MorphemeDetailCards blocks={kidLesson.wordBlocks} />
      )}
    </div>
  );
}

function CluesSpotlightTheater({ kidLesson }: { kidLesson: KidCoachLesson }) {
  const clueTokens = (kidLesson.clueWords || '')
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="rounded-xl border border-indigo-400/35 bg-slate-950/80 px-3 py-4">
      <div className="mb-2.5 flex items-center gap-2">
        <motion.div
          animate={{ x: [0, 10, 0], rotate: [-8, 10, -8] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          className="flex h-7 w-7 items-center justify-center rounded-full border border-amber-300/70 bg-amber-400/20 text-amber-200"
        >
          <Search className="h-4 w-4" />
        </motion.div>
        <span className="text-[11px] font-black tracking-wide text-amber-200 uppercase">
          Sentence Clues
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {clueTokens.map((clue, idx) => (
          <motion.span
            key={`${clue}_${idx}`}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.2, type: 'spring', stiffness: 260 }}
            className="rounded-xl border border-amber-300/65 bg-amber-400/20 px-3 py-1.5 text-sm font-black text-amber-100"
          >
            &ldquo;{clue}&rdquo;
          </motion.span>
        ))}
        <motion.span
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: clueTokens.length * 0.2 + 0.1 }}
          className="text-sm font-black text-emerald-300"
        >
          ➔ {kidLesson.meaningHeadline}
        </motion.span>
      </div>
    </div>
  );
}

function SpellingClapTheater({
  kidLesson,
  isSpeaking,
}: {
  kidLesson: KidCoachLesson;
  isSpeaking: boolean;
}) {
  const [activeBeat, setActiveBeat] = useState(0);

  useEffect(() => {
    setActiveBeat(0);
    if (kidLesson.syllables.length === 0) return;
    const id = window.setInterval(() => {
      setActiveBeat((b) => (b + 1) % kidLesson.syllables.length);
    }, 900);
    return () => window.clearInterval(id);
  }, [kidLesson.syllables.length, kidLesson.targetWord]);

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-indigo-400/35 bg-slate-950/80 px-3 py-4">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-black tracking-wide text-sky-200 uppercase">
          👏 Syllables {isSpeaking ? '· Clap Along' : ''}
        </span>
        <span className="text-[11px] font-bold text-slate-300">
          Tap a syllable to hear it
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {kidLesson.syllables.map((chunk, idx, arr) => {
          const isHop = activeBeat === idx;
          return (
            <div key={`${chunk}_${idx}`} className="flex items-center gap-2">
              <motion.button
                type="button"
                animate={{ y: isHop ? -8 : 0, scale: isHop ? 1.08 : 1 }}
                transition={{ type: 'spring', stiffness: 360, damping: 16 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => speakText(chunk, 0.8)}
                className={`cursor-pointer rounded-xl border-2 px-3.5 py-2 text-base font-black tracking-wide sm:text-lg ${
                  isHop
                    ? 'border-amber-300 bg-sky-500/40 text-white shadow-[0_0_18px_rgba(56,189,248,0.45)]'
                    : 'border-sky-400/70 bg-sky-500/20 text-sky-100'
                }`}
              >
                👏 {chunk}
              </motion.button>
              {idx < arr.length - 1 && (
                <span className="text-sm font-black text-slate-400">+</span>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
        {kidLesson.targetWord.split('').map((ch, idx) => (
          <motion.span
            key={`${ch}_${idx}`}
            initial={{ opacity: 0, y: 10, scale: 0.75 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.07 * idx, type: 'spring', stiffness: 320, damping: 18 }}
            className="flex h-9 min-w-[30px] items-center justify-center rounded-lg border-2 border-amber-300/60 bg-amber-400/18 px-1.5 text-sm font-black uppercase text-amber-100 sm:text-base"
          >
            {ch === ' ' ? '␣' : ch}
          </motion.span>
        ))}
      </div>
    </div>
  );
}

export function WordTheaterAnimation({
  kidLesson,
  activeSegment,
  isSpeaking,
}: WordTheaterAnimationProps) {
  if (kidLesson.theaterMode === 'lego') {
    return <LegoWordTheater kidLesson={kidLesson} activeSegment={activeSegment} />;
  }
  if (kidLesson.theaterMode === 'antonym') {
    return <AntonymFlipTheater kidLesson={kidLesson} />;
  }
  if (kidLesson.theaterMode === 'synonym') {
    return <SynonymTwinTheater kidLesson={kidLesson} />;
  }
  if (kidLesson.theaterMode === 'clues') {
    return <CluesSpotlightTheater kidLesson={kidLesson} />;
  }
  return <SpellingClapTheater kidLesson={kidLesson} isSpeaking={isSpeaking} />;
}
