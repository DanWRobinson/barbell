import { EX, AREAS } from './exercises.js';
import { check } from './plan.js';

const KEY = 'gym', VERSION = 1;
export const fresh = () => ({ v: VERSION, me: null, since: 0, sessions: [], active: null, avoid: [], subs: {}, bosses: {}, own: [], backup: 0 });
const num = (x, lo, hi) => typeof x === 'number' && x >= lo && x <= hi, known = (x) => Object.hasOwn(EX, x);
const okSession = (s) => s && ['A', 'B', 'C'].includes(s.key) && num(s.t, 0, 1e14) && Array.isArray(s.items) && s.items.every((i) => i && known(i.ex) && num(i.n, 0, 20) && Array.isArray(i.sets) && i.sets.every((x) => Array.isArray(x) && num(x[0], 0, 2000) && num(x[1], 0, 500)));
const okMe = (m) => !Object.keys(check(m)).length && ['m', 'f'].includes(m.sex) && [0, 1, 2].includes(m.exp) && [45, 60, 75].includes(m.len) && ['2', '3', '2 or 3'].includes(m.days)
  && Array.isArray(m.hurt) && m.hurt.every((a) => AREAS.includes(a)) && !!m.kg && typeof m.kg === 'object' && Object.entries(m.kg).every(([k, v]) => known(k) && num(v, 0, 2000));
function valid(s) {
  return s && typeof s === 'object' && s.v === VERSION && Array.isArray(s.sessions) && s.sessions.every(okSession) && (!s.active || okSession(s.active))
    && (!s.me || okMe(s.me)) && Array.isArray(s.avoid) && s.avoid.every(known)
    && Object.entries(s.subs || {}).every((x) => x.every(known)) && Object.values(s.bosses || {}).every((b) => b && known(b.ex) && num(b.kg, 0, 2000) && num(b.reps, 1, 100))
    && Array.isArray(s.own) && s.own.every((o) => o && typeof o.n === 'string' && num(o.done, 0, 1e14));
}
const parse = (raw) => { try { return JSON.parse(raw); } catch { return undefined; } };
const newer = (s) => !!s && typeof s.v === 'number' && s.v > VERSION;

export function load(storage) {
  const raw = storage.getItem(KEY);
  if (raw === null) return { state: fresh(), problem: null };
  const s = parse(raw);
  if (newer(s)) return { state: null, problem: 'newer' };
  if (valid(s)) return { state: { ...fresh(), ...s }, problem: null };
  const key = storage.getItem(KEY + '.damaged') === null ? KEY + '.damaged' : KEY + '.damaged.' + Date.now();
  try { storage.setItem(key, raw); } catch { /* the original stays in place until the next save */ }
  return { state: fresh(), problem: 'damaged' };
}
export function save(storage, state) {
  try { if (newer(parse(storage.getItem(KEY) ?? 'null'))) return false; storage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}
export const toBackup = (state) => JSON.stringify({ app: 'gym-app', saved: new Date().toISOString(), state });
export function fromBackup(text) {
  const b = parse(text);
  if (b?.app !== 'gym-app') throw new Error('That isn’t a backup from this app. Nothing has changed.');
  if (newer(b.state)) throw new Error('That backup comes from a newer version of the app. Update, then try again.');
  if (!valid(b.state)) throw new Error('That backup is damaged, so it wasn’t used. Nothing has changed.');
  return { ...fresh(), ...b.state };
}
