import catHouseBlossomImg from '../assets/images/den_blossom_arch_pixar_1796599919276.jpg';
import catHouseOakImg from '../assets/images/den_stone_oak_pixar_1796599918055.jpg';
import catHouseStarclanImg from '../assets/images/den_starclan_arch_pixar_1796599921147.jpg';
import denBedCanopyImg from '../assets/images/den_bed_canopy_1796537010873.jpg';
import denBedCloudImg from '../assets/images/den_bed_cloud_1796537010439.jpg';
import denBowlToysImg from '../assets/images/den_bowl_toys_1796535603151.jpg';
import denGardenCatmintImg from '../assets/images/den_garden_catmint_1796535603090.jpg';
import denHerbLanternImg from '../assets/images/den_herb_lantern_1796535604032.jpg';
import denLightsChandelierImg from '../assets/images/den_lights_chandelier_1796537016796.jpg';
import denNestCozyImg from '../assets/images/den_nest_cozy_1796535600095.jpg';
import denPlantMoonpoolImg from '../assets/images/den_plant_moonpool_1796537013836.jpg';
import denTowerMoonImg from '../assets/images/den_tower_moon_1796537011067.jpg';
import denTowerOakImg from '../assets/images/den_tower_oak_1796535601486.jpg';
import denToyMusicboxImg from '../assets/images/den_toy_musicbox_1796537016096.jpg';
import ownerJessicaImg from '../assets/images/owner_jessica_1796537477126.jpg';
import pixarCatEatImg from '../assets/images/pixar_cat_eat_1796533536557.jpg';
import pixarCatHeroImg from '../assets/images/pixar_cat_hero_sit_1796599920459.jpg';
import pixarCatIdleImg from '../assets/images/pixar_cat_idle_1796533536949.jpg';
import pixarCatPlayImg from '../assets/images/pixar_cat_play_1796533537767.jpg';
import pixarCatSleepImg from '../assets/images/pixar_cat_sleep_1796533538895.jpg';
import pixarKittenBabyImg from '../assets/images/pixar_kitten_baby_1796537475738.jpg';
import realDiveJessicaImg from '../assets/images/jessica_alpha_dive_1796759670637.jpg';
import realJessicaPlayPoseImg from '../assets/images/jessica_pixar_play_1796712450880.jpg';
import realJessicaStandPoseImg from '../assets/images/jessica_pixar_stand_1796712448129.jpg';
import realSwimJessicaImg from '../assets/images/jessica_pdst_swim_1796759670572.jpg';
import realWalkCatJessicaImg from '../assets/images/jessica_pixar_walk_1796712453019.jpg';
import sceneGroomingSpaImg from '../assets/images/scene_grooming_spa_1796537483245.jpg';
import sceneParkPicnicImg from '../assets/images/scene_park_picnic_1796537480121.jpg';
import scenePetHospitalImg from '../assets/images/scene_pet_hospital_1796537479818.jpg';
import scenePetShopImg from '../assets/images/scene_pet_shop_1796537479887.jpg';

const sceneDiveJessicaImg = realDiveJessicaImg;
const sceneSwimJessicaImg = realSwimJessicaImg;
const sceneWalkCatJessicaImg = realWalkCatJessicaImg;

export const OWNER_JESSICA_IMG = ownerJessicaImg;
export const BABY_KITTEN_IMG = pixarKittenBabyImg;
export const PIXAR_CAT_IDLE_IMG = pixarCatIdleImg;
export const PIXAR_CAT_HERO_IMG = pixarCatHeroImg;
export const PIXAR_CAT_EAT_IMG = pixarCatEatImg;
export const PIXAR_CAT_PLAY_IMG = pixarCatPlayImg;
export const PIXAR_CAT_SLEEP_IMG = pixarCatSleepImg;
export const REAL_JESSICA_STAND_IMG = realJessicaStandPoseImg;
export const REAL_JESSICA_PLAY_IMG = realJessicaPlayPoseImg;
export const GAME_PLAY_COST = 10;

export type DenSceneId =
  | 'den'
  | 'swim'
  | 'dive'
  | 'walk'
  | 'hospital'
  | 'shop'
  | 'park'
  | 'spa';

export interface OutingSceneAction {
  id: string;
  emoji: string;
  label: string;
  cost: number;
  hungerGain?: number;
  joyGain?: number;
  energyGain?: number;
  cleanGain?: number;
  bondXp: number;
  bonusCoins?: number;
  healsIllness?: boolean;
  healsMuddy?: boolean;
  effect: 'heal' | 'eat' | 'play' | 'brush' | 'nap' | 'bubbles' | 'dance';
  jessicaLine: string;
  catReply: string;
}

export const DEN_CARE_COSTS = {
  play: 5,
  groom: 4,
  nap: 3,
  healEvent: 6,
} as const;

