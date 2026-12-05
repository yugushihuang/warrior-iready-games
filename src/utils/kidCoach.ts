import { DetectiveLesson, WordPart } from '../types';
import { stripHtml } from './audioAndIcon';
import { lookupMorpheme, MorphemeCousin } from './morphemeGuide';

export type TheaterMode = 'lego' | 'antonym' | 'synonym' | 'clues' | 'spelling';

export interface ParsedWordBlock {
  role: 'prefix' | 'base' | 'suffix';
  roleLabel: string;
  roleShort: string;
  piece: string;
  meaning: string;
  kidExplain: string;
  cousins: MorphemeCousin[];
  rawText: string;
}

export interface MasteryMcItem {
  type: 'mc';
  prompt: string;
  highlight?: string;
  correct: string;
  options: string[];
}

export interface MasteryTypeItem {
  type: 'type-spell';
  prompt: string;
  word: string;
  def: string;
}

export type MasteryCheckItem = MasteryMcItem | MasteryTypeItem;

export interface KidCoachLesson {
  isSpell: boolean;
  theaterMode: TheaterMode;
  targetWord: string;
  meaningHeadline: string;
  answerBadgeLabel: string;
  wordBlocks: ParsedWordBlock[];
  syllables: string[];
  clueWords: string | null;
  exampleSentenceHtml: string;
  memoryTip: string;
  /** Crisp 2-part narration: [0] Core word + prefix/root/suffix teaching, [1] Example sentence */
  speechSegments: [string, string];
  /** Active mastery check items required to pass and unlock next word */
  masteryChecks: MasteryCheckItem[];
}

const MORPHEME_MEANING_POOL: string[] = [
  'not',
  'again',
  'before',
  'wrong / badly',
  'under / below',
  'far away',
  'very small',
  'two',
  'three',
  'full of',
  'without',
  'able to be',
  'in that way',
  'a person who does',
  'toward / in the direction of',
  'to make',
  'say or speak',
  'carry',
  'build',
  'look or see',
  'hear or listen',
  'write or draw',
  'break or burst',
  'pull or drag',
  'send',
  'life / living',
  'earth / land',
  'water',
  'time',
  'heat / warmth',
  'light',
  'move',
  'believe or trust',
  'good or kind',
  'together / with',
  'across / through',
  'out / outside',
  'against',
];

const FALLBACK_DEF_POOL: string[] = [
  'very quiet and peaceful',
  'easy to break or crack',
  'having lots of courage',
  'happening very fast and suddenly',
  'making a loud cheering sound',
  'hard to see through in the fog',
  'moving slowly and carefully',
  'full of bright energy',
  'lasting only a short time',
  'working together as a team',
  'sharing kindly with others',
  'looking closely for hidden clues',
  'building something strong and tall',
  'traveling to a faraway place',
  'protecting something to keep it safe',
  'feeling surprised and amazed',
];

const SEMANTIC_STOP_WORDS = new Set([
  'to',
  'a',
  'an',
  'the',
  'of',
  'in',
  'on',
  'for',
  'or',
  'and',
  'be',
  'is',
  'are',
  'by',
  'with',
  'way',
  'state',
  'quality',
  'being',
  'something',
  'someone',
  'person',
  'who',
  'that',
  'very',
]);

const MORPHEME_CONFLICT_GROUPS: string[][] = [
  ['not', 'without', 'opposite', 'no', 'against', 'un'],
  ['look', 'see', 'view', 'watch', 'eye'],
  ['say', 'speak', 'voice', 'call', 'word'],
  ['break', 'burst', 'crack', 'split'],
  ['carry', 'bring', 'hold', 'take'],
  ['small', 'tiny', 'little', 'mini'],
  ['big', 'large', 'great', 'giant', 'super', 'above'],
  ['under', 'below', 'down', 'low'],
  ['together', 'with', 'join'],
  ['make', 'build', 'create', 'form'],
  ['good', 'kind', 'helpful'],
  ['bad', 'wrong', 'badly', 'harm'],
  ['full', 'lots', 'many'],
  ['water', 'sea', 'liquid'],
  ['before', 'ahead', 'front', 'early'],
  ['again', 'back', 'repeat'],
  ['person', 'one', 'specialist', 'scientist'],
];

function extractSignificantWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !SEMANTIC_STOP_WORDS.has(w));
}

function meaningsConflict(a: string, b: string): boolean {
  const la = a.toLowerCase().trim();
  const lb = b.toLowerCase().trim();
  if (la === lb || la.includes(lb) || lb.includes(la)) return true;

  const wa = extractSignificantWords(la);
  const wb = extractSignificantWords(lb);
  if (wa.some((w) => wb.includes(w))) return true;

  for (const group of MORPHEME_CONFLICT_GROUPS) {
    const aIn = wa.some((w) => group.includes(w));
    const bIn = wb.some((w) => group.includes(w));
    if (aIn && bIn) return true;
  }
  return false;
}

function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = arr.length - 1; i > 0; i--) {
    hash = Math.imul(hash ^ (i + 17), 16777619);
    const j = Math.abs(hash) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickCleanDistractors(
  correct: string,
  pool: string[],
  count: number,
  seed: string
): string[] {
  const ordered = deterministicShuffle(pool, seed);
  const chosen: string[] = [];
  for (const cand of ordered) {
    if (chosen.length >= count) break;
    if (
      !meaningsConflict(correct, cand) &&
      !chosen.some((prev) => meaningsConflict(prev, cand))
    ) {
      chosen.push(cand);
    }
  }
  return chosen;
}

function normalizeRole(role: string): 'prefix' | 'base' | 'suffix' {
  const r = role.toLowerCase();
  if (r.includes('pre')) return 'prefix';
  if (r.includes('suf')) return 'suffix';
  return 'base';
}

function cleanPieceForSpeech(piece: string): string {
  return piece.replace(/^-+|-+$/g, '').trim() || piece;
}

function parseWordBlocks(parts: WordPart[] | undefined, targetWord: string): ParsedWordBlock[] {
  if (!parts || parts.length === 0) return [];
  return parts.map((p) => {
    const role = normalizeRole(p.role);
    const [left, ...rest] = p.text.split('=');
    const piece = (left || p.text).trim();
    const meaning = rest.join('=').trim();
    const clean = cleanPieceForSpeech(piece);
    const guide = lookupMorpheme(piece, role, targetWord);

    if (role === 'prefix') {
      return {
        role,
        roleLabel: 'Prefix (Front)',
        roleShort: 'PREFIX',
        piece,
        meaning,
        kidExplain:
          guide?.kidExplain ||
          `"${piece}" goes on the front and means "${meaning || clean}".`,
        cousins: guide?.cousins || [],
        rawText: p.text,
      };
    }
    if (role === 'suffix') {
      return {
        role,
        roleLabel: 'Suffix (End)',
        roleShort: 'SUFFIX',
        piece,
        meaning,
        kidExplain:
          guide?.kidExplain ||
          `"${piece}" goes on the end and means "${meaning || clean}".`,
        cousins: guide?.cousins || [],
        rawText: p.text,
      };
    }
    return {
      role,
      roleLabel: 'Root (Middle)',
      roleShort: 'ROOT',
      piece,
      meaning,
      kidExplain:
        guide?.kidExplain ||
        `"${clean}" is the root word and means "${meaning || clean}".`,
      cousins: guide?.cousins || [],
      rawText: p.text,
    };
  });
}

function extractTargetWord(lesson: DetectiveLesson): string {
  if (lesson.kind === 'spell' && lesson.spellQ) {
    return lesson.spellQ.word;
  }
  const q = lesson.vocabQ;
  if (!q) return '';

  const fromPrompt = q.prompt.match(/<u>([^<]+)<\/u>/i);
  if (fromPrompt && fromPrompt[1] && !fromPrompt[1].includes('_')) {
    return stripHtml(fromPrompt[1]);
  }
  const fromSentence = q.sentence.match(/<u>([^<]+)<\/u>/i);
  if (fromSentence && fromSentence[1] && !fromSentence[1].includes('_')) {
    return stripHtml(fromSentence[1]);
  }
  if (q.skill === 'Word Choice') {
    return q.correctAnswer;
  }
  return '';
}

function buildMorphemeSpeech(blocks: ParsedWordBlock[]): string {
  return blocks
    .map((b) => {
      const clean = cleanPieceForSpeech(b.piece);
      const cousins = b.cousins.slice(0, 2);
      const cousinLine =
        cousins.length === 2
          ? `Like ${cousins[0].word} and ${cousins[1].word}.`
          : cousins.length === 1
            ? `Like ${cousins[0].word}.`
            : '';

      if (b.role === 'prefix') {
        return `${clean} is a prefix on the front meaning ${b.meaning || clean}. ${cousinLine}`;
      }
      if (b.role === 'suffix') {
        return `${clean} is a suffix on the end meaning ${b.meaning || clean}. ${cousinLine}`;
      }
      return `${clean} is the root meaning ${b.meaning || clean}. ${cousinLine}`;
    })
    .join(' ');
}

function spellLettersSlowly(word: string): string {
  return word
    .toLowerCase()
    .split('')
    .map((ch) => (ch === ' ' ? 'space' : ch.toUpperCase()))
    .join(', ');
}

function pickKeyMorphemeForCheck(
  blocks: ParsedWordBlock[],
  skill: string
): ParsedWordBlock | null {
  const valid = blocks.filter((b) => b.meaning.trim().length > 0);
  if (valid.length === 0) return null;

  const skillLower = skill.toLowerCase();
  if (skillLower.includes('prefix')) {
    return valid.find((b) => b.role === 'prefix') || valid[0];
  }
  if (skillLower.includes('suffix')) {
    return valid.find((b) => b.role === 'suffix') || valid[valid.length - 1];
  }
  // Prefer prefix, then suffix, then root
  return (
    valid.find((b) => b.role === 'prefix') ||
    valid.find((b) => b.role === 'suffix') ||
    valid.find((b) => b.role === 'base') ||
    valid[0]
  );
}

function buildMorphemeCheckItem(
  block: ParsedWordBlock,
  seed: string
): MasteryMcItem {
  const roleWord =
    block.role === 'prefix'
      ? 'prefix'
      : block.role === 'suffix'
        ? 'suffix'
        : 'root';
  const distractors = pickCleanDistractors(
    block.meaning,
    MORPHEME_MEANING_POOL,
    2,
    `${seed}_${block.piece}`
  );
  return {
    type: 'mc',
    prompt: `What does the ${roleWord} "${block.piece}" mean?`,
    highlight: block.piece,
    correct: block.meaning,
    options: deterministicShuffle(
      [block.meaning, ...distractors],
      `${seed}_opts_${block.piece}`
    ),
  };
}

export function buildKidLesson(lesson: DetectiveLesson): KidCoachLesson {
  const targetWord = extractTargetWord(lesson);

  // ==========================
  // 1. SPELLING LESSON
  // ==========================
  if (lesson.kind === 'spell' && lesson.spellQ) {
    const sq = lesson.spellQ;
    const syllables = sq.syl.split('-').filter(Boolean);
    const exampleHtml = sq.cloze.replace('____', `<span>${sq.word}</span>`);
    const examplePlain = stripHtml(exampleHtml);

    const speech1 = `${sq.word} means ${sq.def}. Syllables: ${syllables.join(', ')}. Spell it: ${spellLettersSlowly(sq.word)}.`;
    const speech2 = `${sq.rule}. ${examplePlain}.`;

    const masteryChecks: MasteryCheckItem[] = [
      {
        type: 'type-spell',
        prompt: `Spell the word that means "${sq.def}":`,
        word: sq.word,
        def: sq.def,
      },
    ];

    return {
      isSpell: true,
      theaterMode: 'spelling',
      targetWord: sq.word,
      meaningHeadline: sq.def,
      answerBadgeLabel: 'Means',
      wordBlocks: [],
      syllables,
      clueWords: null,
      exampleSentenceHtml: exampleHtml,
      memoryTip: sq.rule,
      speechSegments: [speech1, speech2],
      masteryChecks,
    };
  }

  // ==========================
  // 2. VOCABULARY LESSON
  // ==========================
  const q = lesson.vocabQ!;
  const blocks = parseWordBlocks(q.parts, targetWord);
  const exampleHtml = q.swapSentence || q.sentence;
  const examplePlain = stripHtml(exampleHtml);

  const isAntonym =
    q.skill.toLowerCase().includes('antonym') ||
    q.prompt.toUpperCase().includes('ANTONYM');
  const isSynonym =
    !isAntonym &&
    (q.skill.toLowerCase().includes('synonym') ||
      q.prompt.toUpperCase().includes('SYNONYM'));
  const isWordChoice = q.skill === 'Word Choice';

  const resolvedMeaning =
    isWordChoice && q.wordDef ? q.wordDef : q.correctAnswer;
  const wordDefNote = q.wordDef ? `${targetWord} means ${q.wordDef}. ` : '';

  let theaterMode: TheaterMode = 'clues';
  let answerBadgeLabel = 'Means';
  let speech1 = '';

  if (blocks.length > 0 && !isSynonym && !isAntonym) {
    theaterMode = 'lego';
    answerBadgeLabel = 'Means';
    const morphemeTeach = buildMorphemeSpeech(blocks);
    const head = targetWord ? `${targetWord}. ` : '';
    speech1 = `${head}${morphemeTeach} Put them together: ${targetWord || 'this word'} means ${resolvedMeaning}.`;
  } else if (isAntonym) {
    theaterMode = 'antonym';
    answerBadgeLabel = 'Opposite';
    const morphemeTeach =
      blocks.length > 0 ? `${buildMorphemeSpeech(blocks)} ` : '';
    speech1 = `${targetWord}. ${morphemeTeach}${wordDefNote}The opposite of ${targetWord} is ${q.correctAnswer}.`;
  } else if (isSynonym) {
    theaterMode = 'synonym';
    answerBadgeLabel = 'Same Meaning';
    const morphemeTeach =
      blocks.length > 0 ? `${buildMorphemeSpeech(blocks)} ` : '';
    speech1 = `${targetWord}. ${morphemeTeach}${wordDefNote}${targetWord} means the same as ${q.correctAnswer}.`;
  } else {
    theaterMode = 'clues';
    answerBadgeLabel = 'Means';
    const clueTeach = q.clueWords ? ` Clues: ${q.clueWords}.` : '';
    speech1 = `${targetWord} means ${resolvedMeaning}.${clueTeach}`;
  }

  const speech2 = `${examplePlain}. ${q.trick}`;

  // ==========================
  // BUILD ACTIVE MASTERY CHECKS (Double-Check Gate!)
  // ==========================
  const masteryChecks: MasteryCheckItem[] = [];
  const keyMorpheme = pickKeyMorphemeForCheck(blocks, q.skill);

  // Check 1: If the word has a prefix, suffix, or root — ALWAYS test that piece first!
  if (keyMorpheme) {
    masteryChecks.push(buildMorphemeCheckItem(keyMorpheme, q.id));
  }

  // Check 2: Test the full word meaning / usage / syn-ant match
  if (isAntonym) {
    if (!keyMorpheme && q.wordDef) {
      const defDistractors = pickCleanDistractors(
        q.wordDef,
        FALLBACK_DEF_POOL,
        2,
        `${q.id}_ant_def`
      );
      masteryChecks.push({
        type: 'mc',
        prompt: `What does "${targetWord}" mean?`,
        highlight: targetWord,
        correct: q.wordDef,
        options: deterministicShuffle(
          [q.wordDef, ...defDistractors],
          `${q.id}_ant_def_opts`
        ),
      });
    }
    const twoDistractors = deterministicShuffle(q.distractors, `${q.id}_ant_d`).slice(0, 2);
    masteryChecks.push({
      type: 'mc',
      prompt: `Which word is the OPPOSITE of "${targetWord}"?`,
      highlight: targetWord,
      correct: q.correctAnswer,
      options: deterministicShuffle(
        [q.correctAnswer, ...twoDistractors],
        `${q.id}_ant_opts`
      ),
    });
  } else if (isSynonym) {
    if (!keyMorpheme && q.wordDef) {
      const defDistractors = pickCleanDistractors(
        q.wordDef,
        FALLBACK_DEF_POOL,
        2,
        `${q.id}_syn_def`
      );
      masteryChecks.push({
        type: 'mc',
        prompt: `What does "${targetWord}" mean?`,
        highlight: targetWord,
        correct: q.wordDef,
        options: deterministicShuffle(
          [q.wordDef, ...defDistractors],
          `${q.id}_syn_def_opts`
        ),
      });
    }
    const twoDistractors = deterministicShuffle(q.distractors, `${q.id}_syn_d`).slice(0, 2);
    masteryChecks.push({
      type: 'mc',
      prompt: `Which word means the SAME as "${targetWord}"?`,
      highlight: targetWord,
      correct: q.correctAnswer,
      options: deterministicShuffle(
        [q.correctAnswer, ...twoDistractors],
        `${q.id}_syn_opts`
      ),
    });
  } else if (isWordChoice) {
    if (!keyMorpheme && q.wordDef) {
      const defDistractors = pickCleanDistractors(
        q.wordDef,
        FALLBACK_DEF_POOL,
        2,
        `${q.id}_clz_def`
      );
      masteryChecks.push({
        type: 'mc',
        prompt: `What does "${targetWord}" mean?`,
        highlight: targetWord,
        correct: q.wordDef,
        options: deterministicShuffle(
          [q.wordDef, ...defDistractors],
          `${q.id}_clz_def_opts`
        ),
      });
    }
    const twoWords = deterministicShuffle(q.distractors, `${q.id}_clz_w`).slice(0, 2);
    const blankSentence = stripHtml(q.sentence);
    masteryChecks.push({
      type: 'mc',
      prompt: `Pick the word that fits: "${blankSentence}"`,
      highlight: targetWord,
      correct: targetWord,
      options: deterministicShuffle(
        [targetWord, ...twoWords],
        `${q.id}_clz_opts`
      ),
    });
  } else {
    // Prefix, Suffix, Roots, or Context Clues meaning question
    const twoDistractors = deterministicShuffle(q.distractors, `${q.id}_def_d`).slice(0, 2);
    masteryChecks.push({
      type: 'mc',
      prompt: `What does "${targetWord}" mean?`,
      highlight: targetWord,
      correct: resolvedMeaning,
      options: deterministicShuffle(
        [resolvedMeaning, ...twoDistractors],
        `${q.id}_def_opts`
      ),
    });
  }

  return {
    isSpell: false,
    theaterMode,
    targetWord: targetWord || q.correctAnswer,
    meaningHeadline: resolvedMeaning,
    answerBadgeLabel,
    wordBlocks: blocks,
    syllables: [],
    clueWords: q.clueWords || null,
    exampleSentenceHtml: exampleHtml,
    memoryTip: q.trick,
    speechSegments: [speech1, speech2],
    masteryChecks,
  };
}
