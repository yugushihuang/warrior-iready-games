import { CATS } from './clansAndCats';
import { IREADY_ACADEMIC_EXPANSION_WORDS } from './ireadyAcademicExpansion';
import { IREADY_WORDS, SPELLING_EXTRA } from './ireadyWords';
import { WarriorCat } from '../types';
import warriorHeroForestImg from '../assets/images/warrior_hero_forest_1796514332559.jpg';
import catCinderpeltImg from '../assets/images/cat_cinderpelt_pencil_1796513867796.jpg';
import catSpottedleafImg from '../assets/images/cat_spottedleaf_pencil_1796513868820.jpg';
import catBluestarImg from '../assets/images/cat_bluestar_pencil_1796513869636.jpg';
import catSilverstreamImg from '../assets/images/cat_silverstream_pencil_1796513870771.jpg';
import catLeafpoolImg from '../assets/images/cat_leafpool_pencil_1796513871531.jpg';
import catSquirrelflightImg from '../assets/images/cat_squirrelflight_pencil_1796514868709.jpg';
import catJayfeatherImg from '../assets/images/cat_jayfeather_pencil_1796514869443.jpg';
import catMistystarImg from '../assets/images/cat_mistystar_pencil_1796514870273.jpg';
import catMothwingImg from '../assets/images/cat_mothwing_pencil_1796514871076.jpg';
import catTallstarImg from '../assets/images/cat_tallstar_pencil_1796514871311.jpg';
import catHeathertailImg from '../assets/images/cat_heathertail_pencil_1796514888363.jpg';
import catTawnypeltImg from '../assets/images/cat_tawnypelt_pencil_1796514890639.jpg';
import catBlackstarImg from '../assets/images/cat_blackstar_pencil_1796514891282.jpg';
import catLeafstarImg from '../assets/images/cat_leafstar_pencil_1796514892756.jpg';
import catVioletshineImg from '../assets/images/cat_violetshine_pencil_1796514893424.jpg';
import catBrightheartImg from '../assets/images/cat_brightheart_pencil_1796535599031.jpg';
import realmSunlitGladeImg from '../assets/images/realm_sunlit_glade_1796442932318.jpg';
import realmBlossomStreamImg from '../assets/images/realm_blossom_stream_1796442933606.jpg';
import realmMoonpoolMeadowImg from '../assets/images/realm_moonpool_meadow_1796442932382.jpg';
import realmSilverpeltPeakImg from '../assets/images/realm_silverpelt_peak_1796442933921.jpg';

export type MiniGameType =
  | 'leap'
  | 'match'
  | 'catch'
  | 'duel'
  | 'clinic'
  | 'bubble'
  | 'memory'
  | 'rhythm'
  | 'treasure'
  | 'bake'
  | 'constellation'
  | 'flower'
  | 'swim'
  | 'dive'
  | 'slingshot';
export type LangMode = 'en' | 'bi';
export type GameDifficulty = 'easy' | 'normal' | 'hard';

export interface AdventureWord {
  id: string;
  word: string;
  syllables: string;
  zh: string;
  kidDef: string;
  storyFull: string;
  storyCloze: string;
  distractorDefs: [string, string, string];
  distractorWords: [string, string, string];
  spellHint: string;
  memoryTrick: string;
  wordParts?: string;
  levelId: number;
}

export interface RealmInfo {
  id: string;
  index: number;
  name: string;
  zhName: string;
  subtitle: string;
  zhSubtitle: string;
  image: string;
  accentColor: string;
  skyTop: string;
  skyBottom: string;
  groundColor: string;
}

export interface AccessoryItem {
  id: string;
  name: string;
  zhName: string;
  slot: 'head' | 'neck' | 'back';
  cost: number;
  unlockLevel?: number;
  description: string;
  zhDescription: string;
}

export interface CompanionKitItem {
  id: string;
  name: string;
  zhName: string;
  fur: string;
  accent: string;
  eye: string;
  trait: string;
  zhTrait: string;
  unlockLevel?: number;
  cost: number;
}

export interface AdventureLevel {
  id: number;
  realmId: string;
  title: string;
  zhTitle: string;
  gameType: MiniGameType;
  goalText: string;
  zhGoalText: string;
  targetCount: number;
  secondaryTarget?: number;
  moveLimit?: number;
  speedScale: number;
  rewardCoins: number;
  rewardAccessoryId?: string;
  rewardKitId?: string;
  wordIds: [string, string, string];
}

export interface AdventureProgress {
  selectedCatId: string;
  equippedAccessories: {
    head: string | null;
    neck: string | null;
    back: string | null;
  };
  activeKitId: string | null;
  unlockedLevel: number;
  completedLevels: Record<number, number>; // levelId -> stars (1..3)
  masteredWords: Record<string, boolean>;
  seenGateWordIds: Record<string, boolean>;
  wordMemory: Record<string, import('./memoryEngine').WordMemoryRecord>;
  answeredSkillIds: Record<string, boolean>;
  missedWordIds: Record<string, boolean>;
  missedSkillIds: Record<string, boolean>;
  dailyChallengeDate: string | null;
  dailyStreak: number;
  claimedRealmChests: string[];
  ownedAccessories: string[];
  ownedKits: string[];
  catHouse: import('./catHouseData').CatHouseState;
  ownerProfile: import('./ownerAvatarData').OwnerProfile;
  readingProfile: import('./ireadyReadingBank').ReadingProfile;
  starCoins: number;
  lang: LangMode;
  gameDifficulty?: GameDifficulty;
}

export const HERO_BANNER_IMG = warriorHeroForestImg;

export const CAT_PORTRAIT_IMAGES: Record<string, string> = {
  cinderpelt: catCinderpeltImg,
  firestar: '/assets/aistudio/image_85cac880.png',
  spottedleaf: catSpottedleafImg,
  bluestar: catBluestarImg,
  leafpool: catLeafpoolImg,
  squirrelflight: catSquirrelflightImg,
  jayfeather: catJayfeatherImg,
  silverstream: catSilverstreamImg,
  mistystar: catMistystarImg,
  mothwing: catMothwingImg,
  tallstar: catTallstarImg,
  heathertail: catHeathertailImg,
  tawnypelt: catTawnypeltImg,
  blackstar: catBlackstarImg,
  leafstar: catLeafstarImg,
  violetshine: catVioletshineImg,
  brightheart: catBrightheartImg,
};

export const REALMS: RealmInfo[] = [
  {
    id: 'sunlit_glade',
    index: 1,
    name: 'Sunlit Oak Glade',
    zhName: '阳光橡树林',
    subtitle: 'Golden forest trails and sweet marigold clearings',
    zhSubtitle: '洒满阳光的橡树小径与金盏花草地',
    image: realmSunlitGladeImg,
    accentColor: '#2c8a67',
    skyTop: '#fef3c7',
    skyBottom: '#d1fae5',
    groundColor: '#3f7d4d',
  },
  {
    id: 'blossom_stream',
    index: 2,
    name: 'Cherry Blossom Stream',
    zhName: '樱花溪谷',
    subtitle: 'Sparkling stepping stones beneath pink petals',
    zhSubtitle: '粉色花瓣飘落的清澈溪流与青苔踏脚石',
    image: realmBlossomStreamImg,
    accentColor: '#d94b75',
    skyTop: '#fce7f3',
    skyBottom: '#cffafe',
    groundColor: '#3d8278',
  },
  {
    id: 'moonpool_meadow',
    index: 3,
    name: 'Lavender Moonpool',
    zhName: '薰衣草月池',
    subtitle: 'Twilight fireflies glowing beside starry waters',
    zhSubtitle: '暮色萤火虫与星光闪烁的神秘月池',
    image: realmMoonpoolMeadowImg,
    accentColor: '#6d4c9c',
    skyTop: '#312e81',
    skyBottom: '#6d4c9c',
    groundColor: '#3b4f6b',
  },
  {
    id: 'silverpelt_peak',
    index: 4,
    name: 'Silverpelt Peak',
    zhName: '银毛星峰',
    subtitle: 'High starry hills under the crescent moon',
    zhSubtitle: '新月与星河丝带环绕的星族山巅',
    image: realmSilverpeltPeakImg,
    accentColor: '#c98617',
    skyTop: '#1e293b',
    skyBottom: '#475569',
    groundColor: '#34515e',
  },
];

