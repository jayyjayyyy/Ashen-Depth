// Ember Streak (AshenDepthTB test build): reward-only kill streak.
// Fast, risky clearing pays extra embers/gold (XP at half bonus). It stacks
// WITH the Rampage talent (which is damage) instead of duplicating it.
// Kept free of 3D/DOM code so it can be tested, like progression.js.

export const STREAK_WINDOW = 4.0; // seconds between qualifying kills
export const STREAK_MILESTONES = [10, 25, 50];

// Multiplier on embers + gold for a given streak count.
export function streakMult(count) {
  if (count >= 35) return 2.5;
  if (count >= 20) return 2.0;
  if (count >= 10) return 1.5;
  if (count >= 5) return 1.25;
  return 1.0;
}

export function newStreak() {
  return { count: 0, expiresAt: -Infinity, best: 0 };
}

export function streakAlive(st, now) {
  return !!st && st.count > 0 && now <= st.expiresAt;
}

// Register a qualifying kill. weight: 1 normal, 3 mini-boss, 5 boss.
// Returns { count, mult, milestone } where milestone is the milestone just
// crossed (10/25/50) or null; each milestone fires once per streak.
export function streakKill(st, now, weight = 1) {
  const prev = streakAlive(st, now) ? st.count : 0;
  st.count = prev + Math.max(1, weight | 0);
  st.expiresAt = now + STREAK_WINDOW;
  if (st.count > st.best) st.best = st.count;
  const milestone = STREAK_MILESTONES.find((m) => prev < m && st.count >= m) || null;
  return { count: st.count, mult: streakMult(st.count), milestone };
}

export function resetStreak(st) {
  if (!st) return st;
  st.count = 0;
  st.expiresAt = -Infinity;
  return st;
}
