// Screens for food, weight, photos, steps and runs.
import { I, bar, btn, date, esc, kg, li, n } from './html.js';
import { addDays, day, fromKey, keyOf, monday } from './time.js';
import { eaten, goalAt, limited, pace, stepGoal, trend, usuals } from './body.js';
import { FOODS, alike, amount, food, sum } from './foods.js';

export const VIEWS = ['Front', 'Side', 'Back'];
export const SET_EVERY = 28;
const LONG = { day: 'numeric', month: 'long' }, newest = (x) => [...x].sort((a, b) => b.t - a.t);
const called = (t, now) => { const d = day(t); return d === day(now) ? 'Today' : d === addDays(day(now), -1) ? 'Yesterday' : date(t); };
const silhouette = (k, c = '#c4c2b9') => `<svg viewBox="0 0 100 190" aria-hidden="true" fill="${c}">${k === 1 ? '<ellipse cx="52" cy="17" rx="11" ry="14"/><path d="M42 34c9-4 19 0 20 12l2 40-3 24-2 40-2 32h10v5H45l-1-40 0-38-4-26c-2-20-5-42 2-49z"/>' : '<ellipse cx="50" cy="17" rx="11" ry="14"/><path d="M40 33h20c12 1 17 6 18 17l5 46-8 2-8-37-3 32 3 42-3 46 6 6H54l-4-72-4 72H30l6-6-3-46 3-42-3-32-8 37-8-2 5-46c1-11 6-16 18-17z"/>'}</svg>`;
const plus = (a, what) => `<button class="ib plus" data-a="${a}" aria-label="Add ${esc(what)}">${I('plus')}</button>`;
const gone = (a, what) => `<button class="ib" data-a="${a}" aria-label="Remove ${esc(what)}">${I('x')}</button>`;
const inp = (k, label, unit, v, o = {}) => `<label class="fld" for="u-${k}"><span>${label}</span><span class="inp" style="margin:0"><input id="u-${k}" data-u="${k}" ${o.words ? 'maxlength="80"' : `inputmode="${o.whole ? 'numeric' : 'decimal'}"`} autocomplete="off" value="${esc(v ?? '')}" placeholder="${o.ph || ''}" ${o.words ? 'style="font-size:17px"' : ''}>${unit ? `<b>${unit}</b>` : ''}</span></label>`;
const pick = (k, now, options) => `<div class="seg">${options.map(([v, t]) => `<button data-a="form:${k}:${v}" aria-pressed="${String(now) === String(v)}">${t}</button>`).join('')}</div>`;
const step = (a, id, v, unit, what) => `<div class="step"><button data-a="${a}:-1" aria-label="Less ${what}">−</button><div><input id="u-${id}" data-u="${id}" inputmode="decimal" autocomplete="off" value="${esc(v)}" aria-label="${what}"><span class="sm">${unit}</span></div><button data-a="${a}:1" aria-label="More ${what}">+</button></div>`;
const numbers = (f) => `${n(f.k)} kcal, ${n(f.p)} g protein`;

function meters(f, g) {
  const line = (have, of, name, u, c) => `<div><div class="row sp"><b>${have < of ? `${n(of - have)}${u} ${name} left` : u ? `${n(have)}${u} ${name}, target hit` : `${n(have)} ${name} eaten`}</b><span class="sm">of ${n(of)}${u}</span></div><div style="margin-top:6px">${bar(have / of).replace('class="bar"', `class="bar${c}"`)}</div></div>`;
  return line(f.k, g.k, 'calories', '', '') + line(f.p, g.p, 'protein', ' g', ' p');
}
const again = (list) => `<ul>${list.map((u) => li(esc(u.n), numbers(u), plus('again:' + u.t, u.n))).join('')}</ul>`;

