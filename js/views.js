import { EX, AREAS, mid } from './exercises.js';
import { buildPlan, swaps, targets } from './plan.js';
import { counts, history, next, nextKey, setsDone } from './progress.js';
import { boss, day, earns, lifted, milestones, quests, rank, score, streak } from './game.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const n = (x) => Math.round(x).toLocaleString('en-GB');
export const kg = (x) => String(+(+x).toFixed(2));
const unit = (ex) => (EX[ex].each ? 'kg each' : 'kg');
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const date = (t, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(t).toLocaleDateString('en-GB', o);
const low = (s) => s[0].toLowerCase() + s.slice(1);

const P = { today: '<path d="M3 11l9-7 9 7v9H3z"/><path d="M9 20v-6h6v6"/>', train: '<path d="M2 12h20M6 7v10M18 7v10M3.5 9.5v5M20.5 9.5v5"/>', goals: '<path d="M5 21V4h11l-2 4 2 4H5"/>', prog: '<path d="M3 20h18M4 15l5-5 4 3 7-8"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', play: '<path d="M7 4l12 8-12 8z"/>', swap: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>', hurt: '<path d="M12 3l9.500 17h-19z"/><path d="M12 10v4M12 17v.01"/>', me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>', go: '<path d="M9 5l7 7-7 7"/>' };
export const I = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;
const SIZE = [[46, 13, '#fff'], [62, 15, '#1c9a55'], [78, 16, '#ffce00'], [92, 18, '#2a5be8'], [104, 20, '#dd2a30']];
export function barbell(r) {
  let L = '', off = 118;
  for (const [h, w, c] of SIZE.slice(0, r.i + 1).reverse()) { L += `<rect x="${off - w}" y="${60 - h / 2}" width="${w - 2}" height="${h}" rx="4" fill="${c}" stroke="#15140f" stroke-width="2.5"/>`; off -= w; }
  const H = SIZE[r.i][0];
  return `<svg viewBox="0 ${56 - H / 2} 360 ${H + 8}" width="100%" role="img" aria-label="Your barbell, loaded up to the ${r.name.toLowerCase()} plate"><rect x="6" y="56" width="348" height="8" rx="4" fill="#8b897f" stroke="#15140f" stroke-width="2"/><rect x="118" y="50" width="9" height="20" rx="2" fill="#15140f"/><rect x="233" y="50" width="9" height="20" rx="2" fill="#15140f"/>${L}<g transform="translate(360 0) scale(-1 1)">${L}</g></svg>`;
}
const ring = (f, t = '', c = '#ffce00') => `<svg class="plate" viewBox="0 0 40 40" aria-hidden="true">${f >= 1 ? `<circle cx="20" cy="20" r="19" fill="${c}" stroke="#15140f" stroke-width="2"/><path d="M12 20.500l5.500 5.500L28 15" fill="none" stroke="${c === '#ffce00' ? '#15140f' : '#fff'}" stroke-width="3.500" stroke-linecap="round"/>` : `<circle cx="20" cy="20" r="17" fill="none" stroke="#dcdbd6" stroke-width="5"/><circle cx="20" cy="20" r="17" fill="none" stroke="#15140f" stroke-width="5" stroke-dasharray="${107 * f} 200" transform="rotate(-90 20 20)"/><text x="20" y="25" text-anchor="middle" font-size="13" font-weight="700" fill="#15140f">${t}</text>`}</svg>`;
const bar = (f) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, 100 * f))}%"></i></div>`;
const vid = (ex, h) => `<video src="media/${ex}.mp4" poster="media/${ex}.jpg" muted loop playsinline preload="metadata" ${calm() ? 'controls' : 'autoplay'} style="height:${h}px" aria-label="${EX[ex].n} demonstration"></video>`;
const btn = (a, t, c = '') => `<button class="btn ${c}" data-a="${a}">${t}</button>`;
const dots = (x) => `<ul class="dot">${x.map((y) => `<li>${y}</li>`).join('')}</ul>`;
const li = (a, b = '', c = '', lead = '') => `<li class="li">${lead}<div class="g"><b>${a}</b>${b ? `<p class="sm mut">${b}</p>` : ''}</div>${c}</li>`;

