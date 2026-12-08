export type LearningPracticeMode = 'informational' | 'literature' | 'vocabulary' | 'mixed';

export type IReadyScoreBand = 1 | 2 | 3;

export interface ReadingProfile {
  /** User-entered starting or current i-Ready Reading scale score (420..650). */
  ireadyScore: number;
  /** Selected focus domain: Informational Text, Literature, Vocabulary, or All Mix. */
  practiceMode: LearningPracticeMode;
  /** Current Challenge Rank level (1..10). Levels up by passing Level-Up Challenges! */
  challengeLevel: number;
  /** Practices completed since last Level-Up Challenge (2 fills the Challenge Ready meter). */
  practicesSinceChallenge: number;
  /** IDs of completed reading passages. */
  completedPassageIds: Record<string, boolean>;
  /** Total reading questions answered correctly. */
  readingQuestionsCorrect: number;
  /** Whether the user has completed the i-Ready score & mode selection step. */
  scoreConfigured: boolean;
}

export const DEFAULT_READING_PROFILE: ReadingProfile = {
  ireadyScore: 515,
  practiceMode: 'informational',
  challengeLevel: 1,
  practicesSinceChallenge: 0,
  completedPassageIds: {},
  readingQuestionsCorrect: 0,
  scoreConfigured: false,
};

/**
 * Maps official Curriculum Associates i-Ready Reading scale score (360–680)
 * to our 3 reading passage complexity bands:
 *  - Band 1 (< 513): Grade K – Early Grade 2
 *  - Band 2 (513–560): Mid Grade 2 – Mid Grade 3
 *  - Band 3 (561+): Late Grade 3 – Grade 5+
 */
export function getScoreBand(score: number): IReadyScoreBand {
  if (score >= 561) return 3;
  if (score >= 513) return 2;
  return 1;
}

/**
 * Official Curriculum Associates i-Ready Diagnostic Reading Overall Scale Score Placement Table:
 * - Kindergarten: Early 362–395, Mid/Late 396–433
 * - Grade 1: Early 434–457, Mid/Late 458–488
 * - Grade 2: Early 489–512, Mid/Late 513–536
 * - Grade 3: Early 511–544 (537–544 above Gr.2 Mid), Mid 545–560, Late 561–602
 * - Grade 4: Early 557–578, Mid 579–602, Late 603–629
 * - Grade 5: Early 581–608, Mid 609–629, Late 630–640
 * - Grade 6+: 630+
 */
export function getScoreBandLabel(score: number): string {
  if (score >= 630) return 'Grade 6+ (630+)';
  if (score >= 609) return 'Mid Grade 5 (609–629)';
  if (score >= 603) return 'Late Gr. 4 / Early Gr. 5 (603–608)';
  if (score >= 579) return 'Mid Grade 4 (579–602)';
  if (score >= 561) return 'Late Gr. 3 / Early Gr. 4 (561–578)';
  if (score >= 545) return 'Mid Grade 3 (545–560)';
  if (score >= 537) return 'Late Gr. 2 / Early Gr. 3 (537–544)';
  if (score >= 513) return 'Mid Grade 2 (513–536)';
  if (score >= 489) return 'Early Grade 2 (489–512)';
  if (score >= 458) return 'Mid–Late Grade 1 (458–488)';
  if (score >= 434) return 'Early Grade 1 (434–457)';
  if (score >= 396) return 'Mid–Late Kindergarten (396–433)';
  return 'Early Kindergarten (362–395)';
}

export function getPracticeModeLabel(mode: LearningPracticeMode): string {
  switch (mode) {
    case 'informational':
      return 'Informational Text';
    case 'literature':
      return 'Literature Reading';
    case 'vocabulary':
      return 'Vocabulary & Words';
    case 'mixed':
      return 'All i-Ready Mix';
  }
}

export function normalizeReadingProfile(raw?: Partial<ReadingProfile> | null): ReadingProfile {
  if (!raw) return { ...DEFAULT_READING_PROFILE };
  const score =
    typeof raw.ireadyScore === 'number' && !Number.isNaN(raw.ireadyScore)
      ? Math.max(360, Math.min(680, Math.round(raw.ireadyScore)))
      : DEFAULT_READING_PROFILE.ireadyScore;
  const mode: LearningPracticeMode =
    raw.practiceMode === 'informational' ||
    raw.practiceMode === 'literature' ||
    raw.practiceMode === 'vocabulary' ||
    raw.practiceMode === 'mixed'
      ? raw.practiceMode
      : DEFAULT_READING_PROFILE.practiceMode;

  return {
    ireadyScore: score,
    practiceMode: mode,
    challengeLevel:
      typeof raw.challengeLevel === 'number' && raw.challengeLevel >= 1
        ? Math.min(10, Math.round(raw.challengeLevel))
        : 1,
    practicesSinceChallenge:
      typeof raw.practicesSinceChallenge === 'number' && raw.practicesSinceChallenge >= 0
        ? raw.practicesSinceChallenge
        : 0,
    completedPassageIds:
      raw.completedPassageIds && typeof raw.completedPassageIds === 'object'
        ? { ...raw.completedPassageIds }
        : {},
    readingQuestionsCorrect:
      typeof raw.readingQuestionsCorrect === 'number' && raw.readingQuestionsCorrect >= 0
        ? raw.readingQuestionsCorrect
        : 0,
    scoreConfigured: Boolean(raw.scoreConfigured),
  };
}

export interface ChallengeRankInfo {
  level: number;
  title: string;
  practicesRequired: number;
  scoreBoost: number;
  rewardCoins: number;
  rewardCatXp: number;
  unlockLabel: string;
  /** Optional tangible gift unlocked automatically on level-up! */
  unlockOwnerTop?: import('./ownerAvatarData').OwnerTopId;
  unlockOwnerBottom?: import('./ownerAvatarData').OwnerBottomId;
  unlockOwnerAccessory?: import('./ownerAvatarData').OwnerAccessoryId;
  unlockCatAccessory?: string;
}

export const CHALLENGE_RANKS: ChallengeRankInfo[] = [
  {
    level: 1,
    title: 'Meadow Reader',
    practicesRequired: 2,
    scoreBoost: 10,
    rewardCoins: 40,
    rewardCatXp: 20,
    unlockLabel: 'Blush Silk Bow + 40 Coins',
    unlockOwnerAccessory: 'pink_bow',
  },
  {
    level: 2,
    title: 'Brook Explorer',
    practicesRequired: 2,
    scoreBoost: 10,
    rewardCoins: 45,
    rewardCatXp: 22,
    unlockLabel: 'Cat-Paw Knit Cardigan + 45 Coins',
    unlockOwnerTop: 'pink_cardigan',
  },
  {
    level: 3,
    title: 'Willow Detective',
    practicesRequired: 2,
    scoreBoost: 12,
    rewardCoins: 50,
    rewardCatXp: 24,
    unlockLabel: 'Chic Black Flare Pants + 50 Coins',
    unlockOwnerBottom: 'black_flare',
  },
  {
    level: 4,
    title: 'Sunbeam Scholar',
    practicesRequired: 2,
    scoreBoost: 12,
    rewardCoins: 55,
    rewardCatXp: 26,
    unlockLabel: 'Plush Cat-Ear Headband + 55 Coins',
    unlockOwnerAccessory: 'cat_ears',
  },
  {
    level: 5,
    title: 'Moonpool Tracker',
    practicesRequired: 2,
    scoreBoost: 12,
    rewardCoins: 60,
    rewardCatXp: 28,
    unlockLabel: 'Rose Plaid Pleated Skirt + 60 Coins',
    unlockOwnerBottom: 'plaid_skirt',
  },
  {
    level: 6,
    title: 'Silverpelt Thinker',
    practicesRequired: 2,
    scoreBoost: 14,
    rewardCoins: 65,
    rewardCatXp: 30,
    unlockLabel: 'Striped Cloud Sweater + 65 Coins',
    unlockOwnerTop: 'sailor_stripe',
  },
  {
    level: 7,
    title: 'ThunderClan Sage',
    practicesRequired: 2,
    scoreBoost: 14,
    rewardCoins: 70,
    rewardCatXp: 34,
    unlockLabel: 'Sakura Tulle Skirt + 70 Coins',
    unlockOwnerBottom: 'sakura_skirt',
  },
  {
    level: 8,
    title: 'StarClan Seeker',
    practicesRequired: 2,
    scoreBoost: 14,
    rewardCoins: 75,
    rewardCatXp: 38,
    unlockLabel: 'StarClan Beret Hat + 75 Coins',
    unlockOwnerAccessory: 'star_beret',
  },
  {
    level: 9,
    title: 'Highrock Champion',
    practicesRequired: 2,
    scoreBoost: 15,
    rewardCoins: 85,
    rewardCatXp: 42,
    unlockLabel: 'Starlight Flare Overalls + 85 Coins',
    unlockOwnerBottom: 'denim_overalls',
  },
  {
    level: 10,
    title: 'StarClan Reading Legend',
    practicesRequired: 2,
    scoreBoost: 15,
    rewardCoins: 100,
    rewardCatXp: 45,
    unlockLabel: 'StarClan Denim Jacket + 100 Coins',
    unlockOwnerTop: 'starclan_jacket',
  },
];

export function getChallengeRank(level: number): ChallengeRankInfo {
  const clamped = Math.max(1, Math.min(CHALLENGE_RANKS.length, level));
  return CHALLENGE_RANKS[clamped - 1];
}

export interface ReadingPage {
  pageNumber: number;
  heading?: string;
  /** Each sentence is stored cleanly so kids can click or tap ONE exact sentence! */
  sentences: string[];
}

export type ReadingQuestion =
  | {
      id: string;
      kind: 'tap_sentence';
      skillTag: string;
      targetPage: number; // 1-indexed page number (e.g., 3 for "Reread page 3.")
      rereadLabel: string;
      prompt: string;
      correctSentenceIndex: number; // 0-indexed sentence on targetPage
      hint: string;
      explanation: string;
    }
  | {
      id: string;
      kind: 'choice';
      skillTag: string;
      targetPage?: number;
      rereadLabel?: string;
      prompt: string;
      options: [string, string, string, string];
      correctIndex: number;
      hint: string;
      explanation: string;
    };

