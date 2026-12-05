import { CAT_PORTRAIT_IMAGES } from '../data/adventureData';
import { WarriorCat } from '../types';
import { CatAvatar } from './CatAvatar';

interface DressedCatPortraitProps {
  cat: WarriorCat;
  equipped: {
    head: string | null;
    neck: string | null;
    back: string | null;
  };
  className?: string;
  variant?: 'portrait' | 'battle' | 'badge';
}

export function DressedCatPortrait({
  cat,
  equipped,
  className = 'w-28 h-28',
  variant = 'portrait',
}: DressedCatPortraitProps) {
  const pencilImg = CAT_PORTRAIT_IMAGES[cat.id];

  return (
    <div className={`relative inline-block shrink-0 select-none ${className}`}>
      {/* Back Accessory Layer */}
      {equipped.back === 'crystal_wings' && (
        <svg
          viewBox="0 0 220 220"
          className="pointer-events-none absolute -inset-3 z-0 w-[calc(100%+24px)] h-[calc(100%+24px)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="wingGradP" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fbcfe8" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#c4b5fd" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.72" />
            </linearGradient>
          </defs>
          <path
            d="M 42 108 C 4 60, 0 112, 26 132 C 8 144, 14 174, 48 152 Z"
            fill="url(#wingGradP)"
            stroke="#ffffff"
            strokeWidth="2.5"
          />
          <path
            d="M 178 108 C 216 60, 220 112, 194 132 C 212 144, 206 174, 172 152 Z"
            fill="url(#wingGradP)"
            stroke="#ffffff"
            strokeWidth="2.5"
          />
        </svg>
      )}

      {equipped.back === 'lavender_cape' && (
        <svg
          viewBox="0 0 220 220"
          className="pointer-events-none absolute -inset-2 z-0 w-[calc(100%+16px)] h-[calc(100%+16px)]"
          aria-hidden="true"
        >
          <path
            d="M 28 146 Q 10 185 32 212 Q 110 226 188 212 Q 210 185 192 146 Q 110 166 28 146 Z"
            fill="#8b6cc1"
            stroke="#ede9fe"
            strokeWidth="3"
          />
          <circle cx="56" cy="186" r="2.8" fill="#fef08a" />
          <circle cx="164" cy="188" r="2.8" fill="#fef08a" />
          <circle cx="110" cy="204" r="3" fill="#fef08a" />
        </svg>
      )}

      {/* Colored-Pencil Cat Portrait (matches attached naturalist reference style) */}
      {pencilImg ? (
        <div className="relative z-10 h-full w-full overflow-hidden rounded-full border-2 border-[#e6dccf] bg-white shadow-xs">
          <img
            src={pencilImg}
            alt={`${cat.name} of ${cat.clan}`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-contain p-1"
          />
        </div>
      ) : (
        <CatAvatar cat={cat} className="relative z-10 w-full h-full" variant={variant} />
      )}

      {/* Front Wearable Accessories aligned to the colored-pencil cat's head & neck */}
      <svg
        viewBox="0 0 220 220"
        className="pointer-events-none absolute inset-0 z-20 w-full h-full overflow-visible"
        aria-hidden="true"
      >
        {/* HEAD: Daisy Flower Crown (sits naturally between the ears on the forehead) */}
        {equipped.head === 'daisy_crown' && (
          <g transform="translate(144, 42) scale(0.76)">
            <path
              d="M -38 8 Q 0 -6 38 8"
              fill="none"
              stroke="#3f8f5b"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {[-28, -10, 10, 28].map((fx, idx) => (
              <g key={idx} transform={`translate(${fx}, ${idx === 1 || idx === 2 ? -2 : 4})`}>
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <ellipse
                    key={deg}
                    cx="0"
                    cy="-7"
                    rx="3.4"
                    ry="5.5"
                    fill="#ffffff"
                    stroke="#d6d3d1"
                    strokeWidth="0.7"
                    transform={`rotate(${deg})`}
                  />
                ))}
                <circle cx="0" cy="0" r="4.2" fill="#f59e0b" />
              </g>
            ))}
          </g>
        )}

        {/* HEAD: Cherry Blossom Halo */}
        {equipped.head === 'blossom_halo' && (
          <g transform="translate(144, 40) scale(0.78)">
            <path
              d="M -40 10 Q 0 -8 40 10"
              fill="none"
              stroke="#db6b92"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {[-28, -10, 10, 28].map((fx, idx) => (
              <g key={idx} transform={`translate(${fx}, ${idx === 1 || idx === 2 ? -3 : 4})`}>
                {[0, 72, 144, 216, 288].map((deg) => (
                  <path
                    key={deg}
                    d="M 0 -2 C -4 -9, 4 -9, 0 -2 Z"
                    fill="#f9a8d4"
                    stroke="#db2777"
                    strokeWidth="0.7"
                    transform={`rotate(${deg}) scale(1.4)`}
                  />
                ))}
                <circle cx="0" cy="0" r="3" fill="#fde047" />
              </g>
            ))}
          </g>
        )}

        {/* HEAD: Starlight Tiara */}
        {equipped.head === 'starlight_tiara' && (
          <g transform="translate(144, 38) scale(0.78)">
            <path
              d="M -32 10 L -22 -10 L -8 2 L 0 -20 L 8 2 L 22 -10 L 32 10 Q 0 4 -32 10 Z"
              fill="#fbbf24"
              stroke="#92400e"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <circle cx="0" cy="-4" r="4.5" fill="#7dd3fc" stroke="#ffffff" strokeWidth="1.2" />
            <circle cx="-20" cy="2" r="2.6" fill="#f9a8d4" />
            <circle cx="20" cy="2" r="2.6" fill="#f9a8d4" />
          </g>
        )}

        {/* NECK: Golden Bell Collar */}
        {equipped.neck === 'bell_collar' && (
          <g transform="translate(144, 122) scale(0.82)">
            <path
              d="M -34 -4 Q 0 10 34 -4"
              fill="none"
              stroke="#d94b75"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <circle cx="0" cy="10" r="8.5" fill="#fbbf24" stroke="#92400e" strokeWidth="2" />
            <circle cx="0" cy="12" r="2.2" fill="#92400e" />
          </g>
        )}

        {/* NECK: Butterfly Ribbon Bow */}
        {equipped.neck === 'butterfly_bow' && (
          <g transform="translate(144, 126) scale(0.85)">
            <path
              d="M 0 0 C -18 -14, -26 6, -4 6 C -22 14, -12 22, 0 6 Z"
              fill="#f472b6"
              stroke="#9d174d"
              strokeWidth="1.8"
            />
            <path
              d="M 0 0 C 18 -14, 26 6, 4 6 C 22 14, 12 22, 0 6 Z"
              fill="#f472b6"
              stroke="#9d174d"
              strokeWidth="1.8"
            />
            <circle cx="0" cy="3" r="4.5" fill="#fde047" stroke="#9d174d" strokeWidth="1.4" />
          </g>
        )}

        {/* NECK: Moonstone Pendant */}
        {equipped.neck === 'moonstone_pendant' && (
          <g transform="translate(144, 124) scale(0.82)">
            <path
              d="M -32 -4 Q 0 10 32 -4"
              fill="none"
              stroke="#c4b5fd"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M 0 0 L 9 13 L 0 26 L -9 13 Z"
              fill="#7dd3fc"
              stroke="#ffffff"
              strokeWidth="2"
            />
            <circle cx="0" cy="12" r="2.4" fill="#ffffff" opacity="0.88" />
          </g>
        )}
      </svg>
    </div>
  );
}
