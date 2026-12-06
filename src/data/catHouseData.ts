import catHouseBlossomImg from '../assets/images/cat_house_blossom_den_1796532020659.jpg';
import catHouseOakImg from '../assets/images/cat_house_oak_den_1796532017521.jpg';
import catHouseStarclanImg from '../assets/images/cat_house_starclan_den_1796532020055.jpg';
import denBowlToysImg from '../assets/images/den_bowl_toys_1796535603151.jpg';
import denGardenCatmintImg from '../assets/images/den_garden_catmint_1796535603090.jpg';
import denHerbLanternImg from '../assets/images/den_herb_lantern_1796535604032.jpg';
import denNestCozyImg from '../assets/images/den_nest_cozy_1796535600095.jpg';
import denTowerOakImg from '../assets/images/den_tower_oak_1796535601486.jpg';

export type CatHouseSlot = 'bed' | 'tower' | 'rug' | 'lights' | 'toy' | 'plant';

export interface DecorPosition {
  x: number; // normalized 0..1 across Den canvas width
  y: number; // normalized 0..1 across Den canvas height
}

export const DEN_PROP_IMAGES = {
  bed: denNestCozyImg,
  tower: denTowerOakImg,
  plant: denGardenCatmintImg,
  toy: denBowlToysImg,
  lights: denHerbLanternImg,
} as const;

export const DEFAULT_DECOR_POSITIONS: Record<CatHouseSlot, DecorPosition> = {
  lights: { x: 0.24, y: 0.27 },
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
  previewFilter?: string;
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
  // Cozy Beds / Nests
  {
    id: 'moss_nest',
    name: 'Mossy Feather Nest',
    slot: 'bed',
    cost: 0,
    description: 'Soft forest moss lined with warm wren feathers.',
  },
  {
    id: 'marigold_cushion',
    name: 'Marigold Plush Cushion',
    slot: 'bed',
    cost: 30,
    description: 'Golden-petal velvet pillow that smells like sunshine.',
  },
  {
    id: 'rose_canopy_bed',
    name: 'Rose Blossom Canopy Bed',
    slot: 'bed',
    cost: 55,
    description: 'Dreamy pink petal canopy bed fit for a Clan leader.',
  },
  {
    id: 'starclan_hammock',
    name: 'StarClan Cloud Bed',
    slot: 'bed',
    cost: 85,
    description: 'Fluffy silver-starlit cloud cushion blessed by StarClan.',
  },

  // Cat Trees & Perches
  {
    id: 'birch_scratcher',
    name: 'Birch Scratching Post',
    slot: 'tower',
    cost: 35,
    description: 'Smooth birch post wrapped in twine with a dangling leaf toy.',
  },
  {
    id: 'blossom_tower',
    name: 'Flower Vine Cat Tower',
    slot: 'tower',
    cost: 60,
    description: 'Two-story blooming sakura tower with a sunny lookout perch.',
  },
  {
    id: 'moonbeam_perch',
    name: 'Moonbeam Treehouse Perch',
    slot: 'tower',
    cost: 90,
    description: 'Crescent-moon velvet tower sparkling with silver stars.',
  },

  // Floor Rugs
  {
    id: 'daisy_rug',
    name: 'Woven Daisy Rug',
    slot: 'rug',
    cost: 25,
    description: 'Sunny cream rug stitched with white daisies around the edge.',
  },
  {
    id: 'heart_petal_rug',
    name: 'Rose Heart Rug',
    slot: 'rug',
    cost: 45,
    description: 'Plush rose-pink heart rug soft enough for afternoon naps.',
  },
  {
    id: 'silverpelt_rug',
    name: 'Silverpelt Star Rug',
    slot: 'rug',
    cost: 70,
    description: 'Deep twilight velvet rug embroidered with golden constellations.',
  },

  // Wall & Ceiling Lights
  {
    id: 'firefly_garland',
    name: 'Firefly Fairy Garland',
    slot: 'lights',
    cost: 30,
    description: 'Warm glowing fairy lights woven along forest ivy.',
  },
  {
    id: 'herb_shelf',
    name: 'Spottedleaf’s Herb Shelf',
    slot: 'lights',
    cost: 50,
    description: 'Carved wooden wall shelf with lavender, marigold, and honey jars.',
  },
  {
    id: 'starlight_chandelier',
    name: 'Starlight Crystal Chandelier',
    slot: 'lights',
    cost: 80,
    description: 'Shimmering golden moon-and-star lantern hanging from above.',
  },

  // Toys & Treats
  {
    id: 'yarn_feather_toy',
    name: 'Yarn Ball & Feather Wand',
    slot: 'toy',
    cost: 20,
    description: 'Bouncy berry yarn ball paired with a shimmering feather wand.',
  },
  {
    id: 'milk_fish_bowl',
    name: 'Sweet Milk & Trout Bowl',
    slot: 'toy',
    cost: 35,
    description: 'Painted ceramic bowls filled with warm milk and RiverClan treats.',
  },
  {
    id: 'butterfly_music_box',
    name: 'Butterfly Music Box',
    slot: 'toy',
    cost: 65,
    description: 'Enchanted wind-up box with spinning golden butterflies.',
  },

  // Garden Corner
  {
    id: 'catmint_pot',
    name: 'Potted Catmint & Marigolds',
    slot: 'plant',
    cost: 25,
    description: 'Fresh fragrant catmint and bright marigolds in a painted pot.',
  },
  {
    id: 'moonpool_fountain',
    name: 'Mini Moonpool Fountain',
    slot: 'plant',
    cost: 75,
    description: 'Glowing crystal rock fountain rippling with silvery StarClan water.',
  },
];

export interface PetCareState {
  hunger: number; // 0..100 (Fullness)
  happiness: number; // 0..100 (Joy)
  energy: number; // 0..100 (Rest)
  cleanliness: number; // 0..100 (Glossy Fur)
  bondXp: number;
  lastUpdatedAt: number;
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
    cost: 0,
    hungerGain: 22,
    joyGain: 8,
    bondXp: 8,
    bowlColor: '#d97706',
  },
  {
    id: 'river_trout',
    name: 'Fresh River Trout',
    emoji: '🐟',
    cost: 8,
    hungerGain: 42,
    joyGain: 18,
    bondXp: 16,
    bowlColor: '#38bdf8',
  },
  {
    id: 'berry_milk',
    name: 'Berry Cream Milk',
    emoji: '🥛',
    cost: 12,
    hungerGain: 34,
    joyGain: 28,
    bondXp: 20,
    bowlColor: '#f472b6',
  },
  {
    id: 'starclan_feast',
    name: 'StarClan Feast',
    emoji: '✨',
    cost: 20,
    hungerGain: 100,
    joyGain: 40,
    bondXp: 35,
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
  'Mrrrow! Toss the yarn ball again!',
  'This smells like fresh catmint and sunshine!',
  'StarClan smiles on our warm little home!',
  'Purr-fect! I love hanging out with my Clanmates here!',
  'Yum! My belly is so happy right now!',
];

export function getCatHouseTheme(id: string): CatHouseTheme {
  return CAT_HOUSE_THEMES.find((t) => t.id === id) || CAT_HOUSE_THEMES[0];
}