// Curated beloved Warrior Cats roster (reusing existing CATS + beloved medicine cats & heroines)
const EXTRA_HEROINES: WarriorCat[] = [
  {
    id: 'cinderpelt',
    name: 'Cinderpelt',
    clan: 'ThunderClan',
    trait: 'Warmhearted Medicine Cat',
    bookNote: 'Fluffy dark smoky-gray she-cat with bright sky-blue eyes and fresh healing marigolds',
    rarity: 'legendary',
    fur: '#596170',
    dark: '#272c36',
    muzzle: '#9da6b5',
    eye: '#38bdf8',
    noseColor: '#c4868b',
    coat: 'fluffy',
    pattern: 'solid',
    herb: true,
  },
  {
    id: 'spottedleaf',
    name: 'Spottedleaf',
    clan: 'ThunderClan',
    trait: 'Sweet-Scented Medicine Cat',
    bookNote: 'Warm tortoiseshell-and-white healer with gentle amber eyes and sweet herb scent',
    rarity: 'legendary',
    fur: '#c8682b',
    dark: '#3b241c',
    muzzle: '#fff5eb',
    eye: '#f59e0b',
    noseColor: '#d4827d',
    coat: 'fluffy',
    pattern: 'calico',
    herb: true,
  },
  {
    id: 'leafpool',
    name: 'Leafpool',
    clan: 'ThunderClan',
    trait: 'Kind Moonpool Healer',
    bookNote: 'Light golden-brown tabby she-cat with snowy paws and bright amber eyes',
    rarity: 'epic',
    fur: '#b6854c',
    dark: '#634322',
    muzzle: '#fdf6ec',
    eye: '#eab308',
    noseColor: '#b36b63',
    coat: 'sleek',
    pattern: 'tabby',
    herb: true,
  },
  {
    id: 'ivypool',
    name: 'Ivypool',
    clan: 'ThunderClan',
    trait: 'Brave Silver-and-White Warrior',
    bookNote: 'Soft silver-gray and white tabby she-cat with clear dark-blue eyes',
    rarity: 'epic',
    fur: '#9eaab8',
    dark: '#4a5568',
    muzzle: '#f8fafc',
    eye: '#3b82f6',
    noseColor: '#c98992',
    coat: 'fluffy',
    pattern: 'bicolor',
  },
  {
    id: 'violetshine',
    name: 'Violetshine',
    clan: 'SkyClan',
    trait: 'Gentle Starry-Eyed Scout',
    bookNote: 'Graceful black-and-white she-cat with luminous golden-yellow eyes',
    rarity: 'rare',
    fur: '#2a2e38',
    dark: '#111319',
    muzzle: '#ffffff',
    eye: '#facc15',
    noseColor: '#c4838a',
    coat: 'sleek',
    pattern: 'bicolor',
  },
];

const FEATURED_CAT_IDS = [
  // ThunderClan (8)
  'firestar',
  'cinderpelt',
  'brightheart',
  'spottedleaf',
  'bluestar',
  'leafpool',
  'squirrelflight',
  'jayfeather',
  // RiverClan (3)
  'silverstream',
  'mistystar',
  'mothwing',
  // WindClan (2)
  'tallstar',
  'heathertail',
  // ShadowClan (2)
  'tawnypelt',
  'blackstar',
  // SkyClan (2)
  'leafstar',
  'violetshine',
];

const ALL_CAT_POOL: WarriorCat[] = [...EXTRA_HEROINES, ...CATS];

export const ADVENTURE_CATS: WarriorCat[] = FEATURED_CAT_IDS.map(
  (id) => ALL_CAT_POOL.find((c) => c.id === id) || ALL_CAT_POOL[0]
);

export function getCatById(id: string): WarriorCat {
  return ADVENTURE_CATS.find((c) => c.id === id) || ADVENTURE_CATS[0];
}

export const ACCESSORIES: AccessoryItem[] = [
  {
    id: 'daisy_crown',
    name: 'Daisy Flower Crown',
    zhName: '雏菊花环',
    slot: 'head',
    cost: 20,
    unlockLevel: 1,
    description: 'Woven from fresh white daisies and emerald leaves.',
    zhDescription: '用清晨的新鲜白雏菊和翠绿叶片编织的花环。',
  },
  {
    id: 'bell_collar',
    name: 'Golden Bell Collar',
    zhName: '金色铃铛项圈',
    slot: 'neck',
    cost: 25,
    unlockLevel: 2,
    description: 'A soft berry ribbon with a tiny chiming starlight bell.',
    zhDescription: '系着一颗会轻轻作响的小金铃铛的玫瑰丝带。',
  },
  {
    id: 'blossom_halo',
    name: 'Cherry Blossom Halo',
    zhName: '樱花花冠',
    slot: 'head',
    cost: 35,
    unlockLevel: 4,
    description: 'Soft pink cherry petals circling gently above the ears.',
    zhDescription: '粉色樱花瓣环绕在猫耳周围的梦幻花冠。',
  },
  {
    id: 'butterfly_bow',
    name: 'Butterfly Ribbon Bow',
    zhName: '蝴蝶结丝带',
    slot: 'neck',
    cost: 40,
    unlockLevel: 5,
    description: 'A cheerful butterfly bow crafted from meadow silk.',
    zhDescription: '轻盈优雅的林间丝绸蝴蝶结。',
  },
  {
    id: 'moonstone_pendant',
    name: 'Moonstone Pendant',
    zhName: '月光石吊坠',
    slot: 'neck',
    cost: 50,
    unlockLevel: 7,
    description: 'A glowing sky-blue crystal blessed by the Moonpool.',
    zhDescription: '闪耀着月池淡蓝色微光的星族水晶吊坠。',
  },
  {
    id: 'lavender_cape',
    name: 'Lavender Leaf Cloak',
    zhName: '薰衣草披风',
    slot: 'back',
    cost: 55,
    unlockLevel: 8,
    description: 'A cozy twilight cloak stitched with silver stardust.',
    zhDescription: '绣着银色星光的薰衣草色轻柔披风。',
  },
  {
    id: 'starlight_tiara',
    name: 'Starlight Tiara',
    zhName: '星光王冠',
    slot: 'head',
    cost: 70,
    unlockLevel: 10,
    description: 'A shimmering crescent tiara worn by StarClan champions.',
    zhDescription: '星族小勇士专属的弯月星光王冠。',
  },
  {
    id: 'crystal_wings',
    name: 'StarClan Fairy Wings',
    zhName: '星光蝶翼',
    slot: 'back',
    cost: 80,
    unlockLevel: 11,
    description: 'Translucent pastel wings that shimmer when you leap.',
    zhDescription: '跳跃时会泛起彩虹微光的透明星光蝶翼。',
  },
];

export const COMPANION_KITS: CompanionKitItem[] = [
  {
    id: 'blossomkit',
    name: 'Blossomkit',
    zhName: '樱花幼崽',
    fur: '#f5c2cf',
    accent: '#d94b75',
    eye: '#2c8a67',
    trait: 'Loves chasing pink petals',
    zhTrait: '最喜欢追逐飘落的樱花瓣',
    unlockLevel: 3,
    cost: 45,
  },
  {
    id: 'dewkit',
    name: 'Dewkit',
    zhName: '露珠幼崽',
    fur: '#cde4f5',
    accent: '#3b82f6',
    eye: '#0ea5e9',
    trait: 'Splashes gently in shallow streams',
    zhTrait: '喜欢在清澈小溪边踩水花',
    unlockLevel: 6,
    cost: 60,
  },
  {
    id: 'honeykit',
    name: 'Honeykit',
    zhName: '蜂蜜幼崽',
    fur: '#f7d58b',
    accent: '#c98617',
    eye: '#16a34a',
    trait: 'Always brings sweet meadow honey',
    zhTrait: '总会带来甜甜的草地蜂蜜',
    unlockLevel: 9,
    cost: 75,
  },
  {
    id: 'starlightkit',
    name: 'Starlightkit',
    zhName: '星光幼崽',
    fur: '#e2d9f3',
    accent: '#6d4c9c',
    eye: '#f59e0b',
    trait: 'Glows softly under Silverpelt',
    zhTrait: '在星河下会散发温柔的微光',
    unlockLevel: 12,
    cost: 95,
  },
];