export function foodView(S, ui, now) {
  const d = ui.day ?? day(now), today = d === day(now), f = eaten(S.food, d), g = goalAt(S, d), left = g.k - f.k, prot = g.p - f.p;
  const list = S.food.filter((x) => day(x.t) === d).sort((a, b) => a.t - b.t), had = new Set(list.map((x) => x.n.toLowerCase())), quick = usuals(S, now).filter((u) => u.score >= 3 && !had.has(u.n.toLowerCase())).slice(0, 3);
  return `<div class="pad yel st"><div class="row" style="margin:-8px -10px 0"><button class="ib" data-a="day:-1" aria-label="Day before">${I('prev')}</button><h1 class="g" style="text-align:center;font-size:27px">${called(d, now)}</h1><button class="ib" data-a="day:1" aria-label="Day after" ${today ? 'disabled' : ''}>${I('go')}</button></div>
    <div class="two">${left >= 0 ? `<div><span class="big num">${n(left)}</span><p>calories left</p></div>` : `<div><span class="big num">${n(f.k)}</span><p>calories, target ${n(g.k)}</p></div>`}${prot > 0 ? `<div><span class="big num">${n(prot)} g</span><p>protein left</p></div>` : `<div><span class="big num">${n(f.p)} g</span><p>protein, target hit</p></div>`}</div></div>
    <div class="pad st"><h2>Add food</h2><div class="tools"><button class="tool" data-a="sheet:scan">${I('scan')}Barcode</button><button class="tool" data-a="sheet:type">${I('type')}Type it</button><button class="tool" data-a="sheet:usual">${I('star')}Usuals</button></div></div>
    ${quick.length ? `<div class="pad" style="padding-top:0"><h2>Had around this time</h2>${again(quick)}</div>` : ''}
    <div class="pad soft"><h2>${today ? 'Eaten today' : 'Eaten that day'}</h2>${list.length ? `<ul>${list.map((x) => `<li class="li" style="padding:4px 0"><button class="rowb g" data-a="sheet:entry:${x.t}"><b>${esc(x.n)}</b><p class="sm mut">${numbers(x)}</p></button>${gone('unlog:' + x.t, x.n)}</li>`).join('')}</ul>` : `<p class="mut" style="margin-top:8px">Nothing logged ${today ? 'yet' : 'on this day'}.</p>`}</div>`;
}

const due = (S, now) => { const last = newest(S.pics)[0]; return last && now - last.t >= SET_EVERY * 864e5; };
const lastRun = (S, now) => { const r = newest(S.runs)[0]; if (!r) return ''; const d = called(r.t, now); return `<p>Last run: <b>${kg(r.km)} km</b> ${/^[TY]/.test(d) && d.length > 4 && !/ /.test(d) ? d.toLowerCase() : 'on ' + d}, ${pace(r)} a km.</p>`; };
export function photoPrompt(S, now) {
  if (now < S.picsLater || (S.pics.length && !due(S, now))) return '';
  return `<div class="pad"><div class="note st"><b>${S.pics.length ? 'Your next set of photos is due' : 'Take your starting photos'}</b><p class="sm">${S.pics.length ? 'Four weeks is long enough to see a change.' : 'Front, side and back, so you can see the change later. They stay on this phone.'}</p><div class="two">${btn('sheet:photos', S.pics.length ? 'Take them' : 'Add photos')}${btn('notnow', 'Not now', 'alt')}</div></div></div>`;
}
export function todayLog(S, now) {
  const g = stepGoal(S.steps, now), have = S.steps[keyOf(now)], any = Object.keys(S.steps).length;
  const steps = !any ? '<p>Type in your steps from the Fitbit app. Seven days of them sets a goal 10% above your own average.</p>' : g.goal ? `<div><div class="row sp"><b>${n(have || 0)} steps today</b><span class="sm">of ${n(g.goal)}</span></div><div style="margin-top:6px">${bar((have || 0) / g.goal)}</div></div>` : `<div><div class="row sp"><b>${n(have || 0)} steps today</b><span class="sm">${g.days} of 7 days in</span></div><p class="sm mut">Your goal is set from the first seven full days.</p></div>`;
  return `<div class="pad st"><div class="row sp"><h2>Left to eat</h2><button class="lnk" data-a="tab:food">Log food</button></div>${meters(eaten(S.food, now), goalAt(S, now))}</div>
    <div class="pad soft st"><div class="row sp"><h2>Steps and runs</h2><button class="lnk" data-a="sheet:move">${any || S.runs.length ? 'Update' : 'Add'}</button></div>${steps}${lastRun(S, now)}</div>`;
}

