import { CatAvatar } from './CatAvatar';
import { WarriorCat } from '../types';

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
  return (
    <div className={`relative inline-block shrink-0 select-none ${className}`}>
      {/* Back Accessory Layer (behind portrait frame / wings / cloak) */}
      {equipped.back === 'crystal_wings' && (
        <svg
          viewBox="0 0 220 220"
          className="pointer-events-none absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="wingGradL" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fbcfe8" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#c4b5fd" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.72" />
            </linearGradient>
          </defs>
          {/* Left Fairy Wing */}
          <path
            d="M 46 112 C 8 68, 2 114, 28 134 C 10 144, 16 172, 48 152 Z"
            fill="url(#wingGradL)"
            stroke="#fff7ed"
            strokeWidth="2.5"
          />
          {/* Right Fairy Wing */}
          <path
            d="M 174 112 C 212 68, 218 114, 192 134 C 210 144, 204 172, 172 152 Z"
            fill="url(#wingGradL)"
            stroke="#fff7ed"
            strokeWidth="2.5"
          />
        </svg>
      )}

      {equipped.back === 'lavender_cape' && (
        <svg
          viewBox="0 0 220 220"
          className="pointer-events-none absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)]"
          aria-hidden="true"
        >
          <path
            d="M 38 148 Q 20 185 36 212 Q 110 224 184 212 Q 200 185 182 148 Q 110 165 38 148 Z"
            fill="#8b6cc1"
            stroke="#ede9fe"
            strokeWidth="3"
          />
          <circle cx="58" cy="186" r="2.5" fill="#fef08a" />
          <circle cx="164" cy="188" r="2.5" fill="#fef08a" />
          <circle cx="110" cy="202" r="3" fill="#fef08a" />
        </svg>
      )}

      {/* Core Warrior Cat SVG Portrait */}
      <CatAvatar cat={cat} className="relative z-10 w-full h-full" variant={variant} />

      {/* Front Overlay Layer: Head & Neck Accessories */}
      <svg
        viewBox="0 0 220 220"
        className="pointer-events-none absolute inset-0 z-20 w-full h-full overflow-visible"
        aria-hidden="true"
      >
        {/* HEAD: Daisy Flower Crown */}
        {equipped.head === 'daisy_crown' && (
          <g transform="translate(0, 6)">
            <path
              d="M 64 56 Q 110 42 156 56"
              fill="none"
              stroke="#3f8f5b"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {[
              { cx: 76, cy: 52 },
              { cx: 98, cy: 46 },
              { cx: 122, cy: 46 },
              { cx: 144, cy: 52 },
            ].map((f, idx) => (
              <g key={idx} transform={`translate(${f.cx}, ${f.cy})`}>
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <ellipse
                    key={deg}
                    cx="0"
                    cy="-7"
                    rx="3.4"
                    ry="5.5"
                    fill="#ffffff"
                    stroke="#e7e5e4"
                    strokeWidth="0.6"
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
          <g transform="translate(0, 4)">
            <path
              d="M 60 58 Q 110 38 160 58"
              fill="none"
              stroke="#db6b92"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {[
              { cx: 74, cy: 52, s: 0.9 },
              { cx: 96, cy: 44, s: 1.05 },
              { cx: 124, cy: 44, s: 1.05 },
              { cx: 146, cy: 52, s: 0.9 },
            ].map((b, idx) => (
              <g key={idx} transform={`translate(${b.cx}, ${b.cy}) scale(${b.s})`}>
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
          <g transform="translate(0, 4)">
            <path
              d="M 74 56 L 86 36 L 100 47 L 110 24 L 120 47 L 134 36 L 146 56 Q 110 50 74 56 Z"
              fill="#fbbf24"
              stroke="#92400e"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx="110" cy="40" r="4.5" fill="#7dd3fc" stroke="#ffffff" strokeWidth="1.2" />
            <circle cx="88" cy="46" r="2.6" fill="#f9a8d4" />
            <circle cx="132" cy="46" r="2.6" fill="#f9a8d4" />
          </g>
        )}

        {/* NECK: Golden Bell Collar */}
        {equipped.neck === 'bell_collar' && (
          <g>
            <path
              d="M 70 162 Q 110 176 150 162"
              fill="none"
              stroke="#d94b75"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <circle cx="110" cy="176" r="9.5" fill="#fbbf24" stroke="#92400e" strokeWidth="2" />
            <circle cx="110" cy="178" r="2.4" fill="#92400e" />
            <path d="M 103 177 L 117 177" stroke="#92400e" strokeWidth="1.6" />
          </g>
        )}

        {/* NECK: Butterfly Ribbon Bow */}
        {equipped.neck === 'butterfly_bow' && (
          <g transform="translate(110, 173)">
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
          <g>
            <path
              d="M 72 162 Q 110 178 148 162"
              fill="none"
              stroke="#c4b5fd"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M 110 166 L 119 179 L 110 193 L 101 179 Z"
              fill="#7dd3fc"
              stroke="#ffffff"
              strokeWidth="2"
            />
            <circle cx="110" cy="178" r="2.5" fill="#ffffff" opacity="0.85" />
          </g>
        )}
      </svg>
    </div>
  );
}
