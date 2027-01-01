// Days and weeks in the phone's own time zone, safe across clock changes.
const midnight = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };
export const day = (t) => +midnight(t);
export const monday = (t) => { const d = midnight(t); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return +d; };
export const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return +d; };
const two = (n) => String(n).padStart(2, '0');
export const month = (t) => { const d = new Date(t); return d.getFullYear() + '-' + two(d.getMonth() + 1); };
export const keyOf = (t) => month(t) + '-' + two(new Date(t).getDate());
export const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return +new Date(y, m - 1, d); };
