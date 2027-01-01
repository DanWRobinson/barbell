// Small pieces every screen is built from.
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const n = (x) => Math.round(x).toLocaleString('en-GB');
export const kg = (x) => String(+(+x).toFixed(2));
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const date = (t, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(t).toLocaleDateString('en-GB', o);
export const low = (s) => s[0].toLowerCase() + s.slice(1);

const P = { today: '<path d="M3 11l9-7 9 7v9H3z"/><path d="M9 20v-6h6v6"/>', train: '<path d="M2 12h20M6 7v10M18 7v10M3.5 9.5v5M20.5 9.5v5"/>', goals: '<path d="M5 21V4h11l-2 4 2 4H5"/>', prog: '<path d="M3 20h18M4 15l5-5 4 3 7-8"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', play: '<path d="M7 4l12 8-12 8z"/>', swap: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>', hurt: '<path d="M12 3l9.500 17h-19z"/><path d="M12 10v4M12 17v.01"/>', me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>', go: '<path d="M9 5l7 7-7 7"/>', prev: '<path d="M15 5l-7 7 7 7"/>', food: '<path d="M7 3v8M4 3v5a3 3 0 006 0V3M7 11v10M17 3c-3 2-3 8 0 10v8"/>', scan: '<path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4M7 8v8M11 8v8M14 8v8M17 8v8"/>', type: '<path d="M4 20h16M5 15l10-10 3 3L8 18H5z"/>', star: '<path d="M12 3l2.700 5.800 6.300.8-4.600 4.300 1.200 6.300L12 17l-5.600 3.200 1.200-6.300L3 9.600l6.300-.8z"/>', cam: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>', plus: '<path d="M12 5v14M5 12h14"/>' };
export const I = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;
export const ring = (f, t = '', c = '#ffce00') => `<svg class="plate" viewBox="0 0 40 40" aria-hidden="true">${f >= 1 ? `<circle cx="20" cy="20" r="19" fill="${c}" stroke="#15140f" stroke-width="2"/><path d="M12 20.500l5.500 5.500L28 15" fill="none" stroke="${c === '#ffce00' ? '#15140f' : '#fff'}" stroke-width="3.500" stroke-linecap="round"/>` : `<circle cx="20" cy="20" r="17" fill="none" stroke="#dcdbd6" stroke-width="5"/><circle cx="20" cy="20" r="17" fill="none" stroke="#15140f" stroke-width="5" stroke-dasharray="${107 * f} 200" transform="rotate(-90 20 20)"/><text x="20" y="25" text-anchor="middle" font-size="13" font-weight="700" fill="#15140f">${t}</text>`}</svg>`;
export const bar = (f) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, 100 * f))}%"></i></div>`;
export const btn = (a, t, c = '') => `<button class="btn ${c}" data-a="${a}">${t}</button>`;
export const dots = (x) => `<ul class="dot">${x.map((y) => `<li>${y}</li>`).join('')}</ul>`;
export const li = (a, b = '', c = '', lead = '') => `<li class="li">${lead}<div class="g"><b>${a}</b>${b ? `<p class="sm mut">${b}</p>` : ''}</div>${c}</li>`;
