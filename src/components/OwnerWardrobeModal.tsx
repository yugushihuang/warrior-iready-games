import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  Eye,
  FileText,
  Layers,
  Lock,
  Palette,
  RotateCcw,
  Scissors,
  Shirt,
  Sparkles,
  Target,
  User,
  X,
} from 'lucide-react';
import { ChangeEvent, useEffect, useState } from 'react';
import { AdventureProgress } from '../data/adventureData';
import {
  DEFAULT_READING_PROFILE,
  getScoreBandLabel,
  LearningPracticeMode,
  ReadingProfile,
} from '../data/ireadyReadingBank';
import {
  OWNER_ACCESSORIES,
  OWNER_BOTTOMS,
  OWNER_HAIR_COLORS,
  OWNER_HAIR_STYLES,
  OWNER_SKIN_TONES,
  OWNER_TOPS,
  OwnerAccessoryId,
  OwnerBottomId,
  OwnerHairColorId,
  OwnerHairStyleId,
  OwnerProfile,
  OwnerSkinToneId,
  OwnerTopId,
} from '../data/ownerAvatarData';
import { WarriorCat } from '../types';
import { playBattleSfx } from '../utils/audioAndIcon';
import { OWNER_BASE_ART, preloadOwnerBaseArt } from '../utils/ownerAvatarCompositor';
import { DressedCatPortrait } from './DressedCatPortrait';
import { InteractiveHairSalonModal } from './InteractiveHairSalonModal';
import { OwnerAvatar } from './OwnerAvatar';

export type OwnerShopCategory = 'hairStyle' | 'hairColor' | 'top' | 'bottom' | 'accessory';

interface OwnerWardrobeModalProps {
  mode: 'onboarding' | 'boutique';
  profile: OwnerProfile;
  readingProfile?: ReadingProfile;
  starCoins: number;
  activeCat: WarriorCat;
  equippedCatAccessories: AdventureProgress['equippedAccessories'];
  onCompleteOnboarding?: (
    draft: Pick<
      OwnerProfile,
      'name' | 'hairStyle' | 'hairColor' | 'skinTone' | 'topId' | 'bottomId' | 'accessoryId'
    > & {
      ireadyScore: number;
      practiceMode: LearningPracticeMode;
    }
  ) => void;
  onUpdateName?: (name: string) => void;
  onUpdateSkinTone?: (skinTone: OwnerSkinToneId) => void;
  onUpdateCustomPhoto?: (photoUrl: string | undefined) => void;
  onEquipOrBuyItem?: (category: OwnerShopCategory, itemId: string, cost: number) => void;
  onSalonComplete?: (xpEarned: number, subject: 'jessica' | 'cat') => void;
  onClose?: () => void;
}

const STARTER_TOP_IDS: OwnerTopId[] = ['white_tee', 'black_tee'];
const STARTER_BOTTOM_IDS: OwnerBottomId[] = ['denim_flare'];

function getHairPreviewArt(styleId: OwnerHairStyleId): string {
  switch (styleId) {
    case 'ponytail':
      return OWNER_BASE_ART.cardigan_plaid;
    case 'twin_buns':
      return OWNER_BASE_ART.stripe_blackflare;
    case 'long_straight':
    case 'wavy_curls':
      return OWNER_BASE_ART.hoodie_overalls;
    case 'twin_braids':
      return OWNER_BASE_ART.braids_sakura;
    case 'bob_bangs':
    default:
      return OWNER_BASE_ART.white_flare;
  }
}

