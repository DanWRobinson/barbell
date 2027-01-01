// Builds js/foods-data.js. Usage: node tools/build-foods.mjs foods.psv
// foods.psv is "code|name|group|kcal|protein" per line, exported from sheet 1.3 of the UK Composition of Foods Integrated Dataset 2021.
import { readFileSync, writeFileSync } from 'node:fs';
const cofid = new Map(readFileSync(process.argv[2], 'utf8').trim().split('\n').map((l) => { const p = l.replace(/"/g, '').split('|'); return [p[0], [p.at(-2), p.at(-1)].map((x) => x.trim())]; }));
const foods = [], combos = [], bad = [];
for (const line of readFileSync(new URL('./foods.txt', import.meta.url), 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  if (line.includes('=>')) { const [n, x] = line.split('=>').map((s) => s.trim()); combos.push([n, x.split('+').map((s) => { const m = /^(\S+) (.+)$/.exec(s.trim()); return [+m[1], m[2]]; })]); continue; }
  const [n, also, src, size, word] = line.split('|').map((s) => s.trim()), own = src.startsWith('='), v = own ? src.slice(1).split(',') : cofid.get(src);
  if (!v || v.some((x) => x === '' || !Number.isFinite(+x)) || !(parseFloat(size) > 0)) { bad.push(line); continue; }
  foods.push([n, also ? also.split(',') : [], Math.round(+v[0]), +(+v[1]).toFixed(1), parseFloat(size), word, /ml$/.test(size) ? 1 : 0, own ? 1 : 0]);
}
for (const [n, x] of combos) for (const [, f] of x) if (!foods.some((y) => y[0] === f)) bad.push(n + ': ' + f);
if (bad.length) { console.error('Fix these:\n' + bad.join('\n')); process.exit(1); }
writeFileSync(new URL('../js/foods-data.js', import.meta.url), `// Made by tools/build-foods.mjs from tools/foods.txt. Contains public sector information licensed under the Open Government Licence v3.0.\n// name, other names, kcal per 100, protein per 100, usual portion, word for one portion, 1 if millilitres, 1 if a typical label value\nexport const FOODS = [\n${foods.map((f) => JSON.stringify(f)).join(',\n')},\n];\nexport const MEALS = ${JSON.stringify(combos)};\n`);
console.log(foods.length, 'foods,', foods.filter((f) => f[7]).length, 'from typical labels,', combos.length, 'meals');