// 36 kid-friendly Grade 2-4 English words (3 per level)
export const ADVENTURE_WORDS: AdventureWord[] = [
  // Level 1
  {
    id: 'w_blossom',
    word: 'blossom',
    syllables: 'blos-som',
    zh: '花朵；绽放',
    kidDef: 'A pretty flower on a tree or bush, or to bloom open.',
    storyFull: 'A pink cherry blossom drifted onto Spottedleaf’s soft ear.',
    storyCloze: 'A pink cherry ____ drifted onto Spottedleaf’s soft ear.',
    distractorDefs: [
      'A loud rumble of thunder in the clouds.',
      'A heavy stone buried deep underground.',
      'A cold icy wind during winter.',
    ],
    distractorWords: ['boulder', 'shadow', 'thunder'],
    spellHint: 'Double "s" in the middle: blos-som!',
    memoryTrick: 'Two S’s like two sweet flower petals: bloSSom!',
    levelId: 1,
  },
  {
    id: 'w_gentle',
    word: 'gentle',
    syllables: 'gen-tle',
    zh: '温柔的；轻柔的',
    kidDef: 'Kind, soft, and careful not to hurt anyone.',
    storyFull: 'The medicine cat used a gentle paw to place a marigold leaf.',
    storyCloze: 'The medicine cat used a ____ paw to place a marigold leaf.',
    distractorDefs: [
      'Very noisy and rough during a storm.',
      'Extremely heavy and hard to lift.',
      'Fast and wild without looking ahead.',
    ],
    distractorWords: ['fierce', 'muddy', 'sleepy'],
    spellHint: 'Starts with soft "g" and ends with -tle: gen-tle.',
    memoryTrick: 'A GENtle cat touches kits as softly as a feather!',
    levelId: 1,
  },
  {
    id: 'w_meadow',
    word: 'meadow',
    syllables: 'mead-ow',
    zh: '草地；牧场',
    kidDef: 'A wide, sunny field full of soft grass and wildflowers.',
    storyFull: 'Butterflies danced across the sunny meadow near camp.',
    storyCloze: 'Butterflies danced across the sunny ____ near camp.',
    distractorDefs: [
      'A dark tunnel deep inside a mountain.',
      'A freezing frozen lake of solid ice.',
      'A tall wooden fence around a house.',
    ],
    distractorWords: ['cavern', 'branch', 'pebble'],
    spellHint: 'Has "ea" for short e and ends in -ow: mead-ow.',
    memoryTrick: 'Picture a sunny MEAD-OW where kits chase butterflies!',
    levelId: 1,
  },

  // Level 2
  {
    id: 'w_whisper',
    word: 'whisper',
    syllables: 'whis-per',
    zh: '低语；悄悄说',
    kidDef: 'To speak very softly using just your breath.',
    storyFull: 'StarClan cats whisper kind secrets through the rustling leaves.',
    storyCloze: 'StarClan cats ____ kind secrets through the rustling leaves.',
    distractorDefs: [
      'To shout as loudly as you possibly can.',
      'To leap quickly over a wide stream.',
      'To curl up tightly and fall asleep.',
    ],
    distractorWords: ['roar', 'tumble', 'gather'],
    spellHint: 'Starts with "wh" (like whale) and ends in -er: whis-per.',
    memoryTrick: 'WH-isper sounds like a quiet breeze blowing!',
    levelId: 2,
  },
  {
    id: 'w_shelter',
    word: 'shelter',
    syllables: 'shel-ter',
    zh: '庇护所；遮蔽处',
    kidDef: 'A safe, cozy place that protects you from rain or wind.',
    storyFull: 'The woven bramble den gave warm shelter during the spring shower.',
    storyCloze: 'The woven bramble den gave warm ____ during the spring shower.',
    distractorDefs: [
      'A shiny silver fish swimming downstream.',
      'A tricky riddle with no easy answer.',
      'A bright rainbow after the sun returns.',
    ],
    distractorWords: ['puddle', 'feather', 'lantern'],
    spellHint: 'Starts with "sh" + el + ter: shel-ter.',
    memoryTrick: 'A turtle’s SHELL gives SHEL-ter from the rain!',
    levelId: 2,
  },
  {
    id: 'w_sparkle',
    word: 'sparkle',
    syllables: 'spar-kle',
    zh: '闪烁；闪闪发光',
    kidDef: 'To shine brightly with tiny flashes of light.',
    storyFull: 'Morning dewdrops sparkle like little diamonds on the fern tips.',
    storyCloze: 'Morning dewdrops ____ like little diamonds on the fern tips.',
    distractorDefs: [
      'To melt away completely in warm mud.',
      'To hide quietly beneath a mossy log.',
      'To crumble into dry brown autumn leaves.',
    ],
    distractorWords: ['vanish', 'whisper', 'stumble'],
    spellHint: 'Spark + le at the end: spar-kle.',
    memoryTrick: 'A tiny SPARK makes stars SPAR-KLE!',
    levelId: 2,
  },

  // Level 3
  {
    id: 'w_curious',
    word: 'curious',
    syllables: 'cu-ri-ous',
    zh: '好奇的',
    kidDef: 'Eager to learn, explore, and find out how things work.',
    storyFull: 'The curious apprentice sniffed the glowing blue butterfly.',
    storyCloze: 'The ____ apprentice sniffed the glowing blue butterfly.',
    distractorDefs: [
      'Too tired to open your eyes in the morning.',
      'Unhappy and wanting to stay all alone.',
      'Afraid to look outside the nursery den.',
    ],
    distractorWords: ['sleepy', 'clumsy', 'frozen'],
    spellHint: 'Ends with -ious: cu-ri-ous.',
    memoryTrick: 'Curi-OUS kittens are full of questions!',
    levelId: 3,
  },
  {
    id: 'w_feather',
    word: 'feather',
    syllables: 'feath-er',
    zh: '羽毛',
    kidDef: 'One of the soft, light plumes that cover a bird’s wings.',
    storyFull: 'Feathertail tucked a sky-blue jay feather beside her moss nest.',
    storyCloze: 'Feathertail tucked a sky-blue jay ____ beside her moss nest.',
    distractorDefs: [
      'A sharp thorn growing on a blackberry bush.',
      'A thick wooden log lying across the trail.',
      'A round smooth pebble from the riverbed.',
    ],
    distractorWords: ['acorn', 'bramble', 'crystal'],
    spellHint: 'Uses "ea" for the short e sound: feath-er.',
    memoryTrick: 'FEATH-er rhymes with WEATH-er—both have "ea"!',
    levelId: 3,
  },
  {
    id: 'w_courage',
    word: 'courage',
    syllables: 'cour-age',
    zh: '勇气',
    kidDef: 'Being brave in your heart even when something feels scary.',
    storyFull: 'With great courage, the young warrior stepped across the narrow log.',
    storyCloze: 'With great ____, the young warrior stepped across the narrow log.',
    distractorDefs: [
      'Forgetting where you hid your favorite toy.',
      'Taking a long afternoon nap in the sun.',
      'Running away before trying anything new.',
    ],
    distractorWords: ['slumber', 'silence', 'mistake'],
    spellHint: 'Secret "ou" in front + age: cour-age!',
    memoryTrick: 'COUR-age comes from your heart (French "coeur")!',
    levelId: 3,
  },

  // Level 4
  {
    id: 'w_swift',
    word: 'swift',
    syllables: 'swift',
    zh: '敏捷的；飞快的',
    kidDef: 'Moving very quickly and smoothly without slowing down.',
    storyFull: 'With a swift leap, Squirrelflight cleared the sparkling brook.',
    storyCloze: 'With a ____ leap, Squirrelflight cleared the sparkling brook.',
    distractorDefs: [
      'Moving slowly like a sleepy garden snail.',
      'Standing totally still like a mossy rock.',
      'Dropping down heavily with a big splash.',
    ],
    distractorWords: ['heavy', 'quiet', 'wooden'],
    spellHint: 'Five crisp letters: s-w-i-f-t.',
    memoryTrick: 'Say SWIFT fast—it sounds like wind zooming by!',
    levelId: 4,
  },
  {
    id: 'w_breeze',
    word: 'breeze',
    syllables: 'breeze',
    zh: '微风',
    kidDef: 'A light, gentle, refreshing wind blowing through the air.',
    storyFull: 'A cool spring breeze carried pink cherry petals over the water.',
    storyCloze: 'A cool spring ____ carried pink cherry petals over the water.',
    distractorDefs: [
      'A deep muddy puddle after a rainstorm.',
      'A tall oak tree with thick brown bark.',
      'A bright golden berry growing on a vine.',
    ],
    distractorWords: ['stream', 'boulder', 'blossom'],
    spellHint: 'Double "e" and silent "e" at the end: br-ee-ze.',
    memoryTrick: 'Two E’s like two fluttering ribbons in the brEEze!',
    levelId: 4,
  },
  {
    id: 'w_lantern',
    word: 'lantern',
    syllables: 'lan-tern',
    zh: '灯笼；提灯',
    kidDef: 'A glowing lamp with a handle that lights up dark paths.',
    storyFull: 'Fireflies glowed like a tiny golden lantern above the stepping stones.',
    storyCloze: 'Fireflies glowed like a tiny golden ____ above the stepping stones.',
    distractorDefs: [
      'A woven basket filled with dry pine needles.',
      'A sharp icicle hanging from a cold branch.',
      'A fluffy white cloud drifting far above.',
    ],
    distractorWords: ['cushion', 'blanket', 'compass'],
    spellHint: 'Lan + tern (with "er"): lan-tern.',
    memoryTrick: 'A LAN-TERN lights up the LAND when you TURN the corner!',
    levelId: 4,
  },

  // Level 5
  {
    id: 'w_harmony',
    word: 'harmony',
    syllables: 'har-mo-ny',
    zh: '和谐；融洽',
    kidDef: 'Living or working together peacefully and kindly.',
    storyFull: 'Under the full moon, all five Clans gathered in warm harmony.',
    storyCloze: 'Under the full moon, all five Clans gathered in warm ____.',
    distractorDefs: [
      'Arguing loudly over who goes first.',
      'Getting lost in a thick foggy pine forest.',
      'Breaking a shiny shell into tiny pieces.',
    ],
    distractorWords: ['trouble', 'thunder', 'mystery'],
    spellHint: 'Har-mo-ny ends with a "y".',
    memoryTrick: 'HAR-MO-NY sounds like a sweet song sung together!',
    levelId: 5,
  },
  {
    id: 'w_patient',
    word: 'patient',
    syllables: 'pa-tient',
    zh: '有耐心的',
    kidDef: 'Able to wait calmly without getting upset or rushing.',
    storyFull: 'Leafpool stayed patient while mixing the soothing catmint potion.',
    storyCloze: 'Leafpool stayed ____ while mixing the soothing catmint potion.',
    distractorDefs: [
      'Rushing wildly and knocking everything over.',
      'Shouting angrily when something takes a minute.',
      'Forgetting to listen to your teacher.',
    ],
    distractorWords: ['frantic', 'noisy', 'careless'],
    spellHint: 'Uses "-tient" for the /shunt/ sound: pa-tient!',
    memoryTrick: 'Stay calm and PA-TIENT—good potions take time!',
    levelId: 5,
  },
  {
    id: 'w_glimmer',
    word: 'glimmer',
    syllables: 'glim-mer',
    zh: '微光；淡淡闪烁',
    kidDef: 'A soft, gentle glow or faint twinkling light.',
    storyFull: 'A soft silver glimmer shone across the calm river reeds.',
    storyCloze: 'A soft silver ____ shone across the calm river reeds.',
    distractorDefs: [
      'A loud splash from a jumping silver trout.',
      'A dark shadow hiding behind a huge rock.',
      'A bumpy tree root poking out of the trail.',
    ],
    distractorWords: ['crumble', 'thicket', 'pebble'],
    spellHint: 'Double "m" in the middle: glim-mer!',
    memoryTrick: 'GL-immer starts with GL like GLow and GLitter!',
    levelId: 5,
  },

  // Level 6
  {
    id: 'w_treasure',
    word: 'treasure',
    syllables: 'trea-sure',
    zh: '宝藏；珍宝',
    kidDef: 'Something very special, precious, and deeply loved.',
    storyFull: 'Silverstream kept a smooth pearl shell as her favorite treasure.',
    storyCloze: 'Silverstream kept a smooth pearl shell as her favorite ____.',
    distractorDefs: [
      'A broken dry twig tossed aside on the path.',
      'A chilly raindrop falling from a gray cloud.',
      'A thorny weed tangled around your paws.',
    ],
    distractorWords: ['puddle', 'bramble', 'mistake'],
    spellHint: 'Starts with "trea-" (like treat) + sure: trea-sure.',
    memoryTrick: 'A TREA-SURE is a special TREAT you are SURE to love!',
    levelId: 6,
  },
  {
    id: 'w_loyal',
    word: 'loyal',
    syllables: 'loy-al',
    zh: '忠诚的；忠实的',
    kidDef: 'Always standing by your friends and keeping your promises.',
    storyFull: 'A loyal clanmate always helps her friends when times get tough.',
    storyCloze: 'A ____ clanmate always helps her friends when times get tough.',
    distractorDefs: [
      'Leaving your teammates behind during a quest.',
      'Hiding all the sweet berries for yourself.',
      'Forgetting your friend’s name every day.',
    ],
    distractorWords: ['selfish', 'sleepy', 'distant'],
    spellHint: 'L-o-y-a-l — rhymes with royal!',
    memoryTrick: 'LOYAL rhymes with ROYAL—a true friend has a royal heart!',
    levelId: 6,
  },
  {
    id: 'w_protect',
    word: 'protect',
    syllables: 'pro-tect',
    zh: '保护',
    kidDef: 'To keep someone or something safe from danger or harm.',
    storyFull: 'Bluestar vowed to protect every tiny kit in the nursery.',
    storyCloze: 'Bluestar vowed to ____ every tiny kit in the nursery.',
    distractorDefs: [
      'To scatter dry leaves all across the clearing.',
      'To ignore someone asking for a helping paw.',
      'To hide a shiny acorn under the grass.',
    ],
    distractorWords: ['abandon', 'wander', 'whisper'],
    spellHint: 'Pro + tect (ends in -ct): pro-tect.',
    memoryTrick: 'PRO-TECT = be a PRO at keeping your friends safe!',
    levelId: 6,
  },

  // Level 7
  {
    id: 'w_serene',
    word: 'serene',
    syllables: 'se-rene',
    zh: '宁静的；安详的',
    kidDef: 'Completely calm, peaceful, and quiet without any worry.',
    storyFull: 'At twilight, the glowing Moonpool looked serene and glassy.',
    storyCloze: 'At twilight, the glowing Moonpool looked ____ and glassy.',
    distractorDefs: [
      'Stormy and splashing with wild crashing waves.',
      'Crowded with shouting cats running everywhere.',
      'Bumpy and tangled with prickly thorns.',
    ],
    distractorWords: ['stormy', 'clumsy', 'noisy'],
    spellHint: 'Long e at the end uses silent-e: se-rene.',
    memoryTrick: 'SERENE sounds like a calm, quiet evening stream!',
    levelId: 7,
  },
  {
    id: 'w_explore',
    word: 'explore',
    syllables: 'ex-plore',
    zh: '探索；探险',
    kidDef: 'To travel through a new place to discover wonderful things.',
    storyFull: 'Heathertail loved to explore hidden lavender valleys at dusk.',
    storyCloze: 'Heathertail loved to ____ hidden lavender valleys at dusk.',
    distractorDefs: [
      'To stay curled up inside the same corner all day.',
      'To close your eyes and count to ten slowly.',
      'To erase a drawing you made in the sand.',
    ],
    distractorWords: ['slumber', 'repeat', 'forget'],
    spellHint: 'Ex + plore (no "s" after ex): ex-plore.',
    memoryTrick: 'EX-PLORE = go out on an exciting expedition!',
    levelId: 7,
  },
  {
    id: 'w_compass',
    word: 'compass',
    syllables: 'com-pass',
    zh: '指南针；罗盘',
    kidDef: 'A helpful tool or guide that shows you which way to go.',
    storyFull: 'The bright North Star served as a natural compass in the night sky.',
    storyCloze: 'The bright North Star served as a natural ____ in the night sky.',
    distractorDefs: [
      'A cozy mossy pillow inside a warm den.',
      'A basket of sweet summer berries and honey.',
      'A soft gentle song hummed at bedtime.',
    ],
    distractorWords: ['blanket', 'blossom', 'pebble'],
    spellHint: 'Com + pass (double "s" at the end): com-pass.',
    memoryTrick: 'A COM-PASS helps you PASS safely in the right direction!',
    levelId: 7,
  },

  // Level 8
  {
    id: 'w_promise',
    word: 'promise',
    syllables: 'prom-ise',
    zh: '承诺；诺言',
    kidDef: 'Telling someone you will truly do something and keeping your word.',
    storyFull: 'Ivypool made a heartfelt promise to always look after her sister.',
    storyCloze: 'Ivypool made a heartfelt ____ to always look after her sister.',
    distractorDefs: [
      'A funny joke that makes the whole Clan giggle.',
      'A tiny pebble skipping across a quiet pond.',
      'A chilly winter cloud drifting over the pines.',
    ],
    distractorWords: ['riddle', 'shadow', 'breeze'],
    spellHint: 'Ends with -ise (silent e): prom-ise.',
    memoryTrick: 'Keep your PROM-ISE like a shining jewel!',
    levelId: 8,
  },
  {
    id: 'w_rescue',
    word: 'rescue',
    syllables: 'res-cue',
    zh: '营救；救援',
    kidDef: 'To save someone from danger or help them out of trouble.',
    storyFull: 'Firestar dashed through the ferns to rescue a lost little kit.',
    storyCloze: 'Firestar dashed through the ferns to ____ a lost little kit.',
    distractorDefs: [
      'To paint pretty flowers on a flat stone.',
      'To hide behind an oak tree during tag.',
      'To count all the bright stars before bed.',
    ],
    distractorWords: ['ignore', 'tumble', 'slumber'],
    spellHint: 'Ends with -cue: res-cue!',
    memoryTrick: 'RES-CUE = rush right on CUE to save a friend!',
    levelId: 8,
  },
  {
    id: 'w_clever',
    word: 'clever',
    syllables: 'clev-er',
    zh: '聪明的；机灵的',
    kidDef: 'Quick to think of smart ideas and solve tricky puzzles.',
    storyFull: 'The clever healer matched every glowing herb in just three moves.',
    storyCloze: 'The ____ healer matched every glowing herb in just three moves.',
    distractorDefs: [
      'Slow to wake up after a cozy winter nap.',
      'Careless and forgetting where you put your paws.',
      'Shy and hiding beneath a leafy fern.',
    ],
    distractorWords: ['clumsy', 'sleepy', 'muddy'],
    spellHint: 'C-l-e-v-e-r — ends with -er.',
    memoryTrick: 'CLEV-ER cats solve every puzzle with a bright idea!',
    levelId: 8,
  },

  // Level 9
  {
    id: 'w_journey',
    word: 'journey',
    syllables: 'jour-ney',
    zh: '旅程；远行',
    kidDef: 'A long, exciting trip from one place to another.',
    storyFull: 'The five friends set off on a magical journey to the Moonpool.',
    storyCloze: 'The five friends set off on a magical ____ to the Moonpool.',
    distractorDefs: [
      'A quick blink of an eye in bright sunlight.',
      'A tiny drop of sweet nectar inside a daisy.',
      'A soft purr while resting by the warm fire.',
    ],
    distractorWords: ['moment', 'feather', 'pebble'],
    spellHint: 'Starts with "jour-" (like journal) + ney: jour-ney.',
    memoryTrick: 'Write about your JOUR-NEY in a JOUR-nal!',
    levelId: 9,
  },
  {
    id: 'w_wonder',
    word: 'wonder',
    syllables: 'won-der',
    zh: '惊叹；奇迹；好奇',
    kidDef: 'A happy feeling of amazement at something magical or beautiful.',
    storyFull: 'Violetshine stared in wonder as silver fireflies lit up the valley.',
    storyCloze: 'Violetshine stared in ____ as silver fireflies lit up the valley.',
    distractorDefs: [
      'A grumpy feeling when rain spoils a picnic.',
      'A tangled knot of dry grass in your fur.',
      'A loud sneeze from dusty dandelion fluff.',
    ],
    distractorWords: ['grumble', 'trouble', 'boulder'],
    spellHint: 'Uses "o" in front: won-der (not wander!).',
    memoryTrick: 'WON-der means amazed—like WONderful!',
    levelId: 9,
  },
  {
    id: 'w_cautious',
    word: 'cautious',
    syllables: 'cau-tious',
    zh: '谨慎的；小心的',
    kidDef: 'Being extra careful and checking ahead to stay safe.',
    storyFull: 'Stay cautious near slippery rocks beside the rushing waterfall.',
    storyCloze: 'Stay ____ near slippery rocks beside the rushing waterfall.',
    distractorDefs: [
      'Leaping blindly without looking where you land.',
      'Laughing loudly while chasing butterflies.',
      'Forgetting to watch the trail in front of you.',
    ],
    distractorWords: ['reckless', 'playful', 'sleepy'],
    spellHint: 'Cau + tious (/shus/): cau-tious.',
    memoryTrick: 'CAUT-ious = full of CAUT-ion and care!',
    levelId: 9,
  },

  // Level 10
  {
    id: 'w_ancient',
    word: 'ancient',
    syllables: 'an-cient',
    zh: '古老的；远古的',
    kidDef: 'Very, very old, from a time long ago in history.',
    storyFull: 'An ancient oak tree stood proudly at the center of Fourtrees.',
    storyCloze: 'An ____ oak tree stood proudly at the center of Fourtrees.',
    distractorDefs: [
      'Brand new and just sprouted this morning.',
      'Tiny enough to fit inside a tiny acorn cap.',
      'Made of soft pink clouds floating in the sky.',
    ],
    distractorWords: ['modern', 'tiny', 'playful'],
    spellHint: 'An + cient (c-i-e-n-t): an-cient!',
    memoryTrick: 'AN-CIENT trees have stood for hundreds of years!',
    levelId: 10,
  },
  {
    id: 'w_horizon',
    word: 'horizon',
    syllables: 'ho-ri-zon',
    zh: '地平线',
    kidDef: 'The faraway line where the earth or sea seems to meet the sky.',
    storyFull: 'A golden moon rose gently above the starry horizon.',
    storyCloze: 'A golden moon rose gently above the starry ____.',
    distractorDefs: [
      'A cozy mossy hollow right beneath your paws.',
      'A shiny berry hanging on a low garden bush.',
      'A small round ripple inside a puddle.',
    ],
    distractorWords: ['clearing', 'thicket', 'pebble'],
    spellHint: 'Ho-ri-zon — has a crisp "z" near the end!',
    memoryTrick: 'Watch the sun RISE over the ho-RI-zon!',
    levelId: 10,
  },
  {
    id: 'w_delight',
    word: 'delight',
    syllables: 'de-light',
    zh: '喜悦；欣喜',
    kidDef: 'Pure, bubbly happiness and joy in your heart.',
    storyFull: 'The kits squeaked with delight when stardust snow began to fall.',
    storyCloze: 'The kits squeaked with ____ when stardust snow began to fall.',
    distractorDefs: [
      'A gloomy frown on a rainy afternoon.',
      'A dusty cobweb inside a hollow tree trunk.',
      'A heavy yawn right before bedtime.',
    ],
    distractorWords: ['sorrow', 'grumble', 'shadow'],
    spellHint: 'De + light (with silent "gh"): de-light.',
    memoryTrick: 'DE-LIGHT fills your heart with bright LIGHT!',
    levelId: 10,
  },

  // Level 11
  {
    id: 'w_radiant',
    word: 'radiant',
    syllables: 'ra-di-ant',
    zh: '光芒四射的；灿烂的',
    kidDef: 'Shining brightly with warm light, beauty, or joy.',
    storyFull: 'Her starlight tiara looked radiant beneath the silver crescent moon.',
    storyCloze: 'Her starlight tiara looked ____ beneath the silver crescent moon.',
    distractorDefs: [
      'Dull, muddy, and hidden in dark shadows.',
      'Chilly, gray, and covered in thick fog.',
      'Cracked, faded, and buried under dry bark.',
    ],
    distractorWords: ['gloomy', 'muddy', 'silent'],
    spellHint: 'Ra-di-ant ends in -iant.',
    memoryTrick: 'RA-diant shines out warm sun RAYS!',
    levelId: 11,
  },
  {
    id: 'w_guardian',
    word: 'guardian',
    syllables: 'guard-i-an',
    zh: '守护者',
    kidDef: 'A brave protector who watches over and keeps others safe.',
    storyFull: 'Mothwing stood as a gentle guardian beside the glowing Moonpool.',
    storyCloze: 'Mothwing stood as a gentle ____ beside the glowing Moonpool.',
    distractorDefs: [
      'A mischievous squirrel tossing pinecones down.',
      'A lost leaf blowing far away on the breeze.',
      'A quiet nap taken on a warm afternoon rock.',
    ],
    distractorWords: ['wanderer', 'visitor', 'dreamer'],
    spellHint: 'Guard (u before a!) + i + an: guard-i-an.',
    memoryTrick: 'A GUARD-ian stands on GUARD to protect the Clan!',
    levelId: 11,
  },
  {
    id: 'w_mystery',
    word: 'mystery',
    syllables: 'mys-ter-y',
    zh: '奥秘；神秘的事',
    kidDef: 'A secret puzzle or wonder waiting to be solved and discovered.',
    storyFull: 'Hollyleaf loved solving every forest mystery with sharp eyes.',
    storyCloze: 'Hollyleaf loved solving every forest ____ with sharp eyes.',
    distractorDefs: [
      'An ordinary pebble everyone sees every day.',
      'A simple lunch of fresh berries and herbs.',
      'A clear straight trail with big wooden signs.',
    ],
    distractorWords: ['ordinary', 'breakfast', 'blanket'],
    spellHint: 'Starts with "mys-" (uses "y") + ter + y: mys-ter-y.',
    memoryTrick: 'MYS-tery has a secret Y hiding near the start!',
    levelId: 11,
  },

  // Level 12
  {
    id: 'w_triumph',
    word: 'triumph',
    syllables: 'tri-umph',
    zh: '凯旋；大胜利',
    kidDef: 'A proud, joyful victory after working hard and never giving up.',
    storyFull: 'Reaching Silverpelt Peak together was a wonderful triumph!',
    storyCloze: 'Reaching Silverpelt Peak together was a wonderful ____!',
    distractorDefs: [
      'Giving up halfway before trying your best.',
      'Dropping your basket of herbs in a puddle.',
      'Falling asleep right at the start of a race.',
    ],
    distractorWords: ['defeat', 'blunder', 'slumber'],
    spellHint: 'Uses "ph" at the end for the /f/ sound: tri-umph!',
    memoryTrick: 'TRY your best and you will TRI-umph!',
    levelId: 12,
  },
  {
    id: 'w_kindness',
    word: 'kindness',
    syllables: 'kind-ness',
    zh: '善良；仁慈',
    kidDef: 'Showing warmth, care, and sweetness to everyone around you.',
    storyFull: 'True Warrior Cats know that kindness is the strongest magic of all.',
    storyCloze: 'True Warrior Cats know that ____ is the strongest magic of all.',
    distractorDefs: [
      'Bragging loudly about being better than others.',
      'Refusing to share warm moss on a cold night.',
      'Hiding someone’s favorite flower crown.',
    ],
    distractorWords: ['grumpiness', 'darkness', 'stillness'],
    spellHint: 'Kind + ness (double "s"): kind-ness.',
    memoryTrick: 'KIND + NESS = spreading a KIND heart everywhere!',
    levelId: 12,
  },
  {
    id: 'w_starlight',
    word: 'starlight',
    syllables: 'star-light',
    zh: '星光',
    kidDef: 'The gentle silver glow shining down from millions of stars.',
    storyFull: 'Silverpelt shimmered with starlight to celebrate the new champion.',
    storyCloze: 'Silverpelt shimmered with ____ to celebrate the new champion.',
    distractorDefs: [
      'Thick muddy rain splashing onto forest roots.',
      'Dark heavy thunderclouds blocking the whole sky.',
      'Cold gray fog hiding every tree and boulder.',
    ],
    distractorWords: ['moonstone', 'rainfall', 'bramble'],
    spellHint: 'Compound word: star + light (silent "gh").',
    memoryTrick: 'STAR + LIGHT = the shining light of StarClan!',
    levelId: 12,
  },
];

