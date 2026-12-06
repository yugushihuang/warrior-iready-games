import { BASELINE_90 } from './baselineQuestions';
import { IREADY_540_TO_600_SKILLS } from './iready540to600Bank';

export type IReadySkillCategory =
  | 'word_transform'
  | 'prefix'
  | 'roots'
  | 'multiple_meaning'
  | 'shades_of_meaning'
  | 'homophones'
  | 'syn_ant'
  | 'context_clues'
  | 'figurative'
  | 'comprehension';

export interface IReadySkillQuestion {
  id: string;
  category: IReadySkillCategory;
  skillBadge: string;
  ruleTitle: string;
  ruleSummary: string;
  ruleExample: string;
  prompt: string;
  sentence?: string;
  highlightWord?: string;
  correctAnswer: string;
  distractors: [string, string, string];
  explanation: string;
  levelAffinity?: number; // preferred level 1..12
}

export const SKILL_CATEGORY_META: Record<
  IReadySkillCategory,
  { label: string; shortDesc: string }
> = {
  word_transform: {
    label: 'Suffix Transformers',
    shortDesc: 'How suffixes like -ion, -ment, -ness, -ly, and -en change parts of speech',
  },
  prefix: {
    label: 'Prefix Power',
    shortDesc: 'How prefixes like un-, re-, pre-, mis-, dis-, and sub- change word meaning',
  },
  roots: {
    label: 'Greek & Latin Roots',
    shortDesc: 'Building-block roots like port, spect, struct, aud, dict, and aqua',
  },
  multiple_meaning: {
    label: 'Multiple-Meaning Words',
    shortDesc: 'Using story clues to tell which meaning of a word fits best',
  },
  shades_of_meaning: {
    label: 'Shades of Meaning',
    shortDesc: 'Choosing the exact strength or intensity of a word (breeze vs. gale)',
  },
  homophones: {
    label: 'Homophones',
    shortDesc: 'Words that sound alike but have different spellings and meanings',
  },
  syn_ant: {
    label: 'Synonyms & Antonyms',
    shortDesc: 'Matching words with the same or opposite meaning in context',
  },
  context_clues: {
    label: 'Context Clues',
    shortDesc: 'Decoding unfamiliar Tier-2 words from contrast, definition, and story clues',
  },
  figurative: {
    label: 'Figurative Language',
    shortDesc: 'Similes, metaphors, idioms, personification, and hyperbole in stories',
  },
  comprehension: {
    label: 'Reading Comprehension',
    shortDesc: 'Main idea, inference, cause & effect, character traits, and text structure',
  },
};

export const IREADY_CHEAT_CARDS = [
  {
    id: 'rule_ion',
    category: 'word_transform' as const,
    pattern: 'Verb + -ion / -tion / -ation → Noun',
    meaning: 'Turns an action word (verb) into a thing, idea, or event (noun).',
    examples: 'protect → protection · celebrate → celebration · explore → exploration',
  },
  {
    id: 'rule_ment',
    category: 'word_transform' as const,
    pattern: 'Verb + -ment → Noun',
    meaning: 'Turns a verb into a noun showing a result or feeling.',
    examples: 'amaze → amazement · agree → agreement · encourage → encouragement',
  },
  {
    id: 'rule_ness',
    category: 'word_transform' as const,
    pattern: 'Adjective + -ness → Noun',
    meaning: 'Turns a describing word (adjective) into a noun naming that quality.',
    examples: 'kind → kindness · gentle → gentleness · bright → brightness',
  },
  {
    id: 'rule_ly',
    category: 'word_transform' as const,
    pattern: 'Adjective + -ly → Adverb',
    meaning: 'Turns an adjective into an adverb telling HOW an action happens.',
    examples: 'swift → swiftly · quiet → quietly · brave → bravely',
  },
  {
    id: 'rule_ful_less',
    category: 'word_transform' as const,
    pattern: 'Noun + -ful / -less → Adjective',
    meaning: 'Turns a noun into a describing word (-ful = full of, -less = without).',
    examples: 'wonder → wonderful · fear → fearless · grace → graceful',
  },
  {
    id: 'rule_en',
    category: 'word_transform' as const,
    pattern: 'Adjective + -en → Verb',
    meaning: 'Turns a describing word into an action word meaning "to make."',
    examples: 'bright → brighten · sharp → sharpen · soft → soften',
  },
  {
    id: 'rule_er_or',
    category: 'word_transform' as const,
    pattern: 'Verb + -er / -or → Person Noun',
    meaning: 'Turns an action word into a noun meaning "one who does that action."',
    examples: 'heal → healer · protect → protector · track → tracker',
  },
  {
    id: 'rule_able',
    category: 'word_transform' as const,
    pattern: 'Verb + -able / -ible → Adjective',
    meaning: 'Turns a verb into an adjective meaning "able to be done."',
    examples: 'enjoy → enjoyable · rely → reliable · wash → washable',
  },
];