/* Charts. Tapping one reads out that point below it. */
const figure = (svg, say) => `<figure class="fig">${svg}<figcaption class="sm" aria-live="polite">${say}</figcaption></figure>`;
function weightChart(pts) {
  const W = 354, H = 150, L = 30, R = 46, T = 10, B = 22, a = pts[0].t, z = pts.at(-1).t, all = pts.flatMap((p) => [p.kg, p.avg]), mid = (Math.min(...all) + Math.max(...all)) / 2, half = Math.max(1, (Math.max(...all) - Math.min(...all)) / 2 + 0.3);
  const x = (t) => L + ((W - L - R) * (t - a)) / (z - a || 1), y = (v) => T + ((H - T - B) * (mid + half - v)) / (2 * half), end = pts.at(-1);
  const gap = half > 6 ? 5 : half > 2.2 ? 2 : 1, ticks = []; for (let v = Math.ceil((mid - half) / gap) * gap; v <= mid + half; v += gap) ticks.push(v);
  const edge = (i) => (i <= 0 ? L - 6 : i >= pts.length ? W : (x(pts[i - 1].t) + x(pts[i].t)) / 2);
  return figure(`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Weight trend from ${pts[0].avg.toFixed(1)} kg on ${date(a, LONG)} to ${end.avg.toFixed(1)} kg on ${date(z, LONG)}">${ticks.map((v) => `<path d="M${L} ${y(v)}H${W - R}" stroke="#15140f" stroke-opacity=".16"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="12">${v}</text>`).join('')}${pts.map((p) => `<circle cx="${x(p.t)}" cy="${y(p.kg)}" r="3.5" fill="#15140f" opacity=".38"/>`).join('')}<path d="M${pts.map((p) => `${x(p.t).toFixed(1)} ${y(p.avg).toFixed(1)}`).join('L')}" fill="none" stroke="#15140f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${x(z)}" cy="${y(end.avg)}" r="5" fill="#15140f" stroke="#ffce00" stroke-width="2"/><text x="${x(z) + 10}" y="${y(end.avg) + 5}" font-size="14" font-weight="700">${end.avg.toFixed(1)}</text><text x="${L}" y="${H - 4}" font-size="12">${date(a, { day: 'numeric', month: 'short' })}</text><text x="${W - R}" y="${H - 4}" font-size="12" text-anchor="end">${date(z, { day: 'numeric', month: 'short' })}</text>${pts.map((p, i) => `<rect data-tip="${date(p.t)}: ${kg(p.kg)} kg on the scales, ${p.avg.toFixed(1)} kg trend." x="${edge(i)}" y="0" width="${Math.max(0, edge(i + 1) - edge(i))}" height="${H}" fill="transparent"/>`).join('')}</svg>`, 'Dots are the scales. The line is your trend.');
}
function columns(rows, goal, what) {
  const W = 354, H = 140, T = 20, B = 22, m = Math.max(goal || 0, ...rows.map((r) => r.v)) * 1.04 || 1, w = W / Math.max(rows.length, 5), y = (v) => H - B - ((H - B - T) * v) / m, top = rows.at(-1);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${what}: ${rows.map((r) => `${r.l} ${n(r.v)}`).join(', ')}.${goal ? ` Goal ${n(goal)}.` : ''}"><path d="M0 ${H - B}H${W}" stroke="#dcdbd6"/>${rows.map((r, i) => { const h = H - B - y(r.v), c = Math.min(4, h); return `${h > 0.5 ? `<path d="M${i * w + 5} ${H - B}v${-(h - c)}q0 ${-c} ${c} ${-c}h${w - 10 - 2 * c}q${c} 0 ${c} ${c}v${h - c}z" fill="${goal && r.v >= goal ? '#15140f' : '#a9a79d'}"/>` : ''}${r === top && r.v ? `<text x="${i * w + w / 2}" y="${y(r.v) + (h > 30 ? 18 : -6)}" text-anchor="middle" font-size="13" font-weight="700" fill="${h > 30 && goal && r.v >= goal ? '#fff' : '#15140f'}">${n(r.v)}</text>` : ''}<text x="${i * w + w / 2}" y="${H - 5}" text-anchor="middle" font-size="12" fill="#5a5850">${r.l}</text>`; }).join('')}${goal ? `<path d="M0 ${y(goal)}H${W}" stroke="#1b49d1" stroke-width="2" stroke-dasharray="5 4"/>` : ''}${rows.map((r, i) => `<rect data-tip="${r.say}" x="${i * w}" y="0" width="${w}" height="${H}" fill="transparent"/>`).join('')}</svg>`;
}