export interface IReadyReadingPassage {
  id: string;
  genre: 'informational' | 'literature';
  band: IReadyScoreBand;
  approxScore: number;
  title: string;
  topicTag: string;
  pages: ReadingPage[];
  questions: ReadingQuestion[];
}

/**
 * 18 Authentic Multi-Page i-Ready Reading Passages (9 Informational Text + 9 Literature)
 * spanning Score Bands 1 (420-499), 2 (500-559), and 3 (560-650).
 * Every passage includes authentic "Reread page X. Click or tap ONE sentence..."
 * evidence highlighting PLUS Main Idea, Inference, Cause & Effect, and Theme questions.
 */
export const IREADY_READING_PASSAGES: IReadyReadingPassage[] = [
  // ==================== INFORMATIONAL TEXT — BAND 1 (420–499) ====================
  {
    id: 'info_b1_bridges',
    genre: 'informational',
    band: 1,
    approxScore: 465,
    title: 'Bridges Built for Everyone',
    topicTag: 'Engineering & Safety',
    pages: [
      {
        pageNumber: 1,
        heading: 'Crossing Rivers Long Ago',
        sentences: [
          'Long ago, people had to cross rivers using fallen logs or flat stepping stones.',
          'When heavy rain fell, the water rose fast and washed those simple paths away.',
          'Builders began making strong stone and wood bridges that stayed steady in storms.',
          'These sturdy bridges helped towns trade food and visit neighbors safely.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'Steel Cables and High Arches',
        sentences: [
          'Later, engineers learned how to build huge bridges with steel beams and strong cables.',
          'Steel is much lighter than heavy stone, yet it can hold thousands of pounds.',
          'Some bridges stretch high over deep bays so tall ships can sail right underneath.',
          'Workers paint steel bridges every few years to protect them from rust.',
        ],
      },
      {
        pageNumber: 3,
        heading: 'Sharing Modern Bridges',
        sentences: [
          'Today, cars, trucks, and trains cross bridges every day.',
          'Some builders have added paths for walkers and bikers.',
          'These paths are a safe way for people and cars to share bridges.',
          'Walkways are a great idea for any new bridge.',
        ],
      },
    ],
    questions: [
      {
        id: 'info_b1_bridges_q1',
        kind: 'tap_sentence',
        skillTag: 'Cite Text Evidence',
        targetPage: 3,
        rereadLabel: 'Reread page 3.',
        prompt:
          'Click or tap ONE sentence that supports the idea that bridge paths for walkers and bikers are a good idea.',
        correctSentenceIndex: 2,
        hint: 'Look for the sentence that explains WHY those paths help people and cars.',
        explanation:
          'Saying the paths are "a safe way for people and cars to share bridges" gives a clear reason why walkways are a great idea.',
      },
      {
        id: 'info_b1_bridges_q2',
        kind: 'choice',
        skillTag: 'Key Details',
        targetPage: 2,
        rereadLabel: 'Look back at page 2.',
        prompt: 'Why do workers paint steel bridges every few years?',
        options: [
          'To keep the steel safe from rust',
          'To make ships sail faster underneath',
          'To help fallen logs float across',
          'To make the bridge heavier than stone',
        ],
        correctIndex: 0,
        hint: 'Check the very last sentence on page 2!',
        explanation: 'Page 2 explains that workers paint steel bridges to protect them from rust.',
      },
      {
        id: 'info_b1_bridges_q3',
        kind: 'choice',
        skillTag: 'Main Idea',
        prompt: 'What is the main topic of this whole passage?',
        options: [
          'How bridges have changed over time to help people cross safely',
          'Why heavy rain makes rivers overflow in spring',
          'How tall ships are built to cross deep bays',
          'Why bikes are faster than trains on city streets',
        ],
        correctIndex: 0,
        hint: 'Think about what pages 1, 2, and 3 ALL talk about together.',
        explanation:
          'All three pages describe how bridges improved from fallen logs to steel bridges with safe walkways.',
      },
    ],
  },
  {
    id: 'info_b1_honeybees',
    genre: 'informational',
    band: 1,
    approxScore: 475,
    title: 'How Honeybees Talk by Dancing',
    topicTag: 'Animal Science',
    pages: [
      {
        pageNumber: 1,
        heading: 'Busy Scouts in the Meadow',
        sentences: [
          'Every morning, scout honeybees fly out from their hive to search for bright flowers.',
          'Flowers hold sweet nectar and yellow pollen that bees use for food.',
          'When a scout finds a big patch of clover, she drinks a tiny taste and zips home.',
          'Now she must tell hundreds of sister bees where to fly.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'The Waggle Dance',
        sentences: [
          'Inside the dark hive, bees cannot point with fingers or draw a map.',
          'Instead, the scout bee moves in a figure-eight pattern and shakes her tail fast.',
          'Scientists call this clever movement the waggle dance.',
          'A longer waggle tells the hive that the flowers are far away.',
        ],
      },
      {
        pageNumber: 3,
        heading: 'Teamwork Feeds the Hive',
        sentences: [
          'Other bees crowd close and feel the vibrations of the dance with their antennae.',
          'They also smell the sweet flower scent still clinging to the scout’s fuzzy legs.',
          'Soon, dozens of worker bees fly straight to the exact same clover patch.',
          'Working together helps the whole hive store enough honey for winter.',
        ],
      },
    ],
    questions: [
      {
        id: 'info_b1_bees_q1',
        kind: 'tap_sentence',
        skillTag: 'Cite Text Evidence',
        targetPage: 2,
        rereadLabel: 'Reread page 2.',
        prompt:
          'Click or tap ONE sentence that tells how bees know if the flowers are a long distance from the hive.',
        correctSentenceIndex: 3,
        hint: 'Look for the sentence on page 2 that talks about flowers being "far away."',
        explanation:
          'The sentence "A longer waggle tells the hive that the flowers are far away" directly explains how distance is shared.',
      },
      {
        id: 'info_b1_bees_q2',
        kind: 'tap_sentence',
        skillTag: 'Text Details',
        targetPage: 3,
        rereadLabel: 'Reread page 3.',
        prompt:
          'Click or tap ONE sentence that shows how bees use their sense of smell inside the hive.',
        correctSentenceIndex: 1,
        hint: 'Find the sentence about flower scent on the scout’s legs.',
        explanation:
          'Bees smell the sweet flower scent clinging to the scout’s fuzzy legs to know which flowers to find.',
      },
      {
        id: 'info_b1_bees_q3',
        kind: 'choice',
        skillTag: 'Author’s Purpose',
        prompt: 'Why did the author write this passage?',
        options: [
          'To explain how honeybees share directions to find food',
          'To warn readers not to walk near clover meadows',
          'To tell a funny fairy tale about a talking queen bee',
          'To show how to build a wooden beehive at home',
        ],
        correctIndex: 0,
        hint: 'Ask yourself: Is the author telling a made-up story, or teaching real facts?',
        explanation: 'The passage gives real science facts explaining how honeybees communicate through dancing.',
      },
    ],
  },
  {
    id: 'info_b1_seaotters',
    genre: 'informational',
    band: 1,
    approxScore: 485,
    title: 'Sea Otters and Floating Kelp',
    topicTag: 'Ocean Habitats',
    pages: [
      {
        pageNumber: 1,
        heading: 'Warm Fur in Cold Water',
        sentences: [
          'Sea otters spend almost their entire lives floating in chilly ocean water.',
          'Unlike whales, otters do not have a thick layer of blubber under their skin.',
          'Instead, they stay cozy thanks to the thickest fur coat of any animal on Earth.',
          'Otters groom their fur for hours each day to trap tiny bubbles of warm air.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'Clever Tool Users',
        sentences: [
          'When a sea otter is hungry, it dives to the rocky seafloor to grab clams and sea urchins.',
          'It also tucks a flat stone inside a loose pocket of skin under its arm.',
          'Back on the surface, the otter floats on its back and uses its belly like a table.',
          'It bangs the hard clam shell against the flat stone until the shell cracks open.',
        ],
      },
      {
        pageNumber: 3,
        heading: 'Sleeping in Kelp Blankets',
        sentences: [
          'At nap time, ocean waves could easily push a sleeping otter out to open sea.',
          'To stay in one safe spot, otters wrap long ribbons of giant kelp around their bodies.',
          'The kelp acts like a cozy anchor holding the otter in place.',
          'Sometimes a whole group of otters even holds paws so no one drifts apart.',
        ],
      },
    ],
    questions: [
      {
        id: 'info_b1_otters_q1',
        kind: 'tap_sentence',
        skillTag: 'Cite Text Evidence',
        targetPage: 1,
        rereadLabel: 'Reread page 1.',
        prompt:
          'Click or tap ONE sentence that explains HOW grooming keeps a sea otter warm.',
        correctSentenceIndex: 3,
        hint: 'Look for what happens when otters groom their fur every day.',
        explanation:
          'Grooming traps tiny bubbles of warm air inside their thick fur coat.',
      },
      {
        id: 'info_b1_otters_q2',
        kind: 'tap_sentence',
        skillTag: 'Cause & Effect',
        targetPage: 3,
        rereadLabel: 'Reread page 3.',
        prompt:
          'Click or tap ONE sentence that shows what otters do with kelp so they do not float away.',
        correctSentenceIndex: 1,
        hint: 'Find the sentence describing how otters wrap kelp around themselves.',
        explanation:
          'Wrapping long ribbons of giant kelp around their bodies keeps them safely anchored while they sleep.',
      },
      {
        id: 'info_b1_otters_q3',
        kind: 'choice',
        skillTag: 'Key Details',
        targetPage: 2,
        rereadLabel: 'Look back at page 2.',
        prompt: 'Why does a sea otter keep a flat stone under its arm?',
        options: [
          'To crack open hard clam shells while floating on its back',
          'To sink faster to the bottom of the ocean',
          'To build a stone den on the sandy beach',
          'To scare away hungry whales near the kelp',
        ],
        correctIndex: 0,
        hint: 'Reread the last two sentences on page 2.',
        explanation: 'The sea otter uses the flat stone as a tool to crack open hard shells.',
      },
    ],
  },

  // ==================== INFORMATIONAL TEXT — BAND 2 (500–559) ====================
  {
    id: 'info_b2_owls',
    genre: 'informational',
    band: 2,
    approxScore: 520,
    title: 'The Secret of an Owl’s Silent Wings',
    topicTag: 'Nature & Design',
    pages: [
      {
        pageNumber: 1,
        heading: 'Hunters of the Night Sky',
        sentences: [
          'Most birds make a loud flapping whoosh whenever they beat their wings in the air.',
          'An owl, however, can swoop through a quiet pine forest without making a single sound.',
          'Silent flight gives the owl two huge advantages after sunset.',
          'Prey cannot hear the owl coming, and the owl can still listen for tiny rustles in the grass.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'Special Fringe Feathers',
        sentences: [
          'Scientists studied owl wings under microscopes to discover how they stay so quiet.',
          'The front edge of an owl’s wing has tiny comb-like teeth that slice rushing air into gentle streams.',
          'Meanwhile, the back edge has a soft fringe that smooths out swirling wind.',
          'Even the top of the wing is covered in velvety down that absorbs leftover noise.',
        ],
      },
      {
        pageNumber: 3,
        heading: 'Inspiring Human Inventors',
        sentences: [
          'Engineers have borrowed the owl’s wing design to solve noisy problems for people.',
          'In Japan, train designers shaped parts of a high-speed bullet train like owl feathers.',
          'This clever change cut down loud wind roar when the train sped through tunnels.',
          'Studying nature often helps inventors create quieter, smarter machines.',
        ],
      },
    ],
    questions: [
      {
        id: 'info_b2_owls_q1',
        kind: 'tap_sentence',
        skillTag: 'Supporting Evidence',
        targetPage: 1,
        rereadLabel: 'Reread page 1.',
        prompt:
          'Click or tap ONE sentence that gives TWO reasons why silent flight helps an owl hunt.',
        correctSentenceIndex: 3,
        hint: 'Look for the sentence that mentions both the prey AND the owl listening.',
        explanation:
          'The last sentence on page 1 gives both reasons: prey cannot hear the owl, and the owl can hear tiny rustles.',
      },
      {
        id: 'info_b2_owls_q2',
        kind: 'tap_sentence',
        skillTag: 'Cite Text Evidence',
        targetPage: 3,
        rereadLabel: 'Reread page 3.',
        prompt:
          'Click or tap ONE sentence that proves the owl-inspired train design actually worked well.',
        correctSentenceIndex: 2,
        hint: 'Find the sentence showing the result of adding the owl-feather shape to the train.',
        explanation:
          '"This clever change cut down loud wind roar when the train sped through tunnels" proves the design worked.',
      },
      {
        id: 'info_b2_owls_q3',
        kind: 'choice',
        skillTag: 'Main Idea',
        prompt: 'What is the main idea of page 2?',
        options: [
          'Several special feather features work together to make owl wings silent',
          'Microscopes are too expensive for most bird scientists to use',
          'Owls lose their velvety feathers every winter when snow falls',
          'All forest birds have comb-like teeth on the front of their wings',
        ],
        correctIndex: 0,
        hint: 'Notice how every sentence on page 2 describes a different part of the wing.',
        explanation:
          'Page 2 explains how comb-like edges, soft back fringes, and velvety down all work together to silence flight.',
      },
    ],
  },
  {
    id: 'info_b2_volcanoes',
    genre: 'informational',
    band: 2,
    approxScore: 535,
    title: 'How Underwater Volcanoes Build Islands',
    topicTag: 'Earth Science',
    pages: [
      {
        pageNumber: 1,
        heading: 'Fire Beneath the Waves',
        sentences: [
          'Many people picture volcanoes as smoky mountains standing high on dry land.',
          'Yet more than half of Earth’s active volcanoes are actually hidden deep beneath the ocean.',
          'Through cracks in the ocean floor, super-hot melted rock called magma pushes upward.',
          'As soon as the glowing lava hits icy seawater, it cools and hardens into dark rock.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'Growing Layer by Layer',
        sentences: [
          'Over thousands of years, eruption after eruption piles fresh lava on top of old rock.',
          'Slowly, the underwater mountain grows taller until its peak finally breaks above the waves.',
          'That brand-new patch of black rock is the beginning of a volcanic island.',
          'The Hawaiian Islands formed in this exact slow, fiery way.',
        ],
      },
      {
        pageNumber: 3,
        heading: 'How Green Life Arrives',
        sentences: [
          'At first, a fresh lava island looks bare and empty without a single leaf.',
          'Rain and ocean wind gradually crumble the rough lava into rich, mineral-packed soil.',
          'Wind carries tiny fern spores across the water, and ocean currents wash coconuts onto the shore.',
          'Within decades, bright green forests and seabirds turn the dark rock into a thriving home.',
        ],
      },
    ],
    questions: [
      {
        id: 'info_b2_volc_q1',
        kind: 'tap_sentence',
        skillTag: 'Cause & Effect Evidence',
        targetPage: 1,
        rereadLabel: 'Reread page 1.',
        prompt:
          'Click or tap ONE sentence that explains what happens the moment lava touches cold ocean water.',
        correctSentenceIndex: 3,
        hint: 'Look at the final sentence on page 1 about icy seawater.',
        explanation:
          'When glowing lava hits icy seawater, it cools and hardens into dark rock.',
      },
      {
        id: 'info_b2_volc_q2',
        kind: 'tap_sentence',
        skillTag: 'Cite Text Evidence',
        targetPage: 3,
        rereadLabel: 'Reread page 3.',
        prompt:
          'Click or tap ONE sentence that shows how seeds and plants first reach a new island.',
        correctSentenceIndex: 2,
        hint: 'Look for the sentence about wind carrying spores and waves washing coconuts ashore.',
        explanation:
          'Wind carries tiny fern spores and ocean currents bring coconuts so plants can start growing.',
      },
      {
        id: 'info_b2_volc_q3',
        kind: 'choice',
        skillTag: 'Sequence of Events',
        prompt: 'What must happen BEFORE green plants can grow well on a brand-new lava island?',
        options: [
          'Rain and wind must break the rough lava down into rich soil',
          'Seabirds must carry heavy boulders from nearby beaches',
          'The volcano must sink back underneath the waves',
          'People must plant rows of palm trees along the shore',
        ],
        correctIndex: 0,
        hint: 'Check page 3, sentence 2!',
        explanation:
          'Rain and wind crumble the bare rock into mineral-packed soil so incoming seeds and spores can grow.',
      },
    ],
  },
  {
    id: 'info_b2_monarchs',
    genre: 'informational',
    band: 2,
    approxScore: 545,
    title: 'The Great Monarch Butterfly Journey',
    topicTag: 'Life Science',
    pages: [
      {
        pageNumber: 1,
        heading: 'A Three-Thousand-Mile Flight',
        sentences: [
          'Every autumn, millions of bright orange monarch butterflies begin one of nature’s longest trips.',
          'As northern winds turn chilly, monarchs leave Canada and the United States to fly south.',
          'Even though a monarch weighs less than a paper clip, it can travel nearly 3,000 miles.',
          'Most of these travelers end their journey in warm mountain forests in central Mexico.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'Built-In Sun Compass',
        sentences: [
          'How do young butterflies find a forest they have never visited before?',
          'Scientists discovered that monarchs use the sun’s position in the sky like a compass.',
          'Tiny internal clocks inside their antennae help them adjust as the sun moves across the day.',
          'On cloudy mornings, monarchs can even sense Earth’s magnetic pull to stay headed south.',
        ],
      },
      {
        pageNumber: 3,
        heading: 'How Kids Can Help',
        sentences: [
          'Monarch populations have shrunk because wildflower meadows are being replaced by roads and buildings.',
          'Monarch caterpillars can eat only one kind of plant: native milkweed.',
          'Planting milkweed and nectar flowers in school gardens creates safe snack stops along the route.',
          'Even one small flower box can give a tired butterfly the energy to keep flying.',
        ],
      },
    ],
    questions: [
      {
        id: 'info_b2_monarch_q1',
        kind: 'tap_sentence',
        skillTag: 'Cite Text Evidence',
        targetPage: 2,
        rereadLabel: 'Reread page 2.',
        prompt:
          'Click or tap ONE sentence that explains how monarchs stay on course when clouds hide the sun.',
        correctSentenceIndex: 3,
        hint: 'Check what monarchs use on cloudy mornings.',
        explanation:
          'On cloudy mornings, monarchs sense Earth’s magnetic pull to keep heading south.',
      },
      {
        id: 'info_b2_monarch_q2',
        kind: 'tap_sentence',
        skillTag: 'Supporting Evidence',
        targetPage: 3,
        rereadLabel: 'Reread page 3.',
        prompt:
          'Click or tap ONE sentence that supports the idea that planting milkweed is essential for monarch caterpillars.',
        correctSentenceIndex: 1,
        hint: 'Find the sentence that tells what caterpillars are able to eat.',
        explanation:
          'Because caterpillars can eat only native milkweed, planting it directly helps them survive.',
      },
      {
        id: 'info_b2_monarch_q3',
        kind: 'choice',
        skillTag: 'Context & Comparison',
        targetPage: 1,
        rereadLabel: 'Look back at page 1.',
        prompt: 'Why does the author compare a monarch butterfly’s weight to a paper clip?',
        options: [
          'To show how amazing it is that such a tiny creature flies 3,000 miles',
          'To explain that butterflies like to rest on school desks',
          'To prove that monarchs are heavier than songbirds',
          'To show why cold wind cannot push butterflies off track',
        ],
        correctIndex: 0,
        hint: 'Think about why the author used the words "Even though..."',
        explanation:
          'Comparing a monarch to a light paper clip highlights how remarkable its 3,000-mile journey is.',
      },
    ],
  },

  // ==================== INFORMATIONAL TEXT — BAND 3 (560–650) ====================
  {
    id: 'info_b3_redwoods',
    genre: 'informational',
    band: 3,
    approxScore: 575,
    title: 'Skyscrapers That Drink the Fog',
    topicTag: 'Botany & Ecosystems',
    pages: [
      {
        pageNumber: 1,
        heading: 'Giants of the Coast',
        sentences: [
          'Along the misty coast of northern California stand the tallest living trees on Earth: coast redwoods.',
          'Some of these ancient giants soar more than 350 feet high, taller than a thirty-story building.',
          'Surviving for over two thousand years requires clever defenses against both wildfire and thirst.',
          'Their spongy bark can grow a foot thick and contains natural chemicals that resist flames and hungry insects.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'Catching Water From Clouds',
        sentences: [
          'Summers along the redwood coast are surprisingly dry, with almost no rainfall for months.',
          'Pumping water all the way from underground roots to the topmost needles takes tremendous energy.',
          'Instead of relying only on rain, redwood needles comb cool ocean fog directly out of the air.',
          'Millions of tiny droplets drip down to the forest floor, supplying up to forty percent of the tree’s summer water.',
        ],
      },
      {
        pageNumber: 3,
        heading: 'Hidden Worlds in the Canopy',
        sentences: [
          'High in the redwood branches, fallen needles decay into thick mats of soil right on the limbs.',
          'Ferns, huckleberry bushes, and even miniature trees sprout hundreds of feet above the ground.',
          'Wandering salamanders spend their whole lives in these treetop gardens without ever touching the forest floor.',
          'Protecting old-growth redwood forests preserves not just giant trunks, but entire sky-high ecosystems.',
        ],
      },
    ],
    questions: [
      {
        id: 'info_b3_redwood_q1',
        kind: 'tap_sentence',
        skillTag: 'Strongest Evidence',
        targetPage: 2,
        rereadLabel: 'Reread page 2.',
        prompt:
          'Click or tap ONE sentence that gives a specific statistic proving how important ocean fog is to redwoods.',
        correctSentenceIndex: 3,
        hint: 'Look for the sentence on page 2 that includes a specific percentage.',
        explanation:
          'The sentence stating fog supplies "up to forty percent of the tree’s summer water" provides quantitative proof.',
      },
      {
        id: 'info_b3_redwood_q2',
        kind: 'tap_sentence',
        skillTag: 'Cite Text Evidence',
        targetPage: 3,
        rereadLabel: 'Reread page 3.',
        prompt:
          'Click or tap ONE sentence that best supports the claim that animals can live entirely up in redwood treetops.',
        correctSentenceIndex: 2,
        hint: 'Look for the sentence naming a specific animal living in the treetop gardens.',
        explanation:
          'Wandering salamanders spending their whole lives in treetop gardens proves animals thrive entirely in the canopy.',
      },
      {
        id: 'info_b3_redwood_q3',
        kind: 'choice',
        skillTag: 'Synthesize Main Idea',
        prompt: 'Which statement best summarizes the entire passage?',
        options: [
          'Coast redwoods have remarkable adaptations for fire and fog, and their tall canopies support unique ecosystems.',
          'California summers are too dry for any trees other than ferns to grow near the ocean.',
          'Wandering salamanders help redwood trees pull fog droplets down to their roots.',
          'Redwood bark is harvested by builders to construct thirty-story skyscrapers.',
        ],
        correctIndex: 0,
        hint: 'A strong summary covers pages 1, 2, AND 3 together.',
        explanation:
          'This summary connects page 1 (fireproof bark), page 2 (fog drinking), and page 3 (sky-high canopy ecosystems).',
      },
    ],
  },
  {
    id: 'info_b3_biolum',
    genre: 'informational',
    band: 3,
    approxScore: 590,
    title: 'Living Lanterns of the Deep Sea',
    topicTag: 'Marine Biology',
    pages: [
      {
        pageNumber: 1,
        heading: 'Below the Sunlight Zone',
        sentences: [
          'Dive more than six hundred feet beneath the ocean surface, and sunlight fades into permanent twilight.',
          'In this icy, pitch-black world, green plants cannot grow and ordinary eyesight is nearly useless.',
          'Yet more than three-quarters of deep-sea creatures have evolved an astonishing superpower called bioluminescence.',
          'Through a chemical reaction inside their bodies, these animals produce cold, glowing light of their own.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'Tricks of Light and Shadow',
        sentences: [
          'Deep-sea animals use their living glow for far more than just lighting the dark.',
          'The anglerfish dangles a luminous lure right above its jaws to tempt curious prey closer.',
          'Meanwhile, the hatchetfish shines dim blue light along its belly to match the faint glow from the surface above.',
          'This clever camouflage erases the fish’s dark shadow so predators swimming underneath cannot spot it.',
        ],
      },
      {
        pageNumber: 3,
        heading: 'A Burglar Alarm in the Dark',
        sentences: [
          'Some tiny jellyfish use light as a dramatic emergency alarm when attacked.',
          'When a hungry predator grabs a glowing atolla jellyfish, it flashes bright rings of blue sparks.',
          'The flashing light attracts even bigger hunters from far away, which may chase the attacker off.',
          'Far from being a lifeless desert, the deep ocean pulses with silent messages written in light.',
        ],
      },
    ],
    questions: [
      {
        id: 'info_b3_bio_q1',
        kind: 'tap_sentence',
        skillTag: 'Cite Text Evidence',
        targetPage: 2,
        rereadLabel: 'Reread page 2.',
        prompt:
          'Click or tap ONE sentence that explains HOW the hatchetfish’s glowing belly keeps it safe from predators.',
        correctSentenceIndex: 3,
        hint: 'Look for the sentence explaining what happens to the fish’s shadow.',
        explanation:
          'Erasing its dark shadow prevents predators swimming underneath from seeing the hatchetfish.',
      },
      {
        id: 'info_b3_bio_q2',
        kind: 'choice',
        skillTag: 'Compare & Contrast',
        targetPage: 2,
        rereadLabel: 'Compare page 2 and page 3.',
        prompt: 'How is the anglerfish’s use of light DIFFERENT from the atolla jellyfish’s use of light?',
        options: [
          'The anglerfish uses light to catch food, while the jellyfish uses light to escape an attacker.',
          'The anglerfish makes warm light, while the jellyfish makes cold light.',
          'The anglerfish glows only near the surface, while the jellyfish lives on coral reefs.',
          'The anglerfish hides its shadow, while the jellyfish attracts small plants.',
        ],
        correctIndex: 0,
        hint: 'Page 2 explains the anglerfish’s lure; page 3 explains the jellyfish’s burglar alarm.',
        explanation:
          'The anglerfish uses its glowing lure to hunt prey, whereas the jellyfish flashes sparks to scare off or distract predators.',
      },
      {
        id: 'info_b3_bio_q3',
        kind: 'tap_sentence',
        skillTag: 'Author’s Craft',
        targetPage: 3,
        rereadLabel: 'Reread page 3.',
        prompt:
          'Click or tap ONE sentence where the author contrasts a common mistake people make about the deep ocean with the truth.',
        correctSentenceIndex: 3,
        hint: 'Check the concluding sentence of page 3.',
        explanation:
          '"Far from being a lifeless desert, the deep ocean pulses with silent messages written in light" directly contrasts the misconception with reality.',
      },
    ],
  },
  {
    id: 'info_b3_mars',
    genre: 'informational',
    band: 3,
    approxScore: 605,
    title: 'Robot Geologists on Mars',
    topicTag: 'Space Exploration',
    pages: [
      {
        pageNumber: 1,
        heading: 'Exploring From Millions of Miles Away',
        sentences: [
          'Sending human astronauts to Mars is still years away because the round trip is long and hazardous.',
          'Instead, space agencies send car-sized robotic laboratories called rovers to explore the dusty red plains.',
          'Because radio signals take up to twenty minutes to travel between Earth and Mars, engineers cannot steer a rover with a joystick in real time.',
          'Rovers must rely on smart onboard software to dodge sharp boulders and steep craters on their own.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'Clues Locked in Ancient Stone',
        sentences: [
          'NASA’s Perseverance rover landed inside Jezero Crater, a dried-up basin that scientists believe once held a deep lake.',
          'Using a robotic arm equipped with a drill and laser, the rover studies rock layers for signs of ancient water.',
          'Rounded pebbles and clay minerals found in the crater confirm that swift rivers once flowed across this barren desert.',
          'Each sealed rock sample is stored in a shiny metal tube for a future spacecraft to carry home to Earth.',
        ],
      },
      {
        pageNumber: 3,
        heading: 'A Tiny Helicopter Makes History',
        sentences: [
          'Tucked beneath Perseverance’s belly rode Ingenuity, a four-pound helicopter built to test powered flight on another planet.',
          'Mars’s atmosphere is less than one percent as thick as Earth’s air, making lift extremely difficult.',
          'To stay airborne, Ingenuity’s carbon-fiber blades had to spin nearly five times faster than a helicopter on Earth.',
          'Originally planned for only five test flights, the plucky scout completed seventy-two flights and mapped safe paths ahead for the rover.',
        ],
      },
    ],
    questions: [
      {
        id: 'info_b3_mars_q1',
        kind: 'tap_sentence',
        skillTag: 'Cause & Effect Evidence',
        targetPage: 1,
        rereadLabel: 'Reread page 1.',
        prompt:
          'Click or tap ONE sentence that explains WHY engineers on Earth cannot drive a Mars rover live with a joystick.',
        correctSentenceIndex: 2,
        hint: 'Look for the sentence mentioning how long radio signals take.',
        explanation:
          'Because radio signals take up to twenty minutes each way, live remote steering is impossible.',
      },
      {
        id: 'info_b3_mars_q2',
        kind: 'tap_sentence',
        skillTag: 'Cite Text Evidence',
        targetPage: 2,
        rereadLabel: 'Reread page 2.',
        prompt:
          'Click or tap ONE sentence that gives physical evidence proving water once flowed in Jezero Crater.',
        correctSentenceIndex: 2,
        hint: 'Look for the clues found in the rocks and soil.',
        explanation:
          'Rounded pebbles and clay minerals confirm that swift rivers once flowed there.',
      },
      {
        id: 'info_b3_mars_q3',
        kind: 'choice',
        skillTag: 'Inference',
        targetPage: 3,
        rereadLabel: 'Look back at page 3.',
        prompt: 'What can the reader infer about Ingenuity from its 72 flights?',
        options: [
          'It succeeded far beyond what NASA engineers originally expected.',
          'It ran out of battery power during its very first test.',
          'It was heavier and slower than helicopters built for Earth.',
          'It carried all of Perseverance’s sealed rock tubes back to Earth.',
        ],
        correctIndex: 0,
        hint: 'Compare how many flights were planned (5) with how many it actually finished (72).',
        explanation:
          'Completing 72 flights when only 5 were planned shows it vastly outperformed expectations.',
      },
    ],
  },

  // ==================== LITERATURE READING — BAND 1 (420–499) ====================
  {
    id: 'lit_b1_bridge',
    genre: 'literature',
    band: 1,
    approxScore: 465,
    title: 'Bramblekit’s Stepping Stones',
    topicTag: 'Warrior Cat Story',
    pages: [
      {
        pageNumber: 1,
        heading: 'The Wide Brook',
        sentences: [
          'Little Bramblekit wanted to pick sweet marigolds on the sunny side of Thunder Brook.',
          'He stared at the sparkling stream and tucked his fluffy paws under his chin.',
          'The water rushed past with a loud splash, and Bramblekit’s whiskers trembled.',
          '“It is too wide for a small kit to leap,” he whispered sadly.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'A Clever Plan',
        sentences: [
          'His sister, Daisykit, trotted over carrying a flat mossy rock between her paws.',
          '“We do not have to jump the whole brook in one leap!” she purred cheerfully.',
          'Together, the two kittens rolled three flat stones into the shallow edge of the stream.',
          'Each stone made a steady dry spot just one tiny hop from the next.',
        ],
      },
      {
        pageNumber: 3,
        heading: 'Across Together',
        sentences: [
          'Bramblekit took a deep breath and hopped lightly onto the first stone.',
          'Hop, hop, hop—his paws stayed completely dry as he landed in the marigold meadow!',
          'He beamed proudly and waved his tail for Daisykit to follow.',
          '“Big problems feel small when you break them into little steps,” Bramblekit cheered.',
        ],
      },
    ],
    questions: [
      {
        id: 'lit_b1_bridge_q1',
        kind: 'tap_sentence',
        skillTag: 'Character Feelings',
        targetPage: 1,
        rereadLabel: 'Reread page 1.',
        prompt:
          'Click or tap ONE sentence that shows Bramblekit felt nervous about crossing the brook.',
        correctSentenceIndex: 2,
        hint: 'Look for a physical clue on page 1 showing he felt scared or nervous.',
        explanation:
          '"Bramblekit’s whiskers trembled" is a clear story clue showing he felt nervous.',
      },
      {
        id: 'lit_b1_bridge_q2',
        kind: 'tap_sentence',
        skillTag: 'Central Message',
        targetPage: 3,
        rereadLabel: 'Reread page 3.',
        prompt:
          'Click or tap ONE sentence that tells the important lesson Bramblekit learned.',
        correctSentenceIndex: 3,
        hint: 'Look at what Bramblekit cheered at the end of page 3.',
        explanation:
          'Bramblekit states the lesson directly: "Big problems feel small when you break them into little steps."',
      },
      {
        id: 'lit_b1_bridge_q3',
        kind: 'choice',
        skillTag: 'Character Traits',
        prompt: 'Which word best describes Daisykit in this story?',
        options: ['Resourceful', 'Impatient', 'Grumpy', 'Forgetful'],
        correctIndex: 0,
        hint: 'Think about how Daisykit solved the problem with flat stones.',
        explanation:
          'Daisykit is resourceful because she cheerfully came up with a smart, practical way to cross safely.',
      },
    ],
  },
  {
    id: 'lit_b1_bakery',
    genre: 'literature',
    band: 1,
    approxScore: 478,
    title: 'Pip’s Rainy-Day Bakery',
    topicTag: 'Animal Fable',
    pages: [
      {
        pageNumber: 1,
        heading: 'Puddles on the Trail',
        sentences: [
          'Pip the hedgehog woke up excited to sell warm berry muffins at the forest fair.',
          'When she peeked out her round window, gray rain drummed against the oak leaves.',
          'Pip’s shoulders drooped as she watched puddles soak the grassy meadow.',
          '“Nobody will walk out to my booth in this downpour,” she sighed.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'Warm Smells Travel Far',
        sentences: [
          'Pip decided to bake one tray anyway so her cozy burrow would smell sweet.',
          'Soon, warm blueberry and cinnamon scents drifted out through her little chimney.',
          'Tap, tap, tap! Three wet squirrels knocked softly on Pip’s wooden door.',
          '“We followed that delicious smell all the way from the pine tree!” they giggled.',
        ],
      },
      {
        pageNumber: 3,
        heading: 'The Coziest Fair',
        sentences: [
          'Pip handed each visitor a dry towel and a steaming berry muffin.',
          'Before long, rabbits, field mice, and even a shy owl crowded into her warm kitchen.',
          'They told funny stories while raindrops tapped music on the roof.',
          'Pip smiled and realized her rainy-day indoor bakery was even better than the fair.',
        ],
      },
    ],
    questions: [
      {
        id: 'lit_b1_bakery_q1',
        kind: 'tap_sentence',
        skillTag: 'Character Feelings',
        targetPage: 1,
        rereadLabel: 'Reread page 1.',
        prompt:
          'Click or tap ONE sentence that shows how Pip’s body showed she felt disappointed.',
        correctSentenceIndex: 2,
        hint: 'Look for what happened to Pip’s shoulders when she saw the puddles.',
        explanation:
          '"Pip’s shoulders drooped" shows her disappointment without even using the word sad.',
      },
      {
        id: 'lit_b1_bakery_q2',
        kind: 'tap_sentence',
        skillTag: 'Story Events',
        targetPage: 2,
        rereadLabel: 'Reread page 2.',
        prompt:
          'Click or tap ONE sentence that explains HOW the squirrels found Pip’s burrow.',
        correctSentenceIndex: 3,
        hint: 'Check what the squirrels said after they knocked on the door.',
        explanation:
          'The squirrels followed the delicious blueberry and cinnamon smell from the pine tree.',
      },
      {
        id: 'lit_b1_bakery_q3',
        kind: 'choice',
        skillTag: 'Plot Change',
        prompt: 'How do Pip’s feelings change from the beginning to the end of the story?',
        options: [
          'She feels disappointed about the rain at first, then delighted by her cozy indoor party.',
          'She feels angry at the squirrels at first, then asks them to leave.',
          'She feels sleepy all morning, then decides to cancel baking.',
          'She feels scared of the owl at first, then runs out into the meadow.',
        ],
        correctIndex: 0,
        hint: 'Compare page 1 with the last sentence of page 3.',
        explanation:
          'Pip starts out discouraged by the rain, but ends up smiling because her cozy indoor bakery brought friends together.',
      },
    ],
  },
  {
    id: 'lit_b1_lantern',
    genre: 'literature',
    band: 1,
    approxScore: 490,
    title: 'The Lantern in the Willow Tree',
    topicTag: 'Friendship Story',
    pages: [
      {
        pageNumber: 1,
        heading: 'A New Neighbor',
        sentences: [
          'Mei moved into the yellow house beside the park on a breezy Saturday afternoon.',
          'Boxes stood stacked in every room, and she did not know a single kid on the street.',
          'From her porch, Mei spotted a boy next door trying to untangle a paper kite from a willow branch.',
          'He tugged gently on the string, but the kite only twisted tighter in the leaves.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'Lending a Hand',
        sentences: [
          'Mei ran inside, grabbed her tall butterfly net, and hurried across the grass.',
          '“May I help?” she asked softly, reaching the net high into the drooping branches.',
          'With one careful scoop, the net lifted the paper tail free without tearing a single corner.',
          '“Whoa, thank you! I’m Leo,” the boy said with a wide grin.',
        ],
      },
      {
        pageNumber: 3,
        heading: 'Two Kites in the Sky',
        sentences: [
          'Leo noticed the moving truck parked in Mei’s driveway and guessed she was brand new.',
          'He dashed to his porch and returned holding a second bright lantern-shaped kite.',
          '“Want to fly this one with me in the park?” Leo asked.',
          'As their two kites soared side by side, Mei felt right at home in her new neighborhood.',
        ],
      },
    ],
    questions: [
      {
        id: 'lit_b1_lantern_q1',
        kind: 'tap_sentence',
        skillTag: 'Cite Text Evidence',
        targetPage: 2,
        rereadLabel: 'Reread page 2.',
        prompt:
          'Click or tap ONE sentence that shows Mei was careful while rescuing the kite.',
        correctSentenceIndex: 2,
        hint: 'Look for the sentence showing the kite was freed without any damage.',
        explanation:
          'Lifting the paper tail free "without tearing a single corner" shows Mei handled it carefully.',
      },
      {
        id: 'lit_b1_lantern_q2',
        kind: 'choice',
        skillTag: 'Character Motivation',
        targetPage: 3,
        rereadLabel: 'Look back at page 3.',
        prompt: 'Why did Leo bring out a second kite for Mei?',
        options: [
          'He saw the moving truck and wanted to welcome his new neighbor.',
          'His first kite had ripped in the willow branches.',
          'He wanted to trade his kite for Mei’s butterfly net.',
          'It was too windy to fly just one kite alone.',
        ],
        correctIndex: 0,
        hint: 'Reread the first two sentences of page 3.',
        explanation:
          'Leo noticed the moving truck, realized Mei was new, and shared a kite to make her feel welcome.',
      },
      {
        id: 'lit_b1_lantern_q3',
        kind: 'tap_sentence',
        skillTag: 'Story Ending',
        targetPage: 3,
        rereadLabel: 'Reread page 3.',
        prompt:
          'Click or tap ONE sentence that shows Mei no longer felt lonely in her new town.',
        correctSentenceIndex: 3,
        hint: 'Check the very last sentence of the story.',
        explanation:
          '"Mei felt right at home in her new neighborhood" shows she now felt happy and welcomed.',
      },
    ],
  },

  // ==================== LITERATURE READING — BAND 2 (500–559) ====================
  {
    id: 'lit_b2_sketchbook',
    genre: 'literature',
    band: 2,
    approxScore: 520,
    title: 'Maya’s Missing Sketchbook',
    topicTag: 'Realistic Fiction',
    pages: [
      {
        pageNumber: 1,
        heading: 'The Empty Backpack',
        sentences: [
          'Maya unzipped her purple backpack at the library table and froze in panic.',
          'Her spiral sketchbook—filled with three months of cat drawings for the art show—was gone!',
          'She dumped out her colored pencils, her ruler, and two erasers, hoping it was hiding underneath.',
          'Her stomach twisted into a tight knot as she realized she must have dropped it on the walk over.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'Retracing Every Step',
        sentences: [
          'Instead of crying, Maya took a slow breath and thought like a detective.',
          'She walked back past the corner bakery, peering under wooden benches and flower pots.',
          'At the crosswalk, Mr. Alvarez from the fruit stand waved eagerly when he saw her searching the ground.',
          '“Are you looking for a book with a calico cat painted on the cover?” he called out.',
        ],
      },
      {
        pageNumber: 3,
        heading: 'A Thoughtful Thank-You',
        sentences: [
          'Mr. Alvarez pulled Maya’s sketchbook safely from a dry shelf behind his apple crates.',
          '“A sudden gust blew it near the curb, so I tucked it out of the wind for you,” he explained.',
          'Maya hugged the sketchbook tight, then tore out a fresh sheet and drew a portrait of Mr. Alvarez’s smiling orange tabby.',
          'She signed her name at the bottom and taped it proudly to the front of his fruit stand.',
        ],
      },
    ],
    questions: [
      {
        id: 'lit_b2_sketch_q1',
        kind: 'tap_sentence',
        skillTag: 'Character Traits',
        targetPage: 2,
        rereadLabel: 'Reread page 2.',
        prompt:
          'Click or tap ONE sentence that shows Maya stayed calm and used a smart strategy to solve her problem.',
        correctSentenceIndex: 0,
        hint: 'Look at the very first sentence on page 2.',
        explanation:
          'Taking a slow breath and thinking like a detective shows Maya stayed calm and problem-solved.',
      },
      {
        id: 'lit_b2_sketch_q2',
        kind: 'tap_sentence',
        skillTag: 'Cite Text Evidence',
        targetPage: 3,
        rereadLabel: 'Reread page 3.',
        prompt:
          'Click or tap ONE sentence that shows HOW Maya expressed her gratitude to Mr. Alvarez.',
        correctSentenceIndex: 2,
        hint: 'Look for what Maya created with a fresh sheet of paper.',
        explanation:
          'Drawing a portrait of Mr. Alvarez’s smiling orange tabby was Maya’s heartfelt way of saying thank you.',
      },
      {
        id: 'lit_b2_sketch_q3',
        kind: 'choice',
        skillTag: 'Inference',
        targetPage: 1,
        rereadLabel: 'Look back at page 1.',
        prompt: 'Why did Maya’s stomach twist into a tight knot when her sketchbook was missing?',
        options: [
          'It held months of special art-show drawings she could not easily replace.',
          'She had borrowed the sketchbook from Mr. Alvarez’s fruit stand.',
          'She was hungry because she skipped lunch at the bakery.',
          'She needed the sketchbook to finish a math test at the library.',
        ],
        correctIndex: 0,
        hint: 'Check sentence 2 on page 1 to see what was inside the sketchbook.',
        explanation:
          'Three months of drawings for the art show made the sketchbook deeply precious to Maya.',
      },
    ],
  },
  {
    id: 'lit_b2_pine',
    genre: 'literature',
    band: 2,
    approxScore: 535,
    title: 'The Secret of Whispering Pine',
    topicTag: 'Warrior Cat Adventure',
    pages: [
      {
        pageNumber: 1,
        heading: 'A Strange Sound at Dusk',
        sentences: [
          'Young apprentice Mossfoot padded along the forest border as twilight painted the sky violet.',
          'Every time the evening breeze blew, a low humming whistle echoed from the hollow pine tree.',
          'Older kits had whispered spooky rumors that a grumpy badger lived inside the roots.',
          'Mossfoot’s ears flattened, yet she reminded herself that a true medicine cat checks the facts first.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'Looking Closer',
        sentences: [
          'Crouching low in the ferns, Mossfoot crept close enough to peek into the hollow trunk.',
          'There was no badger at all—only two smooth river reeds wedged tightly across a knot-hole!',
          'Whenever wind rushed through the narrow gap between the reeds, the hollow trunk hummed like a wooden flute.',
          'Beside the roots, a family of tiny harvest mice slept peacefully, unbothered by the gentle music.',
        ],
      },
      {
        pageNumber: 3,
        heading: 'Truth Over Rumors',
        sentences: [
          'Back in camp, the younger kits gasped when Mossfoot walked in with a cheerful smile.',
          'She led them safely to the edge of the clearing and showed them nature’s wind-flute.',
          'Soon, the frightened whispers turned into delighted giggles as the kits listened to the song.',
          '“Rumors grow scary in the dark,” Mossfoot purred, “but curiosity turns fear into wonder.”',
        ],
      },
    ],
    questions: [
      {
        id: 'lit_b2_pine_q1',
        kind: 'tap_sentence',
        skillTag: 'Cite Text Evidence',
        targetPage: 2,
        rereadLabel: 'Reread page 2.',
        prompt:
          'Click or tap ONE sentence that explains the REAL cause of the humming sound.',
        correctSentenceIndex: 2,
        hint: 'Look for the sentence comparing the hollow trunk to a musical instrument.',
        explanation:
          'Wind rushing between the wedged river reeds made the hollow trunk hum like a wooden flute.',
      },
      {
        id: 'lit_b2_pine_q2',
        kind: 'choice',
        skillTag: 'Theme / Lesson',
        prompt: 'What is the central theme of this story?',
        options: [
          'Checking the facts carefully can replace silly fears with curiosity and joy.',
          'Apprentices should never walk near tall pine trees after sunset.',
          'Harvest mice are louder than badgers when the wind blows.',
          'Camp elders enjoy telling spooky rumors to younger kits.',
        ],
        correctIndex: 0,
        hint: 'Reread Mossfoot’s closing line on page 3!',
        explanation:
          'Mossfoot checked the truth instead of believing rumors, turning everyone’s fear into wonder.',
      },
      {
        id: 'lit_b2_pine_q3',
        kind: 'tap_sentence',
        skillTag: 'Character Motivation',
        targetPage: 1,
        rereadLabel: 'Reread page 1.',
        prompt:
          'Click or tap ONE sentence that shows WHY Mossfoot decided to investigate even though she felt uneasy.',
        correctSentenceIndex: 3,
        hint: 'Find what Mossfoot reminded herself on page 1.',
        explanation:
          'She reminded herself that "a true medicine cat checks the facts first."',
      },
    ],
  },
  {
    id: 'lit_b2_compass',
    genre: 'literature',
    band: 2,
    approxScore: 548,
    title: 'Toby and the Starlight Compass',
    topicTag: 'Mystery & Adventure',
    pages: [
      {
        pageNumber: 1,
        heading: 'Grandpa’s Brass Gift',
        sentences: [
          'Before their family camping hike, Grandpa placed a shiny brass compass into Toby’s palm.',
          '“Always trust the painted red needle,” Grandpa said, “because it points north no matter how you turn.”',
          'Toby slipped the compass into his vest pocket, feeling like a real trail explorer.',
          'He promised his little sister Nora that he would lead them safely to Lookout Rock.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'The Fork in the Trail',
        sentences: [
          'Halfway up the birch ridge, thick mist rolled in and hid the tall peaks ahead.',
          'Two narrow paths split around a fallen cedar tree, and the wooden trail sign had faded away.',
          'Nora pointed right because the path looked wider, but Toby remembered Grandpa’s map showed Lookout Rock lay due north.',
          'He held the brass compass flat and still until the red needle settled firmly toward the left trail.',
        ],
      },
      {
        pageNumber: 3,
        heading: 'Above the Clouds',
        sentences: [
          'Ten minutes later, the mist parted and revealed Lookout Rock glowing in warm gold sunshine.',
          'Below them stretched a silver ribbon of river and their tiny red tent near the meadow.',
          'Nora cheered and admitted she was glad Toby had checked the compass instead of guessing.',
          'Grandpa beamed proudly—Toby had learned that careful tools beat lucky guesses every time.',
        ],
      },
    ],
    questions: [
      {
        id: 'lit_b2_compass_q1',
        kind: 'tap_sentence',
        skillTag: 'Story Conflict',
        targetPage: 2,
        rereadLabel: 'Reread page 2.',
        prompt:
          'Click or tap ONE sentence that explains why Nora and Toby disagreed about which path to take.',
        correctSentenceIndex: 2,
        hint: 'Look for the sentence showing what Nora wanted versus what Toby remembered.',
        explanation:
          'Nora chose the right path because it looked wider, while Toby recalled Lookout Rock was north.',
      },
      {
        id: 'lit_b2_compass_q2',
        kind: 'choice',
        skillTag: 'Point of View & Lesson',
        prompt: 'What lesson does Toby prove by the end of the hike?',
        options: [
          'Using careful information and tools is wiser than guessing by appearances.',
          'Wider forest trails always lead straight to mountain peaks.',
          'Camping trips should be canceled whenever morning mist appears.',
          'Brass compasses only work when the sun is shining brightly.',
        ],
        correctIndex: 0,
        hint: 'Check the last two sentences on page 3.',
        explanation:
          'Checking the compass and map led them safely to Lookout Rock instead of relying on a guess.',
      },
      {
        id: 'lit_b2_compass_q3',
        kind: 'tap_sentence',
        skillTag: 'Cite Text Evidence',
        targetPage: 2,
        rereadLabel: 'Reread page 2.',
        prompt:
          'Click or tap ONE sentence that tells HOW Toby used the compass properly.',
        correctSentenceIndex: 3,
        hint: 'Check the final sentence on page 2.',
        explanation:
          'Holding the compass flat and still let the red needle settle accurately toward north.',
      },
    ],
  },

  // ==================== LITERATURE READING — BAND 3 (560–650) ====================
  {
    id: 'lit_b3_silverfish',
    genre: 'literature',
    band: 3,
    approxScore: 575,
    title: 'The Silverfish Promise',
    topicTag: 'Warrior Cat Fiction',
    pages: [
      {
        pageNumber: 1,
        heading: 'Rivals at the Stepping Ford',
        sentences: [
          'All autumn, RiverClan apprentice Reedpaw and ThunderClan apprentice Fernpaw had raced to claim the sunniest fishing rock.',
          'Whenever they met across the narrow stream, both cats arched their backs and boasted about whose Clan was swifter.',
          'Then came the November freeze, turning the mossy stepping stones as slick as polished glass.',
          'As Fernpaw leaned too far over the icy edge, her hind paws slipped and plunged her into the swirling current.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'An Unexpected Rescue',
        sentences: [
          'Reedpaw hesitated for only a heartbeat before leaping cleanly off the bank into the freezing shallows.',
          'Bracing his claws against a submerged boulder, he hooked his forepaw around Fernpaw’s scruff and hauled her onto dry reeds.',
          'Both apprentices sat shivering side by side, their proud rivalries forgotten in the bitter wind.',
          'Reedpaw even nudged his freshly caught silver minnow toward Fernpaw so she could regain her strength.',
        ],
      },
      {
        pageNumber: 3,
        heading: 'A New Understanding',
        sentences: [
          '“Why did you risk the ice for a rival?” Fernpaw asked quietly once her fur stopped shaking.',
          '“Borders matter on sunny days,” Reedpaw replied, “but kindness matters more when someone is in trouble.”',
          'Before returning to her own forest, Fernpaw placed a sprig of warming catmint beside Reedpaw’s paws.',
          'That winter, whenever their patrols passed the ford, the two apprentices exchanged a silent, respectful nod.',
        ],
      },
    ],
    questions: [
      {
        id: 'lit_b3_silver_q1',
        kind: 'tap_sentence',
        skillTag: 'Analyze Theme',
        targetPage: 3,
        rereadLabel: 'Reread page 3.',
        prompt:
          'Click or tap ONE sentence that directly expresses the central theme of the story.',
        correctSentenceIndex: 1,
        hint: 'Look at what Reedpaw answered when Fernpaw asked why he saved her.',
        explanation:
          'Reedpaw’s words—"Borders matter on sunny days, but kindness matters more when someone is in trouble"—express the story’s core theme.',
      },
      {
        id: 'lit_b3_silver_q2',
        kind: 'tap_sentence',
        skillTag: 'Character Change',
        targetPage: 3,
        rereadLabel: 'Reread page 3.',
        prompt:
          'Click or tap ONE sentence that shows how Reedpaw and Fernpaw’s relationship changed after the rescue.',
        correctSentenceIndex: 3,
        hint: 'Compare how they acted on page 1 with the very last sentence of page 3.',
        explanation:
          'Instead of boasting and arching their backs, they now exchange a silent, respectful nod.',
      },
      {
        id: 'lit_b3_silver_q3',
        kind: 'choice',
        skillTag: 'Figurative Language',
        targetPage: 1,
        rereadLabel: 'Look back at page 1.',
        prompt: 'What does the simile "as slick as polished glass" help the reader understand?',
        options: [
          'The frozen stones were dangerously smooth and easy to slip on.',
          'The stream water had turned completely clear like a window.',
          'The apprentices could see their reflections in the autumn leaves.',
          'The stepping stones shattered into sharp pieces in November.',
        ],
        correctIndex: 0,
        hint: 'Think about what happened right after Fernpaw stepped near the edge.',
        explanation:
          'Comparing frozen stones to polished glass shows how dangerously slippery they had become.',
      },
    ],
  },
  {
    id: 'lit_b3_orchestra',
    genre: 'literature',
    band: 3,
    approxScore: 590,
    title: 'The Quietest Note in the Concert',
    topicTag: 'Realistic Fiction',
    pages: [
      {
        pageNumber: 1,
        heading: 'Lost in the Back Row',
        sentences: [
          'Clara loved playing the triangle in the school orchestra, until she noticed her part had only four soft chimes in the entire symphony.',
          'Up front, the violins soared with dramatic melodies while the trumpets gleamed under the auditorium lights.',
          'During rehearsal, Clara slumped behind the bass drums, wondering if anyone would even notice if she stayed home.',
          '“My instrument is just a tiny metal whisper,” she muttered as she packed her wand.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'The Missing Spark',
        sentences: [
          'On Friday’s dress rehearsal, Clara stayed late in the nurse’s office with a mild headache and missed the final song.',
          'When she walked back into the auditorium, Ms. Patel paused the entire orchestra with a puzzled frown.',
          '“Something feels unfinished right before the grand finale,” Ms. Patel said, tapping her music stand.',
          'The lead violinist turned around and called, “It’s Clara’s silver chime! Without it, the quiet lullaby never wakes up into the sunrise!”',
        ],
      },
      {
        pageNumber: 3,
        heading: 'Four Shining Moments',
        sentences: [
          'On concert night, every musician held their breath as the violins faded to a hushed hush.',
          'Clara lifted her brass striker and tapped four crisp, crystalline notes that shimmered across the silent hall.',
          'Instantly, the drums thundered and the trumpets burst forth like morning light breaking over the hills.',
          'As the audience applauded, Clara realized that even the smallest role can hold an entire song together.',
        ],
      },
    ],
    questions: [
      {
        id: 'lit_b3_orch_q1',
        kind: 'tap_sentence',
        skillTag: 'Turning Point Evidence',
        targetPage: 2,
        rereadLabel: 'Reread page 2.',
        prompt:
          'Click or tap ONE sentence that proves the other musicians truly valued Clara’s small part.',
        correctSentenceIndex: 3,
        hint: 'Look at what the lead violinist said when Clara’s chime was missing.',
        explanation:
          'The lead violinist immediately noticed that without Clara’s silver chime, the lullaby never woke up into the sunrise.',
      },
      {
        id: 'lit_b3_orch_q2',
        kind: 'choice',
        skillTag: 'Analyze Symbolism',
        targetPage: 3,
        rereadLabel: 'Look back at page 3.',
        prompt: 'Why does the author compare the trumpets bursting forth to "morning light breaking over the hills"?',
        options: [
          'To show how Clara’s quiet notes triggered a bright, powerful musical shift',
          'To explain that the school concert took place outdoors at sunrise',
          'To show that the auditorium lights accidentally flickered on',
          'To prove that trumpets are more important than violins',
        ],
        correctIndex: 0,
        hint: 'Notice how Clara’s four crystalline notes led directly into that bright burst of sound.',
        explanation:
          'The imagery highlights how Clara’s delicate notes signaled the joyful, radiant climax of the piece.',
      },
      {
        id: 'lit_b3_orch_q3',
        kind: 'tap_sentence',
        skillTag: 'Theme / Lesson',
        targetPage: 3,
        rereadLabel: 'Reread page 3.',
        prompt:
          'Click or tap ONE sentence that sums up what Clara learned by the end of the concert.',
        correctSentenceIndex: 3,
        hint: 'Check the closing sentence of the story.',
        explanation:
          'Clara learned that "even the smallest role can hold an entire song together."',
      },
    ],
  },
  {
    id: 'lit_b3_moonpool',
    genre: 'literature',
    band: 3,
    approxScore: 605,
    title: 'The Feather That Guided Home',
    topicTag: 'Warrior Cat Fiction',
    pages: [
      {
        pageNumber: 1,
        heading: 'Lost on the High Moor',
        sentences: [
          'Snow began swirling across the heather hills faster than young Willowpaw had ever seen.',
          'She had wandered far from the WindClan burrows to gather feverfew before the frost arrived.',
          'Within minutes, white drifts erased every pawprint behind her, and the wind drowned out distant calls.',
          'Refusing to panic, Willowpaw tucked her precious herb bundle tightly against her chest and scanned the slope.',
        ],
      },
      {
        pageNumber: 2,
        heading: 'Reading Nature’s Clues',
        sentences: [
          'Willowpaw remembered her mentor’s advice: when trails vanish, let the land itself speak to you.',
          'She noticed a pale owl feather caught on a gorse bush, fluttering steadily toward the eastern valley.',
          'Because winter gales always blew down from the northern ridge, keeping the icy gusts against her left cheek would lead her south toward camp.',
          'She also listened beneath the wind until she caught the faint trickle of the hidden moor spring.',
        ],
      },
      {
        pageNumber: 3,
        heading: 'Warmth of the Burrows',
        sentences: [
          'Following the quiet stream downward, Willowpaw soon smelled the familiar pine smoke and warm heather of camp.',
          'Her mentor hurried out to greet her, eyes wide with relief as Willowpaw placed the unharmed feverfew on the stone.',
          '“How did you navigate in a total whiteout?” her mentor asked in amazement.',
          'Willowpaw smiled and lifted the pale owl feather—by paying attention to tiny details, the moor itself had led her home.',
        ],
      },
    ],
    questions: [
      {
        id: 'lit_b3_moon_q1',
        kind: 'tap_sentence',
        skillTag: 'Cite Text Evidence',
        targetPage: 2,
        rereadLabel: 'Reread page 2.',
        prompt:
          'Click or tap ONE sentence that explains HOW Willowpaw used wind direction to figure out which way was south.',
        correctSentenceIndex: 2,
        hint: 'Look for the sentence explaining how winter gales blew from the northern ridge.',
        explanation:
          'Keeping the northern wind on her left cheek helped her steer south toward camp.',
      },
      {
        id: 'lit_b3_moon_q2',
        kind: 'choice',
        skillTag: 'Inference',
        targetPage: 1,
        rereadLabel: 'Look back at page 1.',
        prompt: 'What does Willowpaw tucking the feverfew bundle tightly against her chest reveal about her?',
        options: [
          'She stays dedicated to helping her Clan even during a scary snowstorm.',
          'She plans to trade the herbs for a warmer nest in camp.',
          'She forgot why she came out onto the heather hills.',
          'She thinks the herbs will melt the deep snowdrifts.',
        ],
        correctIndex: 0,
        hint: 'Think about why protecting the medicine herbs mattered even while she was lost.',
        explanation:
          'Protecting the feverfew despite the blizzard shows her deep care and responsibility for her Clan.',
      },
      {
        id: 'lit_b3_moon_q3',
        kind: 'tap_sentence',
        skillTag: 'Author’s Message',
        targetPage: 3,
        rereadLabel: 'Reread page 3.',
        prompt:
          'Click or tap ONE sentence that summarizes how Willowpaw succeeded in finding her way back.',
        correctSentenceIndex: 3,
        hint: 'Check the very last sentence on page 3.',
        explanation:
          'Paying attention to tiny details in nature allowed the moor itself to guide her safely home.',
      },
    ],
  },
];

export interface MiniReadingChatItem {
  id: string;
  genre: 'informational' | 'literature';
  band: IReadyScoreBand;
  badge: string;
  title: string;
  sentences: string[];
  kind: 'tap_sentence' | 'choice';
  prompt: string;
  correctSentenceIndex?: number;
  options?: [string, string, string, string];
  correctOptionIndex?: number;
  hint: string;
  explanation: string;
}

/**
 * Bite-sized 1-page Reading Comprehension riddles for Cat Chat inside Clan Den!
 * Supports authentic "Tap ONE sentence" evidence highlighting right inside the chat bubble.
 */
export const MINI_READING_CHATS: MiniReadingChatItem[] = [
  {
    id: 'mchat_info_1',
    genre: 'informational',
    band: 1,
    badge: 'Informational · Text Evidence',
    title: 'Why Cats Have Whiskers',
    sentences: [
      'A cat’s whiskers are much thicker and deeper than ordinary fur.',
      'They are roughly as wide as the cat’s body from side to side.',
      'Before squeezing into a narrow tunnel, a cat uses its whiskers to measure if it will fit.',
      'Cats should never have their whiskers trimmed.',
    ],
    kind: 'tap_sentence',
    prompt: 'Tap ONE sentence that explains HOW whiskers help a cat check a tight space.',
    correctSentenceIndex: 2,
    hint: 'Look for the sentence about squeezing into a narrow tunnel.',
    explanation: 'Whiskers act like a built-in measuring tape before a cat enters a tight spot!',
  },
  {
    id: 'mchat_info_2',
    genre: 'informational',
    band: 2,
    badge: 'Informational · Text Evidence',
    title: 'How Penguins Stay Dry',
    sentences: [
      'Emperor penguins dive into freezing Antarctic seas to chase silver fish.',
      'Their short, tightly packed feathers overlap like shingles on a roof.',
      'A special natural oil coats those feathers so icy water rolls right off without reaching the skin.',
      'That waterproof suit keeps penguins warm even in blizzards.',
    ],
    kind: 'tap_sentence',
    prompt: 'Tap ONE sentence that explains WHAT keeps icy water from reaching a penguin’s skin.',
    correctSentenceIndex: 2,
    hint: 'Find the sentence mentioning a special natural oil.',
    explanation: 'Natural oil coats the tightly packed feathers so freezing water rolls right off.',
  },
  {
    id: 'mchat_info_3',
    genre: 'informational',
    band: 2,
    badge: 'Informational · Main Idea',
    title: 'Earthworms Help Gardens',
    sentences: [
      'As earthworms wriggle underground, they dig hundreds of tiny tunnels.',
      'Those tunnels let fresh rainwater and air reach deep plant roots.',
      'Earthworms also turn dead autumn leaves into rich soil food.',
    ],
    kind: 'choice',
    prompt: 'What is the main idea of this short note?',
    options: [
      'Earthworms help garden plants grow by improving the soil.',
      'Earthworms only come above ground during autumn storms.',
      'Garden roots block earthworms from digging tunnels.',
      'Rainwater washes away all the leaves in a garden.',
    ],
    correctOptionIndex: 0,
    hint: 'Notice how all three sentences show helpful things earthworms do for plants.',
    explanation: 'Digging air/water tunnels and making rich soil both help garden plants thrive.',
  },
  {
    id: 'mchat_info_4',
    genre: 'informational',
    band: 3,
    badge: 'Informational · Cite Evidence',
    title: 'Arctic Fox Winter Coats',
    sentences: [
      'During the short Arctic summer, an arctic fox wears brown-gray fur that blends into mossy rocks.',
      'As autumn daylight shrinks, hormones signal the fox’s body to shed and grow a snow-white winter coat.',
      'This seasonal disguise hides the fox from hungry polar bears and helps it sneak up on lemmings.',
      'Even the bottoms of its paws grow thick fur like built-in snowshoes.',
    ],
    kind: 'tap_sentence',
    prompt: 'Tap ONE sentence that explains TWO ways the fox’s white winter fur helps it survive.',
    correctSentenceIndex: 2,
    hint: 'Look for the sentence mentioning both polar bears and lemmings.',
    explanation: 'Its seasonal disguise protects it from predators AND helps it hunt prey.',
  },
  {
    id: 'mchat_lit_1',
    genre: 'literature',
    band: 1,
    badge: 'Literature · Character Clues',
    title: 'Pebblekit’s First Rain',
    sentences: [
      'Pebblekit darted outside the den when the first silver raindrops began to fall.',
      'He leaped high to bat at a sparkling drop, landed with a splash, and giggled loudly.',
      'Mud speckled his white nose as he chased ripples across the puddle.',
      'He did not want to go back inside until his paws were soaked.',
    ],
    kind: 'tap_sentence',
    prompt: 'Tap ONE sentence that proves Pebblekit was having fun in the rain.',
    correctSentenceIndex: 1,
    hint: 'Look for the sentence where Pebblekit laughs or plays.',
    explanation: 'Leaping at drops and giggling loudly clearly shows Pebblekit loved playing in the rain!',
  },
  {
    id: 'mchat_lit_2',
    genre: 'literature',
    band: 2,
    badge: 'Literature · Cite Evidence',
    title: 'The Shared Umbrella',
    sentences: [
      'Nora spotted her new classmate Sam shivering by the school gate without a raincoat.',
      'Even though walking home with Sam meant taking the longer block, Nora tilted her yellow umbrella right over both of them.',
      'By the time they reached Sam’s porch, they were trading jokes about their favorite books.',
    ],
    kind: 'tap_sentence',
    prompt: 'Tap ONE sentence that shows Nora was willing to go out of her way to be kind.',
    correctSentenceIndex: 1,
    hint: 'Find the sentence mentioning "the longer block."',
    explanation: 'Taking the longer walk to share her umbrella proves Nora went out of her way to help Sam.',
  },
  {
    id: 'mchat_lit_3',
    genre: 'literature',
    band: 2,
    badge: 'Literature · Theme & Lesson',
    title: 'Two Builders, One Fort',
    sentences: [
      'At first, Kai and Mia argued over whether their blanket fort should be a spaceship or a castle.',
      'Half an hour passed and not a single pillow had been stacked.',
      'Then Mia laughed and suggested building a Star-Castle with rocket towers, and they finished it together in ten minutes.',
    ],
    kind: 'choice',
    prompt: 'What lesson does this mini-story teach?',
    options: [
      'Combining ideas through compromise gets great things done faster.',
      'Blanket forts should always be built alone without siblings.',
      'Spaceships are easier to build with pillows than castles.',
      'It takes at least two hours to stack pillows neatly.',
    ],
    correctOptionIndex: 0,
    hint: 'Look at what happened once Mia combined BOTH of their ideas!',
    explanation: 'Compromising to make a Star-Castle solved the argument and let them finish fast.',
  },
  {
    id: 'mchat_lit_4',
    genre: 'literature',
    band: 3,
    badge: 'Literature · Inference Evidence',
    title: 'Before the Spelling Bee',
    sentences: [
      'Backstage, Jonah kept tapping his sneakers against the floor and folding his program into smaller and smaller squares.',
      'When his teacher whispered, “You’ve practiced every evening for a month,” Jonah exhaled slowly.',
      'He straightened his shoulders, walked to the microphone, and spelled the first word without hesitation.',
    ],
    kind: 'tap_sentence',
    prompt: 'Tap ONE sentence that shows Jonah felt nervous BEFORE his teacher encouraged him.',
    correctSentenceIndex: 0,
    hint: 'Look for physical clues of nervousness in the very first sentence.',
    explanation: 'Tapping his sneakers and folding his program over and over shows his pre-stage jitters.',
  },
];

/**
 * Picks the best fresh reading passage matching the user's selected genre and i-Ready Score Band.
 */
export function pickReadingPassage(
  genre: 'informational' | 'literature',
  score: number,
  completedPassageIds: Record<string, boolean>
): IReadyReadingPassage {
  const targetBand = getScoreBand(score);
  const genrePassages = IREADY_READING_PASSAGES.filter((p) => p.genre === genre);
  const bandFresh = genrePassages.filter(
    (p) => p.band === targetBand && !completedPassageIds[p.id]
  );
  if (bandFresh.length > 0) {
    return bandFresh[Math.floor(Math.random() * bandFresh.length)];
  }
  const anyFresh = genrePassages.filter((p) => !completedPassageIds[p.id]);
  if (anyFresh.length > 0) {
    return anyFresh[Math.floor(Math.random() * anyFresh.length)];
  }
  const bandAll = genrePassages.filter((p) => p.band === targetBand);
  const pool = bandAll.length > 0 ? bandAll : genrePassages;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function pickMiniReadingChat(
  genre: 'informational' | 'literature',
  score: number,
  nonce: number,
  excludeIds?: string[]
): MiniReadingChatItem {
  const band = getScoreBand(score);
  const excluded = new Set(excludeIds || []);
  const sameGenre = MINI_READING_CHATS.filter((c) => c.genre === genre);
  // Sort same-genre items by closest band first so Band 1/3 never get stuck on a single item!
  const sortedSameGenre = [...sameGenre].sort(
    (a, b) => Math.abs(a.band - band) - Math.abs(b.band - band)
  );
  const freshSameGenre = sortedSameGenre.filter((c) => !excluded.has(c.id));
  if (freshSameGenre.length > 0) {
    return freshSameGenre[Math.abs(nonce) % freshSameGenre.length];
  }
  const freshAny = MINI_READING_CHATS.filter((c) => !excluded.has(c.id));
  if (freshAny.length > 0) {
    return freshAny[Math.abs(nonce) % freshAny.length];
  }
  const pool = sortedSameGenre.length > 0 ? sortedSameGenre : MINI_READING_CHATS;
  return pool[Math.abs(nonce) % pool.length];
}

export function pickReplacementMiniReading(
  genre: 'informational' | 'literature',
  score: number,
  usedIds: Set<string>,
  nonce: number,
  lastFailedId?: string
): MiniReadingChatItem {
  if (usedIds.size >= MINI_READING_CHATS.length) {
    usedIds.clear();
    if (lastFailedId) usedIds.add(lastFailedId);
  }
  const excludeList = Array.from(usedIds);
  if (lastFailedId && !usedIds.has(lastFailedId)) {
    excludeList.push(lastFailedId);
  }
  const chosen = pickMiniReadingChat(genre, score, nonce, excludeList);
  usedIds.add(chosen.id);
  return chosen;
}
