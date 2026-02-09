/**
 * Level system for Tamagotchi points.
 * Level 1: 0-99 pts, Level 2: 100-299, Level 3: 300-599, ... Level 10: 4500+ (max)
 * Each level requires 100 * levelNumber points to complete.
 */
export const MAX_LEVEL = 10;

/** Points required to reach the start of each level (cumulative). Level 1: 0, L2: 100, L3: 300, L4: 600... */
const POINTS_TO_LEVEL: number[] = (() => {
  const arr = [0];
  for (let n = 1; n <= MAX_LEVEL; n++) {
    arr.push(arr[n - 1] + 100 * n); // Level N needs 100*N points
  }
  return arr;
})();

/** Get level (1-10) from total points */
export function getLevel(totalPoints: number): number {
  for (let l = MAX_LEVEL; l >= 1; l--) {
    if (totalPoints >= POINTS_TO_LEVEL[l - 1]) return l;
  }
  return 1;
}

/** Points needed to complete current level and reach next */
export function getPointsNeededForNextLevel(totalPoints: number): number {
  const level = getLevel(totalPoints);
  if (level >= MAX_LEVEL) return 0;
  return 100 * (level + 1); // Level 2 needs 200, level 3 needs 300, etc.
}

/** Progress within current level: { current, required } for progress bar */
export function getProgressInLevel(totalPoints: number): { current: number; required: number } {
  const level = getLevel(totalPoints);
  if (level >= MAX_LEVEL) {
    return { current: 0, required: 0 };
  }
  const pointsAtLevelStart = POINTS_TO_LEVEL[level - 1];
  const pointsForThisLevel = 100 * (level + 1);
  const current = totalPoints - pointsAtLevelStart;
  return { current, required: pointsForThisLevel };
}
