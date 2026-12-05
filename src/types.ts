export type ClanName =
  | 'ThunderClan'
  | 'RiverClan'
  | 'WindClan'
  | 'ShadowClan'
  | 'SkyClan';

export type CatRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface ClanConfig {
  name: ClanName;
  icon: string;
  primary: string;
  secondary: string;
  bgTop: string;
  bgMid: string;
  border: string;
  badgeBg: string;
  badgeText: string;
  elementMove: string;
  elementFx: string;
  desc: string;
  bgImage: string;
}

export type CatCoatBuild = 'sleek' | 'fluffy' | 'shaggy' | 'broad';
export type CatCoatPattern =
  | 'tabby'
  | 'solid'
  | 'calico'
  | 'tortie'
  | 'bicolor'
  | 'dappled'
  | 'dorsal';

export interface WarriorCat {
  id: string;
  name: string;
  clan: ClanName;
  trait: string;
  bookNote: string;
  rarity: CatRarity;
  fur: string;
  dark: string;
  muzzle: string;
  eye: string;
  noseColor?: string;
  coat: CatCoatBuild;
  pattern: CatCoatPattern;
  feather?: boolean;
  scarRight?: boolean;
  crookedJaw?: boolean;
  herb?: boolean;
  noseScar?: boolean;
  eyeScar?: boolean;
  earNotch?: 'left' | 'right';
  darkEars?: boolean;
  blind?: boolean;
  holly?: boolean;
  lionMane?: boolean;
  flatFace?: boolean;
}

export interface WordPart {
  role: 'prefix' | 'base' | 'suffix' | string;
  text: string;
}

export type VocabCategory = 'prefix' | 'suffix' | 'synant' | 'context' | 'roots';

export interface VocabQuestion {
  id: string;
  tier: 1 | 2 | 3;
  cat: VocabCategory;
  skill: string;
  prompt: string;
  sentence: string;
  correctAnswer: string;
  wordDef?: string;
  distractors: string[];
  parts?: WordPart[];
  clueWords?: string;
  trapNote: string;
  swapSentence: string;
  trick: string;
}

export type SpellMode = 'sp-mc' | 'sp-type' | 'sp-tiles' | 'sp-fix';

export interface SpellQuestion {
  id: string;
  mode: SpellMode;
  tier: 1 | 2 | 3;
  word: string;
  def: string;
  syl: string;
  mis: [string, string, string];
  rule: string;
  cloze: string;
  misSentence: string;
}

export interface DenItem {
  id: string;
  icon: string;
  name: string;
  cost: number;
}

export interface RareDenRelic {
  id: string;
  icon: string;
  name: string;
  rarity: Exclude<CatRarity, 'common'>;
  description: string;
}

export interface BattleLootResult {
  enemyName: string;
  enemyRarity: CatRarity;
  bonusCoins: number;
  droppedRelic: RareDenRelic | null;
  jackpotBonus: boolean;
}

export interface EggType {
  id: string;
  icon: string;
  name: string;
  cost: number;
  kitIcon: string;
  kitName: string;
}

export interface HatchedKit {
  icon: string;
  name: string;
}

export interface ActiveEgg {
  id: string;
  progress: number;
}

export interface GameState {
  selectedClan: ClanName;
  selectedCatId: string;
  power: number;
  streak: number;
  coins: number;
  ownedFurniture: string[];
  ownedRelics: string[];
  activeEgg: ActiveEgg | null;
  hatchedKits: HatchedKit[];
  solvedIds: Record<string, boolean>;
}

export type ArenaView = 'quest' | 'spell' | 'battle' | 'den';

export type BattleMove = 'slash' | 'element' | 'heal';

export interface DetectiveLesson {
  kind: 'vocab' | 'spell';
  vocabQ?: VocabQuestion;
  spellQ?: SpellQuestion;
  chosenText: string;
  onContinue: () => void;
}