export interface DenOutingScene {
  id: Exclude<DenSceneId, 'den'>;
  name: string;
  shortName: string;
  emoji: string;
  subtitle: string;
  image: string;
  jessicaInScene?: boolean;
  jessicaGreeting: string;
  catSpot: { x: number; y: number };
  actions: OutingSceneAction[];
}

export const DEN_OUTING_SCENES: DenOutingScene[] = [
  {
    id: 'swim',
    name: 'PDST Swim Team with Jessica',
    shortName: 'PDST Swim',
    emoji: '🏊',
    subtitle: 'Train freestyle sprints, butterfly & 100m IM sets with Jessica and the PDST Swim Team!',
    image: sceneSwimJessicaImg,
    jessicaInScene: true,
    jessicaGreeting: 'Caps on, goggles down! Ready for our PDST Swim Team main set?',
    catSpot: { x: 0.78, y: 0.79 },
    actions: [
      {
        id: 'pdst_50free',
        emoji: '🏊',
        label: '50m Free Sprint',
        cost: 6,
        joyGain: 24,
        cleanGain: 22,
        bondXp: 6,
        effect: 'play',
        jessicaLine: 'Streamline off the block! Fast high-elbow freestyle and crisp flip turn — go PDST!',
        catReply: 'Zoom! New personal best split on the PDST pace clock!',
      },
      {
        id: 'pdst_50fly',
        emoji: '🦋',
        label: '50m Butterfly',
        cost: 7,
        joyGain: 28,
        energyGain: -4,
        cleanGain: 20,
        bondXp: 7,
        effect: 'bubbles',
        jessicaLine: 'Two-beat dolphin kick, chin low, drive the arms! Awesome PDST butterfly rhythm!',
        catReply: 'Whoosh! Smooth underwater dolphin kicks across the racing lane!',
      },
      {
        id: 'pdst_100im',
        emoji: '⏱️',
        label: '100m IM Relay',
        cost: 8,
        joyGain: 30,
        bondXp: 8,
        effect: 'dance',
        jessicaLine: 'Fly, Back, Breast, Free! Strong walls and fast finish for PDST Swim Team!',
        catReply: 'Touch the pad! PDST Swim Team cheered our fastest IM relay split!',
      },
    ],
  },
  {
    id: 'dive',
    name: 'Alpha Diving with Jessica',
    shortName: 'Alpha Diving',
    emoji: '🏅',
    subtitle: 'Practice official 201C, 104C, 103C & 401B springboard dives with Alpha Diving!',
    image: sceneDiveJessicaImg,
    jessicaInScene: true,
    jessicaGreeting: 'Step up to the 1m Duraflex board! Let’s hit our hurdle and rip our Alpha Diving list!',
    catSpot: { x: 0.76, y: 0.78 },
    actions: [
      {
        id: 'dive_201c',
        emoji: '🔄',
        label: '201C · Back Tuck',
        cost: 6,
        joyGain: 26,
        cleanGain: 22,
        bondXp: 7,
        effect: 'play',
        jessicaLine: '201C Back Dive Tuck (DD 1.5)! Tall arm swing, lift off the board, tight tuck, RIP entry!',
        catReply: 'SPLASHLESS RIP! The Alpha Diving judges flashed 9.0s on our 201C!',
      },
      {
        id: 'dive_104c',
        emoji: '🌀',
        label: '104C · Fwd 2 Tuck',
        cost: 8,
        joyGain: 34,
        bondXp: 9,
        effect: 'dance',
        jessicaLine: '104C Forward Double Somersault Tuck (DD 2.2)! Big hurdle, fast spin, spot the water, RIP!',
        catReply: 'DOUBLE SOMERSAULT NAILED! Straight vertical rip entry — 9.5 from the judges!',
      },
      {
        id: 'dive_103c',
        emoji: '🤸',
        label: '103C · Fwd 1½ Tuck',
        cost: 6,
        joyGain: 26,
        cleanGain: 20,
        bondXp: 7,
        effect: 'bubbles',
        jessicaLine: '103C Forward 1½ Somersaults Tuck (DD 1.6)! Kick out tall and punch straight into the bubbles!',
        catReply: 'Clean 103C head-first rip! Zero splash in the Alpha Diving well!',
      },
      {
        id: 'dive_401b',
        emoji: '📐',
        label: '401B · Inward Pike',
        cost: 7,
        joyGain: 28,
        energyGain: 6,
        bondXp: 8,
        effect: 'heal',
        jessicaLine: '401B Inward Dive Pike (DD 1.5)! Sharp folded pike, snap open vertical, toes pointed!',
        catReply: 'So crisp! Alpha Diving coach gave our 401B Inward Pike a huge cheer!',
      },
    ],
  },
  {
    id: 'walk',
    name: 'Cat Walk with Jessica',
    shortName: 'Cat Walk',
    emoji: '🦮',
    subtitle: 'Stroll on a cozy leash down the cherry-blossom path right beside Jessica!',
    image: sceneWalkCatJessicaImg,
    jessicaInScene: true,
    jessicaGreeting: 'What a sunny afternoon for our cat walk! Look at all the pink blossoms!',
    catSpot: { x: 0.68, y: 0.83 },
    actions: [
      {
        id: 'walk_stroll',
        emoji: '🦮',
        label: 'Sakura Path Stroll',
        cost: 5,
        joyGain: 22,
        bondXp: 5,
        effect: 'play',
        jessicaLine: 'Step by step! You walk so nicely on your little harness!',
        catReply: 'Trot, trot! Walking right beside Jessica makes me feel so proud!',
      },
      {
        id: 'walk_daisies',
        emoji: '🌼',
        label: 'Sniff Meadow Daisies',
        cost: 6,
        joyGain: 24,
        hungerGain: 10,
        bondXp: 6,
        effect: 'eat',
        jessicaLine: 'Ooh, sniff the sunny daisies and have a little trail snack!',
        catReply: 'Sniff, sniff... sweet spring flowers and yummy trail treats!',
      },
      {
        id: 'walk_jog',
        emoji: '🐾',
        label: 'Happy Park Jog',
        cost: 7,
        joyGain: 28,
        bondXp: 7,
        effect: 'dance',
        jessicaLine: 'Let’s jog together under the falling sakura petals — wheee!',
        catReply: 'Zoom! Best afternoon walk ever with Jessica!',
      },
    ],
  },
  {
    id: 'hospital',
    name: 'Whisker Pet Hospital',
    shortName: 'Pet Hospital',
    emoji: '🏥',
    subtitle: 'Visit the friendly vet with Jessica for checkups & soothing herb medicine.',
    image: scenePetHospitalImg,
    jessicaGreeting: 'Don’t worry, little kitty! Jessica is right here for your gentle checkup!',
    catSpot: { x: 0.50, y: 0.78 },
    actions: [
      {
        id: 'vet_stethoscope',
        emoji: '🩺',
        label: 'Heartbeat Checkup',
        cost: 6,
        joyGain: 14,
        bondXp: 5,
        effect: 'heal',
        jessicaLine: 'Thump-thump! The doctor says your heart is super strong!',
        catReply: 'Purrrr! That stethoscope tickles my fur!',
      },
      {
        id: 'vet_medicine',
        emoji: '🌿',
        label: 'Healing Herb Drops',
        cost: 8,
        joyGain: 20,
        energyGain: 15,
        bondXp: 8,
        healsIllness: true,
        effect: 'heal',
        jessicaLine: 'Here’s sweet catmint & honey medicine — all better in seconds!',
        catReply: 'Mrrrow! I feel 100% healthy and bouncy again!',
      },
      {
        id: 'vet_sticker',
        emoji: '🏅',
        label: 'Brave Cat Treat',
        cost: 6,
        joyGain: 18,
        bondXp: 5,
        effect: 'dance',
        jessicaLine: 'You were the bravest cat at the hospital! Here’s a gold paw treat!',
        catReply: 'Yay! Thank you, Jessica! Let’s celebrate!',
      },
    ],
  },
  {
    id: 'shop',
    name: 'Paws & Purrs Pet Shop',
    shortName: 'Pet Shop',
    emoji: '🛍️',
    subtitle: 'Go shopping with Jessica for delicious salmon tins, berry milk & fun toys!',
    image: scenePetShopImg,
    jessicaGreeting: 'Ooh, look at all the yummy cat food and toys! Pick your favorite!',
    catSpot: { x: 0.52, y: 0.84 },
    actions: [
      {
        id: 'shop_salmon',
        emoji: '🥫',
        label: 'Salmon Feast Tin',
        cost: 7,
        hungerGain: 34,
        joyGain: 16,
        bondXp: 5,
        effect: 'eat',
        jessicaLine: 'Jessica picked out a fresh golden salmon tin just for you!',
        catReply: 'Nom nom! Best cat food store in the whole town!',
      },
      {
        id: 'shop_milk',
        emoji: '🥛',
        label: 'Berry Cream Milk',
        cost: 10,
        hungerGain: 45,
        joyGain: 28,
        bondXp: 10,
        effect: 'eat',
        jessicaLine: 'A special bottle of sweet Berry Cream Milk for my best friend!',
        catReply: 'Purrrr! Pink milk whiskers — thank you, Jessica!',
      },
      {
        id: 'shop_toys',
        emoji: '🪶',
        label: 'Feather Toy Basket',
        cost: 8,
        joyGain: 24,
        bondXp: 5,
        effect: 'play',
        jessicaLine: 'Catch the feather wand! Look at all the colorful yarn balls!',
        catReply: 'Wheee! Can we take this yarn basket home, Jessica?',
      },
    ],
  },
  {
    id: 'park',
    name: 'Blossom Park Picnic',
    shortName: 'Blossom Park',
    emoji: '🌸',
    subtitle: 'Stroll beneath pink sakura trees, chase butterflies & share a picnic with Jessica!',
    image: sceneParkPicnicImg,
    jessicaGreeting: 'What a sunny day! Let’s share snacks and chase butterflies together!',
    catSpot: { x: 0.56, y: 0.82 },
    actions: [
      {
        id: 'park_butterflies',
        emoji: '🦋',
        label: 'Butterfly Chase',
        cost: 6,
        joyGain: 26,
        bondXp: 6,
        effect: 'play',
        jessicaLine: 'Look! Golden butterflies are dancing over the daisy meadow!',
        catReply: 'Boing! I almost caught one with my fluffy paws!',
      },
      {
        id: 'park_picnic',
        emoji: '🧺',
        label: 'Picnic Basket Snack',
        cost: 8,
        hungerGain: 30,
        joyGain: 18,
        bondXp: 6,
        effect: 'eat',
        jessicaLine: 'Jessica packed warm honey biscuits and fresh fish treats in the basket!',
        catReply: 'Yummy! Picnics with Jessica are my favorite thing ever!',
      },
      {
        id: 'park_nap',
        emoji: '🌼',
        label: 'Sunbeam Blanket Nap',
        cost: 5,
        energyGain: 38,
        joyGain: 14,
        bondXp: 5,
        effect: 'nap',
        jessicaLine: 'Pink sakura petals are floating down like soft snow... sweet dreams!',
        catReply: 'Zzz... warm sunshine and cherry blossoms...',
      },
    ],
  },
  {
    id: 'spa',
    name: 'Fluffy Bubble Spa',
    shortName: 'Bubble Spa',
    emoji: '🛁',
    subtitle: 'Enjoy a warm lavender bubble soak, golden brushing & rubber-ducky splashes!',
    image: sceneGroomingSpaImg,
    jessicaGreeting: 'Bubble bath time! Don’t worry, the water is nice and warm!',
    catSpot: { x: 0.50, y: 0.84 },
    actions: [
      {
        id: 'spa_bubbles',
        emoji: '🫧',
        label: 'Warm Bubble Bath',
        cost: 8,
        cleanGain: 45,
        joyGain: 18,
        bondXp: 7,
        healsMuddy: true,
        effect: 'bubbles',
        jessicaLine: 'Pop the rainbow soap bubbles with the little yellow ducky!',
        catReply: 'Splash! Okay, warm bubbles are actually super fun!',
      },
      {
        id: 'spa_brush',
        emoji: '🪮',
        label: 'Fluffy Towel & Brush',
        cost: 6,
        cleanGain: 30,
        joyGain: 22,
        bondXp: 6,
        effect: 'brush',
        jessicaLine: 'Now a warm pink towel wrap and gentle golden brushing!',
        catReply: 'Purrrrr... I’m as soft and round as a marshmallow cloud!',
      },
      {
        id: 'spa_mist',
        emoji: '💐',
        label: 'Lavender Mist & Bow',
        cost: 7,
        cleanGain: 25,
        joyGain: 20,
        bondXp: 5,
        effect: 'dance',
        jessicaLine: 'Ta-da! You smell like fresh lavender and look like a superstar!',
        catReply: 'Sparkle! Ready for a photo with Jessica!',
      },
    ],
  },
];