export const planOf = (S) => buildPlan(S.me, S.avoid, S.subs);
const minutes = (ids) => Math.round((ids.length * 10) / 5) * 5;
const rankCard = (r, xp) => `<div class="row sp"><h2>${r.name} plate</h2><b>${n(xp)} XP</b></div>${barbell(r)}${bar((r.into - r.from) / (r.to - r.from))}<p>${n(r.to - r.into)} XP until you ${r.nextName ? `load the ${r.nextName.toLowerCase()} plate` : 'bank this barbell and start the next'}.${r.bar > 1 ? ` This is barbell ${r.bar}.` : ''}</p>`;

export const V = {
  install: () => `<div class="pad yel st" style="min-height:100%"><h1>Add it to your Home Screen first</h1><p>Your progress is kept in the Home Screen app. Safari keeps its own separate copy, so set up after installing.</p><ol class="num2"><li>Tap the Share button in Safari. You may need to tap the three dots first.</li><li>Choose Add to Home Screen, then Add.</li><li>Open Barbell from your Home Screen.</li></ol>${barbell(rank(0))}<button class="lnk" data-a="browser">Carry on in the browser instead</button></div>`,
  newer: () => '<div class="pad yel st" style="min-height:100%"><h1>This copy is out of date</h1><p>Your data was saved by a newer version of the app, so nothing has been changed. Close the app fully and open it again with signal to update.</p></div>',

  setup(S, ui) {
    const m = ui.draft, s = ui.step, e = ui.errs || {}, names = m.know ? ['You', 'Training', 'Weights', 'Plan'] : ['You', 'Training', 'Plan'], at = s > 3 && !m.know ? 3 : s;
    if (!s) return `<img src="media/row.jpg" alt="A person using a cable row machine" style="height:44%;object-position:45% 50%"><div class="pad yel st" style="min-height:56%"><h1>Your plan starts with you</h1><p>A few details about you and your training, then a plan built from them. It takes about two minutes.</p>${barbell(rank(0))}${btn('step:1', 'Get started, earn 100 XP')}<button class="lnk" data-a="restore">Restore a backup</button></div>`;
    const top = `<div class="pad" style="padding-bottom:0"><div class="prog" role="img" aria-label="Step ${at} of ${names.length}">${names.map((_, i) => `<i class="${i < at - 1 ? 'on' : i === at - 1 ? 'now' : ''}"></i>`).join('')}</div></div>`;
    const err = (k) => (e[k] ? `<p class="err" id="e-${k}" role="alert">${e[k]}</p>` : '');
    const seg = (k, o, grid) => `<div class="seg" ${grid ? 'style="display:grid;grid-template-columns:1fr 1fr"' : ''}>${o.map(([v, t]) => `<button data-a="set:${k}:${v}" aria-pressed="${k === 'hurt' ? m.hurt.includes(v) : String(m[k]) === String(v)}">${t}</button>`).join('')}</div>${err(k)}`;
    const inp = (k, l, u, v, ph) => `<label class="fld" for="f-${k}"><span>${l}</span><span class="inp ${e[k] ? 'bad' : ''}" style="margin:0"><input id="f-${k}" data-f="${k}" inputmode="decimal" autocomplete="off" value="${esc(v ?? '')}" placeholder="${ph}"><b>${u}</b></span></label>`;
    const fld = (t, x) => `<div class="fld"><span>${t}</span>${x}</div>`;
    if (s === 1) return top + `<div class="pad st"><h1>About you</h1><p class="mut">These set your calorie and protein targets. They stay on this phone.</p><div class="two">${inp('h', 'Height', 'cm', m.h, '178')}${inp('w', 'Weight', 'kg', m.w, '82.5')}</div>${err('h')}${err('w')}<div class="two">${inp('a', 'Age', 'years', m.a, '35')}<div></div></div>${err('a')}${fld('Sex, for the calorie and starting weight estimates', seg('sex', [['m', 'Male'], ['f', 'Female']]))}</div>`;
    if (s === 2) return top + `<div class="pad st"><h1>Your training</h1>${fld('How long have you trained with weights?', seg('exp', [[0, 'New to it'], [1, 'On and off'], [2, 'Regularly']]))}${fld('Days a week', seg('days', [['2', '2'], ['3', '3'], ['2 or 3', '2 or 3']]))}${fld('Time per session', seg('len', [[45, '45 min'], [60, '60 min'], [75, '75 min']]))}${fld('Anything that hurts or needs care?', seg('hurt', AREAS.map((x) => [x, x]), 1))}<p class="sm mut">If a doctor has told you to limit exercise, check with them before you start.</p>${S.sessions.length ? '' : fld('Do you know your recent weights?', seg('know', [[1, 'Add them'], [0, 'Find them in week one']]))}</div>`;
    const plan = buildPlan(m, S.avoid, S.subs), all = [...new Set(Object.values(plan).flat())];
    if (s === 3) return top + `<div class="pad st"><h1>Recent weights</h1><p class="mut">Enter what you can lift about 10 times. Leave blank any you’re unsure of.</p>${err('kg')}${all.map((ex) => inp('kg.' + ex, EX[ex].n + (EX[ex].note ? `<span class="sm mut" style="font-weight:400;margin:0">${EX[ex].note}</span>` : ''), unit(ex), m.kg[ex], '')).join('')}</div>`;
    const t = targets(m), why = [['Calories', t.light ? `You burn about ${n(Math.round(t.burn / 50) * 50)} a day. You’re already light for your height, so your target holds your weight steady.` : `You burn about ${n(Math.round(t.burn / 50) * 50)} a day. Eating ${n(t.kcal)} loses fat at a steady pace and leaves enough to build muscle.`],
      ['Protein', t.capped ? `${t.prot} g is enough to build muscle at your height.` : `${t.prot} g is about 1.8 g for each kilo you weigh.`],
      ['Sessions', 'Three full-body sessions in rotation. Do the next one whenever you train, so a missed day leaves no gap.'],
      ['Starting weights', m.know && Object.keys(m.kg).length ? 'Based on the weights you gave, then adjusted after every session.' : 'Week one starts light and finds the right weight for each exercise.']];
    if (m.hurt.length) why.push(['Looking after your ' + m.hurt.map(low).join(', ').replace(/, ([^,]*)$/, ' and $1'), 'Exercises that load ' + (m.hurt.length > 1 ? 'these areas' : 'this area') + ' are left out.']);
    return top + `<div class="pad"><h1>Your ${S.me ? 'updated' : 'starting'} plan</h1></div><div class="pad yel"><div class="two"><div><span class="big num">${n(t.kcal)}</span><p>calories a day</p></div><div><span class="big num">${t.prot} g</span><p>protein a day</p></div></div></div><div class="pad"><h2>Why this plan</h2><ul>${why.map((x) => li(x[0], x[1])).join('')}</ul></div><div class="pad soft"><h2>Your sessions</h2><ul>${Object.entries(plan).map(([k, x]) => li('Full body ' + k, x.map((ex) => EX[ex].n).join(', '))).join('')}</ul></div>`;
  },

  today(S, ui, now) {
    const xp = score(S, now).xp, r = rank(xp), key = S.active?.key || nextKey(S.sessions), ids = S.active ? S.active.items.map((i) => i.ex) : planOf(S)[key], sk = streak(S.sessions, now), q = quests(S, now);
    const last = S.sessions.at(-1), today = last && day(last.t) === day(now) && counts(last), yest = last && !today && counts(last) && day(last.t) === day(day(now) - 1);
    const ups = ids.map((ex) => [ex, next(ex, S.sessions, S.me, now)]).filter((x) => x[1].kind === 'up');
    let head, text, act;
    if (S.active) { head = `Full body ${key}`; text = `${setsDone(S.active)} sets done${day(S.active.t) === day(now) ? '' : ', started ' + date(S.active.t)}. Everything is saved.`; act = btn('resume', 'Carry on'); }
    else if (today) { head = 'Session done'; text = `Rest up. Full body ${key} is next, and rest days never break your streak.`; act = ''; }
    else { head = `Full body ${key}`; text = yest ? 'You trained yesterday. A rest day helps you build muscle, but it’s your call.' : `${ids.length} exercises, about ${minutes(ids)} minutes.${ups.length ? ` ${EX[ups[0][0]].n} goes up to ${kg(ups[0][1].kg)} ${unit(ups[0][0])}.` : ''}`; act = btn('start:' + key, 'Start workout'); }
    const stale = S.sessions.length > 2 && now - (S.backup || 0) > 7 * 864e5;
    return vid(ids[0], 220) + `<div class="pad yel st"><div class="row"><p class="g b">${date(now, { weekday: 'long', day: 'numeric', month: 'long' })}</p><button class="ib" data-a="sheet:me" aria-label="You and settings" style="margin:-8px -8px -8px 0">${I('me')}</button></div><h1 style="margin-top:0">${head}</h1><p>${text}</p>${act}</div>
    ${ui.problem ? '<div class="pad"><div class="note w"><b>Your saved data couldn’t be read</b><p>It has been kept on this phone. If you have a backup, restore it from You at the top of this screen.</p></div></div>' : ''}
    ${stale ? '<div class="pad"><div class="note row"><div class="g"><b>Save a backup</b><p class="sm">Your history is only on this phone.</p></div><button class="lnk" data-a="backup">Save</button></div></div>' : ''}
    <div class="pad st">${rankCard(r, xp)}</div>
    <div class="pad soft"><div class="row sp"><h2>This week’s quests</h2><span class="xp">+50 XP for all</span></div><ul style="margin-top:6px">${q.map((x) => li(x.n, x.have >= x.need ? 'Done' : x.note, '', ring(x.have / x.need, `${x.have}/${x.need}`))).join('')}</ul></div>
    <div class="pad yel row"><span class="big" style="font-size:52px;flex:none">${sk.weeks}</span><div><b>week streak</b><p class="sm">Two sessions keep a week alive. ${sk.spare ? `You have ${sk.spare === 1 ? 'one spare week' : sk.spare + ' spare weeks'} for holidays or illness.` : 'You’ve used your spare week. Eight weeks in a row earns another.'}</p></div></div>`;
  },

  train(S, ui, now) {
    const plan = planOf(S), key = nextKey(S.sessions), notes = plan[key].map((ex) => [ex, next(ex, S.sessions, S.me, now)]).filter((x) => !['first', 'same'].includes(x[1].kind));
    return `<div class="pad yel st"><h1>Your plan</h1><p>Three full-body sessions in rotation. Do the next one whenever you get to the gym.</p></div>${notes.length ? `<div class="pad soft st"><h2>Changes next time</h2>${dots(notes.map(([ex, x]) => `<b>${EX[ex].n}, ${kg(x.kg)} ${unit(ex)}.</b> ${x.why}`))}</div>` : ''}<div class="pad">${Object.entries(plan).map(([k, ids]) => `<section style="padding:16px 0;border-top:${k === 'A' ? 0 : '1px solid var(--line)'}"><div class="row sp"><h2>Full body ${k}</h2>${k === key ? '<span class="xp">Next</span>' : ''}</div><ul>${ids.map((ex) => `<li class="li" style="padding:0"><button class="rowb row" data-a="sheet:how:${ex}:plan"><b class="g">${EX[ex].n}</b><span>${kg(next(ex, S.sessions, S.me, now).kg)} ${unit(ex)}</span></button></li>`).join('')}</ul>${S.active ? (k === S.active.key ? btn('resume', 'Carry on') : '') : btn('start:' + k, k === key ? 'Start workout' : 'Do this one instead', k === key ? '' : 'alt')}</section>`).join('')}</div>`;
  },

  work(S) {
    const A = S.active, it = A.items[A.i], ex = it.ex, x = EX[ex], nx = next(ex, S.sessions, S.me), care = S.me.hurt.map((h) => x.care?.[h]).filter(Boolean);
    return `<div class="row" style="padding:6px 8px 6px 18px"><button class="prog b" data-a="sheet:list" aria-label="Exercise ${A.i + 1} of ${A.items.length}. See all exercises">${A.items.map((i, j) => `<i class="${j === A.i ? 'now' : i.sets.length >= i.n ? 'on' : ''}"></i>`).join('')}</button><button class="ib" data-a="sheet:leave" aria-label="Leave workout">${I('x')}</button></div>${vid(ex, 200)}<div class="pad st" style="padding-bottom:12px"><h2 style="font-size:27px">${x.n}</h2><p>${nx.why}${x.note ? ' ' + x.note : ''}</p>${care.length ? `<p class="note">${care.join(' ')}</p>` : ''}</div><div id="sets" class="pad" style="padding-top:0"></div><div class="pad" style="padding-top:0"><div class="tools"><button class="tool" data-a="sheet:how:${ex}">${I('play')}How to do it</button><button class="tool" data-a="sheet:swap">${I('swap')}Machine taken?</button><button class="tool" data-a="sheet:hurt">${I('hurt')}Something hurts</button></div></div>`;
  },

  done(S, ui, now) {
    const s = S.sessions.find((x) => x.t === ui.done), before = { ...S, sessions: S.sessions.filter((x) => x !== s) }, a = score(before, now), b = score(S, now), old = a.rows.map((r) => r.t + r.why);
    const gain = b.rows.filter((r) => { const i = old.indexOf(r.t + r.why); if (i < 0) return true; old.splice(i, 1); return false; }), r0 = rank(a.xp), r = rank(b.xp), up = r.bar > r0.bar || r.i > r0.i, ok = counts(s), paid = earns(S.sessions, s.t);
    return `<div class="pad yel st"><h1>${!ok ? 'Session saved' : r.bar > r0.bar ? `You banked barbell ${r0.bar}` : up ? `You loaded the ${r.name.toLowerCase()} plate` : 'Session done'}</h1><div class="${up ? 'pop' : ''}">${barbell(r)}</div><p class="b">${gain.length ? `+${b.xp - a.xp} XP, ${n(b.xp)} in total` : `${n(b.xp)} XP in total`}</p></div>
    <div class="pad"><h2>What you earned</h2>${gain.length ? `<ul>${gain.map((g) => li(g.why, '', `<span class="xp">+${g.n}</span>`)).join('')}</ul>` : ''}${!paid ? '<p style="margin-top:10px">Saved, with no XP for extra sessions. One a day and three a week earn points, so resting never costs you.</p>' : ''}${!ok ? `<p style="margin-top:10px">That was under half the session, so full body ${s.key} stays next.</p>` : ''}</div>
    <div class="pad soft"><h2>Next time</h2><ul>${[...new Set(s.items.map((i) => i.ex))].map((ex) => { const x = next(ex, S.sessions, S.me, now), did = s.items.some((i) => i.ex === ex && i.sets.length); return li(EX[ex].n, did ? x.why : 'Not done today. It comes back next time.', `<b style="white-space:nowrap">${kg(x.kg)} ${unit(ex)}</b>`); }).join('')}</ul></div>`;
  },

  goals(S, ui, now) {
    const xp = score(S, now).xp, r = rank(xp), b = boss(S, now), m = milestones(S, now), mon = date(now, { month: 'long' });
    const val = (g) => `${n(g.have)} of ${n(g.need)}${g.unit || ''}`;
    return (b ? `<div class="pad boss st"><div class="row sp"><p class="mut b">${mon} boss lift</p><span class="xp">+100 XP</span></div><h1>${EX[b.ex].n} ${kg(b.kg)} ${unit(b.ex)} for ${b.reps}</h1>${b.beaten ? '<p class="b">Beaten. A new boss arrives next month.</p>' : `${bar(b.best / b.kg)}<p>Your best set of 8 is ${kg(b.best)} ${unit(b.ex)}. Get there one step at a time.</p>`}</div>` : `<div class="pad boss st"><p class="mut b">${mon} boss lift</p><h1>Not picked yet</h1><p>It arrives once you’ve done the same exercise twice, so it’s set from your real weights.</p></div>`)
    + `<div class="pad yel st">${barbell(r)}<div class="row sp"><b>${r.name} plate</b><b>${n(r.into)} of ${n(r.to)} XP</b></div></div>
    <div class="pad"><h2>Working towards</h2><ul>${m.near.map((g) => g.own ? li(esc(g.n), g.note, `<button class="lnk" data-a="owned:${S.own.findIndex((o) => o.n === g.n && !o.done)}">Done it</button>`, ring(0)) : li(g.n, [val(g), g.note].filter(Boolean).join('. '), '', ring(Math.min(0.99, g.have / g.need), Math.floor((100 * g.have) / g.need) + '%'))).join('')}</ul>${btn('sheet:own', 'Add your own milestone', 'alt')}</div>
    <div class="pad soft"><h2>Earned</h2>${m.earned.length ? `<ul>${m.earned.map((g, i) => li(esc(g.n), date(g.t, { day: 'numeric', month: 'long', year: 'numeric' }), '', ring(1, '', ['#ffce00', '#2a5be8', '#dd2a30', '#1c9a55'][(m.earned.length - i) % 4]))).join('')}</ul>` : '<p class="mut" style="margin-top:8px">Your first one comes after your first session.</p>'}</div>
    <div class="pad yel"><span class="big num">${n(lifted(S.sessions))} kg</span><p>lifted so far</p></div>`;
  },

  prog(S) {
    if (!S.sessions.length) return `<div class="pad yel st" style="min-height:100%"><h1>Your progress starts with one session</h1><p>After that you’ll see how each weight has gone up, and every session you’ve done.</p>${S.active ? btn('resume', 'Carry on') : btn('start:' + nextKey(S.sessions), 'Start workout')}</div>`;
    const ids = Object.keys(EX).map((ex) => [ex, history(S.sessions, ex)]).filter((x) => x[1].length), c = S.sessions.filter(counts).length, w = (h) => Math.max(...h.sets.map((s) => s[0]));
    const rows = ids.map(([ex, h]) => ({ ex, a: w(h[0]), b: w(h.at(-1)), k: h.length })).sort((x, y) => y.b / (y.a || 1) - x.b / (x.a || 1));
    return `<div class="pad yel"><h1>${c} ${c === 1 ? 'session' : 'sessions'}</h1><p>${n(lifted(S.sessions))} kg lifted since ${date(Math.min(...S.sessions.map((s) => s.t)), { day: 'numeric', month: 'long' })}.</p></div>
    <div class="pad"><h2>Strength</h2><ul>${rows.map((r) => { const top = Math.max(r.a, r.b) || 1; return `<li class="li" style="display:block"><button class="rowb" style="min-height:44px" data-a="sheet:how:${r.ex}:plan"><div class="row sp"><b>${EX[r.ex].n}</b><span>${r.k > 1 ? `${kg(r.a)} to ` : ''}<b>${kg(r.b)} ${unit(r.ex)}</b></span></div><div class="bar" style="margin-top:8px"><i style="width:${(82 * r.b) / top}%;background:linear-gradient(90deg,#15140f ${Math.min(100, (100 * r.a) / (r.b || 1))}%,#ffce00 0)"></i></div></button></li>`; }).join('')}</ul></div>
    <div class="pad soft"><h2>Sessions</h2><ul>${[...S.sessions].reverse().slice(0, 30).map((s) => `<li class="li" style="padding:0"><button class="rowb row" data-a="sheet:past:${s.t}"><div class="g"><b>Full body ${s.key}</b><p class="sm mut">${date(s.t)}, ${setsDone(s)} sets</p></div><span class="ib">${I('go')}</span></button></li>`).join('')}</ul></div>`;
  },
};

