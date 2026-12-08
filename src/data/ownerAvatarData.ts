export type OwnerHairStyleId =
  | 'bob_bangs'
  | 'twin_buns'
  | 'long_straight'
  | 'ponytail'
  | 'twin_braids'
  | 'wavy_curls';

export type OwnerHairColorId =
  | 'espresso'
  | 'chestnut'
  | 'honey_brown'
  | 'sakura_pink'
  | 'lavender_star';

export type OwnerSkinToneId = 'porcelain' | 'warm_ivory' | 'honey_tan' | 'golden_caramel';

export type OwnerTopId =
  | 'white_tee'
  | 'black_tee'
  | 'pink_cardigan'
  | 'sailor_stripe'
  | 'star_hoodie'
  | 'daisy_sweater'
  | 'mint_blouse'
  | 'starclan_jacket';

export type OwnerBottomId =
  | 'denim_flare'
  | 'black_flare'
  | 'cream_wide'
  | 'plaid_skirt'
  | 'sakura_skirt'
  | 'denim_overalls'
  | 'cargo_joggers';

export type OwnerAccessoryId =
  | 'none'
  | 'cat_ears'
  | 'pink_bow'
  | 'daisy_clip'
  | 'star_beret';

export interface OwnerProfile {
  initialized: boolean;
  name: string;
  hairStyle: OwnerHairStyleId;
  hairColor: OwnerHairColorId;
  skinTone: OwnerSkinToneId;
  topId: OwnerTopId;
  bottomId: OwnerBottomId;
  accessoryId: OwnerAccessoryId;
  ownedHairStyles: OwnerHairStyleId[];
  ownedHairColors: OwnerHairColorId[];
  ownedTops: OwnerTopId[];
  ownedBottoms: OwnerBottomId[];
  ownedAccessories: OwnerAccessoryId[];
  customPhotoUrl?: string;
}

export interface HairStyleOption {
  id: OwnerHairStyleId;
  name: string;
  subtitle: string;
  cost: number;
  starterFree?: boolean;
}

export interface HairColorOption {
  id: OwnerHairColorId;
  name: string;
  base: string;
  highlight: string;
  shadow: string;
  cost: number;
  starterFree?: boolean;
}

export interface SkinToneOption {
  id: OwnerSkinToneId;
  name: string;
  base: string;
  shade: string;
  blush: string;
}

export interface WardrobeTopOption {
  id: OwnerTopId;
  name: string;
  tag: string;
  description: string;
  swatch: string;
  accent: string;
  cost: number;
  isBasic?: boolean;
}

export interface WardrobeBottomOption {
  id: OwnerBottomId;
  name: string;
  tag: string;
  description: string;
  swatch: string;
  accent: string;
  cost: number;
  isBasic?: boolean;
}

export interface WardrobeAccessoryOption {
  id: OwnerAccessoryId;
  name: string;
  description: string;
  swatch: string;
  cost: number;
}

export const OWNER_HAIR_STYLES: HairStyleOption[] = [
  {
    id: 'bob_bangs',
    name: 'Cute Bob & Bangs',
    subtitle: 'Classic chin-length bob with sweet straight bangs',
    cost: 0,
    starterFree: true,
  },
  {
    id: 'ponytail',
    name: 'Bouncy Ponytail',
    subtitle: 'High playful ponytail with soft wispy bangs',
    cost: 25,
  },
  {
    id: 'twin_buns',
    name: 'Space Twin Buns',
    subtitle: 'Adorable double buns with side face-framing wisps',
    cost: 30,
  },
  {
    id: 'long_straight',
    name: 'Silky Long Straight',
    subtitle: 'Flowing waist-length hair with neat bangs',
    cost: 35,
  },
  {
    id: 'twin_braids',
    name: 'Storybook Braids',
    subtitle: 'Two cozy woven braids tied with pastel ribbons',
    cost: 40,
  },
  {
    id: 'wavy_curls',
    name: 'Princess Waves',
    subtitle: 'Fluffy fairytale curls that shimmer in sunlight',
    cost: 45,
  },
];