export type CatHouseSlot = 'bed' | 'tower' | 'rug' | 'lights' | 'toy' | 'plant';

export interface DecorPosition {
  x: number; // normalized 0..1 across Den canvas width
  y: number; // normalized 0..1 across Den canvas height
}

/**
 * Every single non-rug Den Decor item has its own 100% unique Pixar 3D illustration —
 * zero repeated silhouettes or color-tinted clones!
 */
export const DEN_ITEM_IMAGES: Record<string, string> = {
  moss_nest: denNestCozyImg,
  rose_canopy_bed: denBedCanopyImg,
  starclan_hammock: denBedCloudImg,
  birch_scratcher: denTowerOakImg,
  moonbeam_perch: denTowerMoonImg,
  herb_shelf: denHerbLanternImg,
  starlight_chandelier: denLightsChandelierImg,
  milk_fish_bowl: denBowlToysImg,
  butterfly_music_box: denToyMusicboxImg,
  catmint_pot: denGardenCatmintImg,
  moonpool_fountain: denPlantMoonpoolImg,
};

/**
 * Smoothly migrates any legacy duplicate decor IDs from earlier localStorage saves
 * into our distinct unique items so players never lose a purchased piece.
 */
export const LEGACY_DECOR_ID_MAP: Record<string, string> = {
  marigold_cushion: 'rose_canopy_bed',
  blossom_tower: 'moonbeam_perch',
  firefly_garland: 'starlight_chandelier',
  yarn_feather_toy: 'butterfly_music_box',
};