export function weightCard(S, now) {
  const t = trend(S.weigh), recent = t.filter((x) => now - x.t < 120 * 864e5), pts = recent.length > 1 ? recent : t.slice(-2), last = t.at(-1), d = last.avg - pts[0].avg;
  const say = t.length < 2 ? 'Weigh in a few times a week and your trend appears here.' : Math.abs(d) < 0.1 ? `Your trend is steady since ${date(pts[0].t, LONG)}.` : `Your trend is ${d < 0 ? 'down' : 'up'} ${Math.abs(d).toFixed(1)} kg since ${date(pts[0].t, LONG)}.`;
  return `<div class="pad yel st"><h1>${last.avg.toFixed(1)} kg</h1><p>${say}</p>${t.length > 1 ? weightChart(pts) : ''}${btn('sheet:weigh', 'Weigh in')}</div>`;
}
export function stepsCard(S, now) {
  const keys = Object.keys(S.steps).sort(); if (!keys.length) return '';
  const weeks = new Map(); for (const k of keys) { const w = monday(fromKey(k)); weeks.set(w, [...(weeks.get(w) || []), S.steps[k]]); }
  const g = stepGoal(S.steps, now).goal, short = { day: 'numeric', month: 'short' }, avg = (x) => x.reduce((a, b) => a + b, 0) / x.length;
  const byWeek = weeks.size > 2, rows = byWeek ? [...weeks].slice(-7).map(([w, x]) => ({ l: date(w, short), v: avg(x), say: `Week of ${date(w, LONG)}: ${n(avg(x))} a day.` })) : keys.slice(-7).map((k) => ({ l: date(fromKey(k), { weekday: 'short' }), v: S.steps[k], say: `${date(fromKey(k))}: ${n(S.steps[k])} steps.` }));
  return `<div class="pad st"><div class="row sp"><h2>Steps</h2><button class="lnk" data-a="sheet:move">Update</button></div>${figure(columns(rows, g, 'Steps'), `${byWeek ? 'Daily average, week by week.' : 'Your last few days.'}${g ? ` The dashed line is your goal of ${n(g)}.` : ''}`)}</div>`;
}
const runRow = (r, end) => li(`${kg(r.km)} km`, `${date(r.t)}${r.hard ? ', felt hard' : ''}`, `<span>${pace(r)} a km</span>${end || ''}`);
export function runsCard(S) {
  if (!S.runs.length) return '';
  const far = Math.max(...S.runs.map((r) => r.km)), quick = [...S.runs].filter((r) => r.km >= 1).sort((a, b) => a.min / a.km - b.min / b.km)[0];
  return `<div class="pad st"><div class="row sp"><h2>Runs</h2><button class="lnk" data-a="sheet:run">Add a run</button></div><p>Longest ${kg(far)} km${quick ? `. Fastest pace ${pace(quick)} a km` : ''}.</p><ul>${newest(S.runs).slice(0, 4).map((r) => runRow(r)).join('')}</ul></div>`;
}
const shot = (p) => `<img data-pic="${p.id}" alt="${VIEWS[p.v]} photo from ${date(p.t, LONG)}">`;
export function photosCard(S, ui, now) {
  const has = [0, 1, 2].filter((v) => S.pics.some((p) => p.v === v)), v = has.includes(ui.angle) ? ui.angle : has[0], own = S.pics.filter((p) => p.v === v).sort((a, b) => a.t - b.t), a = own[0], b = own.length > 1 ? own.at(-1) : null, when = (t) => date(t, { day: 'numeric', month: 'short', year: 'numeric' });
  if (!has.length) return `<div class="pad soft st"><h2>Photos</h2><p>Take a set now and another every four weeks. They stay on this phone.</p>${btn('sheet:photos', 'Add photos', 'alt')}</div>`;
  const next = addDays(newest(S.pics)[0].t, SET_EVERY);
  return `<div class="pad soft st"><div class="row sp"><h2>Photos</h2><button class="lnk" data-a="sheet:album">See all</button></div>${has.length > 1 ? `<div class="seg w">${has.map((x) => `<button data-a="angle:${x}" aria-pressed="${x === v}">${VIEWS[x]}</button>`).join('')}</div>` : ''}<div class="two"><button class="slot" data-a="sheet:pic:${a.id}">${shot(a)}<span>${when(a.t)}</span></button>${b ? `<button class="slot" data-a="sheet:pic:${b.id}">${shot(b)}<span>${when(b.t)}</span></button>` : `<div class="slot">${silhouette(v)}<span>Next one here</span></div>`}</div><p class="mut">${next > now ? `Next set due ${date(next, LONG)}.` : 'Your next set is due.'} They stay on this phone.</p>${btn('sheet:photos', 'Add photos', 'alt')}</div>`;
}

