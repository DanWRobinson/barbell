import { EX, mid } from './exercises.js';
import { check, swaps } from './plan.js';
import { next, setsDone } from './progress.js';
import { day, earns, month, pickBoss } from './game.js';
import { fromBackup, load, photosIn, save, toBackup } from './store.js';
import { ranHard, settle, weighIn } from './body.js';
import { I, calm } from './html.js';
import { SHEET, V, planOf, setsHtml } from './views.js';
import { logging } from './logging.js';
import { pack, replace } from './photos.js';

const $ = (id) => document.getElementById(id), main = $('main'), REST = 90;
let { state: S, problem } = load(localStorage);
const ui = { v: 'today', step: 0, draft: null, errs: {}, problem, sheet: null, done: 0, sure: false, incoming: null, offline: '' };
const keep = () => { if (!save(localStorage, S)) toast('That couldn’t be saved. Free up some space on your phone, then try again.'); };
const num = (v) => { const s = String(v).trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(s) ? +s : NaN; };
const item = () => S.active.items[S.active.i];

/* Drawing */
const play = () => { if (!calm()) document.querySelectorAll('video').forEach((v) => v.play().catch(() => {})); };
const TABS = [['today', 'Today'], ['train', 'Train'], ['food', 'Food'], ['goals', 'Goals'], ['prog', 'Progress']];
function paint(top) {
  const y = main.scrollTop;
  main.innerHTML = V[ui.v](S, ui, Date.now());
  const t = $('tabs'); t.className = ''; t.style.display = '';
  if (TABS.some((x) => x[0] === ui.v)) t.innerHTML = TABS.map((x) => `<button class="tab" data-a="tab:${x[0]}" ${ui.v === x[0] ? 'aria-current="page"' : ''}>${I(x[0])}${x[1]}</button>`).join('');
  else {
    t.className = 'foot'; t.style.display = ui.v === 'install' || ui.v === 'newer' || (ui.v === 'setup' && !ui.step) ? 'none' : 'block';
    t.innerHTML = ui.v === 'setup' ? `<div class="row"><button class="btn alt" style="width:110px" data-a="backstep">Back</button><button class="btn g" data-a="nextstep">${ui.step === 4 ? 'Use this plan' : 'Next'}</button></div>` : ui.v === 'done' ? '<button class="btn" data-a="tab:today">Back to today</button>' : '<div id="act"></div>';
  }
  if (ui.v === 'work') paintSets();
  main.scrollTop = top ? 0 : y;
  play(); log.hang();
}
function open(name, ...args) {
  log.before(name, ui.same); ui.sheet = name ? [name, ...args] : null;
  if (!name || !ui.same) ui.sure = false;
  if (!name) { $('sheet').innerHTML = ''; main.inert = $('tabs').inert = false; return; }
  const [title, body] = SHEET[name](S, ui, Date.now(), ...args), old = document.querySelector('.sheet .in'), y = old ? old.scrollTop : 0;
  $('sheet').innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${title}" tabindex="-1"><div class="hd"><h2>${title}</h2><button class="ib" data-a="close" aria-label="Close">${I('x')}</button></div><div class="in">${body}</div></div>`;
  main.inert = $('tabs').inert = true;
  const el = document.querySelector('.sheet'); el.focus({ preventScroll: true }); if (ui.same) el.querySelector('.in').scrollTop = y;
  play(); log.after(name);
}
const reopen = () => { ui.same = true; open(...ui.sheet); ui.same = false; };
const go = (v) => { open(null); ui.v = v; paint(true); };
function paintSets() { $('sets').innerHTML = setsHtml(S); foot(true); }
function foot(force) {
  const a = $('act'); if (!a) return;
  const A = S.active, it = item(), i = it.sets.length, left = Math.ceil((A.rest - Date.now()) / 1000);
  if (left > 0 && i < it.n) {
    if (force || !$('rt')) a.innerHTML = `<div class="row"><svg viewBox="0 0 60 60" width="58" height="58" aria-hidden="true"><circle cx="30" cy="30" r="25" fill="none" stroke="#e4e3dd" stroke-width="9"/><circle id="rc" cx="30" cy="30" r="25" fill="none" stroke="#15140f" stroke-width="9" transform="rotate(-90 30 30)"/><circle cx="30" cy="30" r="5" fill="#15140f"/></svg><div class="g"><span class="big" id="rt" role="timer" style="font-size:28px"></span><p class="sm mut">Rest, then set ${i + 1}</p></div><button class="btn alt" style="width:auto" data-a="more">+30 s</button><button class="btn" style="width:auto" data-a="norest">Skip</button></div>`;
    $('rt').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    $('rc').setAttribute('stroke-dasharray', `${157 * Math.min(1, left / REST)} 200`);
    return;
  }
  if (!force && !$('rt')) return;
  const on = after();
  a.innerHTML = i < it.n ? `<button class="btn" data-a="set1">Done set ${i + 1}${earns(S.sessions, A.t) ? ' <span class="xp">+5 XP</span>' : ''}</button>` : `<button class="btn y" data-a="nextex">${on < 0 ? 'Finish session' : 'Next: ' + mid(A.items[on].ex)}</button>`;
}
setInterval(() => {
  if (ui.v !== 'work' || !S.active?.rest) return;
  if (Date.now() >= S.active.rest) { const late = Date.now() - S.active.rest > 3000; S.active.rest = 0; keep(); foot(true); if (!late) beep(); } else foot();
}, 250);
let tt, undo;
function toast(text, back) {
  undo = back; const t = $('toast'); t.textContent = text;
  if (back) { const b = document.createElement('button'); b.textContent = 'Undo'; b.dataset.a = 'undo'; t.append(b); }
  t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, back ? 6000 : 4000);
}