export const OWNER_HAIR_COLORS: HairColorOption[] = [
  {
    id: 'espresso',
    name: 'Midnight Black',
    base: '#231c28',
    highlight: '#493c54',
    shadow: '#120d16',
    cost: 0,
    starterFree: true,
  },
  {
    id: 'chestnut',
    name: 'Warm Chestnut',
    base: '#4e3124',
    highlight: '#7c503c',
    shadow: '#301d15',
    cost: 0,
    starterFree: true,
  },
  {
    id: 'honey_brown',
    name: 'Honey Caramel',
    base: '#8d5b34',
    highlight: '#bd8556',
    shadow: '#613c1f',
    cost: 20,
  },
  {
    id: 'sakura_pink',
    name: 'Sakura Rose',
    base: '#d96c99',
    highlight: '#f7a5c8',
    shadow: '#a8446e',
    cost: 35,
  },
  {
    id: 'lavender_star',
    name: 'StarClan Lavender',
    base: '#7a5cc7',
    highlight: '#b49af0',
    shadow: '#523996',
    cost: 40,
  },
];

export const OWNER_SKIN_TONES: SkinToneOption[] = [
  {
    id: 'porcelain',
    name: 'Porcelain Peach',
    base: '#ffe2ce',
    shade: '#f2bfa1',
    blush: '#ff94a8',
  },
  {
    id: 'warm_ivory',
    name: 'Warm Ivory',
    base: '#f9d4b4',
    shade: '#e2ad84',
    blush: '#f48999',
  },
  {
    id: 'honey_tan',
    name: 'Sunlit Honey',
    base: '#dfab82',
    shade: '#be8359',
    blush: '#e37786',
  },
  {
    id: 'golden_caramel',
    name: 'Golden Caramel',
    base: '#b87d56',
    shade: '#8f5a38',
    blush: '#cf6475',
  },
];

export const OWNER_TOPS: WardrobeTopOption[] = [
  {
    id: 'white_tee',
    name: 'Classic White T-Shirt',
    tag: 'Basic · Free',
    description: 'Crisp everyday white cotton tee — pairs with everything!',
    swatch: '#ffffff',
    accent: '#e2d9ce',
    cost: 0,
    isBasic: true,
  },
  {
    id: 'black_tee',
    name: 'Classic Black T-Shirt',
    tag: 'Basic · Free',
    description: 'Cool everyday black cotton tee with subtle minimalist collar.',
    swatch: '#26232c',
    accent: '#484252',
    cost: 0,
    isBasic: true,
  },
  {
    id: 'pink_cardigan',
    name: 'Cat-Paw Knit Cardigan',
    tag: 'Cozy',
    description: 'Soft sakura-pink button cardigan with a tiny gold cat-paw pin.',
    swatch: '#f6a8c4',
    accent: '#fff4f8',
    cost: 25,
  },
  {
    id: 'sailor_stripe',
    name: 'Striped Cloud Sweater',
    tag: 'Casual',
    description: 'Comfy cream-and-navy striped crewneck sweatshirt.',
    swatch: '#f8f4ed',
    accent: '#3b4e76',
    cost: 30,
  },
  {
    id: 'star_hoodie',
    name: 'Starlight Cat Hoodie',
    tag: 'Cute',
    description: 'Plush lavender hoodie printed with a glowing StarClan crescent.',
    swatch: '#a78bfa',
    accent: '#fde68a',
    cost: 35,
  },
  {
    id: 'daisy_sweater',
    name: 'Sunny Daisy Knit',
    tag: 'Spring',
    description: 'Butter-yellow cropped knit sweater embroidered with white daisies.',
    swatch: '#fde073',
    accent: '#ffffff',
    cost: 35,
  },
  {
    id: 'mint_blouse',
    name: 'Mint Ribbon Blouse',
    tag: 'Sweet',
    description: 'Puff-sleeve pastel mint blouse with a silky neck bow.',
    swatch: '#9ae2c7',
    accent: '#2c8a67',
    cost: 40,
  },
  {
    id: 'starclan_jacket',
    name: 'StarClan Denim Jacket',
    tag: 'Deluxe',
    description: 'Sparkly cropped twilight jacket over a starry tee.',
    swatch: '#5b5ea6',
    accent: '#fbbf24',
    cost: 55,
  },
];

