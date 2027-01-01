import { EX, mid } from './exercises.js';
import { counts, history, setsDone } from './progress.js';
import { addDays, day, fromKey, keyOf, monday, month } from './time.js';
import { limited, proteinDays, stepGoal, stepHits, stepSum, trend } from './body.js';
export { day, monday, month };

export const PLATES = [['White', 0], ['Green', 500], ['Yellow', 1500], ['Blue', 3500], ['Red', 7000]];
const BANK = 8000;
const BIG = ['legpress', 'squat', 'hack', 'smith', 'dbbench', 'press', 'incline', 'row', 'machrow', 'pulldown', 'hipthrust', 'rdl'];
const sorted = (s) => [...s].sort((a, b) => a.t - b.t);

// Sessions that count, at most one a day.
export const trained = (sessions) => { const days = new Set(); return sorted(sessions).filter((s) => counts(s) && !days.has(day(s.t)) && days.add(day(s.t))); };

// One session a day and three a week earn XP, so skipping rest never pays.
export function earns(sessions, t) {
  const week = trained(sessions).filter((s) => s.t < t && monday(s.t) === monday(t));
  return week.length < 3 && !week.some((s) => day(s.t) === day(t));
}

const bestAt8 = (sets) => Math.max(0, ...sets.filter((s) => s[1] >= 8).map((s) => s[0]));
export function bests(sessions) {
  const best = {}, out = [];
  for (const s of sorted(sessions)) {
    const now = {};
    for (const i of s.items) if (i.sets.length) now[i.ex] = Math.max(now[i.ex] || 0, bestAt8(i.sets));
    for (const ex in now) {
      if (ex in best && now[ex] > best[ex]) out.push({ t: s.t, ex, kg: now[ex] });
      best[ex] = Math.max(best[ex] || 0, now[ex]);
    }
  }
  return { best, list: out };
}

const reps = (sets) => sets.reduce((a, s) => a + s[1], 0), top = (sets) => Math.max(...sets.map((s) => s[0]));
const beat = (a, b) => (top(a) > top(b) && bestAt8(a) > top(b)) || (top(a) === top(b) && reps(a) > reps(b));
// Worked out once, then shared by every week that gets checked.
function facts(S, now) {
  const h = {};
  return { protein: proteinDays(S), steps: stepHits(S.steps, now), history: (ex) => (h[ex] ||= history(S.sessions, ex)) };
}
function questsIn(S, start, all) {
  const sessions = S.sessions, more = S.more && start > S.more, end = addDays(start, 7), week = sessions.filter((s) => s.t >= start && s.t < end), before = sessions.some((s) => s.t < start && setsDone(s));
  const ids = [...new Set(week.flatMap((s) => s.items.filter((i) => i.sets.length).map((i) => i.ex)))];
  const better = ids.filter((ex) => { const h = all.history(ex); return h.some((x, n) => n && x.t >= start && x.t < end && beat(x.sets, h[n - 1].sets)); }).length;
  const twice = { n: 'Train twice', have: trained(week).length, need: 2, note: 'Keeps your streak going' };
  const lift = before ? { n: 'Beat last time on 3 exercises', have: better, need: 3, note: 'One more rep counts' } : { n: 'Try 5 exercises', have: ids.length, need: 5, note: 'Finding your starting weights' };
  if (!more) return [twice, { n: 'Finish every set in a session', have: week.some((s) => s.items.length && s.items.every((i) => i.sets.length >= i.n)) ? 1 : 0, need: 1, note: 'Any session this week' }, lift];
  const inside = (x) => x.t >= start && x.t < end, out = [twice, lift,
    { n: 'Hit your protein on 5 days', have: all.protein.filter(inside).length, need: 5, note: 'Any five this week', go: 'tab:food', act: 'Log food' },
    { n: 'Weigh in 3 times', have: limited(S.weigh.filter((w) => !w.s && inside(w)), 3).length, need: 3, note: 'Same time of day works best', go: 'sheet:weigh', act: 'Weigh in' }];
  // Steps only count if you were already logging them before the week began.
  const ready = stepGoal(S.steps, start).goal, from = keyOf(addDays(start, -14)), to = keyOf(start);
  if (ready && Object.keys(S.steps).some((k) => k >= from && k < to)) out.push({ n: 'Hit your steps on 4 days', have: all.steps.filter(inside).length, need: 4, note: `${num(ready)} a day`, go: 'sheet:move', act: 'Update' });
  return out;
}
export const quests = (state, now) => questsIn(state, monday(now), facts(state, now));

