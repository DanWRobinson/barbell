import { EX } from './exercises.js';

const inRange = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;
export function check(me) {
  const bad = {};
  if (!inRange(me.h, 120, 230)) bad.h = 'Enter your height in centimetres, such as 178.';
  if (!inRange(me.w, 35, 300)) bad.w = 'Enter your weight in kilos, such as 82.5.';
  if (!inRange(me.a, 18, 90)) bad.a = 'Enter your age. Plans are for adults of 18 to 90.';
  return bad;
}

const to = (v, step) => Math.round(v / step) * step;
export function targets(me) {
  const m2 = (me.h / 100) ** 2, rest = 10 * me.w + 6.25 * me.h - 5 * me.a + (me.sex === 'f' ? -161 : 5), burn = rest * 1.5;
  const light = me.w / m2 < 20, capped = me.w > 30 * m2;
  return { rest, burn, light, capped, kcal: to(light ? burn : Math.max(burn * 0.83, rest), 50), prot: to(Math.min(me.w, 30 * m2) * 1.8, 5) };
}

// Each slot lists exercises in order of preference. The last in each loads no sore area.
const SLOTS = {
  A: [['squat', 'smith', 'hack', 'legpress'], ['pulldown', 'machrow'], ['press', 'dbbench', 'inclinemach'], ['legcurl', 'lyingcurl'], ['pushdown', 'overtri', 'dbcurl'], ['calf']],
  B: [['legpress', 'hack', 'smith'], ['dbbench', 'press'], ['row', 'machrow'], ['rdl', 'hipthrust', 'legcurl'], ['shoulder', 'dbpress', 'facepull'], ['dbcurl', 'cablecurl', 'pushdown']],
  C: [['hipthrust', 'lyingcurl', 'rdl', 'legcurl'], ['incline', 'inclinemach', 'press'], ['pulldown', 'machrow', 'row'], ['legpress', 'hack', 'smith'], ['cablelat', 'dblat', 'facepull'], ['overtri', 'pushdown']],
};
const safe = (x, me, avoid) => !avoid.includes(x) && !EX[x].avoid.some((a) => me.hurt.includes(a));
export function buildPlan(me, avoid = [], subs = {}) {
  const size = { 45: 4, 60: 5, 75: 6 }[me.len] || 5, plan = {};
  for (const key in SLOTS) {
    const out = [];
    for (const slot of SLOTS[key]) {
      if (out.length === size) break;
      const ok = (x) => safe(x, me, avoid) && !out.includes(x);
      let pick = slot.find((x) => ok(x) && !(EX[x].adv && me.exp === 0));
      const sub = subs[pick || slot[0]];
      if (sub && EX[sub] && ok(sub)) pick = sub;
      if (pick) out.push(pick);
    }
    plan[key] = out;
  }
  return plan;
}

export const swaps = (ex, me, avoid = [], used = []) => EX[ex].alts.filter((x) => safe(x, me, avoid) && !used.includes(x));

export function startKg(ex, me) {
  const e = EX[ex];
  if (me.kg?.[ex] > 0) return me.kg[ex];
  const scale = (me.w / 80) ** 0.67 * (me.sex === 'f' ? 0.6 : 1) * [0.6, 1, 1.25][me.exp];
  return Math.max(e.min, Math.floor((e.base * scale) / e.step) * e.step);
}