export const ADVENTURE_LEVELS: AdventureLevel[] = [
  {
    id: 1,
    realmId: 'sunlit_glade',
    title: 'Flappy Cat: Sky Wing Dash',
    zhTitle: '飞天小猫大冒险',
    gameType: 'leap',
    goalText: 'Tap to Flap Past 10 Forest Pillars & Stars',
    zhGoalText: '点击拍翅膀飞过 10 根森林木柱',
    targetCount: 10,
    speedScale: 1.0,
    rewardCoins: 25,
    rewardAccessoryId: 'daisy_crown',
    wordIds: ['w_blossom', 'w_gentle', 'w_meadow'],
  },
  {
    id: 2,
    realmId: 'sunlit_glade',
    title: 'Spottedleaf’s Herb Match',
    zhTitle: '斑叶的草药消消乐',
    gameType: 'match',
    goalText: 'Match 9 Marigolds & 9 Catmint',
    zhGoalText: '消除 9 朵金盏花与 9 片猫薄荷',
    targetCount: 9,
    secondaryTarget: 9,
    moveLimit: 18,
    speedScale: 1.0,
    rewardCoins: 30,
    rewardAccessoryId: 'bell_collar',
    wordIds: ['w_whisper', 'w_shelter', 'w_sparkle'],
  },
  {
    id: 3,
    realmId: 'sunlit_glade',
    title: 'Berry Ninja Slash',
    zhTitle: '水果忍者切浆果',
    gameType: 'catch',
    goalText: 'Swipe to Slice 20 Flying Forest Fruits',
    zhGoalText: '滑动切开 20 个飞舞的森林水果',
    targetCount: 20,
    speedScale: 1.0,
    rewardCoins: 35,
    rewardKitId: 'blossomkit',
    wordIds: ['w_curious', 'w_feather', 'w_courage'],
  },
  {
    id: 4,
    realmId: 'blossom_stream',
    title: 'StarClan Bubble Shooter',
    zhTitle: '星光泡泡龙',
    gameType: 'duel',
    goalText: 'Aim & Pop 18 Glowing Crystal Bubbles',
    zhGoalText: '瞄准发射消除 18 个星光泡泡',
    targetCount: 18,
    speedScale: 1.05,
    rewardCoins: 35,
    rewardAccessoryId: 'blossom_halo',
    wordIds: ['w_swift', 'w_breeze', 'w_lantern'],
  },
  {
    id: 5,
    realmId: 'blossom_stream',
    title: 'Suika Cat Merge',
    zhTitle: '合成大猫猫',
    gameType: 'clinic',
    goalText: 'Drop & Merge Matching Cats to Score 200',
    zhGoalText: '掉落合并相同小猫拿到 200 分',
    targetCount: 200,
    speedScale: 1.05,
    rewardCoins: 40,
    rewardAccessoryId: 'butterfly_bow',
    wordIds: ['w_harmony', 'w_patient', 'w_glimmer'],
  },
  {
    id: 6,
    realmId: 'blossom_stream',
    title: 'Paw Block Blast',
    zhTitle: '猫咪方块爆破',
    gameType: 'bubble',
    goalText: 'Place Blocks & Clear 4 Full Rows or Columns',
    zhGoalText: '摆放方块消除 4 整行或整列',
    targetCount: 4,
    speedScale: 1.08,
    rewardCoins: 45,
    rewardKitId: 'dewkit',
    wordIds: ['w_treasure', 'w_loyal', 'w_protect'],
  },
  {
    id: 7,
    realmId: 'moonpool_meadow',
    title: '2048 Clan Gems',
    zhTitle: '2048 星族宝石合并',
    gameType: 'memory',
    goalText: 'Slide & Merge Tiles to Reach the 128 Gem',
    zhGoalText: '滑动合并宝石合成 128 大宝石',
    targetCount: 128,
    speedScale: 1.1,
    rewardCoins: 45,
    rewardAccessoryId: 'moonstone_pendant',
    wordIds: ['w_serene', 'w_explore', 'w_compass'],
  },
  {
    id: 8,
    realmId: 'moonpool_meadow',
    title: 'Magic Piano Tiles',
    zhTitle: '星光钢琴块',
    gameType: 'rhythm',
    goalText: 'Tap 24 Falling Melody Tiles on the Beat',
    zhGoalText: '跟着旋律点击 24 个下落的钢琴块',
    targetCount: 24,
    speedScale: 1.1,
    rewardCoins: 50,
    rewardAccessoryId: 'lavender_cape',
    wordIds: ['w_promise', 'w_rescue', 'w_clever'],
  },
  {
    id: 9,
    realmId: 'moonpool_meadow',
    title: 'Kitten Parade Snake',
    zhTitle: '贪吃小猫游行',
    gameType: 'treasure',
    goalText: 'Steer Your Cat & Gobble 12 Meadow Berries',
    zhGoalText: '操控小猫吃掉 12 颗森林浆果',
    targetCount: 12,
    speedScale: 1.15,
    rewardCoins: 55,
    rewardKitId: 'honeykit',
    wordIds: ['w_journey', 'w_wonder', 'w_cautious'],
  },
  {
    id: 10,
    realmId: 'silverpelt_peak',
    title: 'Potion Color Sort',
    zhTitle: '魔法药水分类倒水',
    gameType: 'bake',
    goalText: 'Pour & Sort 4 Sparkling Herb Potion Tubes',
    zhGoalText: '把 4 管魔法药水按颜色分装整齐',
    targetCount: 4,
    speedScale: 1.1,
    rewardCoins: 60,
    rewardAccessoryId: 'starlight_tiara',
    wordIds: ['w_ancient', 'w_horizon', 'w_delight'],
  },
  {
    id: 11,
    realmId: 'silverpelt_peak',
    title: 'Starlight Brick Breaker',
    zhTitle: '星光打砖块',
    gameType: 'constellation',
    goalText: 'Bounce the Star Orb to Smash 24 Gem Bricks',
    zhGoalText: '接住星光球击碎 24 块彩色宝石砖',
    targetCount: 24,
    speedScale: 1.1,
    rewardCoins: 65,
    rewardAccessoryId: 'crystal_wings',
    wordIds: ['w_radiant', 'w_guardian', 'w_mystery'],
  },
  {
    id: 12,
    realmId: 'silverpelt_peak',
    title: 'Meadow Mouse Bonk',
    zhTitle: '草地打地鼠',
    gameType: 'flower',
    goalText: 'Tap Fast to Catch 18 Sneaky Meadow Mice',
    zhGoalText: '快速点击抓住 18 只调皮的草地小老鼠',
    targetCount: 18,
    speedScale: 1.15,
    rewardCoins: 80,
    rewardKitId: 'starlightkit',
    wordIds: ['w_triumph', 'w_kindness', 'w_starlight'],
  },
  {
    id: 13,
    realmId: 'blossom_stream',
    title: 'PDST 50m Swim Sprint',
    zhTitle: 'PDST 50米游泳冲刺赛',
    gameType: 'swim',
    goalText: 'Alternate Strokes & Hit the 25m Flip Turn to Win!',
    zhGoalText: '交替划水并抓住 25 米转身加速冲刺夺冠',
    targetCount: 50,
    speedScale: 1.0,
    rewardCoins: 50,
    wordIds: ['w_swift', 'w_breeze', 'w_harmony'],
  },
  {
    id: 14,
    realmId: 'moonpool_meadow',
    title: 'Alpha Springboard Diving',
    zhTitle: 'Alpha 跳水队 1米板锦标赛',
    gameType: 'dive',
    goalText: 'Nail 201C, 103C & 104C Dives for a Splashless Rip!',
    zhGoalText: '完成 201C、103C 和 104C 专业跳水动作夺高分',
    targetCount: 3,
    speedScale: 1.0,
    rewardCoins: 50,
    wordIds: ['w_courage', 'w_serene', 'w_radiant'],
  },
  {
    id: 15,
    realmId: 'silverpelt_peak',
    title: 'StarClan Yarn Slingshot',
    zhTitle: '星族弹弓大闯关',
    gameType: 'slingshot',
    goalText: 'Pull, Aim & Smash All Golden Star Jars in 3 Forts!',
    zhGoalText: '拉弓瞄准击碎 3 座堡垒里的全部星光罐',
    targetCount: 3,
    speedScale: 1.0,
    rewardCoins: 50,
    wordIds: ['w_clever', 'w_triumph', 'w_starlight'],
  },
];