export function normalizeDecorId(id: string | null | undefined): string | null {
  if (!id) return null;
  return LEGACY_DECOR_ID_MAP[id] || id;
}

export const DEFAULT_DECOR_POSITIONS: Record<CatHouseSlot, DecorPosition> = {
  lights: { x: 0.24, y: 0.25 },
  tower: { x: 0.16, y: 0.78 },
  rug: { x: 0.52, y: 0.83 },
  bed: { x: 0.30, y: 0.84 },
  toy: { x: 0.76, y: 0.84 },
  plant: { x: 0.86, y: 0.77 },
};

export interface CatHouseTheme {
  id: string;
  name: string;
  subtitle: string;
  cost: number;
  image: string;
  accent: string;
}

export interface CatHouseDecorItem {
  id: string;
  name: string;
  slot: CatHouseSlot;
  cost: number;
  description: string;
}

export interface CatHouseState {
  activeThemeId: string;
  ownedThemeIds: string[];
  ownedDecorIds: string[];
  placedDecor: Record<CatHouseSlot, string | null>;
  decorPositions: Record<CatHouseSlot, DecorPosition>;
  guestCatIds: string[];
  petHearts: number;
  petCare: PetCareState;
}

export const CAT_HOUSE_SLOT_LABELS: Record<CatHouseSlot, string> = {
  bed: 'Cozy Nest',
  tower: 'Cat Tower',
  rug: 'Floor Rug',
  lights: 'Wall & Lights',
  toy: 'Toys & Treats',
  plant: 'Garden Corner',
};