export const OWNER_BOTTOMS: WardrobeBottomOption[] = [
  {
    id: 'denim_flare',
    name: 'Classic Denim Flare Pants',
    tag: 'Basic · Free',
    description: 'Everyday soft sky-blue bell-bottom flare jeans — super stylish!',
    swatch: '#6b94c7',
    accent: '#4a6fa0',
    cost: 0,
    isBasic: true,
  },
  {
    id: 'black_flare',
    name: 'Chic Black Flare Pants',
    tag: 'Flare',
    description: 'Sleek high-waisted black flare trousers for effortless cool.',
    swatch: '#2a2633',
    accent: '#4b4559',
    cost: 20,
  },
  {
    id: 'cream_wide',
    name: 'Cream Wide-Leg Pants',
    tag: 'Comfy',
    description: 'Warm oat-cream flowy wide-leg pants with a cute stitched belt.',
    swatch: '#efe4d4',
    accent: '#cbb79c',
    cost: 25,
  },
  {
    id: 'plaid_skirt',
    name: 'Rose Plaid Pleated Skirt',
    tag: 'Preppy',
    description: 'Classic academy pleated skirt with cozy knee-high white socks.',
    swatch: '#d96b93',
    accent: '#fde6ef',
    cost: 30,
  },
  {
    id: 'sakura_skirt',
    name: 'Sakura Tulle Skirt',
    tag: 'Dreamy',
    description: 'Fluffy layered blossom-pink tulle skirt that twirls as you walk.',
    swatch: '#f7b2cd',
    accent: '#ffffff',
    cost: 35,
  },
  {
    id: 'cargo_joggers',
    name: 'Sage Pocket Joggers',
    tag: 'Sporty',
    description: 'Adventure-ready sage green cargo pants with side pockets.',
    swatch: '#79a892',
    accent: '#4e7a65',
    cost: 35,
  },
  {
    id: 'denim_overalls',
    name: 'Starlight Flare Overalls',
    tag: 'Deluxe',
    description: 'Cute indigo denim flare overalls with golden star buttons.',
    swatch: '#5273a8',
    accent: '#facc15',
    cost: 45,
  },
];

export const OWNER_ACCESSORIES: WardrobeAccessoryOption[] = [
  {
    id: 'none',
    name: 'No Hair Accessory',
    description: 'Clean natural hair look.',
    swatch: '#e6dccf',
    cost: 0,
  },
  {
    id: 'pink_bow',
    name: 'Blush Silk Bow',
    description: 'Oversized soft pink ribbon clip.',
    swatch: '#f472b6',
    cost: 20,
  },
  {
    id: 'daisy_clip',
    name: 'Sunny Daisy Hairpin',
    description: 'Twin blooming woodland daisies.',
    swatch: '#facc15',
    cost: 20,
  },
  {
    id: 'cat_ears',
    name: 'Plush Cat-Ear Headband',
    description: 'Fluffy cat ears to match your Warrior Cat!',
    swatch: '#d94b75',
    cost: 25,
  },
  {
    id: 'star_beret',
    name: 'StarClan Beret Hat',
    description: 'Cozy lavender wool beret with a golden star badge.',
    swatch: '#6d4c9c',
    cost: 40,
  },
];

export const DEFAULT_OWNER_PROFILE: OwnerProfile = {
  initialized: false,
  name: 'Jessica',
  hairStyle: 'bob_bangs',
  hairColor: 'espresso',
  skinTone: 'porcelain',
  topId: 'white_tee',
  bottomId: 'denim_flare',
  accessoryId: 'none',
  ownedHairStyles: ['bob_bangs'],
  ownedHairColors: ['espresso', 'chestnut'],
  ownedTops: ['white_tee', 'black_tee'],
  ownedBottoms: ['denim_flare'],
  ownedAccessories: ['none'],
};