// 60 bespoke Warrior-Cat-themed i-Ready Reading & Vocabulary skill questions
export const CORE_IREADY_SKILLS: IReadySkillQuestion[] = [
  // =====================================================
  // 1. SUFFIX PART-OF-SPEECH TRANSFORMERS (16 questions)
  // =====================================================
  {
    id: 'wt_1',
    category: 'word_transform',
    skillBadge: 'Suffix: -ion (Verb → Noun)',
    ruleTitle: '-ion turns a Verb into a Noun',
    ruleSummary: 'Adding -ion or -tion to an action word (verb) turns it into a naming word (noun).',
    ruleExample: 'protect (verb) + -ion = protection (noun)',
    prompt: 'Adding "-ion" to the verb "protect" creates "protection." How does "-ion" change the word?',
    sentence: 'The thick bramble wall gave warm protection to every kit in ThunderClan.',
    highlightWord: 'protection',
    correctAnswer: 'It turns a verb (action) into a noun (thing or state)',
    distractors: [
      'It turns a noun into an action verb',
      'It turns a verb into an opposite word',
      'It makes a word mean "happening in the past"',
    ],
    explanation: 'Protect is a verb (an action you do). Adding -ion makes protection, a noun naming the safety you receive!',
    levelAffinity: 1,
  },
  {
    id: 'wt_2',
    category: 'word_transform',
    skillBadge: 'Suffix: -ion (Verb → Noun)',
    ruleTitle: '-ion turns a Verb into a Noun',
    ruleSummary: 'Drop silent "e" and add -ion to turn verbs like celebrate or create into nouns.',
    ruleExample: 'celebrate (verb) → celebration (noun)',
    prompt: 'Which word turns the verb "celebrate" into a NOUN that fits this sentence?',
    sentence: 'All five Clans held a joyful ____ beneath the glowing full moon.',
    correctAnswer: 'celebration',
    distractors: ['celebrated', 'celebrating', 'celebratorily'],
    explanation: 'Adding -ion to the verb celebrate creates the noun celebration (the party or special event)!',
    levelAffinity: 2,
  },
  {
    id: 'wt_3',
    category: 'word_transform',
    skillBadge: 'Suffix: -ation (Verb → Noun)',
    ruleTitle: '-ation turns a Verb into a Noun',
    ruleSummary: 'Adding -ation to verbs like explore or imagine turns them into nouns.',
    ruleExample: 'explore (verb) → exploration (noun)',
    prompt: 'In this sentence, what part of speech is "exploration," and what base verb did it come from?',
    sentence: 'Spottedleaf mapped out her herb exploration across the sunlit oak glade.',
    highlightWord: 'exploration',
    correctAnswer: 'A noun formed from the verb "explore"',
    distractors: [
      'A verb formed from the noun "explorer"',
      'An adjective describing how fast she ran',
      'An adverb telling when she walked',
    ],
    explanation: 'Explore is a verb. Adding -ation transforms it into the noun exploration (the act of exploring)!',
    levelAffinity: 4,
  },
  {
    id: 'wt_4',
    category: 'word_transform',
    skillBadge: 'Suffix: -sion (Verb → Noun)',
    ruleTitle: '-sion turns a Verb into a Noun',
    ruleSummary: 'Just like -ion, -sion turns verbs like decide or confuse into nouns.',
    ruleExample: 'decide (verb) → decision (noun)',
    prompt: 'Bluestar had to make a wise ____ before sunrise. Which noun comes from the verb "decide"?',
    sentence: 'Bluestar had to make a wise ____ before sunrise.',
    correctAnswer: 'decision',
    distractors: ['decided', 'deciding', 'decisive'],
    explanation: 'Decide is a verb (to choose). Changing it with -sion makes decision, a noun meaning a choice!',
    levelAffinity: 7,
  },
  {
    id: 'wt_5',
    category: 'word_transform',
    skillBadge: 'Suffix: -ation (Verb → Noun)',
    ruleTitle: '-ation turns a Verb into a Noun',
    ruleSummary: 'The suffix -ation turns action words into noun ideas.',
    ruleExample: 'imagine (verb) → imagination (noun)',
    prompt: 'Adding "-ation" to the verb "imagine" makes "imagination." What does "-ation" do?',
    sentence: 'Young kits use their bright imagination to invent StarClan stories.',
    highlightWord: 'imagination',
    correctAnswer: 'Changes a verb into a noun meaning the act or power of imagining',
    distractors: [
      'Changes a noun into an adverb',
      'Changes an adjective into a past-tense verb',
      'Means "without any thoughts"',
    ],
    explanation: 'Imagine is something you do (verb). Imagination is the power in your mind (noun)!',
    levelAffinity: 9,
  },
  {
    id: 'wt_6',
    category: 'word_transform',
    skillBadge: 'Suffix: -ness (Adjective → Noun)',
    ruleTitle: '-ness turns an Adjective into a Noun',
    ruleSummary: 'Adding -ness to a describing word (adjective) turns it into a noun naming that quality.',
    ruleExample: 'gentle (adjective) + -ness = gentleness (noun)',
    prompt: 'Adding "-ness" to the adjective "gentle" creates "gentleness." How did the part of speech change?',
    sentence: 'Leafpool cared for the shy kit with remarkable gentleness.',
    highlightWord: 'gentleness',
    correctAnswer: 'From an adjective to a noun',
    distractors: [
      'From a noun to a verb',
      'From a verb to an adverb',
      'From an adjective to a past-tense verb',
    ],
    explanation: 'Gentle describes someone (adjective). Adding -ness makes gentleness, a noun naming the quality of being gentle!',
    levelAffinity: 1,
  },
  {
    id: 'wt_7',
    category: 'word_transform',
    skillBadge: 'Suffix: -ness (Adjective → Noun)',
    ruleTitle: '-ness turns an Adjective into a Noun',
    ruleSummary: 'Use -ness to turn describing words like kind, bright, or swift into nouns.',
    ruleExample: 'kind (adjective) → kindness (noun)',
    prompt: 'Which word turns the adjective "swift" into a NOUN that completes this sentence?',
    sentence: 'WindClan runners are admired for their ____ across the open moor.',
    correctAnswer: 'swiftness',
    distractors: ['swiftly', 'swifter', 'swifted'],
    explanation: 'Swift is an adjective. Adding -ness turns it into the noun swiftness (speed)!',
    levelAffinity: 4,
  },
  {
    id: 'wt_8',
    category: 'word_transform',
    skillBadge: 'Suffix: -ment (Verb → Noun)',
    ruleTitle: '-ment turns a Verb into a Noun',
    ruleSummary: 'Adding -ment to a verb creates a noun showing the result or feeling of that action.',
    ruleExample: 'amaze (verb) + -ment = amazement (noun)',
    prompt: 'In "The kits watched in amazement," how does the suffix "-ment" change the verb "amaze"?',
    sentence: 'The kits watched in amazement as silver fireflies rose above the reeds.',
    highlightWord: 'amazement',
    correctAnswer: 'It turns the verb "amaze" into a noun naming a feeling',
    distractors: [
      'It turns a noun into an action word',
      'It means "to amaze again"',
      'It turns a verb into an adverb',
    ],
    explanation: 'Amaze is a verb. Adding -ment turns it into the noun amazement (the feeling of wonder)!',
    levelAffinity: 3,
  },
  {
    id: 'wt_9',
    category: 'word_transform',
    skillBadge: 'Suffix: -ment (Verb → Noun)',
    ruleTitle: '-ment turns a Verb into a Noun',
    ruleSummary: 'Verbs like encourage, agree, and move become nouns with -ment.',
    ruleExample: 'encourage (verb) → encouragement (noun)',
    prompt: 'Which noun formed from the verb "encourage" completes this sentence?',
    sentence: 'With warm ____ from her mentor, the apprentice leaped over the brook.',
    correctAnswer: 'encouragement',
    distractors: ['encouraging', 'encouraged', 'encouragingly'],
    explanation: 'Adding -ment to the verb encourage turns it into the noun encouragement!',
    levelAffinity: 6,
  },
  {
    id: 'wt_10',
    category: 'word_transform',
    skillBadge: 'Suffix: -ly (Adjective → Adverb)',
    ruleTitle: '-ly turns an Adjective into an Adverb',
    ruleSummary: 'Adding -ly to an adjective turns it into an adverb that tells HOW an action is done.',
    ruleExample: 'brave (adjective) + -ly = bravely (adverb)',
    prompt: 'Adding "-ly" to the adjective "quiet" makes "quietly." What job does "quietly" do in the sentence?',
    sentence: 'Silverstream padded quietly along the mossy stepping stones.',
    highlightWord: 'quietly',
    correctAnswer: 'It is an adverb telling HOW Silverstream padded',
    distractors: [
      'It is a noun naming a quiet forest',
      'It is a verb showing what Silverstream did',
      'It means "without any quietness"',
    ],
    explanation: 'Quiet is an adjective. Adding -ly turns it into the adverb quietly, describing HOW she walked!',
    levelAffinity: 2,
  },
  {
    id: 'wt_11',
    category: 'word_transform',
    skillBadge: 'Suffix: -ful (Noun → Adjective)',
    ruleTitle: '-ful turns a Noun into an Adjective',
    ruleSummary: 'Adding -ful ("full of") to a noun creates an adjective that describes someone or something.',
    ruleExample: 'wonder (noun) + -ful = wonderful (adjective)',
    prompt: 'Adding "-ful" to the noun "grace" creates "graceful." What part of speech is "graceful"?',
    sentence: 'The graceful she-cat balanced effortlessly on a slender willow branch.',
    highlightWord: 'graceful',
    correctAnswer: 'An adjective describing the she-cat',
    distractors: [
      'A verb showing an action',
      'A noun naming a type of tree',
      'An adverb telling when she leaped',
    ],
    explanation: 'Grace is a noun. Adding -ful turns it into the adjective graceful (full of grace), which describes the cat!',
    levelAffinity: 5,
  },
  {
    id: 'wt_12',
    category: 'word_transform',
    skillBadge: 'Suffix: -less (Noun → Adjective)',
    ruleTitle: '-less turns a Noun into an Adjective',
    ruleSummary: 'Adding -less ("without") to a noun turns it into a describing word (adjective).',
    ruleExample: 'fear (noun) + -less = fearless (adjective)',
    prompt: 'Which adjective turns the noun "fear" into a word meaning "without any fear"?',
    sentence: 'The ____ warrior stepped forward to guard the nursery entrance.',
    correctAnswer: 'fearless',
    distractors: ['fearful', 'fearing', 'feared'],
    explanation: '-less means "without" and turns the noun fear into the adjective fearless!',
    levelAffinity: 3,
  },
  {
    id: 'wt_13',
    category: 'word_transform',
    skillBadge: 'Suffix: -en (Adjective → Verb)',
    ruleTitle: '-en turns an Adjective into a Verb',
    ruleSummary: 'Adding -en to an adjective makes an action verb meaning "to make it that way."',
    ruleExample: 'bright (adjective) + -en = brighten (verb)',
    prompt: 'Adding "-en" to the adjective "bright" makes "brighten." How does "-en" change the word?',
    sentence: 'Glowing fireflies brighten the lavender meadow every twilight.',
    highlightWord: 'brighten',
    correctAnswer: 'It turns an adjective into a verb meaning "to make bright"',
    distractors: [
      'It turns a verb into a person noun',
      'It makes a word mean "not bright"',
      'It turns a noun into an adverb',
    ],
    explanation: 'Bright is an adjective. Adding -en turns it into the action verb brighten ("to make bright")!',
    levelAffinity: 8,
  },
  {
    id: 'wt_14',
    category: 'word_transform',
    skillBadge: 'Suffix: -er / -or (Verb → Person Noun)',
    ruleTitle: '-er and -or turn a Verb into a Person Noun',
    ruleSummary: 'Adding -er or -or to a verb makes a noun meaning "someone who does that action."',
    ruleExample: 'protect (verb) + -or = protector (person noun)',
    prompt: 'Adding "-or" to the verb "protect" creates "protector." What does "protector" mean?',
    sentence: 'Every Clan leader promises to be a loyal protector of the forest.',
    highlightWord: 'protector',
    correctAnswer: 'A noun meaning one who protects',
    distractors: [
      'An adjective meaning able to protect',
      'An adverb meaning in a safe way',
      'A verb meaning to protect again',
    ],
    explanation: 'Protect is a verb. Adding -or turns it into a person noun: someone who protects!',
    levelAffinity: 10,
  },
  {
    id: 'wt_15',
    category: 'word_transform',
    skillBadge: 'Suffix: -able (Verb → Adjective)',
    ruleTitle: '-able turns a Verb into an Adjective',
    ruleSummary: 'Adding -able ("able to be") to a verb creates an adjective describing a noun.',
    ruleExample: 'rely (verb) + -able = reliable (adjective)',
    prompt: 'Adding "-able" to the verb "enjoy" makes "enjoyable." What part of speech is "enjoyable"?',
    sentence: 'Gathering sweet berries by the cherry stream was an enjoyable afternoon.',
    highlightWord: 'enjoyable',
    correctAnswer: 'An adjective meaning "able to be enjoyed"',
    distractors: [
      'A noun naming a happy game',
      'A verb telling someone to have fun',
      'An adverb showing how fast time passed',
    ],
    explanation: 'Enjoy is a verb. Adding -able turns it into the adjective enjoyable, describing the afternoon!',
    levelAffinity: 6,
  },
  {
    id: 'wt_16',
    category: 'word_transform',
    skillBadge: 'Suffix: -ion (Verb → Noun)',
    ruleTitle: '-ion turns a Verb into a Noun',
    ruleSummary: 'Adding -ion to verbs like create, collect, or invent creates nouns.',
    ruleExample: 'collect (verb) + -ion = collection (noun)',
    prompt: 'Mothwing sorted her ____ of healing herbs neatly by color. Which noun comes from the verb "collect"?',
    sentence: 'Mothwing sorted her ____ of healing herbs neatly by color.',
    correctAnswer: 'collection',
    distractors: ['collected', 'collecting', 'collectively'],
    explanation: 'Collect is a verb (to gather). Adding -ion turns it into the noun collection (a gathered group)!',
    levelAffinity: 11,
  },

  // =====================================================
  // 2. PREFIX POWER (10 questions)
  // =====================================================
  {
    id: 'pr_1',
    category: 'prefix',
    skillBadge: 'Prefix: re- (again)',
    ruleTitle: 'Prefix re- means "again" or "back"',
    ruleSummary: 'Put re- in front of a verb to mean doing that action all over again.',
    ruleExample: 're- + build = rebuild (build again)',
    prompt: 'What does "reweave" mean in this sentence?',
    sentence: 'After the windy night, the apprentices worked together to reweave the mossy den wall.',
    highlightWord: 'reweave',
    correctAnswer: 'Weave together again',
    distractors: [
      'Tear apart into loose twigs',
      'Weave for the very first time',
      'Stop weaving forever',
    ],
    explanation: 'The prefix re- means "again," so reweave means to weave it again!',
    levelAffinity: 1,
  },
  {
    id: 'pr_2',
    category: 'prefix',
    skillBadge: 'Prefix: pre- (before)',
    ruleTitle: 'Prefix pre- means "before"',
    ruleSummary: 'Putting pre- at the start of a word means happening ahead of time.',
    ruleExample: 'pre- + view = preview (look before)',
    prompt: 'What does "preplan" mean in this sentence?',
    sentence: 'Wise leaders preplan their patrol routes before the winter snow arrives.',
    highlightWord: 'preplan',
    correctAnswer: 'Plan ahead of time before something happens',
    distractors: [
      'Forget the plan completely',
      'Change a plan after it finishes',
      'Plan the wrong direction by mistake',
    ],
    explanation: 'Pre- means "before" — just like preschool comes before school!',
    levelAffinity: 2,
  },
  {
    id: 'pr_3',
    category: 'prefix',
    skillBadge: 'Prefix: mis- (wrongly)',
    ruleTitle: 'Prefix mis- means "wrongly" or "badly"',
    ruleSummary: 'Mis- in front of an action word shows that it was done by mistake.',
    ruleExample: 'mis- + place = misplace (put in the wrong place)',
    prompt: 'What does "misunderstand" mean in this sentence?',
    sentence: 'The young kit did not want to misunderstand the StarClan prophecy.',
    highlightWord: 'misunderstand',
    correctAnswer: 'Understand in the wrong way',
    distractors: [
      'Understand faster than everyone else',
      'Understand only half of the words',
      'Listen to the prophecy twice',
    ],
    explanation: 'Mis- means "wrongly" — like misspell or misstep!',
    levelAffinity: 4,
  },
  {
    id: 'pr_4',
    category: 'prefix',
    skillBadge: 'Prefix: un- (not / undo)',
    ruleTitle: 'Prefix un- means "not" or "undo"',
    ruleSummary: 'Un- flips a describing word to its opposite, or undoes an action.',
    ruleExample: 'un- + tangle = untangle (undo tangles)',
    prompt: 'What does "unafraid" mean in this sentence?',
    sentence: 'Walking beside her loyal sister, Ivypool felt unafraid of the dark pines.',
    highlightWord: 'unafraid',
    correctAnswer: 'Not scared at all',
    distractors: [
      'Scared more than ever',
      'Scared again and again',
      'Hiding before danger arrives',
    ],
    explanation: 'Un- means "not," so unafraid means NOT afraid!',
    levelAffinity: 3,
  },
  {
    id: 'pr_5',
    category: 'prefix',
    skillBadge: 'Prefix: dis- (not / opposite)',
    ruleTitle: 'Prefix dis- reverses a word’s meaning',
    ruleSummary: 'Dis- means "not" or "the opposite of."',
    ruleExample: 'dis- + appear = disappear (go out of sight)',
    prompt: 'What does "disagree" mean in this sentence?',
    sentence: 'Even close friends can politely disagree about which trail is fastest.',
    highlightWord: 'disagree',
    correctAnswer: 'Have different opinions; not agree',
    distractors: [
      'Agree loudly right away',
      'Agree before talking',
      'Say the exact same words',
    ],
    explanation: 'Dis- flips the base word agree to its opposite: NOT agree!',
    levelAffinity: 5,
  },
  {
    id: 'pr_6',
    category: 'prefix',
    skillBadge: 'Prefix: sub- (under)',
    ruleTitle: 'Prefix sub- means "under" or "below"',
    ruleSummary: 'Sub- tells you something is beneath the surface (like a submarine!).',
    ruleExample: 'sub- + merge = submerge (go underwater)',
    prompt: 'What does "submerge" mean in this sentence?',
    sentence: 'RiverClan cats can submerge beneath the sparkling creek to catch quick minnows.',
    highlightWord: 'submerge',
    correctAnswer: 'Go completely under the water',
    distractors: [
      'Leap high over the treetops',
      'Dry off in warm sunshine',
      'Walk slowly beside the reeds',
    ],
    explanation: 'Sub- means "under" — just like a SUBmarine dives under the ocean!',
    levelAffinity: 6,
  },
  {
    id: 'pr_7',
    category: 'prefix',
    skillBadge: 'Prefix: semi- (half)',
    ruleTitle: 'Prefix semi- means "half"',
    ruleSummary: 'Semi- shows that something is half of a whole shape or amount.',
    ruleExample: 'semi- + circle = semicircle (half a circle)',
    prompt: 'How were the apprentices sitting if they formed a "semicircle"?',
    sentence: 'The apprentices sat in a neat semicircle around Highrock to hear the elder’s tale.',
    highlightWord: 'semicircle',
    correctAnswer: 'In a curved half-circle shape facing the speaker',
    distractors: [
      'In a tall straight single-file line',
      'In a square with four sharp corners',
      'In two completely closed rings',
    ],
    explanation: 'Semi- means "half," so a semicircle is half of a round circle!',
    levelAffinity: 7,
  },
  {
    id: 'pr_8',
    category: 'prefix',
    skillBadge: 'Prefix: over- (too much)',
    ruleTitle: 'Prefix over- means "too much"',
    ruleSummary: 'Over- in front of a word warns that there is more than needed.',
    ruleExample: 'over- + flow = overflow (spill over the top)',
    prompt: 'What does "overfilled" mean in this sentence?',
    sentence: 'Because the herb basket was overfilled, three marigold petals tumbled out.',
    highlightWord: 'overfilled',
    correctAnswer: 'Filled too full so things spill out',
    distractors: [
      'Completely empty with nothing inside',
      'Filled only halfway to the rim',
      'Woven out of extra-long reeds',
    ],
    explanation: 'Over- means "too much," so overfilled means packed with too much!',
    levelAffinity: 8,
  },
  {
    id: 'pr_9',
    category: 'prefix',
    skillBadge: 'Prefix: inter- (between)',
    ruleTitle: 'Prefix inter- means "between" or "among"',
    ruleSummary: 'Inter- connects two or more groups together.',
    ruleExample: 'inter- + clan = interclan (between Clans)',
    prompt: 'What is an "interclan" Gathering?',
    sentence: 'At the full moon, cats celebrate an interclan Gathering of peace and friendship.',
    highlightWord: 'interclan',
    correctAnswer: 'A meeting shared between all the different Clans',
    distractors: [
      'A secret meeting for only one cat',
      'A patrol inside a single tiny den',
      'A race held under the ground',
    ],
    explanation: 'Inter- means "between or among" — like international (among nations)!',
    levelAffinity: 10,
  },
  {
    id: 'pr_10',
    category: 'prefix',
    skillBadge: 'Prefix: tri- (three)',
    ruleTitle: 'Prefix tri- means "three"',
    ruleSummary: 'Tri- always points to the number 3 (triangle, tricycle, trio).',
    ruleExample: 'tri- + o = trio (a group of three)',
    prompt: 'What does "trio" mean in this sentence?',
    sentence: 'Hollyleaf, Jayfeather, and Lionblaze were a famous trio of littermates.',
    highlightWord: 'trio',
    correctAnswer: 'A group of three',
    distractors: [
      'A pair of twins',
      'A crowd of ten cats',
      'A lone traveler',
    ],
    explanation: 'Tri- means 3! Count the cats named: Hollyleaf (1), Jayfeather (2), Lionblaze (3)!',
    levelAffinity: 12,
  },

  // =====================================================
  // 3. GREEK & LATIN ROOTS (10 questions)
  // =====================================================
  {
    id: 'rt_1',
    category: 'roots',
    skillBadge: 'Latin Root: port (carry)',
    ruleTitle: 'Root "port" means "carry"',
    ruleSummary: 'Words with port (portable, transport, import) all connect to carrying.',
    ruleExample: 'port (carry) + -able = portable (easy to carry)',
    prompt: 'The root "port" means "carry." What does "portable" mean in this sentence?',
    sentence: 'Leafpool tied her dried herbs into a portable leaf bundle for the long journey.',
    highlightWord: 'portable',
    correctAnswer: 'Light and easy to carry along',
    distractors: [
      'Too heavy to lift off the ground',
      'Hidden deep beneath a river stone',
      'Planted firmly in garden soil',
    ],
    explanation: 'PORT (carry) + -ABLE (able to be) = able to be carried easily!',
    levelAffinity: 5,
  },
  {
    id: 'rt_2',
    category: 'roots',
    skillBadge: 'Latin Root: spect (look)',
    ruleTitle: 'Root "spect" means "look" or "watch"',
    ruleSummary: 'Spect appears in inspect, spectator, and spectacles (glasses)!',
    ruleExample: 'in- + spect = inspect (look closely into)',
    prompt: 'Knowing that "spect" means "look," what does "inspect" mean here?',
    sentence: 'Spottedleaf leaned closer to inspect the tiny thorn in the kit’s paw.',
    highlightWord: 'inspect',
    correctAnswer: 'Look at very closely and carefully',
    distractors: [
      'Listen for a distant bird song',
      'Jump rapidly across a puddle',
      'Whisper a bedtime lullaby',
    ],
    explanation: 'IN- (into) + SPECT (look) = look closely at something to check it!',
    levelAffinity: 6,
  },
  {
    id: 'rt_3',
    category: 'roots',
    skillBadge: 'Latin Root: struct (build)',
    ruleTitle: 'Root "struct" means "build"',
    ruleSummary: 'Struct is the root inside construct, structure, and instruct.',
    ruleExample: 'con- (together) + struct (build) = construct',
    prompt: 'The root "struct" means "build." What does "construct" mean?',
    sentence: 'The apprentices gathered soft moss and willow twigs to construct a cozy nursery.',
    highlightWord: 'construct',
    correctAnswer: 'Build or put parts together',
    distractors: [
      'Scatter pieces across the forest',
      'Paint bright stripes on a stone',
      'Race swiftly toward the stream',
    ],
    explanation: 'CON- (together) + STRUCT (build) = build something together!',
    levelAffinity: 7,
  },
  {
    id: 'rt_4',
    category: 'roots',
    skillBadge: 'Latin Root: aud (hear)',
    ruleTitle: 'Root "aud" means "hear"',
    ruleSummary: 'Aud is in audio, audience, and audible — all about hearing sound!',
    ruleExample: 'aud (hear) + -ible = audible (loud enough to hear)',
    prompt: 'Knowing that "aud" means "hear," what does "audible" mean?',
    sentence: 'Even in the gentle breeze, the tiny kit’s purr was barely audible.',
    highlightWord: 'audible',
    correctAnswer: 'Loud enough to be heard',
    distractors: [
      'Bright enough to glow in the dark',
      'Soft enough to sleep upon',
      'Fast enough to outrun a rabbit',
    ],
    explanation: 'AUD (hear, like audio) + -IBLE (able to be) = able to be heard!',
    levelAffinity: 8,
  },
  {
    id: 'rt_5',
    category: 'roots',
    skillBadge: 'Latin Root: dict (say / speak)',
    ruleTitle: 'Root "dict" means "say" or "tell"',
    ruleSummary: 'Dict appears in predict, dictionary, and dictate.',
    ruleExample: 'pre- (before) + dict (say) = predict',
    prompt: 'The prefix "pre-" means "before" and the root "dict" means "say." What does "predict" mean?',
    sentence: 'By watching the violet clouds, the elder could predict rain before sunset.',
    highlightWord: 'predict',
    correctAnswer: 'Tell what will happen before it happens',
    distractors: [
      'Remember a story from last winter',
      'Hide indoors during a drizzle',
      'Splash happily through a puddle',
    ],
    explanation: 'PRE- (before) + DICT (say) = say what will happen ahead of time!',
    levelAffinity: 9,
  },
  {
    id: 'rt_6',
    category: 'roots',
    skillBadge: 'Greek Root: tele (far away)',
    ruleTitle: 'Root "tele" means "far away"',
    ruleSummary: 'Tele is in telescope (see far) and telephone (sound from far away).',
    ruleExample: 'tele (far) + scope (look) = telescope',
    prompt: 'If "tele" means "far" and "scope" means "look," what is a "telescope" used for?',
    sentence: 'On a clear night, a telescope reveals glittering craters on the distant moon.',
    highlightWord: 'telescope',
    correctAnswer: 'Viewing faraway stars and planets up close',
    distractors: [
      'Listening to quiet whispers next door',
      'Measuring how warm the summer sun is',
      'Digging tunnels beneath mossy roots',
    ],
    explanation: 'TELE (far away) + SCOPE (look) = a tool for looking at faraway things!',
    levelAffinity: 10,
  },
  {
    id: 'rt_7',
    category: 'roots',
    skillBadge: 'Latin Root: aqua (water)',
    ruleTitle: 'Root "aqua" means "water"',
    ruleSummary: 'Aqua is in aquarium, aquatic, and aquamarine (water-blue).',
    ruleExample: 'aqua (water) + -tic = aquatic (living in water)',
    prompt: 'The root "aqua" means "water." Which creatures are "aquatic"?',
    sentence: 'Silverstream loved watching gleaming aquatic creatures dart beneath the lilies.',
    highlightWord: 'aquatic',
    correctAnswer: 'Animals and plants that live in water',
    distractors: [
      'Birds that nest in tall pine branches',
      'Squirrels that bury acorns under oaks',
      'Butterflies that rest on dry clover',
    ],
    explanation: 'AQUA means water — so aquatic describes life living in water!',
    levelAffinity: 4,
  },
  {
    id: 'rt_8',
    category: 'roots',
    skillBadge: 'Latin Root: luna (moon)',
    ruleTitle: 'Root "luna" means "moon"',
    ruleSummary: 'Luna gives us lunar (about the moon) and luna moth.',
    ruleExample: 'luna (moon) + -ar = lunar (relating to the moon)',
    prompt: 'Knowing that "luna" means "moon," what is "lunar" light?',
    sentence: 'The Moonpool shimmered with soft lunar light at midnight.',
    highlightWord: 'lunar',
    correctAnswer: 'Light shining down from the moon',
    distractors: [
      'Warm light from a campfire',
      'Morning sunshine at noon',
      'Bright flashes of summer lightning',
    ],
    explanation: 'LUNA means moon — so lunar always refers to the moon!',
    levelAffinity: 11,
  },
  {
    id: 'rt_9',
    category: 'roots',
    skillBadge: 'Latin Root: rupt (break / burst)',
    ruleTitle: 'Root "rupt" means "break" or "burst"',
    ruleSummary: 'Rupt appears in erupt (burst out) and interrupt (break into a talk).',
    ruleExample: 'inter- (between) + rupt (break) = interrupt',
    prompt: 'The root "rupt" means "break." What does it mean to "interrupt" someone?',
    sentence: 'Polite apprentices wait quietly and never interrupt an elder’s story.',
    highlightWord: 'interrupt',
    correctAnswer: 'Break into the middle of someone’s speaking',
    distractors: [
      'Clap cheerfully at the end of a song',
      'Write a story neatly on a leaf',
      'Listen patiently from start to finish',
    ],
    explanation: 'INTER- (between) + RUPT (break) = break right into the middle!',
    levelAffinity: 9,
  },
  {
    id: 'rt_10',
    category: 'roots',
    skillBadge: 'Greek Root: bio (life)',
    ruleTitle: 'Root "bio" means "life"',
    ruleSummary: 'Bio (life) + graph (write) = biography (a written story of someone’s life).',
    ruleExample: 'bio (life) + graph (write) = biography',
    prompt: 'If "bio" means "life" and "graph" means "write," what is a "biography"?',
    sentence: 'The elder shared a inspiring biography of Firestar’s brave adventures.',
    highlightWord: 'biography',
    correctAnswer: 'The true written story of someone’s life',
    distractors: [
      'A map showing forest streams and hills',
      'A recipe for mixing healing honey',
      'A list of rhyming words about stars',
    ],
    explanation: 'BIO (life) + GRAPH (write) = the written story of a real life!',
    levelAffinity: 12,
  },

  // =====================================================
  // 4. MULTIPLE-MEANING WORDS (8 questions)
  // =====================================================
  {
    id: 'mm_1',
    category: 'multiple_meaning',
    skillBadge: 'Multiple-Meaning Word',
    ruleTitle: 'One word can have two different meanings!',
    ruleSummary: 'Always read the whole sentence to see WHICH meaning fits the story.',
    ruleExample: '"bark" = tree covering OR a dog’s sound',
    prompt: 'What does the word "patient" mean in THIS sentence?',
    sentence: 'Spottedleaf brought soothing marigold leaves to her newest patient in the medicine den.',
    highlightWord: 'patient',
    correctAnswer: 'Someone who is sick or hurt and getting care',
    distractors: [
      'Waiting calmly without rushing',
      'A shiny stone beside a clear stream',
      'A fast runner on the grassy moor',
    ],
    explanation: 'In the medicine den getting healing herbs, "patient" is a noun meaning someone receiving care!',
    levelAffinity: 2,
  },
  {
    id: 'mm_2',
    category: 'multiple_meaning',
    skillBadge: 'Multiple-Meaning Word',
    ruleTitle: 'Use context clues for multiple-meaning words',
    ruleSummary: 'Check the words around the target word to choose the right definition.',
    ruleExample: '"spring" = season, jump, OR natural water source',
    prompt: 'What does the word "spring" mean in THIS sentence?',
    sentence: 'Cool, fresh water bubbled up from a hidden mountain spring behind the ferns.',
    highlightWord: 'spring',
    correctAnswer: 'A natural place where fresh water flows out of the ground',
    distractors: [
      'The warm season right after winter',
      'To leap suddenly into the air',
      'A coiled metal wire that bounces',
    ],
    explanation: '"Cool, fresh water bubbled up" tells us spring means a natural water source here!',
    levelAffinity: 5,
  },
  {
    id: 'mm_3',
    category: 'multiple_meaning',
    skillBadge: 'Multiple-Meaning Word',
    ruleTitle: 'Check whether the word is a noun or verb',
    ruleSummary: 'Words like "leaves" or "watch" change meaning depending on how they are used.',
    ruleExample: '"leaves" = tree leaves (noun) OR goes away (verb)',
    prompt: 'What does "light" mean in THIS sentence?',
    sentence: 'The woven moss nest felt so light that even a tiny kit could carry it easily.',
    highlightWord: 'light',
    correctAnswer: 'Not heavy; easy to lift',
    distractors: [
      'Shining brightly like the sun',
      'Pale in color, like pastel pink',
      'To start a warm glowing lantern',
    ],
    explanation: '"Even a tiny kit could carry it easily" shows that light means NOT heavy!',
    levelAffinity: 3,
  },
  {
    id: 'mm_4',
    category: 'multiple_meaning',
    skillBadge: 'Multiple-Meaning Word',
    ruleTitle: 'Look for nearby story clues',
    ruleSummary: 'Multiple-meaning words often have a literal meaning and a figurative meaning.',
    ruleExample: '"bright" = shining with light OR clever and smart',
    prompt: 'What does "bright" mean in THIS sentence?',
    sentence: 'Everyone praised the bright apprentice for solving the tricky border puzzle in seconds.',
    highlightWord: 'bright',
    correctAnswer: 'Smart, clever, and quick-thinking',
    distractors: [
      'Glowing like a golden lantern',
      'Painted in neon yellow stripes',
      'Very noisy and cheerful',
    ],
    explanation: 'Solving a tricky puzzle in seconds shows bright means clever and smart!',
    levelAffinity: 7,
  },
  {
    id: 'mm_5',
    category: 'multiple_meaning',
    skillBadge: 'Multiple-Meaning Word',
    ruleTitle: 'Read the sentence clues carefully',
    ruleSummary: 'Words like "scale" can be a noun (fish scale) or a verb (climb).',
    ruleExample: '"scale" = climb up OR shiny plates on a fish',
    prompt: 'What does "scale" mean in THIS sentence?',
    sentence: 'SkyClan warriors use strong claws to scale the steep rocky cliffs above the gorge.',
    highlightWord: 'scale',
    correctAnswer: 'Climb up something tall or steep',
    distractors: [
      'A tiny shiny flake on a river fish',
      'A tool used to weigh apples',
      'A pattern of musical notes',
    ],
    explanation: 'Using strong claws on steep cliffs shows scale is a verb meaning "to climb"!',
    levelAffinity: 8,
  },
  {
    id: 'mm_6',
    category: 'multiple_meaning',
    skillBadge: 'Multiple-Meaning Word',
    ruleTitle: 'Read the whole sentence before choosing',
    ruleSummary: '"Current" can mean flowing water OR happening right now.',
    ruleExample: 'river current vs. current leader',
    prompt: 'What does "current" mean in THIS sentence?',
    sentence: 'Feathertail swam strongly against the swift river current to reach the far bank.',
    highlightWord: 'current',
    correctAnswer: 'The steady flowing movement of water in a river',
    distractors: [
      'Happening at the present time',
      'A sweet dark forest berry',
      'A bright flash of electricity',
    ],
    explanation: 'Swimming against it to reach the far bank tells us current means flowing river water!',
    levelAffinity: 6,
  },
  {
    id: 'mm_7',
    category: 'multiple_meaning',
    skillBadge: 'Multiple-Meaning Word',
    ruleTitle: 'Context reveals the exact meaning',
    ruleSummary: '"Bark" can mean tree covering or an animal sound.',
    ruleExample: 'rough oak bark vs. a fox’s bark',
    prompt: 'What does "bark" mean in THIS sentence?',
    sentence: 'Squirrelflight sharpened her claws gently on the rough brown bark of the ancient oak.',
    highlightWord: 'bark',
    correctAnswer: 'The tough outer covering on a tree trunk',
    distractors: [
      'A sharp sound made by a dog or fox',
      'A small wooden sailing boat',
      'To call out loudly to a friend',
    ],
    explanation: '"Rough brown" and "of the ancient oak" tell us bark means the tree’s outer covering!',
    levelAffinity: 1,
  },
  {
    id: 'mm_8',
    category: 'multiple_meaning',
    skillBadge: 'Multiple-Meaning Word',
    ruleTitle: 'Watch how a word works in the sentence',
    ruleSummary: '"Clear" can mean transparent, sunny, or to leap over without touching.',
    ruleExample: 'clear water vs. clear a tall log',
    prompt: 'What does "clear" mean in THIS sentence?',
    sentence: 'With one mighty double-jump, Firestar managed to clear the tangled bramble bush.',
    highlightWord: 'clear',
    correctAnswer: 'Jump cleanly over without touching it',
    distractors: [
      'See-through like crystal glass',
      'Cloudless and sunny in the sky',
      'Easy to hear and understand',
    ],
    explanation: 'Doing a mighty double-jump over a bush shows clear means to leap cleanly over it!',
    levelAffinity: 10,
  },

  // =====================================================
  // 5. SHADES OF MEANING / WORD INTENSITY (8 questions)
  // =====================================================
  {
    id: 'sm_1',
    category: 'shades_of_meaning',
    skillBadge: 'Shades of Meaning',
    ruleTitle: 'Words have different levels of strength!',
    ruleSummary: 'Similar words can be gentle, medium, or super strong (breeze → wind → gale).',
    ruleExample: 'breeze (gentle) < wind (medium) < gale (very strong)',
    prompt: 'Which word is the STRONGEST, describing a wild, roaring storm wind?',
    sentence: 'The mighty ____ bent the tall pine trees nearly down to the grass!',
    correctAnswer: 'gale',
    distractors: ['breeze', 'puff', 'draft'],
    explanation: 'A breeze or puff is gentle, while a gale is a super strong, roaring wind!',
    levelAffinity: 4,
  },
  {
    id: 'sm_2',
    category: 'shades_of_meaning',
    skillBadge: 'Shades of Meaning',
    ruleTitle: 'Match the word strength to the story clues',
    ruleSummary: 'Look for clues like "completely" or "tiny" to pick the exact intensity.',
    ruleExample: 'damp (a little wet) < wet < drenched (soaked through)',
    prompt: 'Which word best shows that the cat was COMPLETELY soaked from ears to tail?',
    sentence: 'After tumbling into the splashing waterfall, the apprentice was completely ____.',
    correctAnswer: 'drenched',
    distractors: ['damp', 'misty', 'moist'],
    explanation: 'Damp and moist mean only slightly wet — drenched means soaked all the way through!',
    levelAffinity: 6,
  },
  {
    id: 'sm_3',
    category: 'shades_of_meaning',
    skillBadge: 'Shades of Meaning',
    ruleTitle: 'Notice quiet vs. loud action words',
    ruleSummary: 'Choosing a precise verb makes a story come alive.',
    ruleExample: 'whisper (very soft) < speak < shout (very loud)',
    prompt: 'Which word is the QUIETEST way to tell a secret so sleeping kits will not wake up?',
    sentence: 'Leafpool leaned close to ____ the soothing secret to her friend.',
    correctAnswer: 'whisper',
    distractors: ['announce', 'call', 'exclaim'],
    explanation: 'Whisper is the softest, quietest way to speak!',
    levelAffinity: 2,
  },
  {
    id: 'sm_4',
    category: 'shades_of_meaning',
    skillBadge: 'Shades of Meaning',
    ruleTitle: 'Compare movement speeds',
    ruleSummary: 'Stroll, jog, run, and sprint all mean moving — from slowest to fastest!',
    ruleExample: 'stroll < jog < run < sprint',
    prompt: 'Which verb shows the FASTEST possible speed?',
    sentence: 'Seeing the glowing StarClan gate ahead, Heathertail broke into a full ____.',
    correctAnswer: 'sprint',
    distractors: ['stroll', 'wander', 'trot'],
    explanation: 'A stroll or trot is relaxed, while a sprint is running at top speed!',
    levelAffinity: 5,
  },
  {
    id: 'sm_5',
    category: 'shades_of_meaning',
    skillBadge: 'Shades of Meaning',
    ruleTitle: 'Compare feelings from mild to huge',
    ruleSummary: 'Glad, happy, and thrilled all feel good — thrilled is the most excited!',
    ruleExample: 'pleased < happy < thrilled',
    prompt: 'Which word shows the GREATEST excitement and joy?',
    sentence: 'Blossomkit was ____ when she won the shimmering Starlight Tiara!',
    correctAnswer: 'thrilled',
    distractors: ['content', 'calm', 'okay'],
    explanation: 'Content and calm are peaceful, while thrilled means bursting with excitement!',
    levelAffinity: 9,
  },
  {
    id: 'sm_6',
    category: 'shades_of_meaning',
    skillBadge: 'Shades of Meaning',
    ruleTitle: 'Compare ways of looking',
    ruleSummary: 'Peek (quick tiny look), glance (brief look), stare (long fixed look).',
    ruleExample: 'peek (quick secret look) vs. stare (long wide-eyed look)',
    prompt: 'Which word means taking a quick, shy, tiny look from behind a fern?',
    sentence: 'The curious kit decided to ____ through the tall ferns at the butterflies.',
    correctAnswer: 'peek',
    distractors: ['stare', 'glare', 'gaze'],
    explanation: 'Peek means taking a quick, gentle little look!',
    levelAffinity: 3,
  },
  {
    id: 'sm_7',
    category: 'shades_of_meaning',
    skillBadge: 'Shades of Meaning',
    ruleTitle: 'Compare temperature words',
    ruleSummary: 'Cool, chilly, cold, and freezing step from mild to icy!',
    ruleExample: 'cool < chilly < cold < freezing',
    prompt: 'Which word describes the COLDEST winter weather when rivers turn to solid ice?',
    sentence: 'During the ____ leaf-bare night, icicles hung from every pine branch.',
    correctAnswer: 'freezing',
    distractors: ['cool', 'breezy', 'crisp'],
    explanation: 'Freezing is the strongest cold word — cold enough to turn water into ice!',
    levelAffinity: 11,
  },
  {
    id: 'sm_8',
    category: 'shades_of_meaning',
    skillBadge: 'Shades of Meaning',
    ruleTitle: 'Choose the most precise size word',
    ruleSummary: 'Big, large, huge, and colossal grow bigger with every step.',
    ruleExample: 'big < large < huge < enormous',
    prompt: 'Which word best matches the clue "towered far above the whole forest"?',
    sentence: 'An ____ ancient oak towered far above the whole forest clearing.',
    correctAnswer: 'enormous',
    distractors: ['medium', 'tidy', 'modest'],
    explanation: 'Enormous means gigantic — matching a tree that towers over the entire forest!',
    levelAffinity: 12,
  },

  // =====================================================
  // 6. HOMOPHONES IN CONTEXT (8 questions)
  // =====================================================
  {
    id: 'hm_1',
    category: 'homophones',
    skillBadge: 'Homophones: tail / tale',
    ruleTitle: 'Homophones sound alike but mean different things!',
    ruleSummary: 'tail = a cat’s fluffy tail · tale = a story told aloud.',
    ruleExample: 'fluffy tail vs. fairy tale',
    prompt: 'Choose the right spelling to complete this Warrior Cat sentence:',
    sentence: 'Every evening, the elders shared a thrilling ____ about StarClan heroes.',
    correctAnswer: 'tale',
    distractors: ['tail', 'tall', 'tile'],
    explanation: 'A "tale" (t-a-l-e) is a story! A "tail" (t-a-i-l) is the fluffy part behind a cat!',
    levelAffinity: 1,
  },
  {
    id: 'hm_2',
    category: 'homophones',
    skillBadge: 'Homophones: flower / flour',
    ruleTitle: 'Sound-alike words have different spellings',
    ruleSummary: 'flower = a blooming blossom · flour = powder used to bake bread.',
    ruleExample: 'daisy flower vs. baking flour',
    prompt: 'Which spelling belongs in this sunlit meadow sentence?',
    sentence: 'Violetshine wove a bright golden ____ into her daisy crown.',
    correctAnswer: 'flower',
    distractors: ['flour', 'floor', 'flowed'],
    explanation: 'Flower (f-l-o-w-e-r) is a blooming plant; flour is for baking!',
    levelAffinity: 2,
  },
  {
    id: 'hm_3',
    category: 'homophones',
    skillBadge: 'Homophones: peace / piece',
    ruleTitle: 'Remember the spelling trick for peace vs. piece',
    ruleSummary: 'piece has "PIE" inside (a piece of pie!) · peace means calm and harmony.',
    ruleExample: 'peace in the forest vs. a piece of honey',
    prompt: 'Choose the right word to complete the sentence:',
    sentence: 'Under the full moon, all five Clans promised to meet in ____.',
    correctAnswer: 'peace',
    distractors: ['piece', 'pace', 'peak'],
    explanation: 'Peace (p-e-a-c-e) means calm and harmony! Remember: a PIEce is a slice of PIE!',
    levelAffinity: 5,
  },
  {
    id: 'hm_4',
    category: 'homophones',
    skillBadge: 'Homophones: hear / here',
    ruleTitle: 'Spot the hidden word inside "hear"!',
    ruleSummary: 'hEAR has EAR inside it (listening!) · here tells a place.',
    ruleExample: 'hear with your EAR vs. right here',
    prompt: 'Which word fits this sentence best?',
    sentence: 'If you stand very still, you can ____ the gentle stream babbling nearby.',
    correctAnswer: 'hear',
    distractors: ['here', 'hare', 'hair'],
    explanation: 'You hEAR with your EAR! "Here" means in this place.',
    levelAffinity: 3,
  },
  {
    id: 'hm_5',
    category: 'homophones',
    skillBadge: 'Homophones: night / knight',
    ruleTitle: 'Silent "k" changes the meaning!',
    ruleSummary: 'night = dark starry time · knight = an armored storybook hero.',
    ruleExample: 'starry night vs. brave knight',
    prompt: 'Pick the correct homophone for this Moonpool scene:',
    sentence: 'Silverpelt sparkled brightly across the calm ____ sky.',
    correctAnswer: 'night',
    distractors: ['knight', 'knit', 'knot'],
    explanation: 'Night (no k) is the starry evening time; a knight wears shining armor!',
    levelAffinity: 7,
  },
  {
    id: 'hm_6',
    category: 'homophones',
    skillBadge: 'Homophones: their / there / they’re',
    ruleTitle: 'Know the difference: their, there, they’re',
    ruleSummary: 'their = belongs to them · there = a place · they’re = they are.',
    ruleExample: 'their paws · over there · they’re happy',
    prompt: 'Choose the word meaning "belonging to them":',
    sentence: 'The happy kits brushed dew off ____ soft fluffy whiskers.',
    correctAnswer: 'their',
    distractors: ['there', "they're", 'theirs'],
    explanation: 'Their shows ownership — the whiskers belong to them! Notice "there" has "here" inside (a place).',
    levelAffinity: 8,
  },
  {
    id: 'hm_7',
    category: 'homophones',
    skillBadge: 'Homophones: weak / week',
    ruleTitle: 'Match the spelling to the meaning',
    ruleSummary: 'week = 7 days · weak = not strong.',
    ruleExample: 'seven days in a week vs. feeling weak',
    prompt: 'Which word means seven days?',
    sentence: 'In just one ____, the cherry trees burst into full pink bloom.',
    correctAnswer: 'week',
    distractors: ['weak', 'wake', 'woke'],
    explanation: 'Week (double e) means 7 days; weak (ea) means lacking strength!',
    levelAffinity: 10,
  },
  {
    id: 'hm_8',
    category: 'homophones',
    skillBadge: 'Homophones: right / write',
    ruleTitle: 'Silent "w" makes "write"!',
    ruleSummary: 'write = put words down · right = correct or the direction opposite left.',
    ruleExample: 'write a story vs. the right path',
    prompt: 'Choose the correct word to finish the sentence:',
    sentence: 'The golden compass helped the patrol pick the ____ path home.',
    correctAnswer: 'right',
    distractors: ['write', 'rite', 'bright'],
    explanation: 'Right means correct (or a direction); write (with silent w) means putting letters down!',
    levelAffinity: 11,
  },
];

