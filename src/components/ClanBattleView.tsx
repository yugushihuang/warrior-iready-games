import { CLANS, RARITY_META } from '../data/clansAndCats';
import { BattleLootResult, BattleMove, VocabQuestion, WarriorCat } from '../types';
import { CatAvatar } from './CatAvatar';

interface ClanBattleViewProps {
  playerCat: WarriorCat;
  enemyCat: WarriorCat;
  playerHP: number;
  enemyHP: number;
  selectedMove: BattleMove;
  roundLog: string;
  playerAnim: 'idle' | 'lunge' | 'hit';
  enemyAnim: 'idle' | 'lunge' | 'hit';
  screenShake: boolean;
  playerPopup: { id: number; text: string; isHeal?: boolean } | null;
  enemyPopup: { id: number; text: string } | null;
  fxOverlay: { id: number; text: string } | null;
  lootBanner: BattleLootResult | null;
  question: VocabQuestion;
  options: string[];
  locked: boolean;
  chosenOption: string | null;
  onSelectMove: (move: BattleMove) => void;
  onAnswer: (option: string) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

export function ClanBattleView({
  playerCat,
  enemyCat,
  playerHP,
  enemyHP,
  selectedMove,
  roundLog,
  playerAnim,
  enemyAnim,
  screenShake,
  playerPopup,
  enemyPopup,
  fxOverlay,
  lootBanner,
  question,
  options,
  locked,
  chosenOption,
  onSelectMove,
  onAnswer,
}: ClanBattleViewProps) {
  const clanInfo = CLANS[playerCat.clan];
  const enemyRarity = RARITY_META[enemyCat.rarity];
  const starLabel =
    question.tier === 1 ? '★' : question.tier === 2 ? '★★' : '★★★';

  const playerAnimClass =
    playerAnim === 'lunge'
      ? 'anim-lunge-right'
      : playerAnim === 'hit'
        ? 'anim-hit-shake'
        : 'anim-idle';

  const enemyAnimClass =
    enemyAnim === 'lunge'
      ? 'anim-lunge-left'
      : enemyAnim === 'hit'
        ? 'anim-hit-shake'
        : 'anim-idle';

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between gap-2">
      {/* Live Animated Forest Battle Stage */}
      <div
        className={`relative flex h-[156px] shrink-0 flex-col justify-between overflow-hidden rounded-2xl border-2 px-4 py-2 ${
          screenShake ? 'anim-screen-shake' : ''
        }`}
        style={{
          borderColor: clanInfo.border,
          background:
            'radial-gradient(circle at 50% 25%, rgba(253, 224, 71, 0.16), transparent 60%), linear-gradient(180deg, #0c192c 0%, #143627 68%, #071912 100%)',
        }}
      >
        {/* Painterly Book-Cover Clan Territory Backdrop */}
        <img
          src={clanInfo.bgImage}
          alt={`${playerCat.clan} battleground`}
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-75"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(5, 10, 20, 0.78) 0%, rgba(5, 10, 20, 0.28) 48%, rgba(5, 10, 20, 0.82) 100%)',
          }}
        />

        {/* HP Bars & Center Log */}
        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="max-w-[210px] flex-1">
            <div className="mb-1 flex items-center justify-between text-xs font-black text-white drop-shadow">
              <span>{playerCat.name}</span>
              <span className="font-num text-emerald-300">{playerHP} / 100 HP</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/25 bg-black/60">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${Math.max(0, Math.min(100, playerHP))}%`,
                  background: 'linear-gradient(90deg, #22c55e, #86efac)',
                }}
              />
            </div>
          </div>

          <div className="hidden max-w-[280px] truncate rounded-full bg-black/65 px-3 py-1 text-center text-xs font-black text-amber-300 sm:block">
            {roundLog}
          </div>

          <div className="max-w-[225px] flex-1 text-right">
            <div className="mb-1 flex items-center justify-between gap-1.5 text-xs font-black text-white drop-shadow">
              <span className="font-num text-red-300">{enemyHP} / 100 HP</span>
              <span className="truncate">
                {enemyCat.name}{' '}
                <span style={{ color: enemyRarity.color }}>
                  · {enemyRarity.icon} {enemyRarity.label}
                </span>
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/25 bg-black/60">
              <div
                className="ml-auto h-full transition-all duration-300"
                style={{
                  width: `${Math.max(0, Math.min(100, enemyHP))}%`,
                  background: 'linear-gradient(90deg, #ef4444, #fca5a5)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Fighters Ground */}
        <div className="relative flex flex-1 items-end justify-between px-4 pb-0.5 sm:px-10">
          {/* Player Cat */}
          <div className={`relative z-20 h-[92px] w-[92px] ${playerAnimClass}`}>
            <CatAvatar
              cat={playerCat}
              variant="battle"
              className="h-[92px] w-[92px] drop-shadow-[0_6px_10px_rgba(0,0,0,0.85)]"
            />
            {playerPopup && (
              <div
                key={playerPopup.id}
                className={`anim-float-dmg pointer-events-none absolute -top-2 left-1/2 z-30 whitespace-nowrap text-lg font-black ${
                  playerPopup.isHeal ? 'text-emerald-300' : 'text-red-400'
                }`}
                style={{ textShadow: '0 2px 6px #000' }}
              >
                {playerPopup.text}
              </div>
            )}
          </div>

          {/* Center FX Burst */}
          {fxOverlay && (
            <div
              key={fxOverlay.id}
              className="anim-slash-flash pointer-events-none absolute inset-0 z-30 flex items-center justify-center text-5xl"
            >
              {fxOverlay.text}
            </div>
          )}

          {/* Victory Loot Drop Banner */}
          {lootBanner && (
            <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 px-3 backdrop-blur-[2px]">
              <div className="flex flex-col items-center rounded-xl border-2 border-amber-300 bg-slate-900/95 px-4 py-2 text-center shadow-[0_0_24px_rgba(253,224,71,0.35)]">
                <div className="text-xs font-black tracking-wide text-amber-300">
                  🏆 {lootBanner.enemyName} Defeated ({RARITY_META[lootBanner.enemyRarity].label} Loot!)
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-center gap-3 text-sm font-black text-white">
                  <span className="font-num text-amber-200">
                    +{lootBanner.bonusCoins} Bonus StarCoins
                    {lootBanner.jackpotBonus ? ' (Jackpot!)' : ''}
                  </span>
                  {lootBanner.droppedRelic && (
                    <span className="text-sky-200">
                      · Rare Den Drop: {lootBanner.droppedRelic.icon} {lootBanner.droppedRelic.name}!
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Enemy Cat (mirrored to face player) */}
          <div className={`relative z-20 h-[92px] w-[92px] ${enemyAnimClass}`}>
            <div className="-scale-x-100">
              <CatAvatar
                cat={enemyCat}
                variant="battle"
                className="h-[92px] w-[92px] drop-shadow-[0_6px_10px_rgba(0,0,0,0.85)]"
              />
            </div>
            {enemyPopup && (
              <div
                key={enemyPopup.id}
                className="anim-float-dmg pointer-events-none absolute -top-2 left-1/2 z-30 whitespace-nowrap text-lg font-black text-amber-300"
                style={{ textShadow: '0 2px 6px #000, 0 0 10px #ef4444' }}
              >
                {enemyPopup.text}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Move Selector */}
      <div className="grid shrink-0 grid-cols-3 gap-2">
        {(
          [
            { id: 'slash', label: '🗡️ Claw Slash (35 DMG)' },
            { id: 'element', label: clanInfo.elementMove },
            { id: 'heal', label: '🌿 Herb Heal (+25 HP & 25 DMG)' },
          ] as { id: BattleMove; label: string }[]
        ).map((m) => {
          const active = selectedMove === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectMove(m.id)}
              className="min-h-[38px] cursor-pointer truncate rounded-xl border-[1.5px] px-2 py-1.5 text-center text-xs font-extrabold transition-all duration-150"
              style={{
                background: active
                  ? 'linear-gradient(135deg, #ea580c, #b45309)'
                  : 'rgba(30, 41, 59, 0.9)',
                borderColor: active ? '#fef08a' : 'rgba(255, 255, 255, 0.22)',
                color: active ? '#ffffff' : '#e2e8f0',
                boxShadow: active ? '0 0 10px rgba(234, 88, 12, 0.5)' : 'none',
              }}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {/* Battle Vocab Prompt */}
      <div
        className="flex shrink-0 items-center justify-between gap-3 rounded-xl border-[1.5px] border-emerald-400 px-3.5 py-2 text-white"
        style={{ background: 'linear-gradient(90deg, #15803d 0%, #166534 100%)' }}
      >
        <span
          className="iready-prompt-text font-extrabold leading-snug"
          style={{ fontSize: 'clamp(0.9rem, 1.5vw, 1.08rem)' }}
          dangerouslySetInnerHTML={{ __html: question.prompt }}
        />
        <span className="shrink-0 whitespace-nowrap text-xs font-extrabold text-amber-200">
          {question.skill} · {starLabel}
        </span>
      </div>

      {/* Battle Passage */}
      <div
        className="iready-passage-text flex min-h-0 flex-1 items-center rounded-xl border-2 border-slate-300 bg-slate-50 px-4 py-2.5 font-semibold leading-snug text-slate-900"
        style={{ fontSize: 'clamp(0.94rem, 1.55vw, 1.12rem)' }}
      >
        <div
          className="w-full"
          dangerouslySetInnerHTML={{ __html: question.sentence }}
        />
      </div>

      {/* Battle Options */}
      <div className="grid shrink-0 grid-cols-1 gap-2 sm:grid-cols-2">
        {options.map((optText, idx) => {
          const isCorrect = optText === question.correctAnswer;
          const isChosen = chosenOption === optText;

          let stateClass =
            'bg-white text-slate-900 border-slate-300 shadow-[0_3px_0_#94a3b8] hover:border-amber-400 hover:bg-amber-50/40';
          let letterClass = 'bg-slate-200 text-slate-700';

          if (locked) {
            if (isCorrect) {
              stateClass =
                'bg-emerald-100 text-emerald-950 border-emerald-600 shadow-[0_3px_0_#15803d]';
              letterClass = 'bg-emerald-600 text-white';
            } else if (isChosen) {
              stateClass = 'bg-red-100 text-red-950 border-red-600 shadow-[0_3px_0_#b91c1c]';
              letterClass = 'bg-red-600 text-white';
            }
          }

          return (
            <button
              key={`battle_${question.id}_${idx}`}
              type="button"
              disabled={locked}
              onClick={() => onAnswer(optText)}
              className={`flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-xl border-[2.5px] px-3 py-1.5 text-left font-extrabold transition-all duration-150 active:translate-y-[1px] disabled:cursor-default ${stateClass}`}
              style={{ fontSize: 'clamp(0.88rem, 1.4vw, 1.02rem)' }}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm font-black ${letterClass}`}
              >
                {LETTERS[idx]}
              </span>
              <span className="leading-snug">{optText}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