export const CAT_HOUSE_THEMES: CatHouseTheme[] = [
  {
    id: 'oak_den',
    name: 'Sunlit Oak Hollow',
    subtitle: 'Warm curved oak walls overlooking the sunlit forest.',
    cost: 0,
    image: catHouseOakImg,
    accent: '#b4690e',
  },
  {
    id: 'blossom_den',
    name: 'Blossom Cottage Den',
    subtitle: 'Pastel rose-cream walls with blooming cherry blossoms by the stream.',
    cost: 45,
    image: catHouseBlossomImg,
    accent: '#d94b75',
  },
  {
    id: 'starclan_den',
    name: 'StarClan Moon Loft',
    subtitle: 'Glowing violet wood with constellations and a Silverpelt moon window.',
    cost: 75,
    image: catHouseStarclanImg,
    accent: '#6d4c9c',
  },
];

export const CAT_HOUSE_ITEMS: CatHouseDecorItem[] = [
  // Cozy Beds & Nests (3 completely distinct 3D beds)
  {
    id: 'moss_nest',
    name: 'Mossy Feather Nest',
    slot: 'bed',
    cost: 0,
    description: 'Soft forest moss woven with warm golden oak leaves and feathers.',
  },
  {
    id: 'rose_canopy_bed',
    name: 'Rose Blossom Canopy Bed',
    slot: 'bed',
    cost: 45,
    description: 'Carved wooden rose-arch bed with fairy lights and a plush heart pillow.',
  },
  {
    id: 'starclan_hammock',
    name: 'StarClan Cloud Cradle',
    slot: 'bed',
    cost: 75,
    description: 'Dreamy tufted cloud bed hung with glowing golden moons and silver stars.',
  },

  // Cat Towers & Perches (2 completely distinct 3D towers)
  {
    id: 'birch_scratcher',
    name: 'Oak Lookout Cat Tower',
    slot: 'tower',
    cost: 35,
    description: 'Woodland oak climbing tree with woven rope posts and a cozy hideout.',
  },
  {
    id: 'moonbeam_perch',
    name: 'Moonbeam Crescent Perch',
    slot: 'tower',
    cost: 80,
    description: 'Lavender velvet crescent-moon tower with silver-birch trunks and dangling stars.',
  },

  // Floor Rugs (3 completely distinct painterly rugs)
  {
    id: 'daisy_rug',
    name: 'Woven Daisy Rug',
    slot: 'rug',
    cost: 25,
    description: 'Sunny cream braided rug stitched with meadow daisies all around.',
  },
  {
    id: 'heart_petal_rug',
    name: 'Rose Heart Rug',
    slot: 'rug',
    cost: 45,
    description: 'Plush rose-pink heart-patterned rug soft enough for biscuit kneading.',
  },
  {
    id: 'silverpelt_rug',
    name: 'Silverpelt Star Rug',
    slot: 'rug',
    cost: 65,
    description: 'Deep twilight velvet rug embroidered with golden StarClan constellations.',
  },

  // Wall & Ceiling Lights (2 completely distinct 3D wall/hanging fixtures)
  {
    id: 'herb_shelf',
    name: 'Spottedleaf’s Herb Shelf',
    slot: 'lights',
    cost: 40,
    description: 'Carved wooden wall shelf with dried herbs, honey jars, and a firefly lantern.',
  },
  {
    id: 'starlight_chandelier',
    name: 'Starlight Crystal Chandelier',
    slot: 'lights',
    cost: 70,
    description: 'Hanging crescent-moon vine chandelier sparkling with crystal stars.',
  },

  // Toys & Treats (2 completely distinct 3D interactive toys)
  {
    id: 'milk_fish_bowl',
    name: 'Sweet Milk & Yarn Basket',
    slot: 'toy',
    cost: 0,
    description: 'Painted milk and trout bowls paired with a bouncy basket of yarn.',
  },
  {
    id: 'butterfly_music_box',
    name: 'Butterfly Music Box',
    slot: 'toy',
    cost: 55,
    description: 'Jeweled wind-up cat-paw music box with fluttering golden butterflies.',
  },

  // Garden Corner (2 completely distinct 3D nature pieces)
  {
    id: 'catmint_pot',
    name: 'Potted Catmint & Marigolds',
    slot: 'plant',
    cost: 25,
    description: 'Fresh fragrant catmint and sunny marigolds in a woodland pot.',
  },
  {
    id: 'moonpool_fountain',
    name: 'Mini Moonpool Fountain',
    slot: 'plant',
    cost: 75,
    description: 'Tiered mossy rock waterfall cascading with glowing sky-blue StarClan water.',
  },
];