export function setsHtml(S) {
  const A = S.active, it = A.items[A.i], e = EX[it.ex], nx = next(it.ex, S.sessions, S.me), i = it.sets.length, c = A.cur, last = nx.last?.sets;
  const chip = (j) => `<div class="setc ${j < i ? 'd' : j === i ? 'n' : ''}"><b>Set ${j + 1}</b><p class="sm">${j < i ? `${kg(it.sets[j][0])} × ${it.sets[j][1]}` : last?.[j] ? `last ${kg(last[j][0])} × ${last[j][1]}` : 'to do'}</p></div>`;
  const step = (k, v, l, lab) => `<div class="step s"><button data-a="bump:${k}:-1" aria-label="Less ${lab}">−</button><div><input id="i-${k}" data-c="${k}" inputmode="decimal" autocomplete="off" value="${esc(v)}" aria-label="${lab}"><span class="sm">${l}</span></div><button data-a="bump:${k}:1" aria-label="More ${lab}">+</button></div>`;
  return `<div class="three" style="margin-bottom:12px">${Array.from({ length: Math.max(it.n, i) }, (_, j) => chip(j)).join('')}</div>${i < it.n ? `<div class="two">${step('kg', kg(c.kg), unit(it.ex), 'weight')}${step('reps', c.reps, e.side ? 'reps each side' : 'reps', 'reps')}</div><p style="margin-top:10px">${hint(S, it, nx, last, i)}</p>` : '<p class="b">All sets done.</p>'}${i ? '<button class="lnk" data-a="undoset">Undo last set</button>' : ''}`;
}
function hint(S, it, nx, last, i) {
  const c = S.active.cur, best = Math.max(0, ...history(S.sessions, it.ex).flatMap((h) => h.sets).filter((s) => s[1] >= 8).map((s) => s[0]));
  if (best && c.kg > best && c.reps >= 8) return '<b>Personal best</b> if you get this, +25 XP.';
  const l = last?.[i];
  if (l && c.kg === l[0] && c.reps > l[1]) return '<b>One up on last time.</b>';
  return nx.kind === 'first' ? 'Stop with about two reps left in you.' : 'Aim for 8 to 12 reps.';
}