function stripHtmlTags(text: string): string {
  return text.replace(/<\/?[^>]+(>|$)/g, '');
}

function formatMorphParts(morphStr?: string): string | undefined {
  if (!morphStr) return undefined;
  const parts = morphStr
    .split('|')
    .map((seg) => {
      const colonIdx = seg.indexOf(':');
      const body = colonIdx >= 0 ? seg.slice(colonIdx + 1).trim() : seg.trim();
      const [piece, meaning] = body.split('=').map((s) => s.trim());
      if (!piece) return '';
      return meaning ? `${piece} (${meaning})` : piece;
    })
    .filter(Boolean);
  return parts.length > 0 ? parts.join(' + ') : undefined;
}

const IREADY_EXTENDED_WORDS: AdventureWord[] = (() => {
  const existing = new Set(ADVENTURE_WORDS.map((w) => w.word.toLowerCase()));
  const filtered = IREADY_WORDS.filter((t) => !existing.has(t[0].toLowerCase()));
  return filtered.map((t, idx) => {
    const [word, tier, def, morphStr, , , sentence, , cloze, syl, , spellRule, trick] = t;
    const otherDefs = [
      filtered[(idx + 7) % filtered.length][2],
      filtered[(idx + 19) % filtered.length][2],
      filtered[(idx + 31) % filtered.length][2],
    ] as [string, string, string];
    const otherWords = [
      filtered[(idx + 5) % filtered.length][0],
      filtered[(idx + 13) % filtered.length][0],
      filtered[(idx + 23) % filtered.length][0],
    ] as [string, string, string];
    return {
      id: `ir_${word.toLowerCase()}`,
      word,
      syllables: syl,
      zh: word,
      kidDef: def.charAt(0).toUpperCase() + def.slice(1),
      storyFull: stripHtmlTags(sentence),
      storyCloze: cloze.replace(/____/g, '_____'),
      distractorDefs: [
        otherDefs[0].charAt(0).toUpperCase() + otherDefs[0].slice(1),
        otherDefs[1].charAt(0).toUpperCase() + otherDefs[1].slice(1),
        otherDefs[2].charAt(0).toUpperCase() + otherDefs[2].slice(1),
      ],
      distractorWords: otherWords,
      spellHint: spellRule,
      memoryTrick: trick,
      wordParts: formatMorphParts(morphStr),
      levelId: tier === 1 ? 1 + (idx % 4) : tier === 2 ? 5 + (idx % 4) : 9 + (idx % 4),
    };
  });
})();

