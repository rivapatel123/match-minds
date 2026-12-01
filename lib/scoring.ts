import { RevealGroup } from "./types";

const MAX_POINTS = 5;

/**
 * Points for a matching group of size k, among N total players.
 *
 * Rules:
 * - k === 1 (no match): 0
 * - k === N (everyone wrote it): 0 — the most obvious possible answer
 * - k === N - 1 AND k >= 3 (everyone-but-one wrote it): 0 — still an "obvious"
 *   answer, but only once that leaves a group of 3+. At N=3, k=2 is also
 *   "everyone but one" — that case is deliberately NOT zeroed out below,
 *   since matching exactly one other person is the rule's own definition of
 *   the ideal outcome. Flip the `k >= 3` guard off if you want the strict
 *   "everyone except one always scores 0" reading instead.
 * - otherwise: 5 - (k - 2), which gives 5 for a pair, 4 for a trio, etc.
 */
function pointsForGroupSize(k: number, totalPlayers: number): number {
  if (k <= 1) return 0;
  if (k === totalPlayers) return 0;
  if (k === totalPlayers - 1 && k >= 3) return 0;
  return Math.max(0, MAX_POINTS - (k - 2));
}

export function normalizeWord(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, " ");
}

export function computeRoundScoring(
  answers: { playerId: string; word: string | null }[],
  totalPlayers: number
): { groups: RevealGroup[]; pointsAwarded: Record<string, number> } {
  const byWord = new Map<string, string[]>();

  for (const { playerId, word } of answers) {
    if (word === null || word.trim() === "") continue;
    const key = normalizeWord(word);
    if (!byWord.has(key)) byWord.set(key, []);
    byWord.get(key)!.push(playerId);
  }

  const groups: RevealGroup[] = [];
  const pointsAwarded: Record<string, number> = {};

  for (const { playerId } of answers) {
    pointsAwarded[playerId] = 0;
  }

  for (const [word, playerIds] of byWord.entries()) {
    const points = pointsForGroupSize(playerIds.length, totalPlayers);
    groups.push({ word, playerIds, points });
    for (const playerId of playerIds) {
      pointsAwarded[playerId] = points;
    }
  }

  groups.sort((a, b) => b.playerIds.length - a.playerIds.length);

  return { groups, pointsAwarded };
}