/* Sound and keeping the screen on */
let ctx, lock;
function wakeSound() { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch { /* no sound */ } }
function beep(times = 3) {
  if (ctx?.state !== 'running') return;
  [0, 0.22, 0.44].slice(0, times).forEach((d) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + d; o.frequency.value = 880; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.18); });
}
async function awake() { try { if (ui.v === 'work' && !lock && document.visibilityState === 'visible') { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => { lock = null; }; } } catch { lock = null; } }
document.addEventListener('visibilitychange', awake);

/* A new day, even if the app was never closed */
let today = day(Date.now()), resume = false;
function roll() {
  const d = day(Date.now()); if (d === today || !S?.me) return;
  today = d; ui.day = null; ui.added = []; ensureBoss(); keep(); if (TABS.some((x) => x[0] === ui.v)) paint();
}
setInterval(roll, 30000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') { resume = log.sleep(); return; }
  roll(); if (resume && ['scan', 'shoot'].includes(ui.sheet?.[0])) reopen(); resume = false;
});

/* Workout helpers */
function aim() { const it = item(), nx = next(it.ex, S.sessions, S.me, Date.now(), !!S.active.lite), i = it.sets.length; S.active.cur = { kg: i ? it.sets[i - 1][0] : nx.kg, reps: nx.reps[Math.min(i, 2)] }; }
const after = () => { const A = S.active, todo = (i) => i.sets.length < i.n, j = A.items.findIndex((x, k) => k > A.i && todo(x)); return j >= 0 ? j : A.items.findIndex((x, k) => k !== A.i && todo(x)); };
function move(j) { S.active.i = j; S.active.rest = 0; aim(); keep(); go('work'); awake(); }
function put(ex) {
  const A = S.active, it = item(), left = it.n - it.sets.length;
  if (it.sets.length) { it.n = it.sets.length; if (left > 0) { A.items.splice(A.i + 1, 0, { ex, n: left, sets: [] }); A.i++; } } else it.ex = ex;
  move(A.i);
}
function finish() {
  const { key, t, items, lite } = S.active, s = { key, t, end: Date.now(), items, ...(lite && { lite }) };
  S.sessions.push(s); S.active = null; ensureBoss(); keep(); lock?.release?.(); ui.done = t; go('done');
}
function ensureBoss() { const now = Date.now(), m = month(now); if (S.me && !S.bosses[m]) { const b = pickBoss(S, now); if (b) S.bosses[m] = b; } }
function readSet() {
  const w = num($('i-kg').value), r = num($('i-reps').value);
  if (!(w >= 0 && w <= 1000) || (w === 0 && EX[item().ex].min > 0)) { toast('Type the weight in kilos, such as 22.5.'); return null; }
  if (!(Number.isInteger(r) && r >= 1 && r <= 100)) { toast('Type how many reps you did, such as 10.'); return null; }
  return [w, r];
}
const sure = (fn) => { if (ui.sure) { ui.sure = false; fn(); } else { ui.sure = true; reopen(); } };

