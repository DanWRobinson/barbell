// Food, weight, steps and runs.
import { targets } from './plan.js';
import { addDays, day, fromKey, keyOf, monday } from './time.js';
export { keyOf };
const byTime = (x) => [...x].sort((a, b) => a.t - b.t), DAY = 864e5;

export const eaten = (food, t) => food.filter((f) => day(f.t) === day(t)).reduce((a, f) => ({ k: a.k + f.k, p: a.p + f.p }), { k: 0, p: 0 });
// The target that applied on a given day.
export function goalAt(S, t) {
  const g = byTime(S.goals), end = addDays(day(t), 1), on = g.filter((x) => x.t < end).at(-1) || g[0];
  if (on) return on;
  const x = targets(S.me); return { k: x.kcal, p: x.prot };
}
export function proteinDays(S) {
  const sums = new Map(), out = [];
  for (const f of byTime(S.food)) { const d = day(f.t), was = sums.get(d) || 0, goal = goalAt(S, d).p; sums.set(d, was + f.p); if (was < goal && was + f.p >= goal) out.push({ t: f.t }); }
  return out;
}
// Fills in what the first version didn't keep, and records a new target or weight after a change.
export function settle(S, now) {
  if (!S.me) return;
  const first = !S.more, t = targets(S.me), g = byTime(S.goals).at(-1), w = byTime(S.weigh).at(-1);
  if (first) S.more = now;
  const when = first && S.since ? S.since : now;
  if (!g || g.k !== t.kcal || g.p !== t.prot) S.goals.push({ t: when, k: t.kcal, p: t.prot });
  if (!w) S.weigh.push({ t: when, kg: S.me.w, s: 1 });
}
export function weighIn(S, kg, now, setup) { S.weigh = S.weigh.filter((w) => day(w.t) !== day(now)); S.weigh.push(setup ? { t: now, kg, s: 1 } : { t: now, kg }); }
export function trend(weigh) {
  let avg = null, last = 0;
  return byTime(weigh).map((w) => { avg = avg === null ? w.kg : avg + (1 - Math.exp(-(w.t - last) / (7 * DAY))) * (w.kg - avg); last = w.t; return { t: w.t, kg: w.kg, avg }; });
}
// The first few of each week, one a day.
export function limited(list, perWeek) { const days = new Set(), weeks = {}; return byTime(list).filter((x) => { const d = day(x.t), w = monday(x.t); if (days.has(d) || (weeks[w] || 0) >= perWeek) return false; days.add(d); weeks[w] = (weeks[w] || 0) + 1; return true; }); }

export function stepGoal(steps, now) {
  const first = Object.keys(steps).filter((k) => k < keyOf(now)).sort().slice(0, 7);
  return first.length < 7 ? { goal: null, days: first.length } : { goal: Math.round((first.reduce((a, k) => a + steps[k], 0) * 1.1) / 700) * 100, days: 7, last: first[6] };
}
export function stepHits(steps, now) { const g = stepGoal(steps, now); return g.goal ? Object.keys(steps).filter((k) => k > g.last && steps[k] >= g.goal).sort().map((k) => ({ t: fromKey(k) })) : []; }
export const stepSum = (steps) => Object.values(steps).reduce((a, x) => a + x, 0);
export const pace = (r) => { const s = Math.round((r.min * 60) / r.km); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const ranHard = (runs, now) => runs.some((r) => r.hard && day(r.t) === addDays(day(now), -1));

export const readSteps = (v) => { const s = String(v).trim(), x = /^\d{1,6}$/.test(s) ? +s : /^\d{1,3}[ ,.]\d{3}$/.test(s) ? +s.replace(/\D/g, '') : NaN; return x <= 100000 ? x : NaN; };
export function readTime(v) {
  const s = String(v).trim().replace(',', '.'), m = /^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)$/.exec(s);
  return m ? (+m[1] || 0) * 60 + +m[2] + +m[3] / 60 : /^\d{1,3}(\.\d+)?$/.test(s) ? +s : NaN;
}
export function checkRun(km, min) {
  if (!(km >= 0.1 && km <= 200)) return 'Type the distance in kilometres, such as 3.5.';
  if (!(min > 0 && min <= 1440)) return 'Type the time, such as 24 or 24:30.';
  return min / km < 2.5 || min / km > 30 ? 'Check the distance and time. That pace doesn’t look right.' : '';
}

export function usuals(S, now) {
  const seen = new Map(), hour = new Date(now).getHours();
  for (const f of byTime(S.food)) {
    if (now - f.t > 90 * DAY) continue;
    const key = f.n.toLowerCase(), h = Math.abs(new Date(f.t).getHours() - hour), old = seen.get(key) || { score: 0 };
    seen.set(key, { n: f.n, k: f.k, p: f.p, t: f.t, score: old.score + (Math.min(h, 24 - h) <= 2 ? 3 : 0.5) });
  }
  return [...seen].filter(([key]) => !S.hide.includes(key)).map((x) => x[1]).sort((a, b) => b.score - a.score || b.t - a.t);
}