export function normalizeOwnerProfile(raw?: Partial<OwnerProfile> | null): OwnerProfile {
  if (!raw) return { ...DEFAULT_OWNER_PROFILE };
  const validName =
    typeof raw.name === 'string' && raw.name.trim().length > 0
      ? raw.name.trim().slice(0, 18)
      : 'Jessica';

  const hairStyle = OWNER_HAIR_STYLES.some((h) => h.id === raw.hairStyle)
    ? (raw.hairStyle as OwnerHairStyleId)
    : 'bob_bangs';
  const hairColor = OWNER_HAIR_COLORS.some((c) => c.id === raw.hairColor)
    ? (raw.hairColor as OwnerHairColorId)
    : 'espresso';
  const skinTone = OWNER_SKIN_TONES.some((s) => s.id === raw.skinTone)
    ? (raw.skinTone as OwnerSkinToneId)
    : 'porcelain';
  const topId = OWNER_TOPS.some((t) => t.id === raw.topId)
    ? (raw.topId as OwnerTopId)
    : 'white_tee';
  const bottomId = OWNER_BOTTOMS.some((b) => b.id === raw.bottomId)
    ? (raw.bottomId as OwnerBottomId)
    : 'denim_flare';
  const accessoryId = OWNER_ACCESSORIES.some((a) => a.id === raw.accessoryId)
    ? (raw.accessoryId as OwnerAccessoryId)
    : 'none';

  return {
    initialized: Boolean(raw.initialized),
    name: validName,
    hairStyle,
    hairColor,
    skinTone,
    topId,
    bottomId,
    accessoryId,
    ownedHairStyles: Array.from(
      new Set<OwnerHairStyleId>([
        'bob_bangs',
        hairStyle,
        ...(Array.isArray(raw.ownedHairStyles) ? raw.ownedHairStyles : []),
      ])
    ),
    ownedHairColors: Array.from(
      new Set<OwnerHairColorId>([
        'espresso',
        'chestnut',
        hairColor,
        ...(Array.isArray(raw.ownedHairColors) ? raw.ownedHairColors : []),
      ])
    ),
    ownedTops: Array.from(
      new Set<OwnerTopId>([
        'white_tee',
        'black_tee',
        topId,
        ...(Array.isArray(raw.ownedTops) ? raw.ownedTops : []),
      ])
    ),
    ownedBottoms: Array.from(
      new Set<OwnerBottomId>([
        'denim_flare',
        bottomId,
        ...(Array.isArray(raw.ownedBottoms) ? raw.ownedBottoms : []),
      ])
    ),
    ownedAccessories: Array.from(
      new Set<OwnerAccessoryId>([
        'none',
        accessoryId,
        ...(Array.isArray(raw.ownedAccessories) ? raw.ownedAccessories : []),
      ])
    ),
    customPhotoUrl:
      typeof raw.customPhotoUrl === 'string' && raw.customPhotoUrl.startsWith('data:image/')
        ? raw.customPhotoUrl
        : undefined,
  };
}

export function getHairColor(id: OwnerHairColorId): HairColorOption {
  return OWNER_HAIR_COLORS.find((c) => c.id === id) || OWNER_HAIR_COLORS[0];
}

export function getSkinTone(id: OwnerSkinToneId): SkinToneOption {
  return OWNER_SKIN_TONES.find((s) => s.id === id) || OWNER_SKIN_TONES[0];
}

/**
 * Replaces the default owner name "Jessica" in story/outing lines with the player's chosen name!
 */
export function personalizeOwnerText(text: string, ownerName: string): string {
  const safeName = ownerName.trim() || 'Jessica';
  if (safeName === 'Jessica') return text;
  return text.replace(/Jessica/g, safeName);
}
