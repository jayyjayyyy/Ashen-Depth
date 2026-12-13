import { newStreak, streakKill, streakMult, streakAlive, resetStreak, STREAK_WINDOW } from "../src/game/streak.js";

let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.error("FAIL", msg); } };

// Tier boundaries.
check(streakMult(0) === 1 && streakMult(4) === 1, "1-4 kills: x1");
check(streakMult(5) === 1.25 && streakMult(9) === 1.25, "5-9 kills: x1.25");
check(streakMult(10) === 1.5 && streakMult(19) === 1.5, "10-19 kills: x1.5");
check(streakMult(20) === 2 && streakMult(34) === 2, "20-34 kills: x2");
check(streakMult(35) === 2.5 && streakMult(200) === 2.5, "35+ kills: x2.5 cap");

// Window refresh and expiry.
{
  const st = newStreak();
  let r = streakKill(st, 0);
  check(r.count === 1 && r.mult === 1 && r.milestone === null, "first kill starts streak");
  check(streakAlive(st, STREAK_WINDOW - 0.1), "alive inside window");
  r = streakKill(st, 3.9);
  check(r.count === 2, "kill inside window chains");
  check(streakAlive(st, 3.9 + STREAK_WINDOW), "window refreshed on kill");
  check(!streakAlive(st, 3.9 + STREAK_WINDOW + 0.01), "expires after window");
  r = streakKill(st, 100);
  check(r.count === 1, "kill after expiry restarts at 1");
}

// Weights: mini +3, boss +5.
{
  const st = newStreak();
  check(streakKill(st, 0, 3).count === 3, "mini-boss counts +3");
  check(streakKill(st, 1, 5).count === 8, "boss counts +5");
  check(streakMult(st.count) === 1.25, "weighted count reaches tier");
}

// Milestones fire once, including when a weighted kill jumps over one.
{
  const st = newStreak();
  let fired = [];
  for (let i = 0; i < 30; i++) { const r = streakKill(st, i * 0.5); if (r.milestone) fired.push(r.milestone); }
  check(JSON.stringify(fired) === "[10,25]", `milestones 10 and 25 fire once each (got ${fired})`);
  const st2 = newStreak();
  for (let i = 0; i < 8; i++) streakKill(st2, i * 0.5);
  const jump = streakKill(st2, 5, 5); // 8 -> 13, crosses 10
  check(jump.milestone === 10, "weighted jump over milestone still fires it");
  check(streakKill(st2, 5.5).milestone === null, "milestone does not refire");
}

// Best tracking and reset (floor change / death).
{
  const st = newStreak();
  for (let i = 0; i < 12; i++) streakKill(st, i * 0.5);
  check(st.best === 12, "best streak tracked");
  resetStreak(st);
  check(st.count === 0 && !streakAlive(st, 6), "reset clears the streak");
  check(streakKill(st, 7).count === 1, "streak restarts after reset");
}

if (fails) { console.error(`${fails} streak check(s) failed`); process.exit(1); }
console.log("streak tests passed");