/* Everything you can tap */
const A = {
  browser() { ui.v = 'setup'; paint(true); },
  step(i) { ui.step = +i; paint(true); },
  backstep() { if (S.me && ui.step <= ui.from) return go('today'); ui.errs = {}; ui.step = ui.step === 4 && !ui.draft.know ? 2 : ui.step - 1; paint(true); },
  nextstep() {
    const m = ui.draft, e = {};
    if (ui.step === 1) { Object.assign(e, check({ ...m, h: num(m.h), w: num(m.w), a: num(m.a) })); if (!m.sex) e.sex = 'Choose one. It’s only used for the estimates.'; }
    if (ui.step === 2) { if (m.exp === undefined) e.exp = 'Choose the closest one.'; if (!m.len) e.len = 'Choose how long you usually have.'; }
    if (ui.step === 3) for (const k in m.kg) { const v = num(m.kg[k]); if (String(m.kg[k]).trim() === '') delete m.kg[k]; else if (!(v > 0 && v <= 1000)) e.kg = `Check the weight for ${mid(k)}.`; else m.kg[k] = v; }
    ui.errs = e; if (Object.keys(e).length) { paint(); document.querySelector('.err')?.scrollIntoView({ block: 'center' }); return; }
    if (ui.step === 1) { m.h = num(m.h); m.w = num(m.w); m.a = num(m.a); }
    if (ui.step === 4) { const now = Date.now(); if (!S.me) S.since = now; S.me = m; const last = [...S.weigh].sort((a, b) => b.t - a.t)[0]; if (last && last.kg !== m.w) weighIn(S, m.w, now, last.s || day(last.t) !== day(now)); settle(S, now); keep(); navigator.storage?.persist?.(); const first = !S.sessions.length; go('today'); return toast(first ? 'Plan saved. +100 XP' : 'Plan updated'); }
    if (ui.step === 2 && !m.know) for (const k in m.kg) if (typeof m.kg[k] !== 'number') delete m.kg[k]; // typed, then abandoned
    ui.step += ui.step === 2 && !m.know ? 2 : 1; paint(true);
  },
  set(k, v) { const m = ui.draft; if (k === 'hurt') m.hurt = m.hurt.includes(v) ? m.hurt.filter((x) => x !== v) : [...m.hurt, v]; else m[k] = k === 'sex' || k === 'days' ? v : +v; delete ui.errs[k]; paint(); },
  edit(i) { ui.draft = structuredClone(S.me); ui.draft.know = 0; if (+i === 1) ui.draft.w = [...S.weigh].sort((a, b) => b.t - a.t)[0]?.kg ?? S.me.w; ui.errs = {}; ui.step = ui.from = +i; go('setup'); },
  tab(v) { ui.day = null; go(v); },
  sheet: open, close() { open(null); },
  start(key) { if (S.active) return A.resume(); const ids = planOf(S)[key]; S.active = { key, t: Date.now(), i: 0, rest: 0, cur: null, ...(ranHard(S.runs, Date.now()) && { lite: 1 }), items: ids.map((ex) => ({ ex, n: 3, sets: [] })) }; move(0); },
  resume() { if (!S.active.cur) aim(); go('work'); awake(); },
  bump(k, d) { const c = S.active.cur, e = EX[item().ex]; if (k === 'kg') { const v = num($('i-kg').value); c.kg = Math.max(0, +((Number.isFinite(v) ? v : c.kg) + d * e.step).toFixed(2)); } else { const v = num($('i-reps').value); c.reps = Math.max(1, Math.min(100, Math.round(Number.isFinite(v) ? v : c.reps) + +d)); } keep(); paintSets(); },
  set1() {
    const got = readSet(); if (!got) return; wakeSound(); awake();
    const it = item(); it.sets.push(got); S.active.rest = it.sets.length < it.n ? Date.now() + REST * 1000 : 0; aim(); keep(); paintSets();
  },
  undoset() { const it = item(), s = it.sets.pop(); if (!s) return; S.active.rest = 0; S.active.cur = { kg: s[0], reps: s[1] }; keep(); paintSets(); },
  more() { S.active.rest += 30000; keep(); foot(); }, norest() { S.active.rest = 0; keep(); foot(true); },
  nextex() { const j = after(); j < 0 ? finish() : move(j); },
  jump(j) { move(+j); },
  later() { const a = S.active, it = item(); a.items.splice(a.i, 1); a.items.push(it); move(a.i); toast('Moved to the end of today’s session.'); },
  swap(ex) { put(ex); },
  pain(area) {
    const a = S.active, it = item(), bad = it.ex, todo = (i) => i.sets.length < i.n;
    if (!S.avoid.includes(bad)) S.avoid.push(bad);
    if (area && !S.me.hurt.includes(area)) S.me.hurt.push(area);
    for (const k in S.subs) if (S.subs[k] === bad) delete S.subs[k];
    const stop = (i) => { i.n = i.sets.length; };
    stop(it);
    for (const i of a.items.filter(todo)) if (EX[i.ex].avoid.includes(area)) {
      const to = swaps(i.ex, S.me, S.avoid, a.items.map((x) => x.ex))[0];
      if (to && !i.sets.length) i.ex = to; else stop(i);
    }
    const from = a.i, ahead = a.items.find((i, j) => j > from && todo(i)) || a.items.find(todo);
    a.items = a.items.filter((i) => i.n);
    const said = `${EX[bad].n} is left out${area ? `, and your plan now looks after your ${area.toLowerCase()}` : ' of your plan'}.`;
    if (ahead) move(a.items.indexOf(ahead)); else if (a.items.length) finish(); else { S.active = null; keep(); go('today'); }
    toast(said);
  },
  park() { lock?.release?.(); go('today'); },
  finish() { finish(); },
  bin() { sure(() => { const a = S.active; S.active = null; keep(); go('today'); toast('Session deleted', () => { S.active = a; keep(); paint(); }); }); },
  drop(t) { sure(() => { const i = S.sessions.findIndex((s) => s.t === +t), s = S.sessions[i]; S.sessions.splice(i, 1); keep(); open(null); paint(); toast('Session deleted', () => { S.sessions.splice(i, 0, s); keep(); paint(); }); }); },
  sub(ex, to) { const k = Object.keys(S.subs).find((x) => S.subs[x] === ex) || ex; if (k === to) delete S.subs[k]; else S.subs[k] = to; keep(); open(null); paint(); toast(`${EX[to].n} is now in your plan.`); },
  unsub(k) { delete S.subs[k]; keep(); paint(); reopen(); }, back(ex) { S.avoid = S.avoid.filter((x) => x !== ex); keep(); paint(); reopen(); },
  addown() { const v = $('f-own').value.trim().slice(0, 80); if (!v) return toast('Type a milestone first.'); S.own.push({ n: v, done: 0 }); keep(); open(null); paint(); toast('Milestone added'); },
  owned(i) { const o = S.own[i]; o.done = Date.now(); keep(); paint(); toast('Well done', () => { o.done = 0; keep(); paint(); }); },
  undo() { const f = undo; undo = null; $('toast').hidden = true; f?.(); },
  async backup() {
    const name = `barbell-backup-${new Date().toISOString().slice(0, 10)}.json`; let photos = {}, file = ui.file;
    if (!file) {
      if (S.pics.length) { try { photos = await pack(S.pics.map((p) => p.id)); } catch { return toast('Your photos couldn’t be read, so no backup was made. Close the app and try again.'); } }
      file = new File([toBackup(S, photos)], name, { type: 'application/json' });
    }
    ui.file = null;
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }
    } catch (e) {
      // Reading the photos can take long enough that the phone wants a fresh tap.
      if (e.name === 'NotAllowedError' && S.pics.length && ui.sheet?.[0] !== 'savefile') { ui.file = file; open('savefile'); } else if (e.name !== 'AbortError') toast('The backup couldn’t be saved. Try again.');
      return;
    }
    S.backup = Date.now(); keep(); paint(); if (ui.sheet?.[0] === 'savefile') open(null); else if (ui.sheet) reopen(); toast('Backup saved');
  },
  restore() {
    const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json,text/plain'; f.id = 'f-restore'; f.hidden = true; $('f-restore')?.remove(); document.body.append(f);
    f.onchange = async () => { const file = f.files[0]; f.remove(); if (!file) return; try { const text = await file.text(); ui.incoming = fromBackup(text); ui.photos = photosIn(text); ui.incoming.pics = ui.incoming.pics.filter((p) => ui.photos[p.id]); if (S.sessions.length || S.active || S.food.length || S.pics.length) open('confirm'); else A.restoreyes(); } catch (e) { toast(e.message); } };
    f.click();
  },
  async restoreyes() {
    const next = { ...ui.incoming, backup: Date.now() };
    if (S.pics.length || next.pics.length) { try { await replace(Object.fromEntries(next.pics.map((p) => [p.id, ui.photos[p.id]]))); } catch { return toast('The photos couldn’t be restored, so nothing has changed. Free up some space, then try again.'); } }
    S = next; ui.incoming = ui.photos = null; ui.problem = null; log.forget(); settle(S, Date.now()); keep(); if (!S.me) { start(); return; } go('today'); toast('Backup restored');
  },
  savefile() { A.backup(); },
};
const log = logging({ state: () => S, ui, keep, open, reopen, paint, go, toast, num, beep, wakeSound });
Object.assign(A, log.actions);
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; const [a, ...r] = b.dataset.a.split(':'); if (Object.hasOwn(A, a)) A[a](...r); });
document.addEventListener('input', (e) => {
  const { f, c } = e.target.dataset;
  if (f?.startsWith('kg.')) ui.draft.kg[f.slice(3)] = e.target.value; else if (f) ui.draft[f] = e.target.value;
  const k = f?.startsWith('kg.') ? 'kg' : f;
  if (k && ui.errs[k]) { delete ui.errs[k]; $('e-' + k)?.remove(); e.target.closest('.inp').classList.remove('bad'); }
  log.typed(e.target);
  if (c && S.active?.cur) { const v = num(e.target.value); if (Number.isFinite(v)) { S.active.cur[c] = v; keep(); } }
});
document.addEventListener('focusin', (e) => { if (e.target.matches?.('.step input')) e.target.select(); });
const tip = (e) => { const t = e.target.dataset?.tip; if (t) e.target.closest('figure').querySelector('figcaption').textContent = t; };
document.addEventListener('pointerdown', tip); document.addEventListener('pointermove', tip);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.sheet) open(null); if (e.key === 'Enter' && e.target.matches?.('input,textarea')) { e.preventDefault(); e.target.blur(); } });

