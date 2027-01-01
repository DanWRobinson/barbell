// Keeps the app and demo clips on the phone so it works without signal.
const VERSION = 'dev'; // replaced with the commit when published
const SHELL = 'app-' + VERSION, MEDIA = 'media-1'; // raise the media number if a clip changes
const FILES = ['./', 'index.html', 'app.webmanifest', 'css/app.css', 'fonts/archivo.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/main.js', 'js/views.js', 'js/store.js', 'js/game.js', 'js/progress.js', 'js/plan.js', 'js/exercises.js',
  'js/html.js', 'js/time.js', 'js/body.js', 'js/foods.js', 'js/foods-data.js', 'js/lookup.js', 'js/photos.js', 'js/camera.js', 'js/views-log.js', 'js/logging.js'];
const CLIPS = ['cablecurl', 'cablelat', 'calf', 'dbbench', 'dbcurl', 'dblat', 'dbpress', 'dbrow', 'facepull', 'hack', 'hipthrust', 'incline', 'inclinemach', 'legcurl', 'legpress', 'lyingcurl', 'machrow', 'overtri', 'press', 'pulldown', 'pushdown', 'rdl', 'row', 'shoulder', 'smith', 'squat'].flatMap((n) => [`media/${n}.jpg`, `media/${n}.mp4`])
  .concat(['share.js', 'reader/index.js', 'zxing_reader.wasm'].map((f) => 'vendor/zxing-3.1.9/' + f)); // the barcode reader, big enough to fetch separately

self.addEventListener('install', (e) => e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== SHELL && x !== MEDIA).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => {
  if (e.data === 'use') self.skipWaiting();
  if (e.data === 'media') e.waitUntil(fill(e.source));
});
async function fill(to) {
  const c = await caches.open(MEDIA); let have = 0;
  for (const f of CLIPS) { try { if (!(await c.match(f))) await c.add(new Request(f, { cache: 'no-cache' })); have++; } catch { /* tried again next time */ } }
  to?.postMessage({ have, all: CLIPS.length });
}
// iPhones only play video from servers that answer requests for part of a file.
async function part(res, range) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(range || ''), body = await res.arrayBuffer(), size = body.byteLength;
  if (!m || (!m[1] && !m[2])) return new Response(body, { status: 200, headers: res.headers });
  const from = m[1] ? +m[1] : Math.max(0, size - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(body.slice(from, to + 1), { status: 206, headers: { 'Content-Type': res.headers.get('Content-Type') || 'video/mp4', 'Content-Range': `bytes ${from}-${to}/${size}`, 'Content-Length': String(to - from + 1), 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const hit = await caches.match(e.request.mode === 'navigate' ? 'index.html' : u.origin + u.pathname);
    if (!hit) return fetch(e.request);
    const range = e.request.headers.get('range');
    return range ? part(hit, range) : hit;
  })());
});
