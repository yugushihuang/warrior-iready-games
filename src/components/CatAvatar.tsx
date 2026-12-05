import { useId } from 'react';
import { CLANS } from '../data/clansAndCats';
import { WarriorCat } from '../types';

interface CatAvatarProps {
  cat: WarriorCat;
  className?: string;
  variant?: 'portrait' | 'battle' | 'badge';
}

export function CatAvatar({
  cat,
  className = 'w-20 h-20',
  variant = 'portrait',
}: CatAvatarProps) {
  const uid = useId().replace(/:/g, '');
  const clanInfo = CLANS[cat.clan] || CLANS.ThunderClan;

  const isFramed = variant !== 'battle';
  const earFill = cat.darkEars ? cat.dark : cat.fur;
  const noseFill = cat.noseColor || '#8c5a5a';
  const isFluffy = cat.coat === 'fluffy' || cat.lionMane;
  const isShaggy = cat.coat === 'shaggy';
  const isBroad = cat.coat === 'broad' || cat.lionMane;

  // Head silhouette varies naturally by feline coat build
  const headPath = isShaggy
    ? 'M 60 76 C 74 53, 146 53, 160 76 C 170 90, 178 104, 184 114 L 171 119 L 180 131 L 165 135 L 170 146 C 155 156, 136 167, 110 168 C 84 167, 65 156, 50 146 L 55 135 L 40 131 L 49 119 L 36 114 C 42 104, 50 90, 60 76 Z'
    : isFluffy
      ? 'M 58 76 C 72 52, 148 52, 162 76 C 172 91, 180 105, 186 117 L 175 123 L 181 135 L 168 140 C 156 156, 136 168, 110 169 C 84 168, 64 156, 52 140 L 39 135 L 45 123 L 34 117 C 40 105, 48 91, 58 76 Z'
      : isBroad
        ? 'M 58 76 C 72 53, 148 53, 162 76 C 173 91, 180 108, 180 122 L 172 128 L 175 139 C 162 156, 140 169, 110 170 C 80 169, 58 156, 45 139 L 48 128 L 40 122 C 40 108, 47 91, 58 76 Z'
        : 'M 62 76 C 76 54, 144 54, 158 76 C 168 91, 174 106, 172 120 L 165 126 L 167 135 C 154 153, 134 166, 110 167 C 86 166, 66 153, 53 135 L 55 126 L 48 120 C 46 106, 52 91, 62 76 Z';

  // Left & Right Wild-Cat Ear Paths (with optional battle V-notch)
  const leftEarPath =
    cat.earNotch === 'left'
      ? 'M 55 90 C 46 72, 43 57, 45 48 L 54 51 L 47 41 C 48 33, 51 27, 56 23 C 70 30, 84 46, 92 64 Z'
      : 'M 55 90 C 44 68, 42 38, 56 23 C 70 30, 84 46, 92 64 Z';

  const rightEarPath =
    cat.earNotch === 'right'
      ? 'M 165 90 C 174 72, 177 57, 175 48 L 166 51 L 173 41 C 172 33, 169 27, 164 23 C 150 30, 136 46, 128 64 Z'
      : 'M 165 90 C 176 68, 178 38, 164 23 C 150 30, 136 46, 128 64 Z';

  const muzzleYOffset = cat.flatFace ? -4 : 0;

  return (
    <svg
      viewBox="0 0 220 220"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label={`${cat.name} of ${cat.clan}`}
      role="img"
    >
      <defs>
        {/* Portrait circular clip */}
        <clipPath id={`frame_${uid}`}>
          <circle cx="110" cy="110" r="103" />
        </clipPath>

        {/* Head silhouette clip for realistic coat markings & lighting */}
        <clipPath id={`head_${uid}`}>
          <path d={headPath} />
        </clipPath>

        {/* Atmospheric Clan twilight backdrop */}
        <radialGradient id={`bg_${uid}`} cx="50%" cy="32%" r="68%">
          <stop offset="0%" stopColor={clanInfo.primary} stopOpacity="0.52" />
          <stop offset="52%" stopColor={clanInfo.bgTop} stopOpacity="0.94" />
          <stop offset="100%" stopColor="#060913" stopOpacity="1" />
        </radialGradient>

        {/* Battle aura (transparent cutout mode) */}
        <radialGradient id={`aura_${uid}`} cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor={clanInfo.primary} stopOpacity="0.52" />
          <stop offset="65%" stopColor={clanInfo.primary} stopOpacity="0.14" />
          <stop offset="100%" stopColor={clanInfo.primary} stopOpacity="0" />
        </radialGradient>

        {/* Volumetric feline fur gradient */}
        <radialGradient id={`fur_${uid}`} cx="50%" cy="38%" r="64%">
          <stop offset="0%" stopColor={cat.fur} />
          <stop offset="68%" stopColor={cat.fur} />
          <stop offset="100%" stopColor={cat.dark} />
        </radialGradient>

        {/* Shoulder/neck shading */}
        <linearGradient id={`neck_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={cat.dark} />
          <stop offset="42%" stopColor={cat.fur} />
          <stop offset="100%" stopColor={cat.dark} />
        </linearGradient>

        {/* Inner ear natural shadow */}
        <linearGradient id={`earIn_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#5c3d46" />
          <stop offset="55%" stopColor="#8f636a" />
          <stop offset="100%" stopColor="#26191e" />
        </linearGradient>

        {/* Luminous Warrior Cat iris gradient */}
        <radialGradient id={`iris_${uid}`} cx="50%" cy="48%" r="54%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
          <stop offset="28%" stopColor={cat.eye} stopOpacity="1" />
          <stop offset="76%" stopColor={cat.eye} stopOpacity="0.95" />
          <stop offset="100%" stopColor="#090d16" stopOpacity="0.92" />
        </radialGradient>

        {/* Blind pale StarClan shimmer iris (Jayfeather) */}
        <radialGradient id={`blind_${uid}`} cx="48%" cy="45%" r="56%">
          <stop offset="0%" stopColor="#f0f9ff" />
          <stop offset="48%" stopColor="#bae6fd" />
          <stop offset="82%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#334155" />
        </radialGradient>

        {/* Muzzle shading */}
        <radialGradient id={`muzzle_${uid}`} cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor={cat.muzzle} />
          <stop offset="100%" stopColor={cat.fur} stopOpacity="0.88" />
        </radialGradient>

        {/* Soft drop shadow for depth */}
        <filter id={`sh_${uid}`} x="-12%" y="-12%" width="124%" height="124%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#020617" floodOpacity="0.55" />
        </filter>
      </defs>

      {/* Backdrop Layer */}
      {isFramed ? (
        <g clipPath={`url(#frame_${uid})`}>
          <rect x="0" y="0" width="220" height="220" fill={`url(#bg_${uid})`} />
          {/* Distant moon glow behind head */}
          <circle cx="110" cy="76" r="64" fill={clanInfo.secondary} opacity="0.12" />
          {/* Silverpelt star specks */}
          <g fill="#f8fafc" opacity={cat.rarity === 'legendary' ? 0.85 : 0.45}>
            <circle cx="38" cy="48" r="1.4" />
            <circle cx="182" cy="44" r="1.6" />
            <circle cx="168" cy="28" r="1" />
            <circle cx="52" cy="30" r="1.1" />
            <circle cx="28" cy="86" r="1.2" />
            <circle cx="192" cy="82" r="1.2" />
            {cat.rarity === 'legendary' && (
              <>
                <circle cx="110" cy="18" r="1.7" fill="#fef08a" />
                <circle cx="76" cy="20" r="1.2" fill="#fef08a" />
                <circle cx="144" cy="20" r="1.2" fill="#fef08a" />
              </>
            )}
          </g>
          {/* Subtle forest treeline silhouette */}
          <path
            d="M 4 176 L 18 148 L 28 164 L 40 140 L 54 170 L 166 170 L 180 138 L 192 162 L 204 146 L 218 176 L 218 220 L 4 220 Z"
            fill="#050811"
            opacity="0.62"
          />
        </g>
      ) : (
        <circle cx="110" cy="112" r="96" fill={`url(#aura_${uid})`} />
      )}

      {/* Main Feline Portrait Group */}
      <g clipPath={isFramed ? `url(#frame_${uid})` : undefined}>
        {/* Muscular Shoulders & Neck */}
        <path
          d="M 32 222 C 42 172, 62 152, 82 146 L 138 146 C 158 152, 178 172, 188 222 Z"
          fill={`url(#neck_${uid})`}
          stroke={cat.dark}
          strokeWidth="2"
        />

        {/* Shoulder tabby/dappled hints */}
        {(cat.pattern === 'tabby' || cat.pattern === 'dappled') && (
          <g stroke={cat.dark} strokeWidth="4.2" strokeLinecap="round" opacity="0.52" fill="none">
            <path d="M 48 188 Q 62 182 72 192" />
            <path d="M 42 204 Q 58 198 68 209" />
            <path d="M 172 188 Q 158 182 148 192" />
            <path d="M 178 204 Q 162 198 152 209" />
          </g>
        )}

        {/* Lionblaze Extra Golden Mane / Fluffy Chest Ruff */}
        {cat.lionMane && (
          <path
            d="M 38 146 L 28 162 L 45 168 L 36 186 L 58 190 L 54 208 L 82 206 L 110 218 L 138 206 L 166 208 L 162 190 L 184 186 L 175 168 L 192 162 L 182 146 Z"
            fill={cat.fur}
            stroke={cat.dark}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}

        {/* Layered Fluffy Chest Bib / Throat Fur */}
        <path
          d={
            isFluffy || isShaggy
              ? 'M 68 152 Q 75 182 86 176 Q 94 202 110 212 Q 126 202 134 176 Q 145 182 152 152 Z'
              : 'M 76 154 Q 84 180 94 178 Q 102 198 110 205 Q 118 198 126 178 Q 136 180 144 154 Z'
          }
          fill={cat.muzzle}
          opacity="0.92"
        />
        {/* Fine chest fur texture strokes */}
        <path
          d="M 88 168 Q 92 184 97 192 M 110 168 L 110 198 M 132 168 Q 128 184 123 192"
          stroke={cat.dark}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.22"
          fill="none"
        />

        {/* Chin cast shadow onto neck */}
        <ellipse cx="110" cy="166" rx="38" ry="12" fill="#020617" opacity="0.34" />

        {/* Jayfeather's Detailed Striped Blue Jay Feather behind right ear */}
        {cat.feather && (
          <g transform="translate(154, 18) rotate(24)">
            <path
              d="M 6 50 C 0 32, 2 10, 14 0 C 26 12, 26 34, 14 50 Z"
              fill="#38bdf8"
              stroke="#0f172a"
              strokeWidth="1.6"
            />
            {/* Jay feather black & white horizontal bars */}
            <path
              d="M 4 14 L 21 14 M 3 22 L 22 22 M 4 30 L 21 30 M 6 38 L 18 38"
              stroke="#0f172a"
              strokeWidth="2.1"
              opacity="0.82"
            />
            <path
              d="M 7 18 L 19 18 M 6 26 L 20 26"
              stroke="#e0f2fe"
              strokeWidth="1.4"
              opacity="0.8"
            />
            {/* Central quill shaft */}
            <path d="M 13 3 L 10 54" stroke="#f8fafc" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        )}

        {/* Hollyleaf's Glossy Holly Leaves & Crimson Berries */}
        {cat.holly && (
          <g transform="translate(148, 42) rotate(14)">
            <path
              d="M 8 24 Q 18 10 34 8 Q 28 20 34 28 Q 20 28 8 24 Z"
              fill="#15803d"
              stroke="#052e16"
              strokeWidth="1.5"
            />
            <path
              d="M 6 24 Q 10 6 22 0 Q 24 12 20 22 Z"
              fill="#166534"
              stroke="#052e16"
              strokeWidth="1.4"
            />
            <circle cx="11" cy="23" r="4" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
            <circle cx="17" cy="26" r="3.6" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1" />
            <circle cx="10" cy="21.5" r="1.1" fill="#fecaca" />
          </g>
        )}

        {/* Wild-Cat Left & Right Ears */}
        <g filter={`url(#sh_${uid})`}>
          {/* Left Ear */}
          <path
            d={leftEarPath}
            fill={earFill}
            stroke={cat.dark}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M 59 80 C 52 62, 52 44, 59 33 C 69 40, 78 52, 83 66 Z"
            fill={`url(#earIn_${uid})`}
            opacity="0.82"
          />
          {/* Left inner ear furnishing fur tufts */}
          <path
            d="M 56 64 Q 65 62 72 67 M 55 54 Q 64 53 70 58 M 57 44 Q 63 44 68 48"
            stroke={cat.muzzle}
            strokeWidth="1.7"
            strokeLinecap="round"
            opacity="0.65"
            fill="none"
          />
          {(isFluffy || isShaggy || isBroad) && (
            <path
              d="M 56 23 L 52 15 L 59 21"
              stroke={earFill}
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
          )}

          {/* Right Ear */}
          <path
            d={rightEarPath}
            fill={earFill}
            stroke={cat.dark}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M 161 80 C 168 62, 168 44, 161 33 C 151 40, 142 52, 137 66 Z"
            fill={`url(#earIn_${uid})`}
            opacity="0.82"
          />
          {/* Right inner ear furnishing fur tufts */}
          <path
            d="M 164 64 Q 155 62 148 67 M 165 54 Q 156 53 150 58 M 163 44 Q 157 44 152 48"
            stroke={cat.muzzle}
            strokeWidth="1.7"
            strokeLinecap="round"
            opacity="0.65"
            fill="none"
          />
          {(isFluffy || isShaggy || isBroad) && (
            <path
              d="M 164 23 L 168 15 L 161 21"
              stroke={earFill}
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
          )}
        </g>

        {/* Sculpted Feline Head Base */}
        <g filter={`url(#sh_${uid})`}>
          <path
            d={headPath}
            fill={`url(#fur_${uid})`}
            stroke={cat.dark}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </g>

        {/* Clipped Coat Genetics, Markings & Book-Cover Rim Lighting */}
        <g clipPath={`url(#head_${uid})`}>
          {/* Coat Pattern: Bicolor Tuxedo Blaze */}
          {cat.pattern === 'bicolor' && (
            <path
              d="M 110 84 C 102 108, 84 124, 64 134 L 54 166 L 166 166 L 156 134 C 136 124, 118 108, 110 84 Z"
              fill={cat.muzzle}
              opacity="0.96"
            />
          )}

          {/* Coat Pattern: Tortoiseshell Organic Marbling */}
          {cat.pattern === 'tortie' && (
            <g opacity="0.85">
              <path
                d="M 46 66 C 68 58, 92 72, 94 94 C 82 110, 56 108, 42 96 Z"
                fill={cat.dark}
              />
              <path
                d="M 130 62 C 156 60, 178 78, 178 106 C 162 114, 144 102, 134 86 Z"
                fill="#c2410c"
              />
              <path
                d="M 122 118 C 148 112, 176 124, 174 152 C 154 162, 130 156, 120 138 Z"
                fill={cat.dark}
              />
              <path
                d="M 52 118 C 72 114, 92 128, 86 150 C 68 158, 48 148, 46 130 Z"
                fill="#d97706"
                opacity="0.85"
              />
              <ellipse cx="108" cy="72" rx="16" ry="11" fill="#ea580c" opacity="0.72" />
            </g>
          )}

          {/* Coat Pattern: Calico Patches (Brightheart) */}
          {cat.pattern === 'calico' && (
            <g>
              <path
                d="M 40 58 C 72 52, 96 68, 92 92 C 74 102, 48 98, 38 82 Z"
                fill="#d95b16"
                opacity="0.9"
              />
              <path
                d="M 134 114 C 156 108, 180 120, 178 150 C 158 160, 136 150, 132 132 Z"
                fill="#c2410c"
                opacity="0.82"
              />
            </g>
          )}

          {/* Coat Pattern: Dorsal Dark Stripe (Graystripe, Stormfur) */}
          {cat.pattern === 'dorsal' && (
            <path
              d="M 96 50 Q 110 58 124 50 L 119 90 Q 110 96 101 90 Z"
              fill={cat.dark}
              opacity="0.72"
            />
          )}

          {/* Coat Pattern: Authentic Tabby Forehead 'M' & Sweeping Cheek Stripes */}
          {cat.pattern === 'tabby' && (
            <g stroke={cat.dark} fill="none" strokeLinecap="round" opacity="0.82">
              {/* Classic Tabby Forehead M */}
              <path d="M 110 56 L 110 86" strokeWidth="4.2" />
              <path d="M 96 58 Q 100 72 103 86" strokeWidth="3.6" />
              <path d="M 124 58 Q 120 72 117 86" strokeWidth="3.6" />
              <path d="M 84 65 Q 92 78 96 89" strokeWidth="3" />
              <path d="M 136 65 Q 128 78 124 89" strokeWidth="3" />
              {/* Sweeping Warrior Cheek Mascara Stripes */}
              <path d="M 55 108 Q 45 114 38 119" strokeWidth="3.4" />
              <path d="M 60 118 Q 48 126 38 131" strokeWidth="3.2" />
              <path d="M 68 128 Q 56 138 46 144" strokeWidth="2.8" />
              <path d="M 165 108 Q 175 114 182 119" strokeWidth="3.4" />
              <path d="M 160 118 Q 172 126 182 131" strokeWidth="3.2" />
              <path d="M 152 128 Q 164 138 174 144" strokeWidth="2.8" />
            </g>
          )}

          {/* Coat Pattern: Dappled / Mottled Spots (Leafstar, Mothwing, Onestar) */}
          {cat.pattern === 'dappled' && (
            <g fill={cat.dark} opacity="0.62">
              <ellipse cx="110" cy="68" rx="6" ry="9" />
              <ellipse cx="95" cy="74" rx="5" ry="7" transform="rotate(-14 95 74)" />
              <ellipse cx="125" cy="74" rx="5" ry="7" transform="rotate(14 125 74)" />
              <ellipse cx="64" cy="116" rx="8" ry="4.5" transform="rotate(-18 64 116)" />
              <ellipse cx="58" cy="130" rx="7" ry="4" transform="rotate(-12 58 130)" />
              <ellipse cx="156" cy="116" rx="8" ry="4.5" transform="rotate(18 156 116)" />
              <ellipse cx="162" cy="130" rx="7" ry="4" transform="rotate(12 162 130)" />
              <ellipse cx="80" cy="64" rx="4.5" ry="6" />
              <ellipse cx="140" cy="64" rx="4.5" ry="6" />
            </g>
          )}

          {/* Soft Pale Brow Highlights (authentic wild feline facial markings) */}
          <path
            d="M 64 93 Q 79 86 94 94"
            stroke={cat.muzzle}
            strokeWidth="3.4"
            strokeLinecap="round"
            opacity="0.42"
            fill="none"
          />
          <path
            d="M 156 93 Q 141 86 126 94"
            stroke={cat.muzzle}
            strokeWidth="3.4"
            strokeLinecap="round"
            opacity="0.42"
            fill="none"
          />

          {/* Dramatic Book-Cover Rim Highlight on Upper Crown & Cheekbones */}
          <path
            d="M 64 62 Q 110 50 156 62"
            stroke="#fef9c3"
            strokeWidth="3.5"
            opacity="0.22"
            fill="none"
            strokeLinecap="round"
          />
          {/* Subtle lower-jaw shadow for 3D sculpted volume */}
          <ellipse cx="110" cy="164" rx="58" ry="18" fill="#020617" opacity="0.24" />
        </g>

        {/* Sculpted Feline Nose Bridge */}
        <path
          d={`M 95 ${104 + muzzleYOffset} Q 110 ${99 + muzzleYOffset} 125 ${104 + muzzleYOffset} L 121 ${132 + muzzleYOffset} L 99 ${132 + muzzleYOffset} Z`}
          fill={cat.fur}
          opacity="0.88"
        />
        <path
          d={`M 105 ${106 + muzzleYOffset} L 103 ${126 + muzzleYOffset} M 115 ${106 + muzzleYOffset} L 117 ${126 + muzzleYOffset}`}
          stroke={cat.dark}
          strokeWidth="1.6"
          opacity="0.34"
          strokeLinecap="round"
        />

        {/* Fierce Warrior Brow Ridge Shadow */}
        <path
          d={
            cat.flatFace
              ? 'M 57 98 Q 78 92 96 105 M 163 98 Q 142 92 124 105'
              : 'M 57 100 Q 77 91 94 104 M 163 100 Q 143 91 126 104'
          }
          stroke={cat.dark}
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.52"
          fill="none"
        />

        {/* LEFT EYE — Realistic Slanted Almond Feline Eye */}
        <g>
          {/* Outer almond eye socket / dark lash rim */}
          <path
            d="M 59 103 C 68 94, 83 96, 93 109 C 83 117, 67 116, 59 103 Z"
            fill="#090d16"
          />
          {/* Luminous Iris */}
          <path
            d="M 62 103.5 C 70 96, 82 98, 90.5 108.5 C 82 115, 69 114, 62 103.5 Z"
            fill={cat.blind ? `url(#blind_${uid})` : `url(#iris_${uid})`}
          />
          {/* Vertical Tapered Feline Slit Pupil */}
          {cat.blind ? (
            <ellipse cx="76" cy="105.5" rx="3" ry="6.5" fill="#e0f2fe" opacity="0.55" />
          ) : (
            <path
              d="M 76.2 98.5 C 79.4 102.5, 79.4 108.5, 76.2 112.5 C 73 108.5, 73 102.5, 76.2 98.5 Z"
              fill="#05070c"
            />
          )}
          {/* Upper lid cast shadow across top of iris */}
          <path
            d="M 61 103 C 69 96, 82 97, 91 108 C 82 102, 70 101, 61 103 Z"
            fill="#020617"
            opacity="0.34"
          />
          {/* Moonlit Specular Catchlights */}
          <circle cx="71.5" cy="102.2" r="2.1" fill="#ffffff" opacity={cat.blind ? 0.65 : 0.95} />
          <circle cx="80.5" cy="108.5" r="1" fill="#ffffff" opacity="0.65" />
        </g>

        {/* RIGHT EYE — Normal OR Brightheart's Iconic Battle Scar */}
        {cat.scarRight ? (
          <g>
            {/* Healed scarred patch over right eye & cheek */}
            <path
              d="M 126 95 C 144 92, 162 100, 168 118 C 154 126, 134 122, 126 110 Z"
              fill="#e5a3a8"
              opacity="0.68"
            />
            <path
              d="M 129 108 Q 145 113 160 105"
              stroke="#7f1d1d"
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M 134 94 L 154 122 M 156 95 L 138 120"
              stroke="#fda4af"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.88"
            />
          </g>
        ) : (
          <g>
            <path
              d="M 161 103 C 152 94, 137 96, 127 109 C 137 117, 153 116, 161 103 Z"
              fill="#090d16"
            />
            <path
              d="M 158 103.5 C 150 96, 138 98, 129.5 108.5 C 138 115, 151 114, 158 103.5 Z"
              fill={cat.blind ? `url(#blind_${uid})` : `url(#iris_${uid})`}
            />
            {cat.blind ? (
              <ellipse cx="144" cy="105.5" rx="3" ry="6.5" fill="#e0f2fe" opacity="0.55" />
            ) : (
              <path
                d="M 143.8 98.5 C 147 102.5, 147 108.5, 143.8 112.5 C 140.6 108.5, 140.6 102.5, 143.8 98.5 Z"
                fill="#05070c"
              />
            )}
            <path
              d="M 159 103 C 151 96, 138 97, 129 108 C 138 102, 150 101, 159 103 Z"
              fill="#020617"
              opacity="0.34"
            />
            <circle cx="139.5" cy="102.2" r="2.1" fill="#ffffff" opacity={cat.blind ? 0.65 : 0.95} />
            <circle cx="148.5" cy="108.5" r="1" fill="#ffffff" opacity="0.65" />
          </g>
        )}

        {/* Battle Brow/Cheek Scar (Hawkfrost, Brokenstar, Breezepelt, Shadowsight) */}
        {cat.eyeScar && (
          <g>
            <path
              d="M 136 86 L 154 126"
              stroke="#fca5a5"
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity="0.88"
            />
            <path
              d="M 137 87 L 155 127"
              stroke="#7f1d1d"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.55"
            />
          </g>
        )}

        {/* Sculpted Feline Muzzle, Twin Whisker Pads & Chin */}
        <g transform={`translate(0, ${muzzleYOffset})`}>
          {/* Lower chin fur tuft */}
          <ellipse cx="110" cy="155" rx="14" ry="8.5" fill={cat.muzzle} opacity="0.95" />
          {/* Left & Right plush whisker pads */}
          <ellipse cx="97" cy="142" rx="16.5" ry="11.5" fill={`url(#muzzle_${uid})`} />
          <ellipse cx="123" cy="142" rx="16.5" ry="11.5" fill={`url(#muzzle_${uid})`} />

          {/* Subtle whisker-follicle stipple dots */}
          <g fill={cat.dark} opacity="0.45">
            <circle cx="88" cy="140" r="1.1" />
            <circle cx="93" cy="142" r="1.1" />
            <circle cx="89" cy="145" r="1.1" />
            <circle cx="132" cy="140" r="1.1" />
            <circle cx="127" cy="142" r="1.1" />
            <circle cx="131" cy="145" r="1.1" />
          </g>

          {/* Realistic Feline Nose Leather */}
          <path
            d="M 99 128 C 102 124.5, 118 124.5, 121 128 C 122 131.5, 115 137.5, 110 137.5 C 105 137.5, 98 131.5, 99 128 Z"
            fill={noseFill}
            stroke="#1e1b18"
            strokeWidth="1.4"
          />
          {/* Nose top moist highlight & dark curved nostrils */}
          <ellipse cx="110" cy="127.8" rx="6.5" ry="1.8" fill="#ffffff" opacity="0.28" />
          <path
            d="M 103 130.5 Q 105.5 133.5 107.5 132 M 117 130.5 Q 114.5 133.5 112.5 132"
            stroke="#18181b"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
          />

          {/* Tigerstar's Iconic Bridge-of-Nose Scar */}
          {cat.noseScar && (
            <path
              d="M 96 118 L 124 127"
              stroke="#fda4af"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          )}

          {/* Philtrum & Feline Mouth / Crookedstar's Twisted Jaw */}
          <line x1="110" y1="137.5" x2="110" y2="145.5" stroke="#1e293b" strokeWidth="2" />
          {cat.crookedJaw ? (
            <>
              <path
                d="M 92 146 Q 101 151 110 145 Q 120 149 131 139"
                stroke="#0f172a"
                strokeWidth="2.5"
                fill="none"
                strokeLinecap="round"
              />
              {/* Subtle visible lower fang on crooked jaw */}
              <polygon points="122,145 126,143 125,138" fill="#f8fafc" stroke="#475569" strokeWidth="0.7" />
            </>
          ) : (
            <>
              <path
                d="M 94 147 Q 102 152 110 145.5 Q 118 152 126 147"
                stroke="#0f172a"
                strokeWidth="2.4"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M 104 152 Q 110 155 116 152"
                stroke="#0f172a"
                strokeWidth="1.6"
                opacity="0.55"
                fill="none"
                strokeLinecap="round"
              />
            </>
          )}
        </g>

        {/* Medicine Cat Healing Herb Sprig */}
        {cat.herb && (
          <g transform="translate(124, 148) rotate(12)">
            <path d="M 0 4 Q 18 10 38 6" stroke="#15803d" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M 10 6 Q 18 -4 26 4 Q 18 10 10 6 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.2" />
            <path d="M 20 8 Q 29 0 38 7 Q 29 14 20 8 Z" fill="#4ade80" stroke="#14532d" strokeWidth="1.2" />
            <path d="M 14 8 Q 22 18 32 14 Q 24 8 14 8 Z" fill="#16a34a" stroke="#14532d" strokeWidth="1.2" />
          </g>
        )}

        {/* Sweeping Graceful Feline Whiskers & Brow Vibrissae */}
        <g stroke="#f8fafc" strokeLinecap="round" fill="none" opacity="0.72">
          {/* Left cheek whiskers */}
          <path d="M 86 138 Q 52 132 22 135" strokeWidth="1.35" />
          <path d="M 86 143 Q 50 144 18 151" strokeWidth="1.35" />
          <path d="M 88 148 Q 56 155 28 166" strokeWidth="1.15" />
          {/* Right cheek whiskers */}
          <path d="M 134 138 Q 168 132 198 135" strokeWidth="1.35" />
          <path d="M 134 143 Q 170 144 202 151" strokeWidth="1.35" />
          <path d="M 132 148 Q 164 155 192 166" strokeWidth="1.15" />
          {/* Brow whiskers */}
          <path d="M 78 90 Q 64 76 52 70" strokeWidth="1.05" opacity="0.52" />
          <path d="M 142 90 Q 156 76 168 70" strokeWidth="1.05" opacity="0.52" />
        </g>
      </g>

      {/* Book-Cover Medallion Outer Rim (Portrait & Badge modes) */}
      {isFramed && (
        <>
          <circle
            cx="110"
            cy="110"
            r="103"
            fill="none"
            stroke={cat.rarity === 'legendary' ? '#fde047' : clanInfo.secondary}
            strokeWidth={variant === 'badge' ? '4.5' : '3.2'}
            opacity="0.88"
          />
          <circle
            cx="110"
            cy="110"
            r="99"
            fill="none"
            stroke="#020617"
            strokeWidth="1.5"
            opacity="0.65"
          />
        </>
      )}
    </svg>
  );
}