const ACADEMIC_DEDUPED_WORDS: AdventureWord[] = (() => {
  const existing = new Set([
    ...ADVENTURE_WORDS.map((w) => w.word.toLowerCase()),
    ...IREADY_EXTENDED_WORDS.map((w) => w.word.toLowerCase()),
  ]);
  return IREADY_ACADEMIC_EXPANSION_WORDS.filter(
    (w) => !existing.has(w.word.toLowerCase())
  );
})();

const SPELLING_EXTRA_WORDS: AdventureWord[] = (() => {
  const existing = new Set([
    ...ADVENTURE_WORDS.map((w) => w.word.toLowerCase()),
    ...IREADY_EXTENDED_WORDS.map((w) => w.word.toLowerCase()),
    ...ACADEMIC_DEDUPED_WORDS.map((w) => w.word.toLowerCase()),
  ]);
  const filtered = SPELLING_EXTRA.filter((t) => !existing.has(t[0].toLowerCase()));
  return filtered.map((t, idx) => {
    const [word, tier, def, syl, , spellRule, , cloze] = t;
    const otherDefs = [
      filtered[(idx + 5) % filtered.length][2],
      filtered[(idx + 13) % filtered.length][2],
      filtered[(idx + 23) % filtered.length][2],
    ] as [string, string, string];
    const otherWords = [
      filtered[(idx + 7) % filtered.length][0],
      filtered[(idx + 17) % filtered.length][0],
      filtered[(idx + 29) % filtered.length][0],
    ] as [string, string, string];
    return {
      id: `sp_${word.toLowerCase()}`,
      word,
      syllables: syl,
      zh: word,
      kidDef: def.charAt(0).toUpperCase() + def.slice(1),
      storyFull: cloze.replace(/____/g, word),
      storyCloze: cloze.replace(/____/g, '_____'),
      distractorDefs: [
        otherDefs[0].charAt(0).toUpperCase() + otherDefs[0].slice(1),
        otherDefs[1].charAt(0).toUpperCase() + otherDefs[1].slice(1),
        otherDefs[2].charAt(0).toUpperCase() + otherDefs[2].slice(1),
      ],
      distractorWords: otherWords,
      spellHint: spellRule,
      memoryTrick: spellRule,
      levelId: tier === 1 ? 1 + (idx % 4) : tier === 2 ? 5 + (idx % 4) : 9 + (idx % 4),
    };
  });
})();

