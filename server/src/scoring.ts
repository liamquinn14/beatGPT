export interface AnswerRank {
  id: number;
  rank: number; // 1 = strongest consensus pick ("gold"), 2-4 = "silver", 5-8 = weak
}

export interface RoundResult {
  points: number;
  perfectRound: boolean;
  championCorrect: boolean; // champion pick was rank 1 (gold)
  breakdown: { id: number; rank: number; placement: "champion" | "runnerUp"; earned: number }[];
}

export const MAX_ROUNDS = 7;
export const WIN_SCORE = 99;
export const PERFECT_ROUND_SCORE = 33;

/** Mirrors the original BeatGPT scoring rules:
 *  - gold (rank 1) in the champion slot: 12 points
 *  - silver (rank 2-4) in the champion slot: 5 points
 *  - silver (rank 2-4) in a runner-up slot: 5 points each
 *  - placing the gold answer as champion AND all three silvers as
 *    runners-up in the same round is a "perfect round": flat 33 points
 *    (a 6-point bonus over the 27 you'd get item-by-item) — 3 perfect
 *    rounds in a row is exactly enough to hit the 99-point win condition.
 */
export function scoreRound(
  answers: AnswerRank[],
  championId: number,
  runnerUpIds: number[]
): RoundResult {
  if (runnerUpIds.length !== 3) throw new Error("Exactly 3 runner-up answers are required");
  if (new Set([championId, ...runnerUpIds]).size !== 4) throw new Error("Champion and runner-up picks must be distinct");

  const byId = new Map(answers.map((a) => [a.id, a]));
  const champion = byId.get(championId);
  if (!champion) throw new Error("Champion id not found among this question's answers");
  const runnersUp = runnerUpIds.map((id) => {
    const a = byId.get(id);
    if (!a) throw new Error(`Runner-up id ${id} not found among this question's answers`);
    return a;
  });

  const isSilver = (rank: number) => rank >= 2 && rank <= 4;
  const runnerUpRanks = runnersUp.map((a) => a.rank).sort();
  const perfectRound = champion.rank === 1 && JSON.stringify(runnerUpRanks) === JSON.stringify([2, 3, 4]);

  const breakdown: RoundResult["breakdown"] = [];
  let points: number;

  if (perfectRound) {
    points = PERFECT_ROUND_SCORE;
    breakdown.push({ id: champion.id, rank: champion.rank, placement: "champion", earned: 12 });
    for (const r of runnersUp) breakdown.push({ id: r.id, rank: r.rank, placement: "runnerUp", earned: 5 });
  } else {
    const championEarned = champion.rank === 1 ? 12 : isSilver(champion.rank) ? 5 : 0;
    breakdown.push({ id: champion.id, rank: champion.rank, placement: "champion", earned: championEarned });
    let runnerUpTotal = 0;
    for (const r of runnersUp) {
      const earned = isSilver(r.rank) ? 5 : 0;
      runnerUpTotal += earned;
      breakdown.push({ id: r.id, rank: r.rank, placement: "runnerUp", earned });
    }
    points = championEarned + runnerUpTotal;
  }

  return { points, perfectRound, championCorrect: champion.rank === 1, breakdown };
}
