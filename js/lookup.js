// Barcodes. Only the number is sent, to Open Food Facts.
const FIELDS = 'code,product_name,brands,quantity,product_quantity,product_quantity_unit,serving_quantity,nutriments';
export function goodCode(c) {
  if (!/^(\d{8}|\d{12,14})$/.test(c)) return false;
  const d = [...c].reverse().map(Number);
  return (10 - (d.slice(1).reduce((a, x, i) => a + x * (i % 2 ? 1 : 3), 0) % 10)) % 10 === d[0];
}
const val = (x) => (x === '' || x === null || typeof x === 'boolean' || !Number.isFinite(+x) ? NaN : +x), between = (x, lo, hi) => x >= lo && x <= hi, tidy = (x) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim() : '');
// What the database says, with no numbers at all if the ones that matter are missing or impossible.
export function product(r) {
  const p = r?.product; if (!p || typeof p !== 'object') return null;
  const m = p.nutriments || {}, name = tidy(p.product_name), brands = tidy(p.brands).split(',').map(tidy).filter(Boolean), has = brands.some((b) => name.toLowerCase().includes(b.toLowerCase()));
  const brand = brands.filter((b) => !/\b(ltd|limited|plc|inc|llc|gmbh|sa|nv|bv|ag)\b/i.test(b))[0];
  const n = (name ? (brand && !has ? `${brand} ${name}` : name) : brand || brands[0] || '').slice(0, 80);
  const kcal = val(m['energy-kcal_100g']), kj = val(m['energy-kj_100g'] ?? m.energy_100g), k = Math.round(Number.isFinite(kcal) ? kcal : kj / 4.184), pr = Math.round(val(m.proteins_100g) * 10) / 10;
  if (!between(k, 0, 900) || !between(pr, 0, 100)) return { n };
  const c = val(m.carbohydrates_100g), f = val(m.fat_100g), sum = 4 * pr + 4 * c + 9 * f, size = (x) => (between(val(x), 1, 5000) ? Math.round(+x) : 0);
  const u = /^(ml|cl|l)$/i.test(tidy(p.product_quantity_unit)) || /\d\s*(ml|cl|l|litres?)\b/i.test(tidy(p.quantity)) ? 'ml' : 'g', pack = size(p.product_quantity), serve = size(p.serving_quantity);
  return { n, k, p: pr, u, g: serve || (pack && pack <= 500 ? pack : 100), pack, serve, odd: Number.isFinite(sum) && Math.abs(sum - k) > Math.max(40, k / 4) };
}
export async function lookup(code, get = fetch) {
  const full = code.length === 12 ? '0' + code : code;
  try {
    const r = await get(`https://world.openfoodfacts.org/api/v2/product/${full}.json?fields=${FIELDS}`, { signal: AbortSignal.timeout(10000), credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (r.status === 404) return { is: 'none' };
    if (!r.ok) return { is: 'failed' };
    const p = product(await r.json());
    return p ? { is: p.k === undefined ? 'part' : 'found', ...p } : { is: 'none' };
  } catch { return { is: 'failed' }; }
}
const num = (v) => { const s = String(v ?? '').trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(s) ? +s : NaN; };
export function readLabel(f) {
  const n = tidy(f.n).slice(0, 80), k = num(f.k), p = num(f.p), g = num(f.g);
  if (!n) return { e: 'Type a name for it.' };
  if (!between(k, 0, 900)) return { e: 'Check the calories. Use the kcal figure per 100 g or 100 ml.' };
  if (!between(p, 0, 100) || p * 4 > k + 15) return { e: 'Check the protein. Use the figure per 100 g or 100 ml.' };
  if (!between(g, 1, 5000)) return { e: 'Type how much you had, such as 50.' };
  return { v: { n, k: Math.round(k), p, u: f.u === 'ml' ? 'ml' : 'g', g } };
}
