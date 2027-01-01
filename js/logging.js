// What happens when you log food, weight, photos, steps and runs.
import { day, addDays, fromKey, keyOf } from './time.js';
import { checkRun, readSteps, readTime, stepGoal, weighIn } from './body.js';
import { FOODS, read, stepOf } from './foods.js';
import { goodCode, lookup, readLabel } from './lookup.js';
import { score } from './game.js';
import { check } from './plan.js';
import { LOG, VIEWS, gotSum, gotTop, mealRows, mealSum, mealTotal, portionOf } from './views-log.js';
import { date, kg, n } from './html.js';
import * as cam from './camera.js';
import * as pics from './photos.js';

const $ = (id) => document.getElementById(id), clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
const capital = (s) => s.slice(0, 1).toUpperCase() + s.slice(1);

export function logging(x) { // x: state(), ui, keep, open, reopen, paint, go, toast, num, beep, wakeSound
  const { ui, keep, open, reopen, paint, go, toast, num } = x, S = () => x.state();
  Object.assign(ui, { day: null, form: {}, meal: null, got: null, why: '', shot: null, added: [], angle: 0, file: null });
  const gain = (fn) => { const now = Date.now(), a = score(S(), now).xp; fn(); return score(S(), now).xp - a; }, xp = (g) => (g > 0 ? ` +${g} XP` : '');
  const only = (list, t) => { while (list.some((y) => y.t === t)) t++; return t; };
  const say = (t) => { const e = $('camsay'); if (e) e.textContent = t; };
  let looking = 0, count = 0;

  function eat(name, k, p) {
    const s = S(), now = new Date(), d = new Date(ui.day ?? now); d.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds());
    const f = { t: only(s.food, +d), n: capital(clean(name)) || 'Food', k: Math.min(20000, Math.round(k)), p: Math.min(2000, Math.round(p)) };
    const g = gain(() => s.food.push(f)); s.hide = s.hide.filter((y) => y !== f.n.toLowerCase()); keep(); go('food');
    toast(g >= 10 ? `Protein target hit.${xp(g)}` : 'Added', () => { const z = S(); z.food = z.food.filter((y) => y.t !== f.t); keep(); paint(); });
  }
  function takeOut(key, t, what) {
    const s = S(), one = s[key].find((y) => y.t === +t); if (!one) return;
    s[key] = s[key].filter((y) => y !== one); keep(); if (ui.sheet?.[0] === 'entry') open(null); else if (ui.sheet) reopen(); paint();
    toast(`${what} removed`, () => { S()[key].push(one); keep(); paint(); if (ui.sheet) reopen(); });
  }

  /* Typing a meal */
  function reread() {
    const old = [...(ui.meal?.items || [])], r = read(ui.form.text || '');
    const items = r.items.map((i) => { const at = old.findIndex((o) => o.f0 === i.f && o.g0 === i.g), was = at < 0 ? i : old.splice(at, 1)[0]; return { f: was.f, g: was.g, fixed: i.fixed, f0: i.f, g0: i.g }; });
    ui.meal = { ...r, items, extra: ui.meal?.extra || Object.create(null) };
  }
  const redraw = (rows = true) => { if (rows) $('meal').innerHTML = mealRows(ui); $('mealsum').innerHTML = mealSum(ui); };

  /* Barcodes */
  async function startScan() {
    try {
      if (!(await cam.show($('cam'), 'environment'))) return;
      say('Hold it about a hand’s length away');
      const code = await cam.scan($('cam'), goodCode); if (code) find(code);
    } catch (e) { if (ui.sheet?.[0] === 'scan') say(e.name === 'NotAllowedError' ? 'The camera is turned off for this app. Type the number instead.' : e instanceof TypeError && $('cam')?.srcObject ? 'The scanner couldn’t load. Type the number instead.' : 'The camera isn’t available. Type the number instead.'); }
  }
  async function find(raw) {
    cam.stop(); const code = raw.length === 12 ? '0' + raw : raw, mine = S().scans[code], turn = ++looking;
    if (mine) { ui.got = { ...mine, code, mine: 1 }; open('item'); return; }
    say('Looking it up'); const r = await lookup(code); if (turn !== looking || ui.sheet?.[0] !== 'scan') return;
    if (r.is === 'found') { ui.got = { ...r, code }; open('item'); return; }
    ui.got = { code, n: r.n || '', u: 'g' }; ui.why = { none: 'That product isn’t in the database yet.', part: 'The database has no numbers for this one.', failed: 'It couldn’t be looked up. Check your signal.' }[r.is]; open('label');
  }

  /* Photos */
  const urls = new Map();
  function forget() { for (const u of urls.values()) URL.revokeObjectURL(u); urls.clear(); }
  function hang() {
    document.querySelectorAll('img[data-pic]:not([src])').forEach(async (im) => {
      const id = im.dataset.pic;
      try { if (!urls.has(id)) { const b = await pics.get(id); if (!b) return; if (!urls.has(id)) urls.set(id, URL.createObjectURL(b)); } im.src = urls.get(id); } catch { /* the caption still shows */ }
    });
  }
  async function startPhoto() {
    try { if (await cam.show($('cam'), ui.shot.face)) say('Step back until you fill the outline'); } catch (e) { if (ui.sheet?.[0] === 'shoot') say(e.name === 'NotAllowedError' ? 'The camera is turned off for this app. Choose a photo instead.' : 'The camera isn’t available. Choose a photo instead.'); }
  }
  function look(blob, on) { if (ui.shot.url) URL.revokeObjectURL(ui.shot.url); Object.assign(ui.shot, { blob, url: URL.createObjectURL(blob), on }); open('keep'); }

  const actions = {
    form(k, v) { ui.form[k] = v; reopen(); },
    day(d) { const t = addDays(ui.day ?? day(Date.now()), +d); if (t > day(Date.now())) return; ui.day = t === day(Date.now()) ? null : t; paint(true); },
    again(t) { const f = S().food.find((y) => y.t === +t); if (f) eat(f.n, f.k, f.p); },
    hide(t) { const s = S(), f = s.food.find((y) => y.t === +t), name = f.n.toLowerCase(); s.hide.push(name); keep(); reopen(); toast('Taken off this list', () => { S().hide = S().hide.filter((y) => y !== name); keep(); if (ui.sheet) reopen(); paint(); }); },
    unlog(t) { takeOut('food', t, 'Food'); }, unweigh(t) { takeOut('weigh', t, 'Weigh-in'); }, unrun(t) { takeOut('runs', t, 'Run'); },
    scale(t, by) { const f = S().food.find((y) => y.t === +t); for (const k of ['k', 'p']) { const v = num(ui.form[k] ?? f[k]); ui.form[k] = Math.round((Number.isFinite(v) ? v : f[k]) * by); } reopen(); },
    fix(t) {
      const f = S().food.find((y) => y.t === +t), v = (k) => ui.form[k] ?? f[k], k = num(v('k')), p = num(v('p')), name = clean(v('n'));
      if (!name || !(k <= 20000) || !(p <= 2000)) return toast('Check the name, calories and protein.');
      const g = gain(() => Object.assign(f, { n: name, k: Math.round(k), p: Math.round(p) })); keep(); open(null); paint(); toast(`Changed.${xp(g)}`);
    },
    hint(i) { const t = $('f-meal'), v = t.value.replace(/\S*$/, '') + ui.meal.hints[i].toLowerCase() + ' '; t.value = ui.form.text = v; reread(); redraw(); t.focus(); },
    portion(j, d) { const i = ui.meal.items[j]; i.g = Math.min(5000, Math.max(0, i.g + d * stepOf(i.f))); if (i.g < 1) i.g = 0; redraw(); },
    eat() { const t = mealTotal(ui); if (!t.k && !t.p && !ui.meal?.items.some((i) => i.g)) return toast('Add something first.'); eat(ui.form.text, t.k, t.p); },
    tomanual() { const t = clean(ui.form.text); open('manual'); ui.form.n = t; reopen(); },
    manual() { const k = num(ui.form.k), p = String(ui.form.p ?? '').trim() === '' ? 0 : num(ui.form.p); if (!(k <= 20000)) return toast('Type the calories, such as 450.'); if (!(p <= 2000)) return toast('Type the protein in grams, such as 30.'); eat(ui.form.n, k, p); },
    code() { const c = String(ui.form.code ?? '').replace(/\D/g, ''); if (!goodCode(c)) return toast('That number doesn’t look right. Check it against the barcode.'); find(c); },
    grams(d) { const g = portionOf(ui) || 0, by = g >= 200 ? 25 : g > 50 || (g === 50 && d > 0) ? 10 : 5; ui.form.g = Math.min(5000, Math.max(by, g + d * by)); reopen(); },
    amount(v) { ui.form.g = +v; reopen(); },
    eatgot() { const g = portionOf(ui), { code, n: name, k, p, u } = ui.got; if (!g) return toast('Type how much you had, such as 50.'); const t = gotSum(ui); S().scans[code] = { n: name || 'Food', k, p, u, g }; eat(name, t.k, t.p); },
    label() { const f = {}; for (const k of ['n', 'k', 'p', 'g', 'u']) f[k] = ui.form[k] ?? ui.got[k]; const r = readLabel(f); if (r.e) return toast(r.e); const { code } = ui.got; S().scans[code] = r.v; keep(); ui.got = { ...r.v, code, mine: 1 }; ui.why = ''; open('item'); },

    scales(d) { const now = num($('u-kg').value), last = [...S().weigh].sort((a, b) => b.t - a.t)[0]?.kg ?? S().me.w; ui.form.kg = Math.max(35, Math.min(300, +((Number.isFinite(now) ? now : last) + d * 0.1).toFixed(1))); $('u-kg').value = kg(ui.form.kg); },
    weigh() { const v = num($('u-kg').value), bad = check({ ...S().me, w: v }).w; if (bad) return toast(bad); const g = gain(() => weighIn(S(), Math.round(v * 10) / 10, Date.now())); keep(); open(null); paint(); toast(`Weight saved.${xp(g)}`); },
    steps() {
      const s = S(), now = Date.now(), put = {};
      for (let i = 0; i < 7; i++) { const d = addDays(day(now), -i), k = keyOf(d), v = $('u-s' + k).value.trim(), y = v ? readSteps(v) : 0; if (Number.isNaN(y)) return toast(`Check the steps for ${i ? date(d) : 'today'}.`); put[k] = y; }
      const was = stepGoal(s.steps, now).goal, g = gain(() => { for (const k in put) if (put[k]) s.steps[k] = put[k]; else delete s.steps[k]; }), goal = stepGoal(s.steps, now).goal;
      keep(); open(null); paint(); toast(goal && !was ? `Your goal is ${n(goal)} steps a day.${xp(g)}` : `Steps saved.${xp(g)}`);
    },
    run() {
      const f = ui.form, km = num(f.km), sec = String(f.sec ?? '').trim() === '' ? 0 : num(f.sec), min = readTime(f.min ?? '') + sec / 60, bad = sec < 60 ? checkRun(km, min) : 'Seconds go up to 59.'; if (bad) return toast(bad);
      const ago = +(f.ago ?? 0), t = ago ? addDays(day(Date.now()), -ago) + 432e5 : Date.now(), r = { t: only(S().runs, t), km: Math.round(km * 100) / 100, min: Math.round(min * 100) / 100, hard: f.hard === '1' ? 1 : 0 };
      const g = gain(() => S().runs.push(r)); keep(); open(null); paint(); toast(`Run added.${xp(g)}`);
    },

    notnow() { S().picsLater = addDays(Date.now(), S().pics.length ? 7 : 28); keep(); paint(); toast('You can add photos from Progress any time.'); },
    lifts() { ui.lifts = true; paint(); },
    angle(v) { ui.angle = +v; paint(); },
    shoot(v) { ui.shot = { v: +v, face: ui.shot?.face || 'user' }; open('shoot'); },
    turn() { ui.shot.face = ui.shot.face === 'user' ? 'environment' : 'user'; open('shoot'); },
    async timer() {
      if (!$('cam')?.videoWidth) return toast('The camera isn’t ready. Choose a photo instead.');
      x.wakeSound(); const mine = ++count;
      for (let i = 10; i > 0; i--) { if (mine !== count) return; $('count').textContent = i; if (i < 4) x.beep(1); await new Promise((r) => setTimeout(r, 1000)); }
      if (mine !== count) return;
      const v = $('cam'); try { const b = await pics.shrink(v, v.videoWidth, v.videoHeight); if (mine === count) look(b, keyOf(Date.now())); } catch { toast('That photo didn’t work. Try again.'); }
    },
    library() {
      const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.id = 'f-photo'; f.hidden = true; $('f-photo')?.remove(); document.body.append(f);
      f.onchange = async () => { const file = f.files[0]; f.remove(); if (!file) return; try { look(await pics.fromFile(file), keyOf(Math.min(file.lastModified || Date.now(), Date.now()))); } catch { toast('That photo couldn’t be opened. Try another.'); } };
      f.click();
    },
    async keep() {
      const s = S(), now = Date.now(), on = ui.form.on ?? ui.shot.on, { v, blob } = ui.shot; if (!/^\d{4}-\d\d-\d\d$/.test(on) || on > keyOf(now) || on < '1990') return toast('Choose the day it was taken.');
      const t = on === keyOf(now) ? now : fromKey(on) + 432e5, id = `${v}-${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`, old = s.pics.filter((p) => p.v === v && day(p.t) === day(t)), first = !s.pics.length;
      try { await pics.put(id, blob); } catch { return toast('That couldn’t be saved. Free up some space on your phone, then try again.'); }
      s.pics = [...s.pics.filter((p) => !old.includes(p)), { id, t, v }]; ui.added.push(id); keep(); old.forEach((p) => pics.remove(p.id).catch(() => {})); navigator.storage?.persist?.();
      URL.revokeObjectURL(ui.shot.url); ui.shot = { v, face: ui.shot.face }; paint(); open('photos'); toast(first ? 'Milestone earned: starting photos' : `${VIEWS[v]} photo saved`);
    },
    async unpic(id) {
      if (!ui.sure) { ui.sure = true; reopen(); return; }
      const s = S(), p = s.pics.find((y) => y.id === id), b = await pics.get(id).catch(() => null); s.pics = s.pics.filter((y) => y !== p); keep(); await pics.remove(id).catch(() => {}); open(null); paint();
      toast('Photo deleted', b && (async () => { await pics.put(id, b); S().pics.push(p); keep(); paint(); }));
    },
  };
  return {
    actions, forget, hang,
    // Around every change of sheet. `same` means the sheet is only being drawn again.
    before(name, same) { cam.stop(); count++; looking++; if (!same) { ui.form = {}; if (name === 'type') ui.meal = null; } },
    after(name) { hang(); if (name === 'type' && !ui.same) $('f-meal').focus(); if (name === 'scan') startScan(); if (name === 'shoot') startPhoto(); },
    typed(el) {
      const { u, x: extra, alt } = el.dataset;
      if (el.id === 'f-meal') { ui.form.text = el.value; reread(); redraw(); }
      if (u) { ui.form[u] = el.value; if (u === 'g' && ui.sheet?.[0] === 'item') $('gottop').innerHTML = gotTop(ui); }
      if (extra) { const [i, k] = extra.split(':'), m = ui.meal, name = m.miss[i]; (m.extra[name] ||= {})[k] = el.value; redraw(false); }
      if (alt !== undefined) { const i = ui.meal.items[alt], to = +el.value, same = FOODS[to][6] === FOODS[i.f][6]; if (!i.fixed || !same) i.g = Math.round((i.g / FOODS[i.f][4]) * FOODS[to][4]) || FOODS[to][4]; i.f = to; redraw(); }
    },
    sleep: () => { const on = cam.live(); cam.stop(); count++; return on; },
  };
}
export { LOG };