// Convert curated Synonym/Antonym + extra Prefix/Suffix items from BASELINE_90
// so our total i-Ready skill question bank has 100+ varied questions!
function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, '').trim();
}

const IMPORTED_SYN_ANT: IReadySkillQuestion[] = BASELINE_90.filter(
  (q) => q.cat === 'synant'
)
  .slice(0, 24)
  .map((q) => {
    const match = q.prompt.match(/<u>([^<]+)<\/u>/);
    const hl = match ? match[1] : undefined;
    const isAnt = q.skill.toLowerCase().includes('antonym');
    return {
      id: `base_${q.id}`,
      category: 'syn_ant' as const,
      skillBadge: isAnt ? 'Context Antonym (Opposite)' : 'Context Synonym (Same Meaning)',
      ruleTitle: isAnt
        ? 'Antonyms are words with OPPOSITE meanings'
        : 'Synonyms are words with the SAME or similar meaning',
      ruleSummary: isAnt
        ? 'Look for contrast clues like "but," "unlike," or "instead" to spot the opposite!'
        : 'Use the surrounding sentence clues to find a word with the same meaning and strength.',
      ruleExample: isAnt ? 'abundant ↔ rare · timid ↔ bold' : 'drenched = soaked · plentiful = abundant',
      prompt: stripTags(q.prompt),
      sentence: stripTags(q.sentence),
      highlightWord: hl,
      correctAnswer: q.correctAnswer,
      distractors: [
        q.distractors[0] || 'sleepy',
        q.distractors[1] || 'noisy',
        q.distractors[2] || 'distant',
      ],
      explanation: `${q.trapNote} ${q.trick}`,
    };
  });