/* Typing a meal */
export function mealRows(ui) {
  const m = ui.meal; if (!m) return '';
  return `${m.items.length ? `<ul>${m.items.map((i, j) => `<li class="li meal"><div class="g"><select data-alt="${j}" aria-label="Food">${alike(i.f).map((f) => `<option value="${f}" ${f === i.f ? 'selected' : ''}>${esc(FOODS[f][0])}</option>`).join('')}</select><p class="sm mut">${i.g ? amount(i) : 'Left out'}</p><p class="sm mut">${numbers(food(i))}</p></div><button class="ib" data-a="portion:${j}:-1" aria-label="Less ${esc(FOODS[i.f][0])}">−</button><button class="ib" data-a="portion:${j}:1" aria-label="More ${esc(FOODS[i.f][0])}">+</button></li>`).join('')}</ul>` : ''}
    ${m.hints.length ? `<div class="seg">${m.hints.map((h, i) => `<button data-a="hint:${i}">${esc(h)}</button>`).join('')}</div>` : ''}
    ${m.miss.map((x, i) => `<div class="note st"><p><b>“${esc(x)}” isn’t in the list.</b> Add its numbers, or leave it out.</p><div class="two">${[['k', 'kcal'], ['p', 'g protein']].map(([k, u]) => `<span class="inp" style="background:#fff"><input data-x="${i}:${k}" inputmode="decimal" autocomplete="off" aria-label="${u} for ${esc(x)}" value="${esc(m.extra[x]?.[k] ?? '')}"><b class="sm">${u}</b></span>`).join('')}</div></div>`).join('')}`;
}
export function mealTotal(ui) {
  const m = ui.meal, t = sum(m?.items || []); let out = 0;
  for (const x of m?.miss || []) { const e = m.extra[x] || {}, v = (s) => { const y = parseFloat(String(s ?? '').replace(',', '.')); return y >= 0 && y < 10000 ? y : 0; }; if (!v(e.k) && !v(e.p)) out++; t.k += Math.round(v(e.k)); t.p += Math.round(v(e.p)); }
  return { ...t, out };
}
export function mealSum(ui) {
  const t = mealTotal(ui); if (!t.k && !t.p && !ui.meal?.items.length) return '';
  return `<div class="row sp" style="align-items:flex-end"><div><span class="big num">${n(t.k)}</span><p>kcal</p></div><div style="text-align:right"><span class="big num">${n(t.p)} g</span><p>protein</p></div></div>${btn('eat', t.out ? 'Add without the rest' : 'Add')}<p class="sm mut">Portions are typical sizes. Change any that look wrong.</p>`;
}
export const portionOf = (ui) => { const g = parseFloat(String(ui.form.g ?? ui.got.g).replace(',', '.')); return g >= 1 && g <= 5000 ? g : 0; };
export const gotSum = (ui) => { const g = portionOf(ui); return { k: Math.round((ui.got.k * g) / 100), p: Math.round((ui.got.p * g) / 100) }; };
export const gotTop = (ui) => { const t = gotSum(ui); return `<div class="two"><div><span class="big num">${n(t.k)}</span><p>kcal</p></div><div><span class="big num">${n(t.p)} g</span><p>protein</p></div></div>`; };