const PRIMARY_IREADY_POOL: AdventureWord[] = [
  ...IREADY_EXTENDED_WORDS,
  ...ACADEMIC_DEDUPED_WORDS,
];

export const ALL_GATE_WORDS: AdventureWord[] = [
  ...IREADY_EXTENDED_WORDS,
  ...ACADEMIC_DEDUPED_WORDS,
  ...SPELLING_EXTRA_WORDS,
  ...ADVENTURE_WORDS,
];

function shuffleList<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getWordsForLevel(level: AdventureLevel): AdventureWord[] {
  return level.wordIds
    .map((id) => ADVENTURE_WORDS.find((w) => w.id === id))
    .filter((w): w is AdventureWord => Boolean(w));
}

/**
 * Picks `count` fresh, non-repeating words aligned to i-Ready 540–600!
 * Prioritizes unseen i-Ready Tier-1/2/3 academic vocabulary (535–605 scale score)
 * across 315+ unique words, NEVER repeating learned words until every word is mastered.
 */
export function pickFreshGateWords(
  level: AdventureLevel,
  seenWordIds: Record<string, boolean>,
  count = 4
): AdventureWord[] {
  const chosen: AdventureWord[] = [];
  const chosenIds = new Set<string>();

  const takeFrom = (pool: AdventureWord[]) => {
    for (const w of pool) {
      if (chosen.length >= count) break;
      if (!chosenIds.has(w.id)) {
        chosen.push(w);
        chosenIds.add(w.id);
      }
    }
  };

  // 1. Unseen authentic i-Ready 540–600 academic words near this level's tier
  const unseenIReadyNear = shuffleList(
    PRIMARY_IREADY_POOL.filter(
      (w) => !seenWordIds[w.id] && Math.abs(w.levelId - level.id) <= 4
    )
  );
  takeFrom(unseenIReadyNear);

  // 2. Any other unseen i-Ready 540–600 word or spelling word
  const unseenIReadyAll = shuffleList(
    [...PRIMARY_IREADY_POOL, ...SPELLING_EXTRA_WORDS].filter(
      (w) => !seenWordIds[w.id] && !chosenIds.has(w.id)
    )
  );
  takeFrom(unseenIReadyAll);

  // 3. Any remaining unseen word across the entire 315+ word bank
  const unseenAny = shuffleList(
    ALL_GATE_WORDS.filter((w) => !seenWordIds[w.id] && !chosenIds.has(w.id))
  );
  takeFrom(unseenAny);

  // 4. Only if all words have been completed, reshuffle cleanly
  if (chosen.length < count) {
    takeFrom(shuffleList(ALL_GATE_WORDS));
  }

  return chosen;
}