export function OwnerWardrobeModal({
  mode,
  profile,
  readingProfile = DEFAULT_READING_PROFILE,
  starCoins,
  activeCat,
  equippedCatAccessories,
  onCompleteOnboarding,
  onUpdateName,
  onUpdateSkinTone,
  onUpdateCustomPhoto,
  onEquipOrBuyItem,
  onSalonComplete,
  onClose,
}: OwnerWardrobeModalProps) {
  const isOnboarding = mode === 'onboarding';

  // 2-step onboarding: Step 1 = i-Ready Score & Practice Mode, Step 2 = Character Look
  const [onboardingStep, setOnboardingStep] = useState<1 | 2>(1);
  const [draftScore, setDraftScore] = useState<number>(readingProfile.ireadyScore || 510);
  const [draftMode, setDraftMode] = useState<LearningPracticeMode>(
    readingProfile.practiceMode || 'mixed'
  );

  // Local draft used during first-visit onboarding (free initial customization!)
  const [draftName, setDraftName] = useState(profile.name || 'Jessica');
  const [draftSkin, setDraftSkin] = useState<OwnerSkinToneId>(profile.skinTone);
  const [draftHair, setDraftHair] = useState<OwnerHairStyleId>(profile.hairStyle);
  const [draftHairColor, setDraftHairColor] = useState<OwnerHairColorId>(profile.hairColor);
  const [draftTop, setDraftTop] = useState<OwnerTopId>(profile.topId);
  const [draftBottom, setDraftBottom] = useState<OwnerBottomId>(profile.bottomId);
  const [draftAccessory] = useState<OwnerAccessoryId>('none');

  // Boutique tab state, name editor, and live try-on preview for locked items!
  const [tab, setTab] = useState<'tops' | 'bottoms' | 'hair' | 'accessories'>('tops');
  const [boutiqueName, setBoutiqueName] = useState(profile.name || 'Jessica');
  const [tryOnOverride, setTryOnOverride] = useState<
    Partial<
      Pick<OwnerProfile, 'hairStyle' | 'hairColor' | 'topId' | 'bottomId' | 'accessoryId'>
    >
  >({});
  const [realSalonOpen, setRealSalonOpen] = useState(false);

  useEffect(() => {
    preloadOwnerBaseArt();
  }, []);

  const hasTryOn = Object.keys(tryOnOverride).length > 0;

  const previewProfile = isOnboarding
    ? {
        name: draftName.trim() || 'Jessica',
        skinTone: draftSkin,
        hairStyle: draftHair,
        hairColor: draftHairColor,
        topId: draftTop,
        bottomId: draftBottom,
        accessoryId: draftAccessory,
      }
    : {
        ...profile,
        ...tryOnOverride,
        name: boutiqueName.trim() || 'Jessica',
      };

  const handleFinishOnboarding = () => {
    playBattleSfx('victory');
    onCompleteOnboarding?.({
      name: draftName.trim() || 'Jessica',
      skinTone: draftSkin,
      hairStyle: draftHair,
      hairColor: draftHairColor,
      topId: draftTop,
      bottomId: draftBottom,
      accessoryId: 'none',
      ireadyScore: draftScore,
      practiceMode: draftMode,
    });
  };

  const handleCommitBoutiqueName = () => {
    const clean = boutiqueName.trim() || 'Jessica';
    setBoutiqueName(clean);
    if (clean !== profile.name) {
      playBattleSfx('correct');
      onUpdateName?.(clean);
    }
  };

  const handleItemAction = (
    category: OwnerShopCategory,
    itemId: string,
    cost: number,
    owned: boolean
  ) => {
    if (!owned && starCoins < cost) return;
    playBattleSfx(owned ? 'correct' : 'victory');
    setTryOnOverride({});
    onEquipOrBuyItem?.(category, itemId, owned ? 0 : cost);
  };

  const handleUploadRealPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUpdateCustomPhoto) return;
    const reader = new FileReader();
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) return;
      const img = new Image();
      img.onload = () => {
        const maxDim = 420;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const cw = Math.max(64, Math.round(img.width * scale));
        const ch = Math.max(64, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, cw, ch);
        const compressed = canvas.toDataURL('image/jpeg', 0.84);
        playBattleSfx('victory');
        onUpdateCustomPhoto(compressed);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      onClick={isOnboarding ? undefined : onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1524]/70 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-wardrobe-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#e6dccf] bg-[#faf6f0] text-[#292130] shadow-2xl"
      >
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ece3d6] bg-white px-5 py-3.5 sm:px-6">
          <div>
            <div className="text-xs font-bold text-[#6d4c9c]">
              {isOnboarding
                ? `Welcome to Warrior iReady Games · Step ${onboardingStep} of 2`
                : 'My Look & Fashion Boutique'}
            </div>
            <h2
              id="owner-wardrobe-title"
              className="font-display text-lg font-bold text-[#292130] sm:text-xl"
            >
              {isOnboarding
                ? onboardingStep === 1
                  ? 'Set Your i-Ready Reading Score & Practice Mode!'
                  : 'Choose Your Name & Starter Look!'
                : `${previewProfile.name}’s Wardrobe & Hair Salon`}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {isOnboarding && (
              <div className="flex items-center gap-1.5 rounded-xl bg-[#efe7dc] p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setOnboardingStep(1)}
                  className={`rounded-lg px-2.5 py-1 transition-colors ${
                    onboardingStep === 1
                      ? 'bg-[#1e7844] text-white'
                      : 'text-[#5d5368] hover:text-[#292130]'
                  }`}
                >
                  1. i-Ready Goal
                </button>
                <button
                  type="button"
                  onClick={() => setOnboardingStep(2)}
                  className={`rounded-lg px-2.5 py-1 transition-colors ${
                    onboardingStep === 2
                      ? 'bg-[#d94b75] text-white'
                      : 'text-[#5d5368] hover:text-[#292130]'
                  }`}
                >
                  2. My Look
                </button>
              </div>
            )}
            {!isOnboarding && (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#faf6f0] px-3 py-1.5 text-sm font-bold text-[#292130]">
                  <Sparkles className="h-4 w-4 text-[#c98617]" />
                  <span className="font-num">{starCoins}</span> Coins
                </span>
                <button
                  type="button"
                  onClick={() => {
                    handleCommitBoutiqueName();
                    onClose?.();
                  }}
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-[#292130] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#3f334a]"
                >
                  <X className="h-3.5 w-3.5" />
                  Done
                </button>
              </>
            )}
          </div>
        </div>

        {/* Main 2-Column Body */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[320px_1fr] lg:overflow-hidden">
          {/* Left Live Full-Body Dress-Up Stage */}
          <div className="flex flex-col items-center justify-between border-b border-[#ece3d6] bg-gradient-to-b from-[#fffaf2] via-[#fdf3e7] to-[#f7e7d8] p-5 lg:border-r lg:border-b-0">
            <div className="w-full text-center">
              <div className="font-display text-xl font-bold text-[#292130]">
                {previewProfile.name}
              </div>
              <div className="text-xs font-semibold text-[#6d4c9c]">
                Best Friend of {activeCat.name}
              </div>
            </div>

            {/* Full-Body Avatar + Active Warrior Cat standing together */}
            <div className="relative my-2 flex w-full flex-col items-center">
              {!isOnboarding && hasTryOn && (
                <div className="mb-1 flex items-center gap-2 rounded-full border border-[#d94b75]/35 bg-[#fff5f7] px-3 py-1 text-[11px] font-bold text-[#be3b62]">
                  <Eye className="h-3.5 w-3.5" />
                  <span>Trying On</span>
                  <button
                    type="button"
                    onClick={() => setTryOnOverride({})}
                    className="underline hover:text-[#292130]"
                  >
                    Reset
                  </button>
                </div>
              )}
              <div className="relative flex w-full items-end justify-center gap-1">
                <div
                  aria-hidden="true"
                  className="absolute bottom-2 h-8 w-56 rounded-full bg-[#c9a882]/35 blur-xs"
                />
                <OwnerAvatar
                  profile={previewProfile}
                  variant="full"
                  preferDollCompositor
                  className="relative z-10 h-68 w-50 sm:h-76 sm:w-56"
                />
                <div className="relative z-10 -ml-3 mb-2 shrink-0">
                  <DressedCatPortrait
                    cat={activeCat}
                    equipped={equippedCatAccessories}
                    className="h-22 w-22"
                  />
                </div>
              </div>
            </div>

            {/* Name Input Field */}
            <div className="w-full rounded-2xl border border-[#e6dccf] bg-white p-3 shadow-xs">
              <label
                htmlFor="owner-name-input"
                className="flex items-center gap-1.5 text-xs font-bold text-[#5d5368]"
              >
                <User className="h-3.5 w-3.5 text-[#d94b75]" />
                Your Name (Default: Jessica)
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="owner-name-input"
                  type="text"
                  maxLength={18}
                  value={isOnboarding ? draftName : boutiqueName}
                  onChange={(e) => {
                    if (isOnboarding) setDraftName(e.target.value);
                    else setBoutiqueName(e.target.value);
                  }}
                  onBlur={isOnboarding ? undefined : handleCommitBoutiqueName}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !isOnboarding) {
                      handleCommitBoutiqueName();
                    }
                  }}
                  placeholder="Jessica"
                  className="w-full rounded-xl border border-[#dfd3c3] bg-[#faf6f0] px-3 py-2 text-sm font-bold text-[#292130] focus:border-[#d94b75] focus:bg-white focus:outline-none"
                />
                {!isOnboarding && boutiqueName.trim() !== profile.name && (
                  <button
                    type="button"
                    onClick={handleCommitBoutiqueName}
                    className="shrink-0 whitespace-nowrap rounded-xl bg-[#2c8a67] px-3 py-2 text-xs font-bold text-white hover:bg-[#227154]"
                  >
                    Save
                  </button>
                )}
              </div>

              {!isOnboarding && onUpdateCustomPhoto && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-[#f0e6d8] pt-2.5">
                  <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#e6dccf] bg-[#faf6f0] px-2.5 py-1.5 text-[11px] font-bold text-[#292130] transition-colors hover:border-[#d94b75] hover:bg-[#fff5f7]">
                    <Camera className="h-3.5 w-3.5 text-[#d94b75]" />
                    <span>{profile.customPhotoUrl ? 'Change Real Photo' : 'Use Real Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadRealPhoto}
                      className="sr-only"
                    />
                  </label>
                  {profile.customPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        playBattleSfx('correct');
                        onUpdateCustomPhoto(undefined);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#e6dccf] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#5d5368] hover:bg-[#f4ede3]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset
                    </button>
                  )}
                </div>
              )}

              {!isOnboarding && (
                <button
                  type="button"
                  onClick={() => {
                    playBattleSfx('correct');
                    setRealSalonOpen(true);
                  }}
                  className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#d94b75] px-3 py-2 text-xs font-bold text-white shadow-xs transition-transform hover:bg-[#be3b62] active:scale-[0.98]"
                >
                  <Scissors className="h-3.5 w-3.5 text-[#fde68a]" />
                  Play Real Hair Salon (Cut · Wash · Dry)
                </button>
              )}
            </div>
          </div>

          {/* Right Customizer / Boutique Panel */}
          <div className="flex flex-col overflow-y-auto p-5 sm:p-6">
            {isOnboarding && onboardingStep === 1 ? (
              <div className="flex flex-1 flex-col justify-between gap-5">
                <div className="space-y-5">
                  {/* Question 1: What is your current i-Ready Reading score? */}
                  <div className="rounded-2xl border border-[#e6dccf] bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#1e7844]">
                        <Target className="h-4 w-4" />
                        1. What is your current i-Ready Reading Score?
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={360}
                          max={680}
                          value={draftScore}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (!Number.isNaN(val)) setDraftScore(val);
                          }}
                          onBlur={() =>
                            setDraftScore((s) => Math.max(360, Math.min(680, Math.round(s || 515))))
                          }
                          aria-label="Exact i-Ready Reading Score"
                          className="font-num w-18 rounded-xl border border-[#1e7844]/40 bg-[#e6f5ee] px-2 py-1 text-center text-sm font-bold text-[#14532d] focus:border-[#1e7844] focus:outline-none"
                        />
                        <span className="text-xs font-bold text-[#14532d]">
                          {getScoreBandLabel(draftScore)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3">
                      <input
                        type="range"
                        min={360}
                        max={660}
                        step={1}
                        value={Math.max(360, Math.min(660, draftScore))}
                        onChange={(e) => setDraftScore(Number(e.target.value))}
                        aria-label="Current i-Ready Reading Score"
                        className="h-2.5 w-full cursor-pointer accent-[#1e7844]"
                      />
                      <div className="mt-1 flex justify-between text-[11px] font-semibold text-[#7f748c]">
                        <span>362 (Gr. K)</span>
                        <span>434 (Gr. 1)</span>
                        <span>489 (Gr. 2)</span>
                        <span>545 (Gr. 3)</span>
                        <span>579+ (Gr. 4–5)</span>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
                      {[
                        { score: 410, label: '410', sub: 'Grade K' },
                        { score: 465, label: '465', sub: 'Grade 1' },
                        { score: 515, label: '515', sub: 'Grade 2' },
                        { score: 550, label: '550', sub: 'Grade 3' },
                        { score: 585, label: '585', sub: 'Grade 4' },
                        { score: 615, label: '615', sub: 'Grade 5+' },
                      ].map((p) => {
                        const selected = Math.abs(draftScore - p.score) <= 12;
                        return (
                          <button
                            key={p.score}
                            type="button"
                            onClick={() => {
                              playBattleSfx('correct');
                              setDraftScore(p.score);
                            }}
                            className={`rounded-xl border px-2 py-2 text-center transition-colors ${
                              selected
                                ? 'border-[#1e7844] bg-[#eefaf3] text-[#14532d]'
                                : 'border-[#e6dccf] bg-[#faf6f0] text-[#5d5368] hover:border-[#1e7844]/50'
                            }`}
                          >
                            <div className="font-num text-sm font-bold">{p.label}</div>
                            <div className="text-[11px] font-medium">{p.sub}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Question 2: What do you want to practice? */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#6d4c9c]">
                        2. What do you want to practice? (You can switch anytime!)
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {[
                        {
                          id: 'informational' as const,
                          title: 'Informational Text Reading',
                          desc: '3-page real-world passages & “Tap ONE sentence” text evidence.',
                          accent: '#1e7844',
                          Icon: FileText,
                        },
                        {
                          id: 'literature' as const,
                          title: 'Literature Reading',
                          desc: '3-page stories with character feelings, theme & evidence.',
                          accent: '#6d4c9c',
                          Icon: BookOpen,
                        },
                        {
                          id: 'vocabulary' as const,
                          title: 'Vocabulary & Word Power',
                          desc: 'i-Ready words, spelling tiles, word parts & context clues.',
                          accent: '#d94b75',
                          Icon: Sparkles,
                        },
                        {
                          id: 'mixed' as const,
                          title: 'All i-Ready Mix',
                          desc: 'Mixes Informational, Literature & Vocabulary across games and cat chats!',
                          accent: '#b4690e',
                          Icon: Layers,
                        },
                      ].map(({ id, title, desc, accent, Icon }) => {
                        const selected = draftMode === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => {
                              playBattleSfx('correct');
                              setDraftMode(id);
                            }}
                            className={`flex items-start gap-3 rounded-2xl border-2 p-3.5 text-left transition-all ${
                              selected
                                ? 'border-[#1e7844] bg-[#eefaf3]'
                                : 'border-[#e6dccf] bg-white hover:border-[#1e7844]/45'
                            }`}
                          >
                            <div
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                              style={{ backgroundColor: accent }}
                            >
                              <Icon className="h-4.5 w-4.5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1 text-xs font-bold text-[#292130]">
                                <span>{title}</span>
                                {selected && <Check className="h-4 w-4 shrink-0 text-[#1e7844]" />}
                              </div>
                              <p className="mt-0.5 text-[11px] leading-snug text-[#5d5368]">
                                {desc}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Step 1 Next Button */}
                <div className="border-t border-[#ece3d6] pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      playBattleSfx('correct');
                      setOnboardingStep(2);
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1e7844] px-6 py-3.5 text-base font-bold text-white shadow-sm transition-transform hover:bg-[#166035] active:scale-[0.99]"
                  >
                    Next: Choose Your Name &amp; Look
                    <ArrowRight className="h-5 w-5" />
                  </button>
                </div>
              </div>
            ) : isOnboarding ? (
              <div className="flex flex-1 flex-col justify-between gap-5">
                <div className="space-y-5">
                  {/* 1. Skin Tone */}
                  <div>
                    <div className="text-xs font-bold text-[#6d4c9c]">1. Skin Tone</div>
                    <div className="mt-2 flex flex-wrap gap-2.5">
                      {OWNER_SKIN_TONES.map((tone) => {
                        const selected = draftSkin === tone.id;
                        return (
                          <button
                            key={tone.id}
                            type="button"
                            onClick={() => {
                              playBattleSfx('correct');
                              setDraftSkin(tone.id);
                            }}
                            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                              selected
                                ? 'border-[#d94b75] bg-[#fff5f7] text-[#292130]'
                                : 'border-[#e6dccf] bg-white text-[#5d5368] hover:border-[#d94b75]/50'
                            }`}
                          >
                            <span
                              className="h-5 w-5 rounded-full border border-black/15"
                              style={{ backgroundColor: tone.base }}
                            />
                            {tone.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. Starter Hairstyle (Free first choice!) */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#6d4c9c]">
                        2. Starter Hairstyle (Free First Pick!)
                      </span>
                      <span className="text-[11px] font-medium text-[#7f748c]">
                        Switching to new styles later costs Star Coins
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {OWNER_HAIR_STYLES.map((style) => {
                        const selected = draftHair === style.id;
                        return (
                          <button
                            key={style.id}
                            type="button"
                            onClick={() => {
                              playBattleSfx('correct');
                              setDraftHair(style.id);
                            }}
                            className={`flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-colors ${
                              selected
                                ? 'border-[#d94b75] bg-[#fff5f7]'
                                : 'border-[#e6dccf] bg-white hover:border-[#d94b75]/50'
                            }`}
                          >
                            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[#e6dccf] bg-[#fffaf2]">
                              <img
                                src={getHairPreviewArt(style.id)}
                                alt={style.name}
                                className="h-full w-full object-cover object-[50%_10%] scale-[1.22]"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1 text-xs font-bold text-[#292130]">
                                <span className="truncate">{style.name}</span>
                                {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#d94b75]" />}
                              </div>
                              <div className="mt-0.5 line-clamp-1 text-[11px] text-[#6d6278]">
                                {style.subtitle}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. Starter Hair Color */}
                  <div>
                    <div className="text-xs font-bold text-[#6d4c9c]">
                      3. Starter Hair Color (Free First Pick!)
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {OWNER_HAIR_COLORS.map((hc) => {
                        const selected = draftHairColor === hc.id;
                        return (
                          <button
                            key={hc.id}
                            type="button"
                            onClick={() => {
                              playBattleSfx('correct');
                              setDraftHairColor(hc.id);
                            }}
                            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                              selected
                                ? 'border-[#d94b75] bg-[#fff5f7] text-[#292130]'
                                : 'border-[#e6dccf] bg-white text-[#5d5368] hover:border-[#d94b75]/50'
                            }`}
                          >
                            <span
                              className="h-5 w-5 rounded-full border border-black/15"
                              style={{ backgroundColor: hc.base }}
                            />
                            {hc.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 4. Free Basic Starter Outfit (White Tee / Black Tee + Basic Denim Flare Pants) */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#6d4c9c]">
                        4. Starter Basics (Included Free!)
                      </span>
                      <span className="text-[11px] font-medium text-[#7f748c]">
                        More sweaters, skirts &amp; flare pants in the Boutique!
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {OWNER_TOPS.filter((t) => STARTER_TOP_IDS.includes(t.id)).map((top) => {
                        const selected = draftTop === top.id;
                        return (
                          <button
                            key={top.id}
                            type="button"
                            onClick={() => {
                              playBattleSfx('correct');
                              setDraftTop(top.id);
                            }}
                            className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                              selected
                                ? 'border-[#d94b75] bg-[#fff5f7]'
                                : 'border-[#e6dccf] bg-white hover:border-[#d94b75]/50'
                            }`}
                          >
                            <span
                              className="h-7 w-7 shrink-0 rounded-lg border border-black/15"
                              style={{ backgroundColor: top.swatch }}
                            />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-[#292130]">
                                {top.name}
                              </div>
                              <div className="text-[11px] font-semibold text-[#2c8a67]">
                                Free Basic
                              </div>
                            </div>
                          </button>
                        );
                      })}

                      {OWNER_BOTTOMS.filter((b) => STARTER_BOTTOM_IDS.includes(b.id)).map(
                        (bottom) => (
                          <button
                            key={bottom.id}
                            type="button"
                            onClick={() => setDraftBottom(bottom.id)}
                            className="flex items-center gap-2.5 rounded-xl border border-[#2c8a67] bg-[#f4fbf7] p-2.5 text-left"
                          >
                            <span
                              className="h-7 w-7 shrink-0 rounded-lg border border-black/15"
                              style={{ backgroundColor: bottom.swatch }}
                            />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-[#292130]">
                                {bottom.name}
                              </div>
                              <div className="text-[11px] font-semibold text-[#2c8a67]">
                                Free Basic Flare
                              </div>
                            </div>
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>

                {/* Step 2 Back + Start Adventure Primary CTA */}
                <div className="flex flex-wrap items-center gap-3 border-t border-[#ece3d6] pt-4">
                  <button
                    type="button"
                    onClick={() => setOnboardingStep(1)}
                    className="inline-flex items-center gap-1.5 rounded-2xl border border-[#e6dccf] bg-white px-4 py-3.5 text-sm font-bold text-[#5d5368] hover:bg-[#f4ede3]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleFinishOnboarding}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#d94b75] px-6 py-3.5 text-base font-bold text-white shadow-sm transition-transform hover:bg-[#be3b62] active:scale-[0.99]"
                  >
                    <Sparkles className="h-5 w-5 text-[#fde68a]" />
                    Start Adventure as {previewProfile.name}!
                  </button>
                </div>
              </div>
            ) : (
              /* BOUTIQUE MODE: Full Wardrobe Shop & Hair Salon */
              <div className="flex flex-1 flex-col">
                {/* Boutique Category Tabs */}
                <div className="mb-4 flex flex-wrap items-center gap-1 rounded-xl bg-[#efe7dc] p-1">
                  {[
                    { id: 'tops' as const, label: 'Tops & Tees', Icon: Shirt },
                    { id: 'bottoms' as const, label: 'Flare Pants & Skirts', Icon: Palette },
                    { id: 'hair' as const, label: 'Hair Salon', Icon: Scissors },
                    { id: 'accessories' as const, label: 'Hair Accessories', Icon: Sparkles },
                  ].map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTab(id)}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm ${
                        tab === id
                          ? 'bg-white text-[#292130] shadow-xs'
                          : 'text-[#5d5368] hover:text-[#292130]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {label}
                    </button>
                  ))}
                </div>

                {/* TAB 1: TOPS */}
                {tab === 'tops' && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {OWNER_TOPS.map((item) => {
                      const owned = profile.ownedTops.includes(item.id);
                      const active = profile.topId === item.id;
                      const canAfford = starCoins >= item.cost;
                      return (
                        <div
                          key={item.id}
                          className={`flex flex-col justify-between rounded-2xl border p-3.5 transition-colors ${
                            active
                              ? 'border-[#d94b75] bg-[#fff5f7]'
                              : 'border-[#e6dccf] bg-white'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-black/10 shadow-xs"
                              style={{
                                background: `linear-gradient(135deg, ${item.swatch} 60%, ${item.accent} 100%)`,
                              }}
                            >
                              <Shirt
                                className="h-5 w-5"
                                style={{
                                  color:
                                    item.swatch === '#23202a' || item.swatch === '#1f1d24'
                                      ? '#ffffff'
                                      : '#292130',
                                }}
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <h3 className="font-display text-sm font-bold text-[#292130]">
                                  {item.name}
                                </h3>
                                {item.cost === 0 && (
                                  <span className="text-[11px] font-bold text-[#2c8a67]">
                                    Basic
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-[#5d5368]">{item.description}</p>
                            </div>
                          </div>

                          <div className="mt-3 flex items-center gap-2">
                            {owned ? (
                              <button
                                type="button"
                                disabled={active && !tryOnOverride.topId}
                                onClick={() => handleItemAction('top', item.id, 0, true)}
                                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                                  active && !tryOnOverride.topId
                                    ? 'bg-[#e6f5ee] text-[#175941]'
                                    : 'bg-[#292130] text-white hover:bg-[#3f334a]'
                                }`}
                              >
                                {active && !tryOnOverride.topId && <Check className="h-3.5 w-3.5" />}
                                {active && !tryOnOverride.topId ? 'Wearing' : 'Wear'}
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    playBattleSfx('correct');
                                    setTryOnOverride((prev) => ({ ...prev, topId: item.id }));
                                  }}
                                  className={`inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors ${
                                    tryOnOverride.topId === item.id
                                      ? 'border-[#d94b75] bg-[#fff5f7] text-[#d94b75]'
                                      : 'border-[#e6dccf] bg-[#faf6f0] text-[#5d5368] hover:border-[#d94b75]'
                                  }`}
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  Try
                                </button>
                                <button
                                  type="button"
                                  disabled={!canAfford}
                                  onClick={() => handleItemAction('top', item.id, item.cost, false)}
                                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#d94b75] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#be3b62] disabled:bg-[#d6cbbd] disabled:text-[#7f748c]"
                                >
                                  {!canAfford && <Lock className="h-3.5 w-3.5" />}
                                  Buy ({item.cost}c)
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* TAB 2: BOTTOMS (FLARE PANTS, SKIRTS, OVERALLS, JOGGERS) */}
                {tab === 'bottoms' && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {OWNER_BOTTOMS.map((item) => {
                      const owned = profile.ownedBottoms.includes(item.id);
                      const active = profile.bottomId === item.id;
                      const canAfford = starCoins >= item.cost;
                      return (
                        <div
                          key={item.id}
                          className={`flex flex-col justify-between rounded-2xl border p-3.5 transition-colors ${
                            active
                              ? 'border-[#d94b75] bg-[#fff5f7]'
                              : 'border-[#e6dccf] bg-white'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-black/10 shadow-xs"
                              style={{
                                background: `linear-gradient(135deg, ${item.swatch} 60%, ${item.accent} 100%)`,
                              }}
                            >
                              <span className="text-[10px] font-bold text-white drop-shadow-xs">
                                {item.tag}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <h3 className="font-display text-sm font-bold text-[#292130]">
                                  {item.name}
                                </h3>
                                {item.cost === 0 && (
                                  <span className="text-[11px] font-bold text-[#2c8a67]">
                                    Basic
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-[#5d5368]">{item.description}</p>
                            </div>
                          </div>

                          <div className="mt-3 flex items-center gap-2">
                            {owned ? (
                              <button
                                type="button"
                                disabled={active && !tryOnOverride.bottomId}
                                onClick={() => handleItemAction('bottom', item.id, 0, true)}
                                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                                  active && !tryOnOverride.bottomId
                                    ? 'bg-[#e6f5ee] text-[#175941]'
                                    : 'bg-[#292130] text-white hover:bg-[#3f334a]'
                                }`}
                              >
                                {active && !tryOnOverride.bottomId && <Check className="h-3.5 w-3.5" />}
                                {active && !tryOnOverride.bottomId ? 'Wearing' : 'Wear'}
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    playBattleSfx('correct');
                                    setTryOnOverride((prev) => ({ ...prev, bottomId: item.id }));
                                  }}
                                  className={`inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors ${
                                    tryOnOverride.bottomId === item.id
                                      ? 'border-[#d94b75] bg-[#fff5f7] text-[#d94b75]'
                                      : 'border-[#e6dccf] bg-[#faf6f0] text-[#5d5368] hover:border-[#d94b75]'
                                  }`}
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  Try
                                </button>
                                <button
                                  type="button"
                                  disabled={!canAfford}
                                  onClick={() =>
                                    handleItemAction('bottom', item.id, item.cost, false)
                                  }
                                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#d94b75] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#be3b62] disabled:bg-[#d6cbbd] disabled:text-[#7f748c]"
                                >
                                  {!canAfford && <Lock className="h-3.5 w-3.5" />}
                                  Buy ({item.cost}c)
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* TAB 3: HAIR SALON (REAL INTERACTIVE SALON + HAIRSTYLES, HAIR COLORS, SKIN TONE) */}
                {tab === 'hair' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#f472b6]/40 bg-gradient-to-r from-[#fff1f6] via-[#fff7ed] to-[#f5f0ff] p-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#d94b75]">
                          <Scissors className="h-3.5 w-3.5" />
                          Hands-On Toca-Style Hair &amp; Fur Studio
                        </div>
                        <h3 className="font-display mt-0.5 text-base font-bold text-[#292130]">
                          Cut, Shampoo, Blow-Dry, Curl, Dye &amp; Clip {previewProfile.name}’s Real Hair!
                        </h3>
                        <p className="mt-0.5 text-xs text-[#5d5368]">
                          Snip falling hair strands with real scissors, lather foamy bubbles, rinse with warm water, blow-dry wind physics, curl, spray-dye, or switch to groom {activeCat.name}!
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          playBattleSfx('victory');
                          setRealSalonOpen(true);
                        }}
                        className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-[#d94b75] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-transform hover:bg-[#be3b62] active:scale-95 sm:text-sm"
                      >
                        <Scissors className="h-4 w-4 text-[#fde68a]" />
                        Open Real Hair Salon
                      </button>
                    </div>

                    <div>
                      <div className="text-xs font-bold text-[#6d4c9c]">Wardrobe Hairstyles</div>
                      <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {OWNER_HAIR_STYLES.map((style) => {
                          const owned = profile.ownedHairStyles.includes(style.id);
                          const active = profile.hairStyle === style.id;
                          const canAfford = starCoins >= style.cost;
                          return (
                            <div
                              key={style.id}
                              className={`flex flex-col justify-between rounded-2xl border p-3.5 ${
                                active
                                  ? 'border-[#d94b75] bg-[#fff5f7]'
                                  : 'border-[#e6dccf] bg-white'
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-[#e6dccf] bg-[#fffaf2]">
                                  <img
                                    src={getHairPreviewArt(style.id)}
                                    alt={style.name}
                                    className="h-full w-full object-cover object-[50%_10%] scale-[1.22]"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="font-display text-sm font-bold text-[#292130]">
                                    {style.name}
                                  </div>
                                  <div className="mt-0.5 text-xs text-[#5d5368]">
                                    {style.subtitle}
                                  </div>
                                </div>
                              </div>
                              <div className="mt-3 flex items-center gap-2">
                                {owned ? (
                                  <button
                                    type="button"
                                    disabled={active && !tryOnOverride.hairStyle}
                                    onClick={() =>
                                      handleItemAction('hairStyle', style.id, 0, true)
                                    }
                                    className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ${
                                      active && !tryOnOverride.hairStyle
                                        ? 'bg-[#e6f5ee] text-[#175941]'
                                        : 'bg-[#292130] text-white hover:bg-[#3f334a]'
                                    }`}
                                  >
                                    {active && !tryOnOverride.hairStyle && (
                                      <Check className="h-3.5 w-3.5" />
                                    )}
                                    {active && !tryOnOverride.hairStyle ? 'Active Style' : 'Wear Style'}
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        playBattleSfx('correct');
                                        setTryOnOverride((prev) => ({
                                          ...prev,
                                          hairStyle: style.id,
                                        }));
                                      }}
                                      className={`inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors ${
                                        tryOnOverride.hairStyle === style.id
                                          ? 'border-[#d94b75] bg-[#fff5f7] text-[#d94b75]'
                                          : 'border-[#e6dccf] bg-[#faf6f0] text-[#5d5368] hover:border-[#d94b75]'
                                      }`}
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                      Try
                                    </button>
                                    <button
                                      type="button"
                                      disabled={!canAfford}
                                      onClick={() =>
                                        handleItemAction('hairStyle', style.id, style.cost, false)
                                      }
                                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#d94b75] px-3 py-2 text-xs font-bold text-white hover:bg-[#be3b62] disabled:bg-[#d6cbbd] disabled:text-[#7f748c]"
                                    >
                                      {!canAfford && <Lock className="h-3.5 w-3.5" />}
                                      Style ({style.cost}c)
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-bold text-[#6d4c9c]">Hair Colors</div>
                      <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {OWNER_HAIR_COLORS.map((hc) => {
                          const owned = profile.ownedHairColors.includes(hc.id);
                          const active = profile.hairColor === hc.id;
                          const canAfford = starCoins >= hc.cost;
                          return (
                            <div
                              key={hc.id}
                              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                                active
                                  ? 'border-[#d94b75] bg-[#fff5f7] text-[#292130]'
                                  : 'border-[#e6dccf] bg-white text-[#292130]'
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <span
                                  className="h-5 w-5 shrink-0 rounded-full border border-black/15"
                                  style={{ backgroundColor: hc.base }}
                                />
                                <span className="truncate">{hc.name}</span>
                              </span>
                              <div className="flex shrink-0 items-center gap-1.5">
                                {owned ? (
                                  <button
                                    type="button"
                                    disabled={active && !tryOnOverride.hairColor}
                                    onClick={() => handleItemAction('hairColor', hc.id, 0, true)}
                                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                                      active && !tryOnOverride.hairColor
                                        ? 'bg-[#e6f5ee] text-[#175941]'
                                        : 'bg-[#292130] text-white hover:bg-[#3f334a]'
                                    }`}
                                  >
                                    {active && !tryOnOverride.hairColor ? 'Active' : 'Wear'}
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        playBattleSfx('correct');
                                        setTryOnOverride((prev) => ({ ...prev, hairColor: hc.id }));
                                      }}
                                      className={`rounded-lg border px-2 py-1 text-[11px] font-bold ${
                                        tryOnOverride.hairColor === hc.id
                                          ? 'border-[#d94b75] bg-[#fff5f7] text-[#d94b75]'
                                          : 'border-[#e6dccf] bg-[#faf6f0] text-[#5d5368] hover:border-[#d94b75]'
                                      }`}
                                    >
                                      Try
                                    </button>
                                    <button
                                      type="button"
                                      disabled={!canAfford}
                                      onClick={() => handleItemAction('hairColor', hc.id, hc.cost, false)}
                                      className="rounded-lg bg-[#d94b75] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#be3b62] disabled:bg-[#d6cbbd] disabled:text-[#7f748c]"
                                    >
                                      {hc.cost}c
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-bold text-[#6d4c9c]">Skin Tone (Always Free)</div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {OWNER_SKIN_TONES.map((tone) => {
                          const active = profile.skinTone === tone.id;
                          return (
                            <button
                              key={tone.id}
                              type="button"
                              onClick={() => {
                                playBattleSfx('correct');
                                onUpdateSkinTone?.(tone.id);
                              }}
                              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${
                                active
                                  ? 'border-[#d94b75] bg-[#fff5f7] text-[#292130]'
                                  : 'border-[#e6dccf] bg-white text-[#5d5368] hover:border-[#d94b75]/50'
                              }`}
                            >
                              <span
                                className="h-5 w-5 rounded-full border border-black/15"
                                style={{ backgroundColor: tone.base }}
                              />
                              {tone.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 4: HAIR ACCESSORIES */}
                {tab === 'accessories' && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {OWNER_ACCESSORIES.map((acc) => {
                      const owned = profile.ownedAccessories.includes(acc.id);
                      const active = profile.accessoryId === acc.id;
                      const canAfford = starCoins >= acc.cost;
                      return (
                        <div
                          key={acc.id}
                          className={`flex flex-col justify-between rounded-2xl border p-3.5 ${
                            active
                              ? 'border-[#d94b75] bg-[#fff5f7]'
                              : 'border-[#e6dccf] bg-white'
                          }`}
                        >
                          <div>
                            <div className="font-display text-sm font-bold text-[#292130]">
                              {acc.name}
                            </div>
                            <div className="mt-0.5 text-xs text-[#5d5368]">{acc.description}</div>
                          </div>
                          <div className="mt-3 flex items-center gap-2">
                            {owned ? (
                              <button
                                type="button"
                                disabled={active && !tryOnOverride.accessoryId}
                                onClick={() => handleItemAction('accessory', acc.id, 0, true)}
                                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ${
                                  active && !tryOnOverride.accessoryId
                                    ? 'bg-[#e6f5ee] text-[#175941]'
                                    : 'bg-[#292130] text-white hover:bg-[#3f334a]'
                                }`}
                              >
                                {active && !tryOnOverride.accessoryId && (
                                  <Check className="h-3.5 w-3.5" />
                                )}
                                {active && !tryOnOverride.accessoryId ? 'Wearing' : 'Wear'}
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    playBattleSfx('correct');
                                    setTryOnOverride((prev) => ({
                                      ...prev,
                                      accessoryId: acc.id,
                                    }));
                                  }}
                                  className={`inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors ${
                                    tryOnOverride.accessoryId === acc.id
                                      ? 'border-[#d94b75] bg-[#fff5f7] text-[#d94b75]'
                                      : 'border-[#e6dccf] bg-[#faf6f0] text-[#5d5368] hover:border-[#d94b75]'
                                  }`}
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  Try
                                </button>
                                <button
                                  type="button"
                                  disabled={!canAfford}
                                  onClick={() =>
                                    handleItemAction('accessory', acc.id, acc.cost, false)
                                  }
                                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#d94b75] px-3 py-2 text-xs font-bold text-white hover:bg-[#be3b62] disabled:bg-[#d6cbbd] disabled:text-[#7f748c]"
                                >
                                  {!canAfford && <Lock className="h-3.5 w-3.5" />}
                                  Buy ({acc.cost}c)
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {realSalonOpen && (
        <InteractiveHairSalonModal
          initialSubject="jessica"
          ownerProfile={{
            ...profile,
            ...tryOnOverride,
            name: boutiqueName.trim() || 'Jessica',
          }}
          activeCat={activeCat}
          onCompleteSession={({ subject, xpEarned }) => {
            if (xpEarned > 0) {
              onSalonComplete?.(xpEarned, subject);
            }
            setRealSalonOpen(false);
          }}
          onClose={() => setRealSalonOpen(false)}
        />
      )}
    </div>
  );
}
