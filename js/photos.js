// Progress photos, kept in the phone's own database and never sent anywhere.
const db = () => new Promise((ok, no) => { const r = indexedDB.open('gym-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('pics'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function use(mode, fn) {
  const d = await db();
  try { return await new Promise((ok, no) => { const t = d.transaction('pics', mode), q = fn(t.objectStore('pics')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); }
}
const blob = (buf) => new Blob([buf], { type: 'image/jpeg' });
export async function put(id, b) { const buf = await b.arrayBuffer(); await use('readwrite', (s) => s.put(buf, id)); }
export async function get(id) { const buf = await use('readonly', (s) => s.get(id)); return buf ? blob(buf) : null; }
export const remove = (id) => use('readwrite', (s) => s.delete(id));

const toText = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });
export async function pack(ids) { const out = {}; for (const id of ids) { const b = await get(id); if (b) out[id] = await toText(b); } return out; }
// Swaps every photo for the ones given, all or nothing.
export async function replace(all) {
  const list = Object.entries(all).map(([id, x]) => [id, Uint8Array.from(atob(x.slice(x.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer]);
  await use('readwrite', (s) => { s.clear(); for (const [id, buf] of list) s.put(buf, id); });
}

// Redrawing also strips anything hidden in the file, such as where it was taken.
export function shrink(source, w, h) {
  const f = Math.min(1, 1280 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * f); c.height = Math.round(h * f);
  c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('empty'))), 'image/jpeg', 0.85));
}
export async function fromFile(file) {
  const url = URL.createObjectURL(file), im = new Image();
  try { im.src = url; await im.decode(); return await shrink(im, im.naturalWidth, im.naturalHeight); } finally { URL.revokeObjectURL(url); }
}
