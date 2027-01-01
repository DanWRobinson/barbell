import { EX } from './exercises.js';
import { startKg } from './plan.js';

const DAY = 864e5;
export const LEGS = ['legpress', 'squat', 'hack', 'smith', 'rdl', 'hipthrust', 'legcurl', 'lyingcurl', 'calf'];
export const setsDone = (s) => s.items.reduce((a, i) => a + i.sets.length, 0);
export const counts = (s) => { const planned = s.items.reduce((a, i) => a + i.n, 0); return setsDone(s) > 0 && setsDone(s) >= planned / 2; };

// Legs kept light the day after a hard run are left out, unless they were as heavy as usual anyway.
export function history(sessions, ex, all) {
  const out = [];
  for (const s of [...sessions].sort((a, b) => a.t - b.t)) {
    const sets = s.items.filter((i) => i.ex === ex).flatMap((i) => i.sets), was = out.at(-1);
    if (sets.length && (all || !s.lite || !LEGS.includes(ex) || !was || Math.max(...sets.map((x) => x[0])) >= was.sets.at(-1)[0])) out.push({ t: s.t, sets });
  }
  return out;
}

const total = (sets) => sets.reduce((a, s) => a + s[1], 0);
const lighter = (kg, e) => Math.max(Math.min(kg, e.min), Math.min(kg - e.step, Math.floor((kg * 0.9) / e.step + 1e-9) * e.step));

export function next(ex, sessions, me, now = Date.now(), lite = false) {
  const x = plain(ex, sessions, me, now);
  return lite && LEGS.includes(ex) ? { ...x, kind: 'lite', kg: lighter(x.kg, EX[ex]), reps: [10, 10, 10], why: 'You ran hard yesterday, so this is lighter today. It won’t hold back your progress.' } : x;
}
function plain(ex, sessions, me, now) {
  const e = EX[ex], h = history(sessions, ex), last = h.at(-1), fresh = [10, 10, 10];
  if (!last) return { kind: 'first', kg: startKg(ex, me), reps: fresh, why: me.kg?.[ex] > 0 ? 'Starting from the weight you gave.' : 'First time, so it starts light. Pick a weight you could lift about 12 times.' };
  const kg = last.sets.at(-1)[0], three = last.sets.length >= 3;
  if (now - last.t >= 21 * DAY) return { kind: 'back', kg: lighter(kg, e), reps: fresh, last, why: 'It’s been three weeks or more, so you’re coming back a little lighter.' };
  if (three && last.sets.every((s) => s[0] === kg && s[1] >= 12)) return { kind: 'up', kg: kg + e.step, reps: fresh, last, why: `You got 12 reps in every set at ${kg} kg, so it goes up ${e.step} kg.` };
  if (last.sets[0][0] === kg && last.sets[0][1] < 8) return { kind: 'down', kg: Math.max(Math.min(kg, e.min), kg - e.step), reps: fresh, last, why: 'You got under 8 reps in your first set, so it comes down a step.' };
  const four = h.slice(-4), same = four.length === 4 && four.every((x) => x.sets.every((s) => s[0] === kg));
  if (same && four.slice(1).every((x) => total(x.sets) <= total(four[0].sets))) return { kind: 'reset', kg: lighter(kg, e), reps: fresh, last, why: 'Three sessions without beating this weight, so it drops 10% to build back up.' };
  const reps = [0, 1, 2].map((i) => Math.min(12, (last.sets[i] ?? last.sets.at(-1))[1] + 1));
  return { kind: 'same', kg, reps, last, why: 'Same weight. Aim for one more rep than last time.' };
}

export function nextKey(sessions) {
  const s = [...sessions].sort((a, b) => a.t - b.t).filter(counts).at(-1);
  return s ? { A: 'B', B: 'C', C: 'A' }[s.key] : 'A';
}
