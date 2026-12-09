import { MiniGameType } from '../data/adventureData';

interface GameCardArtProps {
  gameType: MiniGameType;
  className?: string;
}

/**
 * Unmistakable miniature gameplay preview illustrations for all 12 mini-games
 * so kids can recognize every game at a single glance (Flappy, Match-3, Ninja,
 * Bubble Shooter, Suika Merge, Block Blast, 2048, Piano Tiles, Snake, Water Sort,
 * Brick Breaker, and Whack-a-Mouse).
 */
export function GameCardArt({ gameType, className = 'h-full w-full' }: GameCardArtProps) {
  switch (gameType) {
    // 1. FLAPPY CAT: SKY WING DASH
    case 'leap':
      return (
        <svg viewBox="0 0 360 170" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="flappySky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="68%" stopColor="#bae6fd" />
              <stop offset="100%" stopColor="#fef3c7" />
            </linearGradient>
            <linearGradient id="flappyPipe" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#16a34a" />
              <stop offset="35%" stopColor="#4ade80" />
              <stop offset="100%" stopColor="#15803d" />
            </linearGradient>
          </defs>
          <rect width="360" height="170" fill="url(#flappySky)" />
          {/* Soft clouds */}
          <g fill="#ffffff" opacity="0.82">
            <ellipse cx="52" cy="40" rx="28" ry="13" />
            <ellipse cx="72" cy="36" rx="20" ry="12" />
            <ellipse cx="295" cy="34" rx="30" ry="13" />
            <ellipse cx="318" cy="40" rx="22" ry="11" />
          </g>
          {/* Mossy green pipes */}
          <rect x="195" y="0" width="38" height="44" rx="4" fill="url(#flappyPipe)" stroke="#14532d" strokeWidth="2" />
          <rect x="190" y="34" width="48" height="14" rx="5" fill="url(#flappyPipe)" stroke="#14532d" strokeWidth="2" />
          <rect x="195" y="114" width="38" height="56" rx="4" fill="url(#flappyPipe)" stroke="#14532d" strokeWidth="2" />
          <rect x="190" y="108" width="48" height="14" rx="5" fill="url(#flappyPipe)" stroke="#14532d" strokeWidth="2" />

          <rect x="292" y="0" width="38" height="62" rx="4" fill="url(#flappyPipe)" stroke="#14532d" strokeWidth="2" />
          <rect x="287" y="52" width="48" height="14" rx="5" fill="url(#flappyPipe)" stroke="#14532d" strokeWidth="2" />
          <rect x="292" y="130" width="38" height="40" rx="4" fill="url(#flappyPipe)" stroke="#14532d" strokeWidth="2" />
          <rect x="287" y="124" width="48" height="14" rx="5" fill="url(#flappyPipe)" stroke="#14532d" strokeWidth="2" />

          {/* Dotted flight trail */}
          <path d="M 35 104 Q 78 60, 118 82 Q 160 100, 214 78" fill="none" stroke="#ffffff" strokeWidth="3" strokeDasharray="6 6" opacity="0.9" />
          {/* Golden star inside gap */}
          <polygon points="214,66 218,75 228,76 220,82 222,92 214,87 206,92 208,82 200,76 210,75" fill="#facc15" stroke="#b45309" strokeWidth="1.5" />
          {/* Cute winged ginger cat */}
          <g transform="translate(118,82)">
            {/* Fluffy StarClan wings */}
            <ellipse cx="-14" cy="-8" rx="18" ry="9" transform="rotate(-24 -14 -8)" fill="#fffbeb" stroke="#f59e0b" strokeWidth="1.5" />
            <ellipse cx="-8" cy="-14" rx="14" ry="7" transform="rotate(-38 -8 -14)" fill="#ffffff" stroke="#fbbf24" strokeWidth="1.2" />
            {/* Cat head */}
            <polygon points="-13,-14 -16,-28 -4,-19" fill="#ea580c" stroke="#7c2d12" strokeWidth="1.6" />
            <polygon points="13,-14 16,-28 4,-19" fill="#ea580c" stroke="#7c2d12" strokeWidth="1.6" />
            <circle cx="0" cy="0" r="20" fill="#f97316" stroke="#7c2d12" strokeWidth="2" />
            <ellipse cx="0" cy="6" rx="12" ry="8" fill="#ffedd5" />
            <circle cx="-7" cy="-3" r="4" fill="#16a34a" />
            <circle cx="7" cy="-3" r="4" fill="#16a34a" />
            <circle cx="-6" cy="-4.5" r="1.5" fill="#ffffff" />
            <circle cx="8" cy="-4.5" r="1.5" fill="#ffffff" />
            <polygon points="-3,3 3,3 0,6.5" fill="#f43f5e" />
          </g>
          {/* Meadow strip */}
          <rect x="0" y="152" width="360" height="18" fill="#22c55e" />
        </svg>
      );

    // 2. SPOTTEDLEAF'S HERB MATCH (MATCH-3)
    case 'match': {
      const cells = [
        ['#f59e0b', '#a855f7', '#10b981', '#f43f5e', '#38bdf8'],
        ['#38bdf8', '#f59e0b', '#f59e0b', '#f59e0b', '#a855f7'],
        ['#10b981', '#f43f5e', '#38bdf8', '#10b981', '#f59e0b'],
      ];
      return (
        <svg viewBox="0 0 360 170" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="m3Bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#4c1d95" />
            </linearGradient>
          </defs>
          <rect width="360" height="170" fill="url(#m3Bg)" />
          {/* Board frame */}
          <rect x="64" y="14" width="232" height="142" rx="16" fill="#2e1065" stroke="#c084fc" strokeWidth="2.5" />
          {/* Glowing 3-in-a-row match highlight */}
          <rect x="115" y="61" width="130" height="44" rx="12" fill="#fde047" opacity="0.28" stroke="#facc15" strokeWidth="2.5" />
          {cells.map((row, r) =>
            row.map((col, c) => {
              const cx = 92 + c * 44;
              const cy = 40 + r * 44;
              const matched = r === 1 && c >= 1 && c <= 3;
              return (
                <g key={`${r}-${c}`}>
                  <rect x={cx - 18} y={cy - 18} width="36" height="36" rx="9" fill="#3b0764" stroke="#6b21a8" strokeWidth="1.2" />
                  <circle cx={cx} cy={cy} r={matched ? 13 : 11.5} fill={col} stroke="#ffffff" strokeWidth={matched ? 2 : 1.2} />
                  <circle cx={cx - 4} cy={cy - 4} r="3.5" fill="#ffffff" opacity="0.65" />
                </g>
              );
            })
          )}
          {/* Sparkle stars on match */}
          <polygon points="180,50 183,57 190,58 184,63 186,70 180,66 174,70 176,63 170,58 177,57" fill="#fef08a" />
          <polygon points="242,56 244,61 249,62 245,65 246,70 242,67 238,70 239,65 235,62 240,61" fill="#fef08a" />
        </svg>
      );
    }

    // 3. BERRY NINJA SLASH (FRUIT NINJA)
    case 'catch':
      return (
        <svg viewBox="0 0 360 170" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="ninjaBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#451a03" />
              <stop offset="55%" stopColor="#78350f" />
              <stop offset="100%" stopColor="#3b0764" />
            </linearGradient>
            <linearGradient id="bladeTrail" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#fde047" stopOpacity="0" />
              <stop offset="50%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#f472b6" />
            </linearGradient>
          </defs>
          <rect width="360" height="170" fill="url(#ninjaBg)" />
          {/* Wooden dojo plank lines */}
          <g stroke="#92400e" strokeWidth="1.5" opacity="0.4">
            <line x1="0" y1="42" x2="360" y2="42" />
            <line x1="0" y1="86" x2="360" y2="86" />
            <line x1="0" y1="130" x2="360" y2="130" />
          </g>
          {/* Sliced juicy watermelon halves */}
          <g transform="translate(155,74) rotate(-25)">
            <path d="M -36 -4 A 36 36 0 0 1 36 -4 Z" fill="#16a34a" stroke="#14532d" strokeWidth="2" />
            <path d="M -30 -4 A 30 30 0 0 1 30 -4 Z" fill="#fb7185" />
            <circle cx="-10" cy="-14" r="2.2" fill="#1c1917" />
            <circle cx="4" cy="-19" r="2.2" fill="#1c1917" />
            <circle cx="15" cy="-12" r="2.2" fill="#1c1917" />
          </g>
          <g transform="translate(174,104) rotate(-25)">
            <path d="M -36 4 A 36 36 0 0 0 36 4 Z" fill="#16a34a" stroke="#14532d" strokeWidth="2" />
            <path d="M -30 4 A 30 30 0 0 0 30 4 Z" fill="#fb7185" />
            <circle cx="-12" cy="14" r="2.2" fill="#1c1917" />
            <circle cx="8" cy="16" r="2.2" fill="#1c1917" />
          </g>
          {/* Flying golden orange & blueberry */}
          <circle cx="76" cy="108" r="22" fill="#fb923c" stroke="#c2410c" strokeWidth="2.5" />
          <circle cx="70" cy="100" r="6" fill="#fed7aa" opacity="0.7" />
          <circle cx="278" cy="60" r="20" fill="#a855f7" stroke="#581c87" strokeWidth="2.5" />
          <circle cx="272" cy="53" r="5" fill="#e9d5ff" opacity="0.75" />
          {/* Juice splash droplets */}
          <g fill="#fda4af">
            <circle cx="122" cy="62" r="5" />
            <circle cx="212" cy="56" r="4" />
            <circle cx="204" cy="120" r="5.5" />
            <circle cx="130" cy="124" r="4" />
          </g>
          {/* Razor-bright ninja claw slash arc */}
          <path d="M 48 136 Q 168 86, 306 34" fill="none" stroke="url(#bladeTrail)" strokeWidth="9" strokeLinecap="round" />
          <path d="M 58 140 Q 172 90, 310 38" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    // 4. STARCLAN BUBBLE SHOOTER
    case 'duel': {
      const topRows = [
        ['#f43f5e', '#f43f5e', '#38bdf8', '#facc15', '#a855f7', '#22c55e', '#38bdf8'],
        ['#facc15', '#f43f5e', '#22c55e', '#a855f7', '#a855f7', '#f43f5e'],
        ['#38bdf8', '#22c55e', '#facc15', '#a855f7', '#38bdf8'],
      ];
      return (
        <svg viewBox="0 0 360 170" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="bubBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#312e81" />
            </linearGradient>
          </defs>
          <rect width="360" height="170" fill="url(#bubBg)" />
          {topRows.map((row, r) =>
            row.map((col, c) => {
              const offset = r % 2 === 1 ? 18 : 0;
              const startX = r === 2 ? 108 : 72;
              const cx = startX + offset + c * 36;
              const cy = 24 + r * 30;
              return (
                <g key={`${r}-${c}`}>
                  <circle cx={cx} cy={cy} r="16" fill={col} stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.45" />
                  <ellipse cx={cx - 5} cy={cy - 5} rx="5" ry="3.2" transform={`rotate(-30 ${cx - 5} ${cy - 5})`} fill="#ffffff" opacity="0.72" />
                </g>
              );
            })
          )}
          {/* Dotted aim bounce trajectory */}
          <path d="M 180 150 L 236 96" stroke="#fde047" strokeWidth="3.5" strokeDasharray="6 6" strokeLinecap="round" />
          {/* Launched glowing bubble */}
          <circle cx="212" cy="118" r="15" fill="#a855f7" stroke="#fef08a" strokeWidth="2.5" />
          <ellipse cx="207" cy="113" rx="4.5" ry="3" fill="#ffffff" opacity="0.8" />
          {/* Cute shooter launcher base */}
          <circle cx="180" cy="156" r="22" fill="#f472b6" stroke="#ffffff" strokeWidth="2.5" />
          <circle cx="180" cy="156" r="11" fill="#facc15" />
        </svg>
      );
    }

    // 5. SUIKA CAT MERGE (WATERMELON DROP MERGE)
    case 'clinic':
      return (
        <svg viewBox="0 0 360 170" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="suikaBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="100%" stopColor="#fde68a" />
            </linearGradient>
          </defs>
          <rect width="360" height="170" fill="url(#suikaBg)" />
          {/* Wooden jar container */}
          <path d="M 102 38 L 102 152 Q 102 162 114 162 L 246 162 Q 258 162 258 152 L 258 38" fill="#fffbeb" stroke="#b45309" strokeWidth="5" strokeLinecap="round" />
          {/* Drop preview line & kitten */}
          <line x1="184" y1="28" x2="184" y2="86" stroke="#d97706" strokeWidth="2" strokeDasharray="5 5" opacity="0.7" />
          <g transform="translate(184,26)">
            <circle cx="0" cy="0" r="14" fill="#fb923c" stroke="#9a3412" strokeWidth="2" />
            <circle cx="-4.5" cy="-2" r="2" fill="#292130" />
            <circle cx="4.5" cy="-2" r="2" fill="#292130" />
            <path d="M -3 3 Q 0 6 3 3" fill="none" stroke="#9a3412" strokeWidth="1.5" />
          </g>
          {/* Stacked round plush Warrior Cat balls of growing sizes */}
          <g transform="translate(152,124)">
            <circle cx="0" cy="0" r="34" fill="#f59e0b" stroke="#92400e" strokeWidth="2.5" />
            <polygon points="-24,-22 -28,-38 -11,-28" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
            <polygon points="24,-22 28,-38 11,-28" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
            <circle cx="-11" cy="-4" r="4.5" fill="#1e293b" />
            <circle cx="11" cy="-4" r="4.5" fill="#1e293b" />
            <circle cx="-9.5" cy="-5.5" r="1.6" fill="#ffffff" />
            <circle cx="12.5" cy="-5.5" r="1.6" fill="#ffffff" />
            <ellipse cx="0" cy="6" rx="11" ry="7" fill="#fef3c7" />
            <polygon points="-3,4 3,4 0,7.5" fill="#f43f5e" />
          </g>
          <g transform="translate(220,132)">
            <circle cx="0" cy="0" r="25" fill="#38bdf8" stroke="#0369a1" strokeWidth="2.5" />
            <circle cx="-8" cy="-3" r="3.5" fill="#1e293b" />
            <circle cx="8" cy="-3" r="3.5" fill="#1e293b" />
            <circle cx="0" cy="4" r="2.2" fill="#f43f5e" />
          </g>
          <g transform="translate(216,89)">
            <circle cx="0" cy="0" r="18" fill="#f472b6" stroke="#9d174d" strokeWidth="2" />
            <circle cx="-6" cy="-2" r="2.8" fill="#1e293b" />
            <circle cx="6" cy="-2" r="2.8" fill="#1e293b" />
          </g>
          <g transform="translate(124,78)">
            <circle cx="0" cy="0" r="15" fill="#a78bfa" stroke="#5b21b6" strokeWidth="2" />
            <circle cx="-5" cy="-2" r="2.4" fill="#1e293b" />
            <circle cx="5" cy="-2" r="2.4" fill="#1e293b" />
          </g>
          {/* Merge sparkle */}
          <polygon points="186,92 190,99 198,100 192,105 194,113 186,109 178,113 180,105 174,100 182,99" fill="#facc15" />
        </svg>
      );

    // 6. PAW BLOCK BLAST (8x8 BLOCK BLAST)
    case 'bubble': {
      const grid = [
        [null, '#38bdf8', '#38bdf8', null, null, '#a855f7'],
        ['#f43f5e', '#38bdf8', '#22c55e', '#22c55e', '#f59e0b', '#a855f7'],
        ['#facc15', '#facc15', '#facc15', '#facc15', '#facc15', '#facc15'],
        ['#f43f5e', null, '#f59e0b', '#f59e0b', null, '#38bdf8'],
      ];
      return (
        <svg viewBox="0 0 360 170" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="bbBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
          </defs>
          <rect width="360" height="170" fill="url(#bbBg)" />
          <rect x="64" y="14" width="232" height="142" rx="14" fill="#1e293b" stroke="#60a5fa" strokeWidth="2.5" />
          {/* Glowing blast row */}
          <rect x="74" y="84" width="212" height="33" rx="8" fill="#fef08a" opacity="0.32" />
          {grid.map((row, r) =>
            row.map((col, c) => {
              const x = 78 + c * 34;
              const y = 22 + r * 32;
              return (
                <g key={`${r}-${c}`}>
                  <rect x={x} y={y} width="30" height="28" rx="6" fill={col || '#0f172a'} stroke={col ? '#ffffff' : '#334155'} strokeOpacity={col ? 0.55 : 0.7} strokeWidth="1.5" />
                  {col && <rect x={x + 4} y={y + 4} width="12" height="6" rx="3" fill="#ffffff" opacity="0.35" />}
                </g>
              );
            })
          )}
          {/* Blast sparkle */}
          <polygon points="308,96 312,104 321,105 314,111 316,119 308,115 300,119 302,111 295,105 304,104" fill="#fde047" />
        </svg>
      );
    }

    // 7. 2048 CLAN GEMS
    case 'memory': {
      const tiles = [
        { v: '2', bg: '#fef3c7', fg: '#78350f' },
        { v: '4', bg: '#fed7aa', fg: '#7c2d12' },
        { v: '16', bg: '#fb923c', fg: '#ffffff' },
        { v: '64', bg: '#f43f5e', fg: '#ffffff' },
        { v: '8', bg: '#fdba74', fg: '#7c2d12' },
        { v: '32', bg: '#fb7185', fg: '#ffffff' },
        { v: '128', bg: '#a855f7', fg: '#ffffff' },
        { v: '2048', bg: '#eab308', fg: '#ffffff' },
      ];
      return (
        <svg viewBox="0 0 360 170" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="g2048Bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7c2d12" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>
          <rect width="360" height="170" fill="url(#g2048Bg)" />
          <rect x="44" y="14" width="272" height="142" rx="16" fill="#451a03" stroke="#fcd34d" strokeWidth="2.5" />
          {tiles.map((t, idx) => {
            const c = idx % 4;
            const r = Math.floor(idx / 4);
            const x = 56 + c * 63;
            const y = 24 + r * 62;
            const isHero = t.v === '2048';
            return (
              <g key={t.v}>
                <rect x={x} y={y} width="57" height="54" rx="10" fill={t.bg} stroke={isHero ? '#fef08a' : 'none'} strokeWidth={isHero ? 3 : 0} />
                <text
                  x={x + 28.5}
                  y={y + 34}
                  textAnchor="middle"
                  fill={t.fg}
                  fontWeight="800"
                  fontSize={isHero ? '18' : '22'}
                  fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                >
                  {t.v}
                </text>
              </g>
            );
          })}
        </svg>
      );
    }

    // 8. MAGIC PIANO TILES
    case 'rhythm':
      return (
        <svg viewBox="0 0 360 170" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="pianoBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#312e81" />
              <stop offset="100%" stopColor="#ec4899" />
            </linearGradient>
            <linearGradient id="tileGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="360" height="170" fill="url(#pianoBg)" />
          {/* 4 vertical piano lanes */}
          <rect x="76" y="0" width="208" height="170" fill="#fdf4ff" opacity="0.92" />
          <line x1="128" y1="0" x2="128" y2="170" stroke="#e9d5ff" strokeWidth="2" />
          <line x1="180" y1="0" x2="180" y2="170" stroke="#e9d5ff" strokeWidth="2" />
          <line x1="232" y1="0" x2="232" y2="170" stroke="#e9d5ff" strokeWidth="2" />
          {/* Falling glossy melody tiles */}
          <rect x="81" y="10" width="42" height="46" rx="8" fill="url(#tileGrad)" stroke="#a855f7" strokeWidth="2" />
          <rect x="185" y="42" width="42" height="46" rx="8" fill="url(#tileGrad)" stroke="#a855f7" strokeWidth="2" />
          <rect x="133" y="88" width="42" height="48" rx="8" fill="#d94b75" stroke="#fef08a" strokeWidth="2.5" />
          <rect x="237" y="12" width="42" height="46" rx="8" fill="url(#tileGrad)" stroke="#a855f7" strokeWidth="2" />
          {/* Musical notes */}
          <text x="154" y="119" textAnchor="middle" fill="#ffffff" fontSize="22" fontWeight="700">♪</text>
          <text x="206" y="72" textAnchor="middle" fill="#f9a8d4" fontSize="20" fontWeight="700">♫</text>
          <text x="42" y="76" textAnchor="middle" fill="#fef08a" fontSize="26" fontWeight="700">♪</text>
          <text x="318" y="102" textAnchor="middle" fill="#fef08a" fontSize="26" fontWeight="700">♫</text>
          {/* Golden hit zone line */}
          <rect x="76" y="124" width="208" height="8" fill="#facc15" opacity="0.85" />
        </svg>
      );

    // 9. KITTEN PARADE SNAKE
    case 'treasure':
      return (
        <svg viewBox="0 0 360 170" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="170" fill="#dcfce7" />
          {/* Checkered meadow grid */}
          {Array.from({ length: 12 }).map((_, c) =>
            Array.from({ length: 6 }).map((__, r) =>
              (r + c) % 2 === 0 ? (
                <rect key={`${c}-${r}`} x={c * 30} y={r * 30} width="30" height="30" fill="#bbf7d0" />
              ) : null
            )
          )}
          {/* Trailing colorful kitten parade body */}
          {[
            { x: 75, y: 118, col: '#f59e0b' },
            { x: 103, y: 118, col: '#fb923c' },
            { x: 131, y: 118, col: '#f97316' },
            { x: 131, y: 90, col: '#fb923c' },
            { x: 159, y: 90, col: '#f59e0b' },
            { x: 187, y: 90, col: '#f97316' },
          ].map((seg, i) => (
            <circle key={i} cx={seg.x} cy={seg.y} r="13.5" fill={seg.col} stroke="#9a3412" strokeWidth="2" />
          ))}
          {/* Smiling kitten snake head */}
          <g transform="translate(216,90)">
            <polygon points="-10,-12 -14,-22 -2,-15" fill="#ea580c" stroke="#7c2d12" strokeWidth="1.8" />
            <polygon points="10,-12 14,-22 2,-15" fill="#ea580c" stroke="#7c2d12" strokeWidth="1.8" />
            <circle cx="0" cy="0" r="16" fill="#ea580c" stroke="#7c2d12" strokeWidth="2" />
            <circle cx="5" cy="-4" r="3" fill="#ffffff" />
            <circle cx="6" cy="-4" r="1.6" fill="#1e293b" />
            <circle cx="5" cy="4" r="3" fill="#ffffff" />
            <circle cx="6" cy="4" r="1.6" fill="#1e293b" />
          </g>
          {/* Shiny red target berry ahead */}
          <g transform="translate(284,90)">
            <circle cx="0" cy="2" r="14" fill="#ef4444" stroke="#991b1b" strokeWidth="2" />
            <circle cx="-4" cy="-3" r="4" fill="#fecaca" opacity="0.8" />
            <ellipse cx="3" cy="-13" rx="7" ry="3.5" transform="rotate(-25 3 -13)" fill="#22c55e" />
          </g>
        </svg>
      );

    // 10. POTION COLOR SORT (WATER SORT PUZZLE)
    case 'bake':
      return (
        <svg viewBox="0 0 360 170" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="potionBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#581c87" />
            </linearGradient>
          </defs>
          <rect width="360" height="170" fill="url(#potionBg)" />
          {/* Tilted pouring potion vial */}
          <g transform="translate(128,44) rotate(36)">
            <rect x="-15" y="-34" width="30" height="72" rx="14" fill="rgba(255,255,255,0.22)" stroke="#ffffff" strokeWidth="2.5" />
            <rect x="-12" y="2" width="24" height="32" rx="10" fill="#38bdf8" />
          </g>
          {/* Pouring glowing aqua stream */}
          <path d="M 148 56 Q 168 62, 174 104" fill="none" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
          {/* 3 upright crystal vials with layered colored potions */}
          {[
            { x: 74, layers: ['#f43f5e', '#f43f5e', '#facc15'] },
            { x: 174, layers: ['#38bdf8', '#38bdf8', '#38bdf8'] },
            { x: 248, layers: ['#22c55e', '#a855f7', '#facc15'] },
          ].map((vial, vi) => (
            <g key={vi} transform={`translate(${vial.x}, 54)`}>
              <rect x="-19" y="0" width="38" height="96" rx="16" fill="rgba(255,255,255,0.16)" stroke="#ffffff" strokeWidth="2.5" />
              <rect x="-23" y="-6" width="46" height="8" rx="4" fill="#e9d5ff" />
              {vial.layers.map((col, li) => (
                <rect
                  key={li}
                  x="-15"
                  y={66 - li * 25}
                  width="30"
                  height="24"
                  rx={li === 0 ? 10 : 3}
                  fill={col}
                />
              ))}
              <line x1="-10" y1="12" x2="-10" y2="82" stroke="#ffffff" strokeWidth="2.5" opacity="0.45" strokeLinecap="round" />
            </g>
          ))}
        </svg>
      );

    // 11. STARLIGHT BRICK BREAKER
    case 'constellation': {
      const colors = ['#f43f5e', '#fb923c', '#facc15', '#38bdf8', '#a855f7'];
      return (
        <svg viewBox="0 0 360 170" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="brickBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#1e1b4b" />
            </linearGradient>
          </defs>
          <rect width="360" height="170" fill="url(#brickBg)" />
          {/* Colorful crystal brick rows */}
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3, 4, 5].map((c) => {
              if (r === 2 && (c === 2 || c === 3)) return null;
              return (
                <rect
                  key={`${r}-${c}`}
                  x={26 + c * 52}
                  y={16 + r * 22}
                  width="46"
                  height="16"
                  rx="5"
                  fill={colors[(r + c) % colors.length]}
                  stroke="#ffffff"
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                />
              );
            })
          )}
          {/* Shattering brick sparkles */}
          <g fill="#fde047">
            <rect x="150" y="64" width="7" height="7" rx="2" transform="rotate(24 150 64)" />
            <rect x="172" y="56" width="6" height="6" rx="2" transform="rotate(-18 172 56)" />
            <rect x="192" y="68" width="7" height="7" rx="2" transform="rotate(40 192 68)" />
          </g>
          {/* Ball bounce trajectory & glowing star ball */}
          <path d="M 192 138 L 166 76 L 122 104" fill="none" stroke="#fde047" strokeWidth="2.5" strokeDasharray="5 5" opacity="0.8" />
          <circle cx="166" cy="76" r="10" fill="#fef08a" stroke="#f59e0b" strokeWidth="2.5" />
          {/* Sleek glowing cat paddle */}
          <rect x="132" y="138" width="108" height="16" rx="8" fill="#f472b6" stroke="#ffffff" strokeWidth="2.5" />
          <rect x="148" y="142" width="76" height="4" rx="2" fill="#fbcfe8" />
        </svg>
      );
    }

    // 12. MEADOW MOUSE BONK (WHACK-A-MOLE)
    case 'flower':
      return (
        <svg viewBox="0 0 360 170" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="moleBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#86efac" />
              <stop offset="100%" stopColor="#16a34a" />
            </linearGradient>
          </defs>
          <rect width="360" height="170" fill="url(#moleBg)" />
          {/* 3 mossy meadow burrows */}
          {[
            { cx: 82, cy: 122, mouse: 'gray' },
            { cx: 180, cy: 96, mouse: 'gold' },
            { cx: 278, cy: 126, mouse: 'empty' },
          ].map((hole, i) => (
            <g key={i}>
              <ellipse cx={hole.cx} cy={hole.cy} rx="44" ry="16" fill="#451a03" stroke="#14532d" strokeWidth="3" />
              {hole.mouse !== 'empty' && (
                <g transform={`translate(${hole.cx}, ${hole.cy - 22})`}>
                  {/* Cute popping mouse ears & body */}
                  <circle cx="-17" cy="-16" r="10" fill={hole.mouse === 'gold' ? '#facc15' : '#94a3b8'} stroke="#475569" strokeWidth="2" />
                  <circle cx="-17" cy="-16" r="5" fill="#fda4af" />
                  <circle cx="17" cy="-16" r="10" fill={hole.mouse === 'gold' ? '#facc15' : '#94a3b8'} stroke="#475569" strokeWidth="2" />
                  <circle cx="17" cy="-16" r="5" fill="#fda4af" />
                  <ellipse cx="0" cy="4" rx="22" ry="22" fill={hole.mouse === 'gold' ? '#fde047' : '#cbd5e1'} stroke="#475569" strokeWidth="2" />
                  <circle cx="-7" cy="-2" r="3" fill="#0f172a" />
                  <circle cx="7" cy="-2" r="3" fill="#0f172a" />
                  <circle cx="0" cy="5" r="3.5" fill="#f43f5e" />
                </g>
              )}
              {/* Foreground rim of burrow */}
              <path d={`M ${hole.cx - 44} ${hole.cy} A 44 16 0 0 0 ${hole.cx + 44} ${hole.cy}`} fill="none" stroke="#15803d" strokeWidth="5" />
            </g>
          ))}
          {/* Playful golden bonk star burst above golden mouse */}
          <polygon points="180,20 185,31 197,32 188,40 191,51 180,45 169,51 172,40 163,32 175,31" fill="#fef08a" stroke="#d97706" strokeWidth="1.5" />
          <text x="226" y="42" fill="#ffffff" fontWeight="800" fontSize="18" fontFamily="Plus Jakarta Sans, system-ui, sans-serif">
            +2!
          </text>
        </svg>
      );

    // 13. PDST 50M SWIM SPRINT
    case 'swim':
      return (
        <svg viewBox="0 0 360 170" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="poolArtBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="50%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
          </defs>
          <rect width="360" height="170" fill="url(#poolArtBg)" />
          {/* Pool lane T-lines */}
          <rect x="28" y="42" width="304" height="5" fill="#0f172a" opacity="0.35" />
          <rect x="28" y="88" width="304" height="5" fill="#0f172a" opacity="0.35" />
          <rect x="28" y="134" width="304" height="5" fill="#0f172a" opacity="0.35" />
          {/* Lane ropes */}
          {[66, 112].map((ry) => (
            <line key={ry} x1="0" y1={ry} x2="360" y2={ry} stroke="#ffffff" strokeWidth="4" strokeDasharray="10 6" />
          ))}
          {/* Yellow touch wall */}
          <rect x="348" y="0" width="12" height="170" fill="#facc15" />
          {/* Swimmer wake & Jessica in pink cap */}
          <polygon points="212,86 112,72 112,102" fill="#fef08a" opacity="0.45" />
          <ellipse cx="212" cy="88" rx="22" ry="10" fill="#0f766e" />
          <rect x="202" y="85" width="18" height="6" fill="#fde047" />
          <circle cx="238" cy="88" r="11" fill="#ec4899" />
          <rect x="242" y="82" width="5" height="12" rx="2" fill="#0f172a" />
          {/* Bubbles */}
          <circle cx="174" cy="82" r="5" fill="#e0f2fe" opacity="0.85" />
          <circle cx="155" cy="95" r="4" fill="#fde047" opacity="0.9" />
          <circle cx="136" cy="85" r="3.5" fill="#ffffff" opacity="0.8" />
          {/* PDST badge */}
          <rect x="14" y="12" width="112" height="24" rx="8" fill="#0f172a" opacity="0.82" />
          <text x="70" y="28" textAnchor="middle" fill="#fde047" fontWeight="800" fontSize="11" fontFamily="Plus Jakarta Sans, system-ui, sans-serif">
            PDST 50m SPRINT
          </text>
        </svg>
      );

    // 14. ALPHA SPRINGBOARD DIVING
    case 'dive':
      return (
        <svg viewBox="0 0 360 170" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="diveSkyBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="68%" stopColor="#bae6fd" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          <rect width="360" height="170" fill="url(#diveSkyBg)" />
          {/* Deep pool water */}
          <rect x="0" y="122" width="360" height="48" fill="#0284c7" />
          <path d="M 0 122 Q 45 116 90 122 T 180 122 T 270 122 T 360 122" fill="none" stroke="#ffffff" strokeWidth="3" opacity="0.8" />
          {/* 1m Duraflex Springboard */}
          <rect x="0" y="90" width="52" height="40" fill="#475569" />
          <path d="M 18 90 Q 76 86 116 92" fill="none" stroke="#1e293b" strokeWidth="8" strokeLinecap="round" />
          <path d="M 20 87 Q 76 83 114 89" fill="none" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
          {/* Arc & Tucking Diver */}
          <path d="M 118 82 Q 196 14 256 118" fill="none" stroke="#0284c7" strokeWidth="2.5" strokeDasharray="6 6" opacity="0.65" />
          <g transform="translate(202, 52) rotate(32)">
            <circle cx="0" cy="4" r="15" fill="#0f766e" />
            <circle cx="-5" cy="-11" r="9" fill="#f6d5b8" />
            <circle cx="-12" cy="-13" r="4.5" fill="#ec4899" />
            <circle cx="0" cy="0" r="24" fill="none" stroke="#fde047" strokeWidth="2.5" strokeDasharray="8 5" />
          </g>
          {/* Judge 9.5 card */}
          <rect x="278" y="16" width="66" height="42" rx="10" fill="#ffffff" stroke="#0284c7" strokeWidth="2.5" />
          <text x="311" y="31" textAnchor="middle" fill="#64748b" fontWeight="800" fontSize="9" fontFamily="Plus Jakarta Sans, system-ui, sans-serif">
            201C · 104C
          </text>
          <text x="311" y="50" textAnchor="middle" fill="#0284c7" fontWeight="900" fontSize="18" fontFamily="Plus Jakarta Sans, system-ui, sans-serif">
            9.5
          </text>
        </svg>
      );

    // 15. STARCLAN YARN SLINGSHOT
    case 'slingshot':
      return (
        <svg viewBox="0 0 360 170" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="slingSkyBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="75%" stopColor="#fef3c7" />
              <stop offset="100%" stopColor="#fde68a" />
            </linearGradient>
          </defs>
          <rect width="360" height="170" fill="url(#slingSkyBg)" />
          {/* Meadow ground */}
          <rect x="0" y="142" width="360" height="28" fill="#16a34a" />
          {/* Wooden Slingshot */}
          <path d="M 76 146 L 76 112 L 66 94 M 76 112 L 86 94" fill="none" stroke="#78350f" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          {/* Elastic + Dotted Arc */}
          <line x1="66" y1="96" x2="48" y2="108" stroke="#e11d48" strokeWidth="3.5" />
          <line x1="86" y1="96" x2="48" y2="108" stroke="#be123c" strokeWidth="3.5" />
          <path d="M 54 104 Q 152 24 248 84" fill="none" stroke="#ffffff" strokeWidth="3" strokeDasharray="6 6" />
          {/* Pink Star-Yarn Ball */}
          <circle cx="48" cy="108" r="14" fill="#ec4899" stroke="#831843" strokeWidth="2.5" />
          <text x="48" y="113" textAnchor="middle" fill="#fde047" fontWeight="900" fontSize="14">★</text>
          {/* Wooden Fort Tower & Golden Star Jars */}
          <rect x="228" y="96" width="14" height="46" rx="2" fill="#d97706" stroke="#78350f" strokeWidth="2" />
          <rect x="296" y="96" width="14" height="46" rx="2" fill="#d97706" stroke="#78350f" strokeWidth="2" />
          <rect x="222" y="82" width="94" height="14" rx="2" fill="#d97706" stroke="#78350f" strokeWidth="2" />
          {/* Berry Pop Barrel */}
          <rect x="256" y="112" width="26" height="30" rx="6" fill="#e11d48" stroke="#881337" strokeWidth="2" />
          <text x="269" y="131" textAnchor="middle" fill="#fef08a" fontWeight="800" fontSize="9">POP!</text>
          {/* Golden Star Jar on top */}
          <rect x="256" y="52" width="26" height="30" rx="7" fill="#fef08a" stroke="#ca8a04" strokeWidth="2.5" />
          <rect x="262" y="47" width="14" height="6" fill="#92400e" />
          <text x="269" y="73" textAnchor="middle" fill="#d97706" fontWeight="900" fontSize="16">★</text>
        </svg>
      );
  }
}