export const ALL_IREADY_SKILL_QUESTIONS: IReadySkillQuestion[] = [
  ...IREADY_540_TO_600_SKILLS,
  ...CORE_IREADY_SKILLS,
  ...IMPORTED_SYN_ANT,
];

/**
 * Picks a fresh, level-relevant i-Ready skill question for the StarClan Word Gate.
 * Prioritizes unseen questions matching the level's affinity, then any unseen question,
 * rotating across all 7 authentic i-Ready skill categories!
 */
export function pickGateSkillQuestion(
  levelId: number,
  answeredSkillIds: Record<string, boolean>
): IReadySkillQuestion {
  const affinityPool = ALL_IREADY_SKILL_QUESTIONS.filter(
    (q) => q.levelAffinity === levelId && !answeredSkillIds[q.id]
  );
  if (affinityPool.length > 0) {
    return affinityPool[Math.floor(Math.random() * affinityPool.length)];
  }

  const unseen = ALL_IREADY_SKILL_QUESTIONS.filter((q) => !answeredSkillIds[q.id]);
  if (unseen.length > 0) {
    return unseen[Math.floor(Math.random() * unseen.length)];
  }

  // If all 84+ questions mastered, rotate cleanly by level
  const byAffinity = ALL_IREADY_SKILL_QUESTIONS.filter(
    (q) => q.levelAffinity === levelId
  );
  if (byAffinity.length > 0) {
    return byAffinity[Math.floor(Math.random() * byAffinity.length)];
  }
  return ALL_IREADY_SKILL_QUESTIONS[
    Math.floor(Math.random() * ALL_IREADY_SKILL_QUESTIONS.length)
  ];
}