export type GrowthStageId = 'kit' | 'apprentice' | 'young_warrior' | 'adult';

export interface GrowthStageInfo {
  id: GrowthStageId;
  title: string;
  minXp: number;
  nextXp: number | null;
  catScale: number;
  rewardCoins: number;
  storyTitle: string;
  storyText: string;
  milestoneNote: string;
}

export const GROWTH_STAGES: GrowthStageInfo[] = [
  {
    id: 'kit',
    title: 'Tiny Baby Kit',
    minXp: 0,
    nextXp: 350,
    catScale: 0.72,
    rewardCoins: 15,
    storyTitle: 'Jessica Meets Her Tiny Baby Kit!',
    storyText:
      'Jessica gently tucked a tiny, round-eyed baby kitten into a warm mossy nest! Feed, play, read i-Ready stories, and visit the Pet Shop, Blossom Park, and Pet Hospital with Jessica to slowly raise your little kitten strong.',
    milestoneNote: 'Adorable baby kitten — tiny paws and huge sparkling eyes!',
  },
  {
    id: 'apprentice',
    title: 'Playful Apprentice',
    minXp: 350,
    nextXp: 900,
    catScale: 0.80,
    rewardCoins: 25,
    storyTitle: 'Growing Up: Playful Apprentice!',
    storyText:
      'After lots of loving care and reading practice, Jessica claps with joy — your tiny baby kitten has sprouted into a sleek, bouncy Apprentice cat! Taller ears and faster paws mean even bigger leaps at the park and den!',
    milestoneNote: 'Outgrew baby fluff — now a lively young cat!',
  },
  {
    id: 'young_warrior',
    title: 'Young Warrior',
    minXp: 900,
    nextXp: 1800,
    catScale: 0.90,
    rewardCoins: 35,
    storyTitle: 'Rising Young Warrior!',
    storyText:
      'Jessica beams with pride as her fluffy friend becomes a brave Young Warrior! Together you two love shopping for gourmet salmon, playing bubbles at the spa, and mastering i-Ready reading challenges.',
    milestoneNote: 'Glossy fur, confident stride, and a shining heart!',
  },
  {
    id: 'adult',
    title: 'Adult Warrior',
    minXp: 1800,
    nextXp: null,
    catScale: 1.0,
    rewardCoins: 60,
    storyTitle: 'Jessica’s Full-Grown Adult Cat!',
    storyText:
      'Jessica gives her majestic, full-grown Adult Warrior Cat the biggest hug! From a tiny baby kitten to a strong, healthy adult cat, they will stay happy and safe beside Jessica forever.',
    milestoneNote: 'Fully grown Adult Cat — forever healthy & loved by Jessica!',
  },
];