/* Starting up */
function start() {
  const phone = /iPhone|iPad/.test(navigator.userAgent), installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if (!S.me) { ui.draft = { days: '2 or 3', hurt: [], kg: {}, know: 0 }; ui.step = 0; ui.from = 0; ui.v = phone && !installed ? 'install' : 'setup'; }
  else { ensureBoss(); settle(S, Date.now()); keep(); ui.v = S.active && day(S.active.t) === day(Date.now()) ? 'work' : 'today'; if (ui.v === 'work') { if (!S.active.cur) aim(); awake(); } }
  paint(true);
}
if (problem === 'newer') { ui.v = 'newer'; paint(true); } else start();

if ('serviceWorker' in navigator && !/[?&]nosw/.test(location.search)) {
  const had = !!navigator.serviceWorker.controller, began = Date.now(); let once;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !once && Date.now() - began < 5000) { once = true; location.reload(); } });
  navigator.serviceWorker.addEventListener('message', (e) => { if (e.data?.have !== undefined) { ui.offline = e.data.have >= e.data.all ? 'Ready. Workouts and demo clips work without signal.' : `${e.data.have} of ${e.data.all} files saved so far.`; if (ui.sheet?.[0] === 'me') reopen(); } });
  navigator.serviceWorker.register('sw.js').then(async (reg) => {
    if (reg.waiting && navigator.serviceWorker.controller) reg.waiting.postMessage('use');
    (await navigator.serviceWorker.ready).active.postMessage('media');
  }).catch(() => { ui.offline = 'Not available in this browser.'; });
}