export function streak(sessions, now) {
  const c = trained(sessions);
  let weeks = 0, spare = 1; const marks = [];
  if (c.length) for (let w = monday(c[0].t), first = w, end = monday(now); w <= end; w = addDays(w, 7)) {
    const inWeek = c.filter((s) => monday(s.t) === w);
    if (inWeek.length >= 2) { weeks++; marks.push({ weeks, t: inWeek[1].t }); if (weeks % 8 === 0) spare++; }
    else if (w !== end && w !== first) { if (spare && weeks) spare--; else { weeks = 0; spare = 1; } }
  }
  return { weeks, spare, marks };
}

const hit = (b, sessions, m) => sorted(sessions).find((s) => month(s.t) === m && s.items.some((i) => i.ex === b.ex && i.sets.some((x) => x[0] >= b.kg && x[1] >= b.reps)));
export function boss(state, now) {
  const m = month(now), b = state.bosses[m];
  return b ? { ...b, best: bests(state.sessions).best[b.ex] || 0, beaten: !!hit(b, state.sessions, m) } : null;
}
export function pickBoss(state, now) {
  const can = BIG.filter((ex) => { const h = history(state.sessions, ex); return !state.avoid.includes(ex) && h.length > 1 && now - h.at(-1).t < 30 * 864e5; });
  if (!can.length) return null;
  const ex = can[new Date(now).getMonth() % Math.min(can.length, 4)], kg = history(state.sessions, ex).at(-1).sets.at(-1)[0];
  return { ex, kg: kg + 2 * EX[ex].step, reps: 8 };
}

export function score(state, now) {
  const rows = [], all = sorted(state.sessions), add = (t, n, why) => rows.push({ t, n, why });
  if (state.me) add(state.since || 0, 100, 'Setup');
  const pb = bests(all).list;
  for (const s of all) {
    if (!setsDone(s) || !earns(all, s.t)) continue;
    add(s.t, setsDone(s) * 5, 'Sets finished');
    if (counts(s)) add(s.t, 50, 'Session finished');
    for (const p of pb) if (p.t === s.t) add(s.t, 25, 'Personal best: ' + mid(p.ex));
  }
  const known = facts(state, now);
  for (const w of new Set(all.map((s) => monday(s.t)))) if (questsIn(state, w, known).every((q) => q.have >= q.need)) add(w, 50, 'All weekly quests');
  for (const m in state.bosses) { const h = hit(state.bosses[m], all, m); if (h) add(h.t, 100, 'Boss beaten'); }
  for (const d of known.protein) add(d.t, 10, 'Protein target');
  for (const d of known.steps) add(d.t, 10, 'Step goal');
  for (const d of limited(state.runs.filter((x) => x.km >= 1), 3)) add(d.t, 30, 'Run');
  for (const d of limited(state.weigh.filter((x) => !x.s), 3)) add(d.t, 5, 'Weigh-in');
  return { rows, xp: rows.reduce((a, r) => a + r.n, 0) };
}

export function rank(xp) {
  const into = xp % BANK, i = PLATES.reduce((a, p, n) => (into >= p[1] ? n : a), 0), up = PLATES[i + 1];
  return { bar: Math.floor(xp / BANK) + 1, i, name: PLATES[i][0], into, from: PLATES[i][1], to: up ? up[1] : BANK, nextName: up ? up[0] : null };
}

export const lifted = (sessions) => sessions.reduce((a, s) => a + s.items.reduce((b, i) => b + i.sets.reduce((c, x) => c + x[0] * x[1], 0) * (EX[i.ex].each || EX[i.ex].side ? 2 : 1), 0), 0);