export function pickSmartGateWords(
  level: AdventureLevel,
  wordMemory: Record<string, import('./memoryEngine').WordMemoryRecord>,
  seenWordIds: Record<string, boolean>,
  targetTier: 1 | 2 | 3,
  count = 4,
  now = Date.now()
): { words: AdventureWord[]; reviewWordIds: Record<string, boolean> } {
  const chosen: AdventureWord[] = [];
  const chosenIds = new Set<string>();
  const reviewWordIds: Record<string, boolean> = {};

  const wordById = new Map<string, AdventureWord>();
  for (const w of ALL_GATE_WORDS) {
    wordById.set(w.id, w);
  }

  // 1. Ebbinghaus Forgetting-Curve Due Review (up to 2 words due right now or previously missed)
  const dueEntries = Object.entries(wordMemory)
    .filter(([, rec]) => rec.stage === 0 || rec.nextReviewAt <= now)
    .sort((a, b) => {
      if (a[1].stage !== b[1].stage) return a[1].stage - b[1].stage;
      return a[1].nextReviewAt - b[1].nextReviewAt;
    });

  const maxReviewSlots = Math.min(2, Math.floor(count / 2));
  for (const [id] of dueEntries) {
    if (chosen.length >= maxReviewSlots) break;
    const w = wordById.get(id);
    if (w && !chosenIds.has(w.id)) {
      chosen.push(w);
      chosenIds.add(w.id);
      reviewWordIds[w.id] = true;
    }
  }

  const takeUnseenFrom = (pool: AdventureWord[]) => {
    for (const w of pool) {
      if (chosen.length >= count) break;
      if (!chosenIds.has(w.id)) {
        chosen.push(w);
        chosenIds.add(w.id);
      }
    }
  };

  // Map adaptive targetTier (1|2|3) to levelId bands (1..4, 5..8, 9..12)
  const tierMin = targetTier === 1 ? 1 : targetTier === 2 ? 5 : 9;
  const tierMax = targetTier === 1 ? 4 : targetTier === 2 ? 8 : 12;

  const isUntouched = (w: AdventureWord) => !wordMemory[w.id] && !seenWordIds[w.id];

  // 2. Unseen i-Ready 540-600 words matching her current Adaptive Level Tier
  const adaptiveTierPool = shuffleList(
    PRIMARY_IREADY_POOL.filter(
      (w) => isUntouched(w) && w.levelId >= tierMin && w.levelId <= tierMax
    )
  );
  takeUnseenFrom(adaptiveTierPool);

  // 3. Unseen i-Ready words near the current game level or any tier
  const remainingUnseenPrimary = shuffleList(
    [...PRIMARY_IREADY_POOL, ...SPELLING_EXTRA_WORDS].filter(
      (w) => isUntouched(w) && !chosenIds.has(w.id)
    )
  );
  takeUnseenFrom(remainingUnseenPrimary);

  // 4. Any remaining unseen word across the full 350+ bank
  const remainingUnseenAll = shuffleList(
    ALL_GATE_WORDS.filter((w) => isUntouched(w) && !chosenIds.has(w.id))
  );
  takeUnseenFrom(remainingUnseenAll);

  // 5. If every word in the 350+ bank has been seen, pick lowest-stage words needing reinforcement
  if (chosen.length < count) {
    const reinforcement = [...ALL_GATE_WORDS]
      .filter((w) => !chosenIds.has(w.id))
      .sort((a, b) => {
        const ra = wordMemory[a.id];
        const rb = wordMemory[b.id];
        const sa = ra ? ra.stage : 0;
        const sb = rb ? rb.stage : 0;
        if (sa !== sb) return sa - sb;
        return (ra?.nextReviewAt ?? 0) - (rb?.nextReviewAt ?? 0);
      });
    for (const w of reinforcement) {
      if (chosen.length >= count) break;
      chosen.push(w);
      chosenIds.add(w.id);
      reviewWordIds[w.id] = true;
    }
  }

  // Fallback if level was needed for signature clarity
  void level;
  return { words: chosen, reviewWordIds };
}

export interface WarriorRankInfo {
  title: string;
  xp: number;
  nextTitle: string | null;
  nextXp: number;
  pct: number;
}

export function getWarriorRank(
  masteredWordsCount: number,
  answeredSkillsCount: number,
  clearedLevelsCount: number
): WarriorRankInfo {
  const xp = masteredWordsCount * 10 + answeredSkillsCount * 12 + clearedLevelsCount * 35;
  const tiers = [
    { title: 'Clan Kit', min: 0 },
    { title: 'Clan Apprentice', min: 80 },
    { title: 'Young Warrior', min: 240 },
    { title: 'Senior Warrior', min: 520 },
    { title: 'Clan Deputy', min: 900 },
    { title: 'Clan Leader', min: 1450 },
    { title: 'StarClan Legend', min: 2200 },
  ];
  let idx = 0;
  for (let i = 0; i < tiers.length; i++) {
    if (xp >= tiers[i].min) idx = i;
  }
  const current = tiers[idx];
  const next = tiers[idx + 1] || null;
  const pct = next
    ? Math.min(100, Math.round(((xp - current.min) / (next.min - current.min)) * 100))
    : 100;
  return {
    title: current.title,
    xp,
    nextTitle: next ? next.title : null,
    nextXp: next ? next.min : current.min,
    pct,
  };
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyChallengeLevel(dateKey = getTodayDateKey()): AdventureLevel {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) % 9973;
  }
  // Rotate across all 12 distinct mini-games!
  return ADVENTURE_LEVELS[hash % ADVENTURE_LEVELS.length];
}

export function getRealmById(id: string): RealmInfo {
  return REALMS.find((r) => r.id === id) || REALMS[0];
}

export function getGameTypeLabel(type: MiniGameType, _lang: LangMode = 'en'): string {
  switch (type) {
    case 'leap':
      return 'Flappy Cat';
    case 'match':
      return 'Herb Match-3';
    case 'catch':
      return 'Berry Ninja';
    case 'duel':
      return 'Bubble Shooter';
    case 'clinic':
      return 'Suika Merge';
    case 'bubble':
      return 'Block Blast';
    case 'memory':
      return '2048 Gems';
    case 'rhythm':
      return 'Piano Tiles';
    case 'treasure':
      return 'Cat Snake';
    case 'bake':
      return 'Potion Sort';
    case 'constellation':
      return 'Brick Breaker';
    case 'flower':
      return 'Mouse Bonk';
    case 'swim':
      return 'PDST Swim';
    case 'dive':
      return 'Alpha Diving';
    case 'slingshot':
      return 'Yarn Slingshot';
    default:
      return 'Warrior Game';
  }
}
