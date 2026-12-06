export interface WordMemoryRecord {
  /**
   * Ebbinghaus memory strength stage:
   * 0 = Needs quick review (missed recently)
   * 1 = Just learned (review in ~15 min)
   * 2 = Familiar (review in 1 day)
   * 3 = Growing strong (review in 3 days)
   * 4 = Strong memory (review in 7 days)
   * 5 = Long-term mastered (review in 21 days)
   */
  stage: number;
  lastSeenAt: number;
  nextReviewAt: number;
  correctCount: number;
  wrongCount: number;
}

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

// Real spaced-repetition intervals matching Ebbinghaus forgetting curve
export const MEMORY_INTERVALS_MS: Record<number, number> = {
  0: 2 * MINUTE,
  1: 15 * MINUTE,
  2: 1 * DAY,
  3: 3 * DAY,
  4: 7 * DAY,
  5: 21 * DAY,
};

export const MEMORY_STAGE_LABELS: Record<number, string> = {
  0: 'Needs Review',
  1: 'Learning',
  2: 'Familiar',
  3: 'Growing',
  4: 'Strong',
  5: 'Mastered',
};

export function updateWordMemoryRecord(
  existing: WordMemoryRecord | undefined,
  wasFirstTryCorrect: boolean,
  now = Date.now()
): WordMemoryRecord {
  const prevCorrect = existing?.correctCount ?? 0;
  const prevWrong = existing?.wrongCount ?? 0;

  if (wasFirstTryCorrect) {
    const nextStage = Math.min(5, (existing?.stage ?? 0) + 1);
    return {
      stage: nextStage,
      lastSeenAt: now,
      nextReviewAt: now + MEMORY_INTERVALS_MS[nextStage],
      correctCount: prevCorrect + 1,
      wrongCount: prevWrong,
    };
  }

  return {
    stage: 0,
    lastSeenAt: now,
    nextReviewAt: now + MEMORY_INTERVALS_MS[0],
    correctCount: prevCorrect,
    wrongCount: prevWrong + 1,
  };
}

export interface AdaptiveProfile {
  estimatedIReadyScore: number; // 540..605
  targetTier: 1 | 2 | 3;
  accuracyPct: number;
  dueReviewCount: number;
  learningCount: number;
  strongMasteredCount: number;
  totalTrackedWords: number;
}

export function computeAdaptiveProfile(
  wordMemory: Record<string, WordMemoryRecord>,
  answeredSkillsCount: number,
  now = Date.now()
): AdaptiveProfile {
  const entries = Object.values(wordMemory);
  let totalCorrect = 0;
  let totalWrong = 0;
  let stagePoints = 0;
  let dueReviewCount = 0;
  let learningCount = 0;
  let strongMasteredCount = 0;

  for (const rec of entries) {
    totalCorrect += rec.correctCount;
    totalWrong += rec.wrongCount;
    stagePoints += rec.stage;

    if (rec.stage === 0 || rec.nextReviewAt <= now) {
      dueReviewCount += 1;
    }
    if (rec.stage >= 4) {
      strongMasteredCount += 1;
    } else if (rec.stage >= 1) {
      learningCount += 1;
    }
  }

  const totalAttempts = totalCorrect + totalWrong;
  const accuracyPct =
    totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 100;

  // Dynamic i-Ready 540–605 estimator: grows steadily with memory depth, skills, and accuracy
  const masteryGain = Math.min(42, Math.round(stagePoints * 0.28));
  const skillGain = Math.min(18, Math.round(answeredSkillsCount * 0.35));
  const accuracyBonus = totalAttempts >= 8 ? Math.round((accuracyPct - 65) * 0.14) : 0;

  const estimatedIReadyScore = Math.max(
    540,
    Math.min(605, 540 + masteryGain + skillGain + accuracyBonus)
  );

  const targetTier: 1 | 2 | 3 =
    estimatedIReadyScore >= 578 ? 3 : estimatedIReadyScore >= 558 ? 2 : 1;

  return {
    estimatedIReadyScore,
    targetTier,
    accuracyPct,
    dueReviewCount,
    learningCount,
    strongMasteredCount,
    totalTrackedWords: entries.length,
  };
}
