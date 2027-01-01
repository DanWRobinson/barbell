// Turns "2 eggs on toast and a flat white" into foods with portions.
import { FOODS, MEALS } from './foods-data.js';
export { FOODS };

const NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, dozen: 12, couple: 2, half: 0.5, quarter: 0.25 };
const EXACT = { g: 1, gram: 1, gm: 1, ml: 1, kg: 1000, kilo: 1000, l: 1000, litre: 1000, liter: 1000, oz: 28.35, ounce: 28.35, tbsp: 15, tablespoon: 15, tsp: 5, teaspoon: 5, square: 5, pint: 568 };
const SIZE = { large: 1.4, big: 1.4, small: 0.7, little: 0.7, medium: 1, regular: 1, double: 2, single: 1 };
const HOLDER = new Set('bowl plate portion serving handful glass mug cup bag packet pack bar pot tin can bottle piece scoop slice rasher fillet stick'.split(' '));
const SKIP = new Set('of on with and some the my had have ate drank whole for in i then plus also bit breakfast lunch dinner tea snack today this that morning fresh homemade plain cooked roasted hot cold iced organic tesco sainsbury asda aldi lidl morrison waitrose about roughly approx extra just was it side'.split(' '));
const words = (t) => String(t).slice(0, 600).toLowerCase().normalize('NFKC').replace(/(\d)\u2044(\d)/g, '$1/$2').replace(/['’`]/g, '').replace(/([a-z])-(?=[a-z])/g, '$1 ').replace(/(\d)\/(\d)/g, (m, a, b) => (+b ? String(+a / +b) : ' ')).replace(/&/g, ' and ').replace(/(\d),(\d)/g, '$1.$2')
  .replace(/(\d)([a-z%])/g, '$1 $2').replace(/\bx ?(\d)/g, ' x $1').replace(/[^a-z0-9.%\u00e0-\u00ff\s]+|\.(?!\d)/g, ' | ').split(/\s+/).filter(Boolean).map(one);
function one(w) {
  if (w.length > 3 && /ies?$/.test(w)) return w.replace(/ies?$/, 'y');
  if (w.length > 4 && /(oes|ches|shes|xes|sses)$/.test(w)) return w.slice(0, -2);
  return w.length > 3 && /[^sui]s$/.test(w) ? w.slice(0, -1) : w;
}

const phrases = new Map(); let longest = 1;
const put = (text, what) => { const k = words(text).filter((w) => w !== '|'); if (k.length && !phrases.has(k.join(' '))) { phrases.set(k.join(' '), what); longest = Math.max(longest, k.length); } };
FOODS.forEach((f, i) => put(f[0], [[1, i]]));
FOODS.forEach((f, i) => f[1].forEach((a) => put(a, [[1, i]])));
for (const [n, parts] of MEALS) put(n, parts.map(([q, x]) => [q, FOODS.findIndex((f) => f[0] === x)]));
const singles = [...phrases.keys()].filter((k) => !k.includes(' ') && k.length > 4);

function slip(a, b, max) { // letters added, missed or changed, up to max
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length];
}
const near = (w) => { if (w.length < 5) return null; const max = w.length > 6 ? 2 : 1; let best = null, d = max + 1; for (const s of singles) { const x = slip(w, s, max); if (x < d) { d = x; best = s; } } return best; };
const cap = (g) => Math.max(1, Math.min(5000, g));

export function read(text) {
  const w = words(text), items = [], miss = [], open = !/[\s,.]$/.test(String(text)), hints = [];
  let q = null, exact = null, size = 1, holder = '', gap = false, last = 0;
  const settle = () => { if (q !== null && holder && last && !last.fixed) { last.g = cap(q * FOODS[last.f][4]); last.fixed = true; } clear(); }; // "kfc 3 pieces"
  const clear = () => { q = null; exact = null; size = 1; holder = ''; };
  const lost = (x) => { if (gap) miss[miss.length - 1] += ' ' + x; else miss.push(x); gap = true; };
  for (let i = 0; i < w.length;) {
    let hit = null, len = 0;
    for (let k = Math.min(longest + 2, w.length - i); k > 0 && !hit; k--) { const s = w.slice(i, i + k), x = s.filter((y) => y !== '|'); if (x.length < k && (x.length < 4 || s[0] === '|' || s.at(-1) === '|')) continue; hit = phrases.get(x.join(' ')) || null; len = k; }
    const t = w[i], isNum = /^\d+(\.\d+)?$/.test(t) ? +t : Object.hasOwn(NUM, t) ? NUM[t] : null;
    if (!hit && t === '|') { settle(); gap = false; i++; continue; }
    if (!hit && isNum !== null) {
      const unit = Object.hasOwn(EXACT, w[i + 1] || '') ? w[i + 1] : null, end = i + (unit ? 2 : 1), after = w[end];
      // "chicken 200g" puts the amount after the food
      if (unit && /^\d/.test(t) && last && q === null && (after === undefined || after === '|' || after === 'and' || after === 'with') && !last.fixed) { last.g = cap(isNum * EXACT[unit]); last.fixed = true; i = end; continue; }
      if (q !== null && !unit && !/^\d/.test(t)) { if (isNum !== 1) q *= isNum; } else q = isNum;
      if (unit) { exact = q * EXACT[unit]; } i = end; gap = false; continue;
    }
    if (!hit && t === 'x') { if (last && /^\d/.test(w[i + 1] || '')) { last.g = cap(last.g * +w[i + 1]); i += 2; } else i++; continue; }
    if (!hit && Object.hasOwn(SIZE, t)) { size = SIZE[t]; i++; continue; }
    if (!hit && Object.hasOwn(EXACT, t) && (q !== null || t === 'pint')) { exact = (q ?? 1) * EXACT[t]; i++; continue; }
    if (!hit && HOLDER.has(t)) { holder = t; i++; continue; }
    if (!hit && SKIP.has(t)) { if (t !== 'of' && t !== 'some' && t !== 'the') settle(); gap = false; i++; continue; }
    if (!hit) {
      const typing = open && i === w.length - 1 && t.length > 1;
      if (typing) for (const [k, v] of phrases) { if (hints.length > 4) break; if (v.length === 1 && k.split(' ').some((x) => x.startsWith(t)) && !hints.includes(FOODS[v[0][1]][0])) hints.push(FOODS[v[0][1]][0]); }
      const fix = hints.length ? null : near(t);
      if (fix) { hit = phrases.get(fix); len = 1; } else { if (!hints.length) lost(t); i++; if (!hints.length) clear(); continue; }
    }
    for (const [count, f] of hit) {
      const word = FOODS[f][5]; let n = (q ?? 1) * count * size;
      if (/^half/.test(word)) { if (q === 0.5) n = count; else if (holder && word.endsWith(holder)) n *= 2; }
      last = { f, g: cap(exact !== null && hit.length === 1 ? exact * size : n * FOODS[f][4]), fixed: exact !== null };
      items.push(last);
    }
    i += len; clear(); gap = false;
  }
  settle();
  return { items, miss, hints };
}

export const food = ({ f, g }) => ({ k: (FOODS[f][2] * g) / 100, p: (FOODS[f][3] * g) / 100 });
export const sum = (items) => { const t = items.map(food); return { k: Math.round(t.reduce((a, x) => a + x.k, 0)), p: Math.round(t.reduce((a, x) => a + x.p, 0)) }; };
export function amount({ f, g }) {
  const [, , , , size, word, ml] = FOODS[f], plain = `${Math.round(g)} ${ml ? 'ml' : 'g'}`, q = Math.round((g / size) * 4) / 4;
  if (!word || Math.abs(q * size - g) > 0.6 || !q) return plain;
  if (/^half/.test(word)) return q === 1 ? `Half ${word.slice(5) || FOODS[f][0].toLowerCase()} (${plain})` : plain;
  const part = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[q % 1] || '';
  return `${Math.floor(q) || ''}${part} ${word}${q > 1 && !/s$/.test(word) ? (/(ch|sh|x)$/.test(word) ? 'es' : 's') : ''} (${plain})`;
}
export function stepOf(f) { const [, , , , size, word] = FOODS[f]; if (word && !/^(half|breast|fillet|steak|chop|bowl|plate|burrito|kebab)/.test(word)) return size <= 65 ? size : size / 2; return size >= 100 ? 25 : size >= 30 ? 10 : 5; }

const heads = FOODS.map((f) => new Set([f[0], ...f[1]].flatMap(words).filter((x) => x.length > 2 && !SKIP.has(x) && !HOLDER.has(x) && !Object.hasOwn(SIZE, x) && x !== 'half' && x !== 'free' && x !== 'fat')));
export function alike(f) {
  const own = new Set(words(FOODS[f][0])), score = (i) => [...heads[i]].filter((x) => heads[f].has(x)).length + [...own].filter((x) => words(FOODS[i][0]).includes(x)).length;
  return [f, ...FOODS.map((_, i) => i).filter((i) => i !== f && score(i) > 0).sort((a, b) => score(b) - score(a) || a - b).slice(0, 15)];
}