/**
 * Picks `count` non-repeating i-Ready skill questions across diverse skill
 * categories (prioritizing unseen suffix transformers like -ion/-ness/-ly,
 * prefixes, roots, multiple-meaning, shades of meaning, homophones, syn/ant).
 */
export function pickFreshGateSkills(
  levelId: number,
  answeredSkillIds: Record<string, boolean>,
  count = 4
): IReadySkillQuestion[] {
  const shuffle = <T,>(arr: T[]): T[] => {
    const c = [...arr];
    for (let i = c.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [c[i], c[j]] = [c[j], c[i]];
    }
    return c;
  };

  const unseen = shuffle(
    ALL_IREADY_SKILL_QUESTIONS.filter((q) => !answeredSkillIds[q.id])
  );
  const pool = unseen.length >= count ? unseen : shuffle(ALL_IREADY_SKILL_QUESTIONS);

  const chosen: IReadySkillQuestion[] = [];
  const chosenIds = new Set<string>();
  const usedCategories = new Set<IReadySkillCategory>();

  const pickOne = (candidates: IReadySkillQuestion[]) => {
    const hit = candidates.find((q) => !chosenIds.has(q.id));
    if (hit) {
      chosen.push(hit);
      chosenIds.add(hit.id);
      usedCategories.add(hit.category);
    }
  };

  // Always guarantee an authentic i-Ready 540–600 balanced skill mix:
  // 1) Reading Comprehension mini-passage, 2) Context Clues or Figurative Language,
  // 3) Suffix / Prefix / Root morphology, 4) Another distinct skill domain!
  pickOne(pool.filter((q) => q.category === 'comprehension' && q.levelAffinity === levelId));
  if (!usedCategories.has('comprehension')) {
    pickOne(pool.filter((q) => q.category === 'comprehension'));
  }

  pickOne(
    pool.filter(
      (q) =>
        (q.category === 'context_clues' || q.category === 'figurative') &&
        q.levelAffinity === levelId
    )
  );
  if (!usedCategories.has('context_clues') && !usedCategories.has('figurative')) {
    pickOne(
      pool.filter((q) => q.category === 'context_clues' || q.category === 'figurative')
    );
  }

  pickOne(
    pool.filter(
      (q) =>
        (q.category === 'word_transform' || q.category === 'prefix' || q.category === 'roots') &&
        q.levelAffinity === levelId
    )
  );
  if (chosen.length < 3) {
    pickOne(
      pool.filter(
        (q) =>
          q.category === 'word_transform' || q.category === 'prefix' || q.category === 'roots'
      )
    );
  }

  // Next, pick unseen questions from distinct categories
  for (const q of pool) {
    if (chosen.length >= count) break;
    if (!chosenIds.has(q.id) && !usedCategories.has(q.category)) {
      chosen.push(q);
      chosenIds.add(q.id);
      usedCategories.add(q.category);
    }
  }

  // Fill any remaining slots without repeating IDs
  for (const q of pool) {
    if (chosen.length >= count) break;
    if (!chosenIds.has(q.id)) {
      chosen.push(q);
      chosenIds.add(q.id);
    }
  }

  return chosen;
}