export function getGrowthStage(bondXp: number): {
  current: GrowthStageInfo;
  next: GrowthStageInfo | null;
  pct: number;
  stageIndex: number;
} {
  let idx = 0;
  for (let i = GROWTH_STAGES.length - 1; i >= 0; i--) {
    if (bondXp >= GROWTH_STAGES[i].minXp) {
      idx = i;
      break;
    }
  }
  const current = GROWTH_STAGES[idx];
  const next = idx < GROWTH_STAGES.length - 1 ? GROWTH_STAGES[idx + 1] : null;
  const pct = next
    ? Math.min(100, Math.round(((bondXp - current.minXp) / (next.minXp - current.minXp)) * 100))
    : 100;
  return { current, next, pct, stageIndex: idx };
}

export type DenEventKind = 'cold' | 'thorn' | 'tummy' | 'muddy' | 'gift' | 'butterfly';

export interface DenLifeEvent {
  kind: DenEventKind;
  isIllness: boolean;
  emoji: string;
  title: string;
  shortBanner: string;
  story: string;
  remedyLabel: string;
  remedyHerb: string;
  healedLine: string;
  bondXp: number;
  bonusCoins: number;
}

export const DEN_LIFE_EVENTS: DenLifeEvent[] = [
  {
    kind: 'cold',
    isIllness: true,
    emoji: '🤧',
    title: 'Leaf-bare Sniffles!',
    shortBanner: 'Achoo! Caught a tiny cold — give Catmint Tea!',
    story:
      'A chilly forest breeze drifted through the hollow, and your cat caught a mild case of the sniffles! A warm cup of Medicine Cat Catmint Tea will clear it right up.',
    remedyLabel: 'Buy Catmint Tea',
    remedyHerb: 'Warm Catmint Herb Tea',
    healedLine: 'Ahhh, warm catmint! My nose feels all better already!',
    bondXp: 9,
    bonusCoins: 0,
  },
  {
    kind: 'thorn',
    isIllness: true,
    emoji: '🩹',
    title: 'Bramble Thorn in Paw!',
    shortBanner: 'Ouch! Tiny thorn in paw — apply Marigold Balm!',
    story:
      'While pouncing through the woodland ferns, a tiny bramble thorn poked a soft paw pad. Gently remove it and dab soothing golden Marigold Poultice!',
    remedyLabel: 'Buy Marigold Balm',
    remedyHerb: 'Golden Marigold Poultice',
    healedLine: 'Purrrr! My paw feels completely healed — thank you!',
    bondXp: 9,
    bonusCoins: 0,
  },
  {
    kind: 'tummy',
    isIllness: true,
    emoji: '🍵',
    title: 'Grumbly Berry Tummy!',
    shortBanner: 'Tummy ache — sip Honey & Chamomile!',
    story:
      'Too many sweet forest berries gave your little cat a grumbly tummy! A gentle sip of Honey & Chamomile tea from Spottedleaf’s herb shelf will soothe it fast.',
    remedyLabel: 'Buy Honey Chamomile',
    remedyHerb: 'Honey & Chamomile Elixir',
    healedLine: 'Mmm, sweet honey! My tummy is cozy and happy again!',
    bondXp: 9,
    bonusCoins: 0,
  },
  {
    kind: 'muddy',
    isIllness: true,
    emoji: '🫧',
    title: 'Muddy Puddle Paws!',
    shortBanner: 'Splashed in mud — time for a warm Bubble Bath!',
    story:
      'Rain puddles outside the den were way too fun to resist! Now fluffy paws are speckled with woodland mud — time for a gentle warm bubble brush!',
    remedyLabel: 'Give Warm Bubble Bath',
    remedyHerb: 'Lavender Soap & Soft Brush',
    healedLine: 'Sparkly clean! My fur smells like fresh lavender!',
    bondXp: 8,
    bonusCoins: 0,
  },
  {
    kind: 'gift',
    isIllness: false,
    emoji: '🎁',
    title: 'StarClan Moss Parcel!',
    shortBanner: 'A Clanmate left a cozy Moss Parcel in your Den!',
    story:
      'A friendly ThunderClan patrol left a ribbon-tied moss parcel right by the den entrance! Inside is fresh soft moss and sweet catnip leaves.',
    remedyLabel: 'Open Cozy Parcel',
    remedyHerb: 'Clanmate Moss Gift',
    healedLine: 'Whoa! Soft new moss bedding and fresh catnip from our Clan!',
    bondXp: 6,
    bonusCoins: 0,
  },
  {
    kind: 'butterfly',
    isIllness: false,
    emoji: '🦋',
    title: 'Shimmering Luna Moth Visit!',
    shortBanner: 'A rare glowing Luna Moth flew into the Den!',
    story:
      'A glowing pale-green Luna Moth fluttered through the sunlit window and danced right above your cat’s nose! Making a wish together brings StarClan warmth.',
    remedyLabel: 'Make a StarClan Wish',
    remedyHerb: 'StarClan Wish',
    healedLine: 'Wheee! That glowing butterfly tickled my whiskers!',
    bondXp: 7,
    bonusCoins: 0,
  },
];