export const SHEET = {
  how(S, ui, now, ex, from) {
    const e = EX[ex], h = history(S.sessions, ex).slice(-4).reverse(), sub = from ? swaps(ex, S.me, S.avoid, Object.values(planOf(S)).find((p) => p.includes(ex)) || []) : [], care = S.me.hurt.map((a) => e.care?.[a]).filter(Boolean);
    return [e.n, vid(ex, 220) + `<div class="pad st"><p><b>You should feel it in:</b> ${e.feel}.</p>${care.length ? `<p class="note">${care.join(' ')}</p>` : ''}<h2>Set up</h2><ol class="num2">${e.setup.map((x) => `<li>${x}</li>`).join('')}</ol><h2>As you lift</h2>${dots(e.cues)}<h2>Common mistakes</h2>${dots(e.bad)}</div>${h.length ? `<div class="pad soft"><h2>Last times</h2><ul>${h.map((x) => li(date(x.t), x.sets.map((s) => `${kg(s[0])} × ${s[1]}`).join(', '))).join('')}</ul></div>` : ''}${sub.length && Object.values(planOf(S)).flat().includes(ex) ? `<div class="pad"><h2>Swap it for good</h2><ul>${sub.map((x) => li(EX[x].n, '', `<button class="lnk" data-a="sub:${ex}:${x}">Use this instead</button>`)).join('')}</ul></div>` : ''}`];
  },
  swap(S) {
    const A = S.active, it = A.items[A.i], o = swaps(it.ex, S.me, S.avoid, A.items.map((i) => i.ex)), later = A.items.some((i, j) => j > A.i && i.sets.length < i.n);
    return ['Machine taken?', `<div class="pad st">${later ? btn('later', `Do the ${mid(it.ex)} later`, 'alt') : ''}${o.length ? '<h2>Or swap it just for today</h2>' : '<p>There’s no free swap left for this one today. Do it later, or skip it from the list of exercises.</p>'}</div>${o.map((x, j) => `${j ? '' : vid(x, 200)}<div class="pad st"><h2>${EX[x].n}</h2><p>${low(EX[x].feel)[0].toUpperCase() + EX[x].feel.slice(1)}. ${kg(next(x, S.sessions, S.me).kg)} ${unit(x)} today.</p>${btn('swap:' + x, 'Swap it in')}</div>`).join('')}`];
  },
  hurt(S) {
    const ex = S.active.items[S.active.i].ex;
    return ['Something hurts', `<div class="pad st"><p>Stop the ${mid(ex)} now. Where does it hurt?</p><div class="seg" style="display:grid;grid-template-columns:1fr 1fr">${AREAS.map((a) => `<button data-a="pain:${a}">${a}</button>`).join('')}<button data-a="pain:" style="grid-column:1/-1">Somewhere else</button></div><p class="mut">This exercise stops for today and is left out of your plan. Other exercises that load the same area are swapped or left out too. You can change this later in You.</p><p class="note w"><b>Sharp, sudden or lasting pain?</b> End the session and speak to a physio, pharmacist or GP. For chest pain, or trouble breathing that doesn’t settle, call 999.</p>${btn('sheet:leave', 'End the session', 'alt')}</div>`];
  },
  list(S) { const A = S.active; return ['Today’s exercises', `<div class="pad"><ul>${A.items.map((i, j) => `<li class="li" style="padding:0"><button class="rowb row" data-a="jump:${j}">${ring(i.sets.length / i.n, `${i.sets.length}/${i.n}`)}<b class="g">${EX[i.ex].n}</b>${j === A.i ? '<span class="xp">Now</span>' : ''}</button></li>`).join('')}</ul></div>`]; },
  leave(S, ui) { const d = setsDone(S.active); return ['Leave the workout', `<div class="pad st"><p>${d} ${d === 1 ? 'set' : 'sets'} done so far.</p>${btn('park', 'Come back to it later')}${d ? btn('finish', 'Finish here and save', 'alt') : ''}<button class="lnk danger" data-a="bin">${ui.sure ? 'Tap again to delete this session' : 'Delete this session'}</button></div>`]; },
  past(S, ui, now, t) { const s = S.sessions.find((x) => x.t === +t); return [`Full body ${s.key}`, `<div class="pad"><p class="mut">${date(s.t, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p><ul>${s.items.filter((i) => i.sets.length).map((i) => li(EX[i.ex].n, i.sets.map((x) => `${kg(x[0])} × ${x[1]}`).join(', '))).join('')}</ul><button class="lnk danger" data-a="drop:${s.t}">${ui.sure ? 'Tap again to delete this session' : 'Delete this session'}</button></div>`]; },
  own() { return ['Add your own milestone', `<div class="pad st"><label class="fld" for="f-own"><span>What are you working towards?</span><span class="inp" style="margin:0"><input id="f-own" maxlength="80" autocomplete="off" placeholder="Finish a parkrun" style="font-size:17px"></span></label>${btn('addown', 'Add milestone')}</div>`]; },
  confirm(S, ui) { const c = (s) => `${s.sessions.length} ${s.sessions.length === 1 ? 'session' : 'sessions'}`; return ['Restore this backup?', `<div class="pad st"><p>This replaces everything in the app. The app has ${c(S)}, and the backup has ${c(ui.incoming)}.</p>${btn('restoreyes', 'Replace with the backup')}${btn('close', 'Keep what I have', 'alt')}</div>`]; },
  me(S, ui) {
    const m = S.me, t = targets(m), subs = Object.entries(S.subs);
    return ['You', `<div class="pad"><ul>${li('About you', `${kg(m.h)} cm, ${kg(m.w)} kg, ${m.a}`, '<button class="lnk" data-a="edit:1">Change</button>')}${li('Training', `${m.days} days a week, ${m.len} minutes${m.hurt.length ? '. Taking care of: ' + m.hurt.map(low).join(', ') : ''}`, '<button class="lnk" data-a="edit:2">Change</button>')}${li('Daily targets', `${n(t.kcal)} calories, ${t.prot} g protein`)}${li('Backup', S.backup ? 'Last saved ' + date(S.backup) : 'Not saved yet. Your history is only on this phone.', '<button class="lnk" data-a="backup">Save</button>')}${li('Restore a backup', 'Replaces everything in the app', '<button class="lnk" data-a="restore">Choose</button>')}${li('Without signal', ui.offline || 'Getting ready. Keep the app open for a minute with signal.')}</ul></div>${S.avoid.length || subs.length ? `<div class="pad soft"><h2>Changes to your plan</h2><ul>${S.avoid.map((x) => li(EX[x].n, 'Left out because it hurt', `<button class="lnk" data-a="back:${x}">Bring back</button>`)).join('')}${subs.map(([a, b]) => li(EX[b].n, `Instead of ${mid(a)}`, `<button class="lnk" data-a="unsub:${a}">Undo</button>`)).join('')}</ul></div>` : ''}<div class="pad"><p class="sm mut">Demo clips by Goulart on <a href="https://wger.de" target="_blank" rel="noopener">wger</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>, shortened and compressed. This app gives general fitness guidance, not medical advice.</p></div>`];
  },
};