const num = (x) => x.toLocaleString('en-GB');
function about(t, now) {
  const d = new Date(t), y = d.getFullYear() === new Date(now).getFullYear() ? '' : ' ' + d.getFullYear();
  return (d.getDate() <= 10 ? 'early ' : d.getDate() <= 20 ? 'mid ' : 'late ') + d.toLocaleDateString('en-GB', { month: 'long' }) + y;
}
export function milestones(state, now) {
  const near = [], earned = [], c = trained(state.sessions);
  const ladder = (steps, have, name, when, note, unit = '') => { for (const n of steps) { if (have >= n) earned.push({ n: name(n), t: when(n) }); else { near.push({ n: name(n), have, need: n, unit, note: note ? note(n) : '' }); break; } } };
  const recent = c.filter((s) => now - s.t < 28 * 864e5).length, span = c.length ? Math.min(28, (now - c[0].t) / 864e5) : 0;
  ladder([1, 10, 25, 50, 100, 150, 200, 300, 500], c.length, (n) => (n === 1 ? 'First session' : n + ' sessions'), (n) => c[n - 1].t,
    (n) => (span >= 10 && recent ? 'At your pace, ' + about(now + ((n - c.length) / (recent / span)) * 864e5, now) : ''));
  const sk = streak(state.sessions, now), firstAt = (n) => sk.marks.find((m) => m.weeks === n)?.t, bestWeeks = Math.max(0, ...sk.marks.map((m) => m.weeks));
  for (const n of [4, 8, 12, 26, 52]) { if (bestWeeks >= n) earned.push({ n: n + '-week streak', t: firstAt(n) }); else { near.push({ n: n + '-week streak', have: sk.weeks, need: n, note: 'Two sessions a week' }); break; } }
  const pb = bests(state.sessions);
  if (pb.list.length) earned.push({ n: 'First personal best', t: pb.list[0].t });
  let shown = 0;
  for (const ex of BIG) {
    const h = history(state.sessions, ex); if (!h.length) continue;
    const e = EX[ex], base = h[0].sets.at(-1)[0] || e.step;
    for (const f of [1.25, 1.5, 2]) {
      const kg = Math.max(base + 2 * e.step, Math.ceil((base * f) / e.step - 1e-9) * e.step), n = `${e.n} ${kg} kg${e.each ? ' each' : ''} for 8`, got = h.find((x) => bestAt8(x.sets) >= kg);
      if (got) { if (!earned.some((m) => m.n === n)) earned.push({ n, t: got.t }); continue; }
      if (shown < 3 && !state.avoid.includes(ex)) { near.push({ n, have: pb.best[ex] || 0, need: kg, unit: ' kg', note: '' }); shown++; }
      break;
    }
  }
  const w = trend(state.weigh), m2 = state.me ? (state.me.h / 100) ** 2 : 0;
  if (w.length > 1) {
    const from = w[0].avg, low = Math.min(...w.map((x) => x.avg)), steps = [2, 4, 6, 8, 10, 15, 20, 30].filter((n) => from - n >= 20 * m2);
    ladder(steps, Math.max(0, from - low), (n) => `Weight trend down ${n} kg`, (n) => w.find((x) => from - x.avg >= n).t, () => 'At a steady pace, never a rush', ' kg');
  }
  const runs = sorted(state.runs), far = Math.max(0, ...runs.map((x) => x.km));
  if (runs.length) earned.push({ n: 'First run', t: runs[0].t });
  ladder([5, 10, 21.1], far, (n) => (n === 5 ? 'First 5 km run' : n === 10 ? '10 km run' : 'Half marathon'), (n) => runs.find((x) => x.km >= n).t, () => (runs.length ? 'Your longest run so far' : 'Log a run to start'), ' km');
  const pd = proteinDays(state);
  if (state.food.length) ladder([5, 25, 50, 100, 200, 365], pd.length, (n) => `Protein target hit on ${n} days`, (n) => pd[n - 1].t);
  const walked = Object.keys(state.steps).sort();
  if (walked.length) ladder([50000, 100000, 250000, 500000, 1000000, 2500000, 5000000], stepSum(state.steps), (n) => num(n) + ' steps', (n) => { let a = 0; return fromKey(walked.find((k) => (a += state.steps[k]) >= n)); }, null, ' steps');
  if (state.pics.length) earned.push({ n: 'Starting photos', t: sorted(state.pics)[0].t });
  let sum = 0; const tons = [5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000], all = sorted(state.sessions), tot = lifted(all);
  ladder(tons, tot, (n) => num(n) + ' kg lifted in total', (n) => { sum = 0; return all.find((s) => (sum += lifted([s])) >= n).t; }, null, ' kg');
  for (const o of state.own) o.done ? earned.push({ n: o.n, t: o.done, own: true }) : near.push({ n: o.n, have: 0, need: 1, own: true, note: 'Your own milestone' });
  return { near, earned: earned.sort((a, b) => b.t - a.t) };
}