export interface PetLifeLogEntry {
  id: string;
  emoji: string;
  title: string;
  detail: string;
}

export interface PetCareState {
  hunger: number; // 0..100 (Fullness)
  happiness: number; // 0..100 (Joy)
  energy: number; // 0..100 (Rest)
  cleanliness: number; // 0..100 (Glossy Fur)
  bondXp: number;
  lastUpdatedAt: number;
  seenGrowthStages?: GrowthStageId[];
  lifeLog?: PetLifeLogEntry[];
}

export interface PetFoodItem {
  id: string;
  name: string;
  emoji: string;
  cost: number;
  hungerGain: number;
  joyGain: number;
  bondXp: number;
  bowlColor: string;
}

export const PET_FOODS: PetFoodItem[] = [
  {
    id: 'mouse_nibbles',
    name: 'Forest Nibbles',
    emoji: '🍖',
    cost: 4,
    hungerGain: 22,
    joyGain: 8,
    bondXp: 3,
    bowlColor: '#d97706',
  },
  {
    id: 'river_trout',
    name: 'Fresh River Trout',
    emoji: '🐟',
    cost: 8,
    hungerGain: 42,
    joyGain: 18,
    bondXp: 6,
    bowlColor: '#38bdf8',
  },
  {
    id: 'berry_milk',
    name: 'Berry Cream Milk',
    emoji: '🥛',
    cost: 12,
    hungerGain: 34,
    joyGain: 28,
    bondXp: 9,
    bowlColor: '#f472b6',
  },
  {
    id: 'starclan_feast',
    name: 'StarClan Feast',
    emoji: '✨',
    cost: 20,
    hungerGain: 100,
    joyGain: 40,
    bondXp: 14,
    bowlColor: '#fbbf24',
  },
];

export const DEFAULT_PET_CARE: PetCareState = {
  hunger: 82,
  happiness: 85,
  energy: 90,
  cleanliness: 88,
  bondXp: 0,
  lastUpdatedAt: Date.now(),
  seenGrowthStages: [],
  lifeLog: [],
};

export function getPetBondInfo(bondXp: number): { level: number; title: string; pct: number } {
  const level = Math.floor(bondXp / 60) + 1;
  const pct = Math.round(((bondXp % 60) / 60) * 100);
  const titles = [
    'New Friend',
    'Cozy Buddy',
    'Loyal Companion',
    'Bestie Cat',
    'Clan Soulmate',
    'StarClan Beloved',
  ];
  const title = titles[Math.min(titles.length - 1, Math.floor((level - 1) / 2))];
  return { level, title, pct };
}

export function applyGentlePetDecay(care: PetCareState, now = Date.now()): PetCareState {
  const hoursPassed = Math.max(0, (now - (care.lastUpdatedAt || now)) / (1000 * 60 * 60));
  if (hoursPassed < 0.25) return care;
  const drop = Math.min(45, Math.floor(hoursPassed * 4));
  return {
    ...care,
    hunger: Math.max(30, care.hunger - drop),
    happiness: Math.max(35, care.happiness - Math.floor(drop * 0.7)),
    cleanliness: Math.max(40, care.cleanliness - Math.floor(drop * 0.5)),
    energy: Math.min(100, care.energy + Math.floor(drop * 0.6)),
    lastUpdatedAt: now,
  };
}

export const DEFAULT_CAT_HOUSE: CatHouseState = {
  activeThemeId: 'oak_den',
  ownedThemeIds: ['oak_den'],
  ownedDecorIds: ['moss_nest', 'milk_fish_bowl'],
  placedDecor: {
    bed: 'moss_nest',
    tower: null,
    rug: null,
    lights: null,
    toy: 'milk_fish_bowl',
    plant: null,
  },
  decorPositions: { ...DEFAULT_DECOR_POSITIONS },
  guestCatIds: [],
  petHearts: 0,
  petCare: DEFAULT_PET_CARE,
};

export const CAT_HOUSE_PURR_LINES: string[] = [
  'Purr... this den is the coziest place in all the Clans!',
  'Thank you for taking such good care of me!',
  'Mrrrow! Wave the feather wand again!',
  'This smells like fresh catmint and sunshine!',
  'StarClan smiles on our warm little home!',
  'Purr-fect! I love hanging out with my Clanmates here!',
  'Yum! My belly is so happy right now!',
];

export function getCatHouseTheme(id: string): CatHouseTheme {
  return CAT_HOUSE_THEMES.find((t) => t.id === id) || CAT_HOUSE_THEMES[0];
}
