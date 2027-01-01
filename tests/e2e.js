// Runs the whole app in a phone-sized browser: node tests/e2e.js [folder for screenshots]
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import assert from 'node:assert/strict'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(import.meta.dirname, '..'), shots = process.argv[2], T = { html: 'text/html', js: 'text/javascript', css: 'text/css', mp4: 'video/mp4', jpg: 'image/jpeg', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
let up = true;
const srv = createServer(async (q, r) => {
  if (!up) return r.destroy();
  const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); try { const b = await readFile(f.endsWith('/') ? f + 'index.html' : f); r.writeHead(200, { 'Content-Type': T[f.split('.').pop()] || 'text/html' }); r.end(b); } catch { r.writeHead(404); r.end(); }
}).listen(0);
const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), D = 864e5, now = Date.now(), fails = [];
const ME = { h: 180, w: 85.6, a: 35, sex: 'm', exp: 1, days: '2 or 3', len: 60, hurt: [], know: 0, kg: {} };
const ids = { A: ['squat', 'pulldown', 'press', 'legcurl', 'pushdown'], B: ['legpress', 'dbbench', 'row', 'rdl', 'shoulder'], C: ['hipthrust', 'incline', 'pulldown', 'legpress', 'cablelat'] };
const past = (key, ago, w = 40, r = [10, 10, 10]) => ({ key, t: now - ago * D, end: now - ago * D + 3e6, items: ids[key].map((ex) => ({ ex, n: 3, sets: r.map((x) => [w, x]) })) });
const seed = (more = {}) => ({ v: 1, me: ME, since: now - 30 * D, sessions: [past('A', 9), past('B', 7), past('C', 5), past('A', 3)], active: null, avoid: [], subs: {}, bosses: {}, own: [], backup: now, ...more });
async function run(name, fn, { state, w = 390, h = 844, q = '?nosw', ctx = {} } = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', timezoneId: 'Europe/London', ...ctx }), p = await c.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && up && errs.push(m.text()));
  if (state) await p.addInitScript((s) => { if (!localStorage.gym) localStorage.gym = typeof s === 'string' ? s : JSON.stringify(s); }, state);
  p.setDefaultTimeout(5000);
  const t = { p, c, tap: (a) => p.click(`[data-a="${a}"]`), text: () => p.innerText('#app'), toast: () => p.innerText('#toast'), get: () => p.evaluate(() => JSON.parse(localStorage.gym)), shot: async (s, y) => {
    if (y !== undefined) await p.evaluate((v) => { (document.querySelector('.sheet .in') || document.querySelector('#main')).scrollTop = v; }, y);
    await p.waitForTimeout(150);
    const wide = await p.evaluate(() => { const a = document.getElementById('app').getBoundingClientRect(); return [...document.querySelectorAll('#app *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > a.right + 1 || r.left < a.left - 1) && !e.closest('svg'); }).slice(0, 3).map((e) => e.tagName + '.' + e.className); });
    assert.deepEqual(wide, [], s + ' is wider than the screen'); if (shots) await p.screenshot({ path: `${shots}/${s}.png` });
  } };
  try { await p.goto(url + q); await p.waitForSelector('#main > *'); await fn(t); assert.deepEqual(errs, []); console.log('ok   ' + name); } catch (e) { fails.push(name); console.log('FAIL ' + name + '\n     ' + String(e.message).split('\n').slice(0, 6).join('\n     ') + (errs.length ? '\n     page: ' + errs.join(' | ') : '')); }
  await c.close();
}
const sets = async ({ p, tap }, k) => { for (let i = 0; i < k; i++) { await tap('set1'); if (await p.$('[data-a="norest"]')) await tap('norest'); } };

await Promise.all([
  run('setup from nothing', async (t) => {
    await t.shot('01-welcome'); await t.tap('step:1'); await t.tap('nextstep'); assert.match(await t.text(), /Enter your height/); await t.shot('02-refused');
    await t.p.fill('#f-h', '180'); await t.p.fill('#f-w', '85,6'); await t.p.fill('#f-a', '35'); await t.tap('set:sex:m'); assert.doesNotMatch(await t.text(), /Enter your/); await t.shot('03-you'); await t.tap('nextstep');
    await t.tap('nextstep'); assert.match(await t.text(), /Choose the closest/); await t.tap('set:exp:1'); await t.tap('set:len:60'); await t.tap('set:hurt:Knees'); await t.tap('set:know:1'); await t.shot('04-training'); await t.tap('nextstep');
    await t.p.fill('[id="f-kg.legpress"]', 'abc'); await t.tap('nextstep'); assert.match(await t.text(), /Check the weight for leg press/); await t.p.fill('[id="f-kg.legpress"]', '92.5'); await t.shot('05-weights'); await t.tap('nextstep');
    assert.match(await t.text(), /2,250/); await t.shot('06-plan'); await t.tap('nextstep'); assert.match(await t.toast(), /100 XP/); await t.shot('07-today-new');
    const s = await t.get(); assert.equal(s.me.w, 85.6); assert.equal(s.me.kg.legpress, 92.5); await t.tap('tab:train'); assert.match(await t.text(), /92\.5 kg/); assert.doesNotMatch(await t.text(), /Barbell squat/); await t.tap('tab:prog'); await t.shot('08-progress-empty'); await t.tap('tab:goals'); await t.shot('09-goals-empty');
  }),
  run('weights typed then abandoned never damage the saved plan', async (t) => {
    await t.tap('step:1'); await t.p.fill('#f-h', '180'); await t.p.fill('#f-w', '85'); await t.p.fill('#f-a', '35'); await t.tap('set:sex:f'); await t.tap('nextstep'); await t.tap('set:exp:0'); await t.tap('set:len:75'); await t.tap('set:know:1'); await t.tap('nextstep');
    await t.p.fill('[id="f-kg.legpress"]', 'abc'); await t.p.fill('[id="f-kg.pulldown"]', '42,5'); await t.tap('backstep'); await t.tap('set:know:0'); await t.tap('nextstep'); await t.tap('nextstep'); await t.p.reload(); await t.p.waitForSelector('#main > *'); assert.match(await t.text(), /Start workout/); assert.deepEqual((await t.get()).me.kg, {}); assert.equal(await t.p.evaluate(() => localStorage['gym.damaged']), undefined);
  }),
  run('a whole workout', async (t) => {
    await t.shot('10-today'); await t.shot('11-today-low', 9999); await t.tap('start:B'); await t.shot('12-work'); await t.tap('set1'); assert.match(await t.text(), /1:(30|29)/); await t.shot('13-rest'); await t.tap('norest'); await sets(t, 2); await t.tap('nextex');
    for (let i = 0; i < 4; i++) { await sets(t, 3); await t.tap('nextex'); }
    const x = await t.text(); assert.match(x, /Session finished/); assert.match(x, /Sets finished/); await t.shot('14-done'); await t.shot('15-done-low', 9999);
    const s = await t.get(); assert.equal(s.active, null); assert.equal(s.sessions.length, 5); assert.equal(s.sessions.at(-1).items.flatMap((i) => i.sets).length, 15); await t.tap('tab:today'); assert.match(await t.text(), /Session done/); assert.match(await t.text(), /Full body C is next/); await t.tap('tab:goals'); await t.shot('16-goals'); await t.shot('17-goals-low', 700); await t.tap('tab:prog'); await t.shot('18-progress');
  }, { state: seed() }),
  run('closing the app mid-rest loses nothing', async (t) => {
    await t.tap('start:B'); await t.p.fill('#i-kg', '22,5'); await t.p.fill('#i-reps', '9'); await t.tap('set1'); await t.p.reload(); await t.p.waitForSelector('#rt'); assert.match(await t.text(), /22\.5 × 9/); assert.match(await t.text(), /1:(30|2\d)/); assert.deepEqual((await t.get()).active.items[0].sets, [[22.5, 9]]);
    await t.tap('undoset'); assert.deepEqual((await t.get()).active.items[0].sets, []);
  }, { state: seed() }),
  run('bad weights and reps are refused', async (t) => {
    await t.tap('start:B'); for (const [k, r] of [['', '10'], ['abc', '10'], ['0', '10'], ['-5', '10'], ['5000', '10'], ['40', ''], ['40', '0'], ['40', '8.5']]) { await t.p.fill('#i-kg', k); await t.p.fill('#i-reps', r); await t.tap('set1'); assert.match(await t.toast(), /Type/, k + '/' + r); } assert.deepEqual((await t.get()).active.items[0].sets, []);
    await t.p.fill('#i-kg', ''); await t.tap('bump:kg:1'); assert.ok((await t.get()).active.cur.kg > 0);
  }, { state: seed() }),
  run('swapping part-way keeps the sets done', async (t) => {
    await t.tap('start:B'); await sets(t, 1); await t.tap('sheet:swap'); await t.shot('20-swap'); await t.tap('swap:hack'); let a = (await t.get()).active; assert.deepEqual(a.items.slice(0, 2).map((i) => [i.ex, i.n, i.sets.length]), [['legpress', 1, 1], ['hack', 2, 0]]); assert.equal(a.i, 1);
    await t.tap('sheet:list'); await t.shot('21-list'); await t.tap('jump:3'); assert.match(await t.text(), /Seated cable row/); await t.tap('sheet:how:row'); await t.shot('22-how'); await t.tap('close'); await t.tap('sheet:swap'); await t.tap('later'); assert.equal((await t.get()).active.items.at(-1).ex, 'row');
  }, { state: seed() }),
  run('something hurts', async (t) => {
    await t.tap('start:B'); await sets(t, 1); await t.tap('sheet:hurt'); await t.shot('23-hurt'); await t.tap('pain:Knees'); let s = await t.get(); assert.deepEqual([s.avoid, s.me.hurt], [['legpress'], ['Knees']]); assert.deepEqual(s.active.items.map((i) => [i.ex, i.n]), [['legpress', 1], ['dbbench', 3], ['row', 3], ['rdl', 3], ['shoulder', 3]]); assert.equal(s.active.i, 1);
    await t.tap('sheet:list'); await t.tap('jump:2'); await t.tap('sheet:hurt'); await t.tap('pain:Lower back'); s = await t.get(); assert.deepEqual(s.active.items.map((i) => i.ex), ['legpress', 'dbbench', 'legcurl', 'shoulder']); assert.equal(s.active.items[s.active.i].ex, 'legcurl');
    await t.tap('sheet:leave'); await t.tap('finish'); assert.match(await t.text(), /under half the session/); await t.tap('tab:today'); await t.tap('tab:train'); assert.doesNotMatch(await t.p.innerText('#main'), /Leg press|[Ss]quat|Romanian|Hip thrust|cable row/); await t.shot('25-train'); await t.tap('tab:today'); await t.tap('sheet:me'); await t.shot('24-you'); await t.tap('back:legpress'); assert.deepEqual((await t.get()).avoid, ['row']);
  }, { state: seed() }),
  run('skipping everything through pain never leaves a broken session', async (t) => { await t.tap('start:B'); for (let i = 0; i < 5; i++) { await t.tap('sheet:hurt'); await t.tap('pain:'); } assert.equal((await t.get()).active, null); assert.match(await t.toast(), /left out/); for (const v of ['train', 'goals', 'prog']) await t.tap('tab:' + v); }, { state: seed() }),
  run('pain part-way through the only work left saves the session', async (t) => { await t.tap('start:B'); for (let i = 0; i < 4; i++) { await sets(t, 3); await t.tap('nextex'); } await sets(t, 1); await t.tap('sheet:hurt'); await t.tap('pain:Shoulders'); const s = await t.get(); assert.equal(s.active, null); assert.equal(s.sessions.at(-1).items.at(-1).sets.length, 1); assert.match(await t.text(), /Session finished/); }, { state: seed() }),
  run('leaving, coming back and deleting', async (t) => {
    await t.tap('start:B'); await sets(t, 2); await t.tap('sheet:leave'); await t.shot('26-leave'); await t.tap('park'); assert.match(await t.text(), /2 sets done/); await t.tap('resume'); await t.tap('sheet:leave'); await t.tap('bin'); assert.ok((await t.get()).active); await t.tap('bin'); assert.equal((await t.get()).active, null); await t.tap('undo'); assert.equal((await t.get()).active.items[0].sets.length, 2);
    await t.tap('tab:prog'); const id = (await t.get()).sessions.at(-1).t; await t.tap('sheet:past:' + id); await t.shot('27-past'); await t.tap('drop:' + id); await t.tap('drop:' + id); assert.equal((await t.get()).sessions.length, 3); await t.tap('undo'); assert.equal((await t.get()).sessions.length, 4);
  }, { state: seed() }),
  run('own milestones are shown as plain text', async (t) => { await t.tap('tab:goals'); await t.tap('sheet:own'); await t.p.fill('#f-own', '<b id="x">Run 5k</b>'); await t.tap('addown'); assert.equal(await t.p.$('#x'), null); assert.match(await t.text(), /<b id="x">Run 5k<\/b>/); await t.tap('owned:0'); assert.ok((await t.get()).own[0].done > 0); await t.tap('undo'); assert.equal((await t.get()).own[0].done, 0); }, { state: seed() }),
  run('changing details and swapping for good', async (t) => { await t.tap('sheet:me'); await t.tap('edit:2'); assert.doesNotMatch(await t.text(), /recent weights/); await t.tap('set:len:45'); await t.tap('set:hurt:Lower back'); await t.tap('nextstep'); await t.shot('28-edit-plan'); await t.tap('nextstep'); const s = await t.get(); assert.equal(s.me.len, 45); assert.equal(s.sessions.length, 4); await t.tap('tab:train'); assert.doesNotMatch(await t.text(), /Romanian/); await t.tap('sheet:how:press:plan'); await t.tap('sub:press:dbbench'); assert.deepEqual((await t.get()).subs, { press: 'dbbench' }); await t.tap('sheet:how:dbbench:plan'); await t.tap('sub:dbbench:press'); assert.deepEqual((await t.get()).subs, {}); }, { state: seed() }),
  run('backup and restore', async (t) => {
    await t.p.evaluate(() => { navigator.canShare = undefined; }); await t.tap('sheet:me'); const [dl] = await Promise.all([t.p.waitForEvent('download'), t.tap('backup')]); const f = await dl.path(); const text = await readFile(f, 'utf8'); assert.equal(JSON.parse(text).state.sessions.length, 4);
    const pick = async (body) => { const [fc] = await Promise.all([t.p.waitForEvent('filechooser'), t.tap('restore')]); await fc.setFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(body) }); await t.p.waitForTimeout(150); };
    await pick('{"hello":1}'); assert.match(await t.toast(), /isn’t a backup/); assert.equal((await t.get()).sessions.length, 4); const one = JSON.parse(text); one.state.sessions.length = 1; await pick(JSON.stringify(one)); assert.match(await t.text(), /4 sessions, and the backup has 1 session/); await t.tap('restoreyes'); assert.equal((await t.get()).sessions.length, 1);
  }, { state: seed() }),
  run('damaged data is kept and explained', async (t) => { assert.equal(await t.p.evaluate(() => localStorage['gym.damaged']), '{"v":1,"sess'); await t.tap('step:1'); }, { state: '{"v":1,"sess' }),
  run('data from a newer version is left alone', async (t) => { assert.match(await t.text(), /out of date/); assert.equal(await t.p.evaluate(() => localStorage.gym), '{"v":9}'); }, { state: '{"v":9}' }),
  run('iPhone Safari asks to install first', async (t) => { assert.match(await t.text(), /Home Screen first/); await t.shot('30-install'); await t.tap('browser'); await t.tap('step:1'); }, { ctx: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' } }),
  run('small phone', async (t) => { await t.shot('40-small-today'); await t.shot('41-small-today', 420); await t.tap('start:B'); await t.shot('42-small-work'); await t.shot('43-small-work', 999); await t.tap('set1'); await t.shot('44-small-rest'); await t.tap('sheet:how:legpress'); await t.shot('45-small-how', 300); await t.tap('close'); await t.tap('sheet:leave'); await t.tap('park'); await t.tap('tab:goals'); await t.shot('46-small-goals'); }, { state: seed(), w: 350, h: 640 }),
]);
await run('works without signal, clips included', async (t) => {
  for (let i = 0, k = 0; k < 52; i++) { assert.ok(i < 100, `only ${k} of 52 clips saved`); await t.p.waitForTimeout(200); k = await t.p.evaluate(async () => (await (await caches.open('media-1')).keys()).length); }
  await t.tap('sheet:me'); assert.match(await t.text(), /work without signal/); await t.tap('close');
  up = false; await t.p.reload(); await t.p.waitForSelector('#main > *'); await t.tap('start:B'); assert.match(await t.text(), /Leg press/);
  const r = await t.p.evaluate(async () => { const a = await fetch('media/legpress.mp4', { headers: { Range: 'bytes=0-1' } }), z = await fetch('media/legpress.mp4', { headers: { Range: 'bytes=5-' } }); return [a.status, (await a.arrayBuffer()).byteLength, a.headers.get('content-range'), z.status]; });
  assert.equal(r[0], 206); assert.equal(r[1], 2); assert.match(r[2], /^bytes 0-1\/\d+$/); assert.equal(r[3], 206); assert.ok(await t.p.evaluate(() => document.fonts.check('700 16px Archivo')));
  await t.p.waitForFunction(() => document.querySelector('video').readyState >= 2);
}, { state: seed(), q: '' });
up = true;
await run('a brand-new user can set up without signal after one visit', async (t) => {
  for (let i = 0, k = 0; k < 52; i++) { assert.ok(i < 100); await t.p.waitForTimeout(200); k = await t.p.evaluate(async () => (await (await caches.open('media-1')).keys()).length); }
  up = false; await t.p.reload(); await t.tap('step:1'); assert.match(await t.text(), /About you/);
}, { q: '' });
await b.close(); srv.close(); console.log(fails.length ? `${fails.length} failed` : 'all passed'); process.exit(fails.length ? 1 : 0);