export const LOG = {
  type: (S, ui) => ['Type it', `<div class="pad st"><label class="fld" for="f-meal"><span>What did you have?</span><textarea id="f-meal" rows="2" enterkeyhint="done" maxlength="300" autocomplete="off" placeholder="2 eggs on toast and a flat white">${esc(ui.form.text || '')}</textarea></label><div id="meal" class="st">${mealRows(ui)}</div><div id="mealsum" class="st">${mealSum(ui)}</div><button class="lnk" data-a="tomanual">Type the calories instead</button></div>`],
  manual: (S, ui) => ['Type the calories', `<div class="pad st">${inp('n', 'What was it?', '', ui.form.n, { words: 1, ph: 'Meal out' })}<div class="two">${inp('k', 'Calories', 'kcal', ui.form.k)}${inp('p', 'Protein', 'g', ui.form.p)}</div>${btn('manual', 'Add')}</div>`],
  usual(S, ui, now) { const u = usuals(S, now).slice(0, 40); return ['Your usuals', `<div class="pad">${u.length ? `<p class="mut">One tap adds them again.</p><ul>${u.map((x) => li(esc(x.n), numbers(x), `<button class="lnk sm" data-a="hide:${x.t}" aria-label="Take ${esc(x.n)} off this list">Hide</button>${plus('again:' + x.t, x.n)}`)).join('')}</ul>` : '<p>Anything you log appears here, so next time it’s one tap.</p>'}</div>`]; },
  entry(S, ui, now, t) { const f = S.food.find((x) => x.t === +t); if (!f) return ['Food', '']; const v = (k) => ui.form[k] ?? f[k]; return ['Change this', `<div class="pad st">${inp('n', 'Name', '', v('n'), { words: 1 })}<div class="two">${inp('k', 'Calories', 'kcal', v('k'))}${inp('p', 'Protein', 'g', v('p'))}</div><div class="two">${btn(`scale:${f.t}:0.5`, 'Half it', 'alt')}${btn(`scale:${f.t}:2`, 'Double it', 'alt')}</div>${btn('fix:' + f.t, 'Save')}<button class="lnk danger" data-a="unlog:${f.t}">Remove</button></div>`]; },
  scan: (S, ui) => ['Scan a barcode', `<div class="cam"><video id="cam" playsinline muted aria-label="Camera"></video><i class="aim"></i><p id="camsay" role="status">${ui.say || 'Starting the camera'}</p></div><div class="pad st">${inp('code', 'Or type the number under the barcode', '', ui.form.code, { whole: 1, ph: '5000159484695' })}${btn('code', 'Look it up', 'alt')}<p class="sm mut">Only the number is sent, to Open Food Facts.</p></div>`],
  item(S, ui) {
    const x = ui.got, g = portionOf(ui), chips = [[x.serve, 'A serving'], [x.pack, 'The pack'], [x.pack && Math.round(x.pack / 2), 'Half the pack'], [100, `100 ${x.u}`]].filter(([v], i, all) => v && v <= 5000 && all.findIndex((y) => y[0] === v) === i);
    return ['Add this', `<div class="pad yel st"><h2>${esc(x.n || 'Your product')}</h2><div id="gottop">${gotTop(ui)}</div></div><div class="pad st">${step('grams', 'g', kg(g || x.g), x.u, 'amount')}<div class="seg">${chips.map(([v, t]) => `<button data-a="amount:${v}" aria-pressed="${g === v}">${t}</button>`).join('')}</div>${btn('eatgot', 'Add')}<div class="note ${x.odd ? 'w' : ''}"><p><b>Per 100 ${x.u}: ${n(x.k)} kcal, ${kg(x.p)} g protein.</b> ${x.mine ? 'These are your numbers.' : x.odd ? 'These don’t add up, so check them against the label.' : 'Anyone can edit this database, so check them against the label.'}</p><button class="lnk" data-a="sheet:label">Change the numbers</button></div></div>`];
  },
  label(S, ui) { const x = ui.got || {}, v = (k) => ui.form[k] ?? x[k], u = v('u') || 'g'; return ['From the label', `<div class="pad st">${ui.why ? `<p><b>${ui.why}</b> Copy these from the label and they’ll be remembered for next time.</p>` : '<p>Copy these from the label. They’ll be remembered for next time.</p>'}${inp('n', 'What is it?', '', v('n'), { words: 1, ph: 'Protein yoghurt' })}${pick('u', u, [['g', 'Per 100 g'], ['ml', 'Per 100 ml']])}<div class="two">${inp('k', 'Calories', 'kcal', v('k'))}${inp('p', 'Protein', 'g', v('p'))}</div>${inp('g', 'How much did you have?', u, v('g'))}${btn('label', 'Next')}</div>`]; },

  weigh(S, ui, now) {
    const last = newest(S.weigh)[0], today = last && !last.s && day(last.t) === day(now), pays = !today && limited(S.weigh.filter((w) => !w.s && monday(w.t) === monday(now)), 3).length < 3;
    return ['Weigh in', `<div class="pad st">${step('scales', 'kg', kg(ui.form.kg ?? last?.kg ?? S.me.w), 'kg', 'weight')}<p class="mut">Daily weight jumps around, so watch the trend. You earn the same XP whether it’s up or down.</p>${btn('weigh', today ? 'Change today’s weight' : `Save${pays ? ' <span class="xp">+5 XP</span>' : ''}`)}</div>${S.weigh.length ? `<div class="pad soft"><h2>Recent</h2><ul>${newest(S.weigh).slice(0, 14).map((w) => li(`${kg(w.kg)} kg`, called(w.t, now) + (w.s ? ', from your details' : ''), S.weigh.length > 1 ? gone('unweigh:' + w.t, `${kg(w.kg)} kg`) : '')).join('')}</ul></div>` : ''}`];
  },
  move(S, ui, now) {
    const g = stepGoal(S.steps, now), days = Array.from({ length: 7 }, (_, i) => addDays(day(now), -i));
    return ['Steps and runs', `<div class="pad st"><p>${g.goal ? `Your goal is <b>${n(g.goal)} steps</b>, 10% above your own average. Each day you reach it earns 10 XP.` : `Copy these from the Fitbit app. ${g.days ? `${g.days} of 7 days in.` : 'Fill in the last week to get your goal sooner.'}`}</p><div>${days.map((d) => { const k = keyOf(d); return `<label class="row steps" for="u-s${k}"><span class="g">${called(d, now)}</span><span class="inp" style="width:150px"><input id="u-s${k}" data-u="s${k}" inputmode="numeric" autocomplete="off" value="${esc(ui.form['s' + k] ?? (S.steps[k] === undefined ? '' : n(S.steps[k])))}"><b class="sm">steps</b></span></label>`; }).join('')}</div>${btn('steps', 'Save steps')}</div><div class="pad soft st"><div class="row sp"><h2>Runs</h2></div>${S.runs.length ? `<ul>${newest(S.runs).slice(0, 20).map((r) => runRow(r, gone('unrun:' + r.t, `${kg(r.km)} km run`))).join('')}</ul>` : '<p class="mut">A run of 1 km or more earns 30 XP, up to three a week.</p>'}${btn('sheet:run', 'Add a run', 'alt')}</div>`];
  },
  run(S, ui, now) {
    const f = ui.form, ago = f.ago ?? 0;
    return ['Add a run', `<div class="pad st">${inp('km', 'Distance', 'km', f.km, { ph: '3.2' })}<div class="two">${inp('min', 'Time', 'min', f.min, { ph: '21' })}${inp('sec', '<span class="hid">Seconds</span>&nbsp;', 'sec', f.sec, { whole: 1, ph: '40' })}</div><label class="fld" for="u-ago"><span>When</span><select id="u-ago" data-u="ago" class="sel">${Array.from({ length: 14 }, (_, i) => `<option value="${i}" ${+ago === i ? 'selected' : ''}>${called(addDays(day(now), -i), now)}</option>`).join('')}</select></label><div class="fld"><span>How did it feel?</span>${pick('hard', f.hard ?? '0', [['0', 'Easy or steady'], ['1', 'Hard']])}</div><p class="sm mut">After a hard run, leg exercises are 10% lighter the next day.</p>${btn('run', 'Add run')}</div>`];
  },

  photos(S, ui, now) {
    const on = (v) => S.pics.find((p) => p.v === v && (day(p.t) === day(now) || ui.added.includes(p.id)));
    return [S.pics.length ? 'Add photos' : 'Starting photos', `<div class="pad st"><p>Same place, same light and same clothes each time makes the change easier to see.</p><div class="three">${VIEWS.map((x, v) => { const p = on(v); return `<button class="slot" data-a="shoot:${v}" aria-label="${x}${p ? ', added. Take again' : ''}">${p ? shot(p) : silhouette(v)}<span>${x}</span></button>`; }).join('')}</div><p class="sm mut">Tap one to use the camera or choose a photo. They’re kept inside this app on your phone, and in the backups you save.</p>${btn('close', 'Done', 'alt')}</div>`];
  },
  shoot: (S, ui) => [VIEWS[ui.shot.v], `<div class="cam tall"><video id="cam" playsinline muted class="${ui.shot.face === 'user' ? 'flip' : ''}" aria-label="Camera"></video><div class="ghost">${silhouette(ui.shot.v, 'none')}</div><b id="count" class="big" aria-live="assertive"></b><p id="camsay" role="status">${ui.say || 'Starting the camera'}</p></div><div class="pad st">${btn('timer', 'Take it in 10 seconds')}<div class="two">${btn('turn', ui.shot.face === 'user' ? 'Use back camera' : 'Use front camera', 'alt')}${btn('library', 'Choose a photo', 'alt')}</div></div>`],
  keep: (S, ui, now) => ['Keep this photo?', `<div class="pad st"><img src="${ui.shot.url}" alt="Your new photo" class="full"><label class="fld" for="u-on"><span>Taken on</span><input type="date" class="sel" id="u-on" data-u="on" max="${keyOf(now)}" value="${esc(ui.form.on ?? ui.shot.on)}"></label>${btn('keep', 'Keep it')}${btn('shoot:' + ui.shot.v, 'Try again', 'alt')}</div>`],
  pic(S, ui, now, id) { const p = S.pics.find((x) => x.id === id); return p ? [`${VIEWS[p.v]}, ${date(p.t, { ...LONG, year: 'numeric' })}`, `<div class="pad st"><div class="full">${shot(p)}</div><button class="lnk danger" data-a="unpic:${id}">${ui.sure ? 'Tap again to delete this photo' : 'Delete this photo'}</button></div>`] : ['Photo', '']; },
  album(S) { const sets = new Map(); for (const p of newest(S.pics)) sets.set(day(p.t), [...(sets.get(day(p.t)) || []), p]); return ['All photos', `<div class="pad st">${[...sets].map(([d, x]) => `<h2>${date(d, { ...LONG, year: 'numeric' })}</h2><div class="three">${x.sort((a, b) => a.v - b.v).map((p) => `<button class="slot" data-a="sheet:pic:${p.id}">${shot(p)}<span>${VIEWS[p.v]}</span></button>`).join('')}</div>`).join('')}</div>`]; },
  savefile: () => ['Your backup is ready', `<div class="pad st"><p>It includes your photos, so keep it somewhere private.</p>${btn('savefile', 'Save the backup')}</div>`],
};
