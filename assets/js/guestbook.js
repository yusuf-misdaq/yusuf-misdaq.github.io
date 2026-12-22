// the guestbook: an open illuminated book, after an Afghan Qur'an in the British Library (folios of coloured cartouches
// in a lapis-and-gold border of lobed medallions, with little blue finials running off towards the edge of the page).
// the cartouches hold the names of everyone who has signed, in gold; click a name to read their page.
// laptops see two facing pages; phones see one. a page appears for everyone the moment it is written, and the first copy
// goes to yusuf's inbox. while the ink is wet (five minutes) the writer can change their words; pages can't be deleted.
// all the ornament is drawn here in SVG from a seeded random number, so each page is the same every visit.
// the pages live in a small Cloudflare database (guestbook-worker/); content/guestbook.json says where it is.
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { Header } from './chrome.js';

const ACCESS_KEY = '091553a2-411b-4819-a5e1-5942a18e98d9'; // web3forms public key (safe to be in the page)
const WET = 5 * 60 * 1000;
const PER_PAGE = 6; // name cartouches on one page
const when = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).toLowerCase();
const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const FA = '۰۱۲۳۴۵۶۷۸۹';
const fa = (n) => String(n).replace(/\d/g, (d) => FA[d]);

// the writer's private keys, kept in this browser only
const KEYS = 'gb-keys';
const keys = () => { try { return JSON.parse(localStorage.getItem(KEYS) || '{}'); } catch { return {}; } };
const keep = (id, token) => { try { const k = keys(); k[id] = token; localStorage.setItem(KEYS, JSON.stringify(k)); } catch {} };

// ---- drawing ----
const rng = (seed) => { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const LAPIS = '#1C347F', LAPIS2 = '#233F94';
const CART = { pink: ['#DDA8C4', '#B66F95'], yellow: ['#EED35A', '#B89421'], blue: ['#A9C9EA', '#5F8CC2'] };
const ORDER = ['pink', 'yellow', 'blue'];
// page shapes: W×H drawing units; B = border width; x0..x1, y0..y1 = the central block
const IDX = { W: 600, H: 860, B: 60, x0: 172, x1: 428, y0: 214, y1: 646 };
const RD = { W: 600, H: 900, B: 34, x0: 82, x1: 518, y0: 112, y1: 800, head: 78 };
const RDP = { W: 600, H: 1180, B: 30, x0: 62, x1: 538, y0: 100, y1: 1086, head: 92 }; // phones: taller, narrower border

// shared gradients, filters and motifs, drawn once
const Defs = () => html`<svg class="gb-defs" width="0" height="0" aria-hidden="true"><defs>
  <linearGradient id="gbGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF7CC" /><stop offset=".34" stop-color="#EBC65E" /><stop offset=".52" stop-color="#9F7224" /><stop offset=".7" stop-color="#E2B84F" /><stop offset="1" stop-color="#FFEFA6" /></linearGradient>
  <linearGradient id="gbGoldB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6DC8A" /><stop offset=".5" stop-color="#C99A3A" /><stop offset="1" stop-color="#F0D27A" /></linearGradient>
  <radialGradient id="gbVig" cx=".5" cy=".48" r=".72"><stop offset=".55" stop-color="#8A5A24" stop-opacity="0" /><stop offset="1" stop-color="#7A4A1C" stop-opacity=".32" /></radialGradient>
  <linearGradient id="gbGutR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#5A3A14" stop-opacity=".42" /><stop offset=".07" stop-color="#5A3A14" stop-opacity=".12" /><stop offset=".16" stop-color="#5A3A14" stop-opacity="0" /></linearGradient>
  <linearGradient id="gbGutL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5A3A14" stop-opacity=".42" /><stop offset=".07" stop-color="#5A3A14" stop-opacity=".12" /><stop offset=".16" stop-color="#5A3A14" stop-opacity="0" /></linearGradient>
  <filter id="gbGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="7" /><feColorMatrix values="0 0 0 0 .42  0 0 0 0 .3  0 0 0 0 .16  0 0 0 .2 0" /></filter>
  <filter id="gbMottle" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".011 .016" numOctaves="3" seed="11" /><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .36  0 0 0 0 .18  0 0 0 .5 -.12" /></filter>
  <symbol id="gbQuat" viewBox="-34 -34 68 68" overflow="visible">
    <g fill="#4A300A"><circle cx="0" cy="-14" r="14.6" /><circle cx="14" cy="0" r="14.6" /><circle cx="0" cy="14" r="14.6" /><circle cx="-14" cy="0" r="14.6" /><path d="M0-33 4-26-4-26ZM33 0 26 4 26-4ZM0 33-4 26 4 26ZM-33 0-26-4-26 4Z" /></g>
    <g fill="url(#gbGoldB)"><circle cx="0" cy="-14" r="13.2" /><circle cx="14" cy="0" r="13.2" /><circle cx="0" cy="14" r="13.2" /><circle cx="-14" cy="0" r="13.2" /><circle r="12" /><path d="M0-31 3-25-3-25ZM31 0 25 3 25-3ZM0 31-3 25 3 25ZM-31 0-25-3-25 3Z" /></g>
    <g fill=${LAPIS}><circle cx="0" cy="-7" r="6.2" /><circle cx="7" cy="0" r="6.2" /><circle cx="0" cy="7" r="6.2" /><circle cx="-7" cy="0" r="6.2" /><circle r="6" /></g>
    <circle r="3.6" fill="#C8452F" /><g fill="#F7EFDC"><circle cx="0" cy="-5.3" r="1.1" /><circle cx="5.3" cy="0" r="1.1" /><circle cx="0" cy="5.3" r="1.1" /><circle cx="-5.3" cy="0" r="1.1" /></g>
    <g fill="#5B8A4C"><circle cx="-12" cy="-12" r="2.4" /><circle cx="12" cy="-12" r="2.4" /><circle cx="12" cy="12" r="2.4" /><circle cx="-12" cy="12" r="2.4" /></g>
    <g fill="#C8452F"><circle cx="0" cy="-20" r="1.6" /><circle cx="20" cy="0" r="1.6" /><circle cx="0" cy="20" r="1.6" /><circle cx="-20" cy="0" r="1.6" /></g>
  </symbol>
  <symbol id="gbDia" viewBox="-12 -12 24 24" overflow="visible"><path d="M0-11 8 0 0 11-8 0Z" fill="#4A300A" /><path d="M0-9.6 6.8 0 0 9.6-6.8 0Z" fill="#5C8E4E" /><path d="M0-5 3.4 0 0 5-3.4 0Z" fill="url(#gbGoldB)" /></symbol>
  <symbol id="gbRun" viewBox="-8 -13 16 26" overflow="visible"><g fill="#2D4C9C"><circle cx="0" cy="-10" r="1.7" /><circle cx="-2.4" cy="-7.6" r="1.5" /><circle cx="2.4" cy="-7.6" r="1.5" /><path d="M0-5.6 3.4-1.2 0 3-3.4-1.2Z" /><rect x="-.55" y="3" width="1.1" height="5.4" /><circle cx="-2.6" cy="9.6" r="1.2" /><circle cx="2.6" cy="9.6" r="1.2" /><circle cx="-5.4" cy="-1.2" r=".95" /><circle cx="5.4" cy="-1.2" r=".95" /></g><circle cx="0" cy="-1.2" r=".9" fill="#E9DDBD" /></symbol>
  <symbol id="gbFlor" viewBox="-5 -5 10 10" overflow="visible"><circle cx="0" cy="-2.3" r="1.5" /><circle cx="2.2" cy="-.7" r="1.5" /><circle cx="1.4" cy="1.9" r="1.5" /><circle cx="-1.4" cy="1.9" r="1.5" /><circle cx="-2.2" cy="-.7" r="1.5" /><circle r="1" fill="#F7EFDC" /></symbol>
</defs></svg>`;

// a cartouche: a long panel with pointed ends
function cartPath(x0, y0, x1, y1) {
  const m = (y0 + y1) / 2, t = (y1 - y0) * 0.62;
  return `M${x0} ${m}Q${x0 + t * 0.22} ${y0} ${x0 + t} ${y0}L${x1 - t} ${y0}Q${x1 - t * 0.22} ${y0} ${x1} ${m}Q${x1 - t * 0.22} ${y1} ${x1 - t} ${y1}L${x0 + t} ${y1}Q${x0 + t * 0.22} ${y1} ${x0} ${m}Z`;
}

// the ground, the runners, the lobed border and its medallions: everything but the central block
function frame(g, side, seed) {
  const r = rng(seed), out = [];
  const { W, H, B } = g, bx0 = g.x0 - B, bx1 = g.x1 + B, by0 = g.y0 - B, by1 = g.y1 + B;
  const gutL = side === 'right', gutR = side === 'left';
  // old paper
  out.push(html`<rect width=${W} height=${H} fill="#E9D8B1" />`, html`<rect width=${W} height=${H} filter="url(#gbMottle)" />`, html`<rect width=${W} height=${H} filter="url(#gbGrain)" />`);
  for (let i = 0; i < 7; i++) out.push(html`<ellipse cx=${r() * W} cy=${r() * H} rx=${6 + r() * 26} ry=${5 + r() * 18} fill="#8A5A22" opacity=${0.03 + r() * 0.05} />`);
  out.push(html`<rect width=${W} height=${H} fill="url(#gbVig)" />`);
  if (gutR) out.push(html`<rect width=${W} height=${H} fill="url(#gbGutR)" />`);
  if (gutL) out.push(html`<rect width=${W} height=${H} fill="url(#gbGutL)" />`);
  // the little blue runners trailing off towards the edge, fading in places
  const lobeR = B * 0.2, ph1 = r() * 6, ph2 = r() * 6, ph3 = r() * 6;
  for (let y = 22; y < H - 12; y += 34) {
    for (let x = 20; x < W - 10; x += 30) {
      if (gutR && x > bx1 - 10) continue;
      if (gutL && x < bx0 + 10) continue;
      const dx = Math.max(bx0 - x, 0, x - bx1), dy = Math.max(by0 - y, 0, y - by1), d = Math.hypot(dx, dy);
      if (d < lobeR + 16) continue;
      if (r() < 0.07) continue;
      const patch = 0.55 + 0.45 * Math.sin(x * 0.019 + ph1) * Math.sin(y * 0.015 + ph2) + 0.2 * Math.sin((x + y) * 0.03 + ph3);
      const op = Math.max(0, Math.min(0.9, (1 - d / 260) * patch));
      if (op < 0.06) continue;
      out.push(html`<use href="#gbRun" x=${x - 7} y=${y - 11} width="14" height="22" opacity=${op.toFixed(2)} />`);
    }
  }
  // flourishes off the outer corners
  const corners = [];
  if (!gutL) corners.push([bx0, by0, -1, -1], [bx0, by1, -1, 1]);
  if (!gutR) corners.push([bx1, by0, 1, -1], [bx1, by1, 1, 1]);
  for (const [cx, cy, sx, sy] of corners) {
    const L = B * 1.25;
    const tip = `M${cx} ${cy + sy * B * 0.2}Q${cx + sx * L * 0.15} ${cy + sy * L * 0.9} ${cx + sx * L} ${cy + sy * L}Q${cx + sx * L * 0.9} ${cy + sy * L * 0.15} ${cx + sx * B * 0.2} ${cy}Z`;
    const q = (t0, ax, ay, bx, by, ex, ey) => [(1 - t0) ** 2 * ax + 2 * (1 - t0) * t0 * bx + t0 * t0 * ex, (1 - t0) ** 2 * ay + 2 * (1 - t0) * t0 * by + t0 * t0 * ey];
    for (let k = 1; k < 9; k++) {
      const s = k / 9;
      for (const [px, py] of [q(s, cx, cy + sy * B * 0.2, cx + sx * L * 0.15, cy + sy * L * 0.9, cx + sx * L, cy + sy * L), q(s, cx + sx * L, cy + sy * L, cx + sx * L * 0.9, cy + sy * L * 0.15, cx + sx * B * 0.2, cy)])
        out.push(html`<circle cx=${px} cy=${py} r=${lobeR * 0.62} fill=${LAPIS} stroke="#C99A3A" stroke-width="1.1" />`);
    }
    out.push(html`<path d=${tip} fill=${LAPIS} stroke="#C99A3A" stroke-width="1.6" />`);
    out.push(html`<use href="#gbQuat" x=${cx + sx * L * 0.52 - B * 0.3} y=${cy + sy * L * 0.52 - B * 0.3} width=${B * 0.6} height=${B * 0.6} />`);
    out.push(html`<circle cx=${cx + sx * L} cy=${cy + sy * L} r="3" fill="#C99A3A" />`);
  }
  // scalloped lobes along the outer edges
  const lobes = (x0, y0, x1, y1) => {
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / (B * 0.5)));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
      out.push(html`<circle cx=${x} cy=${y} r=${lobeR} fill=${LAPIS} stroke="#C99A3A" stroke-width="1.4" />`);
    }
  };
  lobes(bx0 + (gutL ? B : 0), by0, bx1 - (gutR ? B : 0), by0);
  lobes(bx0 + (gutL ? B : 0), by1, bx1 - (gutR ? B : 0), by1);
  if (!gutL) lobes(bx0, by0, bx0, by1);
  if (!gutR) lobes(bx1, by0, bx1, by1);
  // the border itself, speckled
  out.push(html`<rect x=${bx0} y=${by0} width=${bx1 - bx0} height=${by1 - by0} fill=${LAPIS} />`);
  for (let i = 0; i < 320; i++) {
    const x = bx0 + r() * (bx1 - bx0), y = by0 + r() * (by1 - by0);
    if (x > g.x0 - 2 && x < g.x1 + 2 && y > g.y0 - 2 && y < g.y1 + 2) continue;
    out.push(html`<circle cx=${x} cy=${y} r=${0.5 + r() * 0.9} fill=${r() < 0.6 ? '#C9D6F2' : '#E8C766'} opacity=${0.35 + r() * 0.4} />`);
  }
  // a gold vine running round the border
  const mid = B / 2;
  const vine = (x0, y0, x1, y1) => {
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.round(len / 6), ux = (x1 - x0) / len, uy = (y1 - y0) / len;
    let d = '';
    for (let i = 0; i <= n; i++) { const t = (len * i) / n, w = Math.sin(t / (B * 0.16)) * B * 0.22; d += (i ? 'L' : 'M') + (x0 + ux * t - uy * w).toFixed(1) + ' ' + (y0 + uy * t + ux * w).toFixed(1); }
    out.push(html`<path d=${d} fill="none" stroke="#D8B256" stroke-width="1" opacity=".75" />`);
  };
  vine(bx0 + mid, by0 + mid, bx1 - mid, by0 + mid); vine(bx0 + mid, by1 - mid, bx1 - mid, by1 - mid); vine(bx0 + mid, by0 + mid, bx0 + mid, by1 - mid); vine(bx1 - mid, by0 + mid, bx1 - mid, by1 - mid);
  // medallions and green diamonds along the border
  const place = (x0, y0, x1, y1) => {
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(len / (B * 1.05)));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n, s = B * 0.86;
      out.push(html`<use href="#gbQuat" x=${x - s / 2} y=${y - s / 2} width=${s} height=${s} />`);
      if (i < n) { const hx = x + (x1 - x0) / n / 2, hy = y + (y1 - y0) / n / 2, ds = B * 0.36; out.push(html`<use href="#gbDia" x=${hx - ds / 2} y=${hy - ds / 2} width=${ds} height=${ds} />`); }
    }
  };
  place(bx0 + mid, by0 + mid, bx1 - mid, by0 + mid); place(bx0 + mid, by1 - mid, bx1 - mid, by1 - mid);
  place(bx0 + mid, by0 + mid * 3, bx0 + mid, by1 - mid * 3); place(bx1 - mid, by0 + mid * 3, bx1 - mid, by1 - mid * 3);
  // gold rules: round the border, and a double frame round the block
  out.push(html`<rect x=${bx0} y=${by0} width=${bx1 - bx0} height=${by1 - by0} fill="none" stroke="#C99A3A" stroke-width="1.8" />`);
  out.push(html`<rect x=${g.x0 - 6} y=${g.y0 - 6} width=${g.x1 - g.x0 + 12} height=${g.y1 - g.y0 + 12} fill=${LAPIS2} stroke="#C99A3A" stroke-width="1.4" />`);
  out.push(html`<rect x=${g.x0 - 2.5} y=${g.y0 - 2.5} width=${g.x1 - g.x0 + 5} height=${g.y1 - g.y0 + 5} fill="none" stroke="#E7C873" stroke-width=".8" />`);
  // blue rules by the fold
  if (gutR) out.push(html`<path d=${`M${bx1 + 14} ${by0 - 20}V${by1 + 20}M${bx1 + 19} ${by0 - 20}V${by1 + 20}`} stroke="#3B5BA8" stroke-width=".9" opacity=".6" />`);
  if (gutL) out.push(html`<path d=${`M${bx0 - 14} ${by0 - 20}V${by1 + 20}M${bx0 - 19} ${by0 - 20}V${by1 + 20}`} stroke="#3B5BA8" stroke-width=".9" opacity=".6" />`);
  return out;
}

// one band of the block: lapis ground with gold spandrels, and a coloured cartouche in the middle
function band(x0, y0, x1, y1, colour, r) {
  const out = [], h = y1 - y0, [fill, dark] = CART[colour];
  out.push(html`<rect x=${x0} y=${y0} width=${x1 - x0} height=${h} fill=${LAPIS} />`);
  const sw = (x1 - x0) * 0.065 + (h * 0.7) * 0.62 + 6, sh = h * 0.5;
  for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]]) {
    const tr = `translate(${cx} ${cy}) scale(${sx} ${sy})`;
    out.push(html`<path d=${`M0 0H${sw}Q${sw * 0.3} ${sh * 0.3} 0 ${sh}Z`} transform=${tr} fill="url(#gbGoldB)" stroke="#4A300A" stroke-width=".7" />`);
    out.push(html`<path d=${`M${sw * 0.18} ${sh * 0.16}Q${sw * 0.42} ${sh * 0.1} ${sw * 0.58} ${sh * 0.08}M${sw * 0.12} ${sh * 0.2}Q${sw * 0.12} ${sh * 0.42} ${sw * 0.06} ${sh * 0.62}`} transform=${tr} fill="none" stroke="#8A5E1A" stroke-width=".8" />`);
    out.push(html`<use href="#gbFlor" x="-3.5" y="-3.5" width="7" height="7" fill="#C8452F" transform=${`${tr} translate(${sw * 0.2} ${sh * 0.22})`} />`);
    out.push(html`<circle r="1.3" fill="#1C347F" transform=${`${tr} translate(${sw * 0.44} ${sh * 0.13})`} />`);
  }
  const cx0 = x0 + (x1 - x0) * 0.065, cx1 = x1 - (x1 - x0) * 0.065, cy0 = y0 + h * 0.15, cy1 = y1 - h * 0.15;
  const d = cartPath(cx0, cy0, cx1, cy1);
  out.push(html`<path d=${d} fill="#4A300A" transform="translate(0 .8)" opacity=".5" />`);
  out.push(html`<path d=${d} fill=${fill} stroke="#C99A3A" stroke-width="2.2" />`);
  out.push(html`<path d=${d} fill="none" stroke="#3A260C" stroke-width=".6" />`);
  const t = (cy1 - cy0) * 0.62;
  for (let i = 0; i < 16; i++) {
    const x = cx0 + t * 0.8 + r() * (cx1 - cx0 - t * 1.6), y = cy0 + 5 + r() * (cy1 - cy0 - 10), s = 5 + r() * 3;
    out.push(html`<use href="#gbFlor" x=${x - s / 2} y=${y - s / 2} width=${s} height=${s} fill=${dark} opacity=".55" />`);
  }
  for (const x of [cx0, cx1]) out.push(html`<circle cx=${x} cy=${(cy0 + cy1) / 2} r="2.6" fill="#C99A3A" />`);
  return out;
}

// the band of a written page: a cartouche heading, then a pale leaf for the words
function leaf(g, colour) {
  return (r) => [
    ...band(g.x0, g.y0, g.x1, g.y0 + g.head, colour, r),
    html`<rect x=${g.x0} y=${g.y0 + g.head} width=${g.x1 - g.x0} height=${g.y1 - g.y0 - g.head} fill="#F1E5C6" />`,
    html`<rect x=${g.x0} y=${g.y0 + g.head} width=${g.x1 - g.x0} height=${g.y1 - g.y0 - g.head} filter="url(#gbGrain)" />`,
    html`<path d=${`M${g.x0} ${g.y0 + g.head}H${g.x1}`} stroke="#C99A3A" stroke-width="2" />`,
    html`<rect x=${g.x0 + 10} y=${g.y0 + g.head + 10} width=${g.x1 - g.x0 - 20} height=${g.y1 - g.y0 - g.head - 20} fill="none" stroke="#C99A3A" stroke-width=".9" />`,
  ];
}

// the shamsa: a gold-and-lapis sunburst, for the page facing the one being written
function shamsa(g) {
  const out = [], cx = (g.x0 + g.x1) / 2, cy = (g.y0 + g.y1) / 2, R = (g.x1 - g.x0) * 0.4;
  out.push(html`<rect x=${g.x0} y=${g.y0} width=${g.x1 - g.x0} height=${g.y1 - g.y0} fill="#EFE2C2" />`);
  out.push(html`<rect x=${g.x0} y=${g.y0} width=${g.x1 - g.x0} height=${g.y1 - g.y0} filter="url(#gbGrain)" />`);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2, a1 = a - 0.06, a2 = a + 0.06, rr = R * (i % 2 ? 1.12 : 1.34);
    out.push(html`<path d=${`M${cx + Math.cos(a1) * R * 0.8} ${cy + Math.sin(a1) * R * 0.8}L${cx + Math.cos(a) * rr} ${cy + Math.sin(a) * rr}L${cx + Math.cos(a2) * R * 0.8} ${cy + Math.sin(a2) * R * 0.8}Z`} fill=${i % 2 ? '#2D4C9C' : 'url(#gbGoldB)'} />`);
  }
  out.push(html`<circle cx=${cx} cy=${cy} r=${R * 0.86} fill="url(#gbGoldB)" stroke="#4A300A" stroke-width=".8" />`);
  out.push(html`<circle cx=${cx} cy=${cy} r=${R * 0.78} fill=${LAPIS} />`);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; out.push(html`<circle cx=${cx + Math.cos(a) * R * 0.82} cy=${cy + Math.sin(a) * R * 0.82} r="1.8" fill="#F7EFDC" />`); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, s = R * 0.42; out.push(html`<use href="#gbQuat" x=${cx + Math.cos(a) * R * 0.5 - s / 2} y=${cy + Math.sin(a) * R * 0.5 - s / 2} width=${s} height=${s} />`); }
  out.push(html`<circle cx=${cx} cy=${cy} r=${R * 0.3} fill="#DDA8C4" stroke="#C99A3A" stroke-width="2.4" />`);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, s = 9; out.push(html`<use href="#gbFlor" x=${cx + Math.cos(a) * R * 0.17 - s / 2} y=${cy + Math.sin(a) * R * 0.17 - s / 2} width=${s} height=${s} fill="#B66F95" />`); }
  out.push(html`<circle cx=${cx} cy=${cy} r="5" fill="url(#gbGoldB)" />`);
  return out;
}

// a name in gold, sized to fit its cartouche
function GoldName({ x, y, w, text, max = 30 }) {
  const fs = Math.min(max, (w / Math.max(4, [...text].length)) * 1.85);
  return html`<g class="gb-gold">
    <text x=${x + 0.9} y=${y + 1.2} text-anchor="middle" font-size=${fs} fill="#3A2208" opacity=".45">${text}</text>
    <text x=${x} y=${y} text-anchor="middle" font-size=${fs} fill="url(#gbGold)" stroke="#5A3A0C" stroke-width=".7" paint-order="stroke">${text}</text>
  </g>`;
}

// the decoration of one page, drawn once and kept (the page re-renders every second while the ink is wet)
class Deco extends Component {
  shouldComponentUpdate(n) { return n.k !== this.props.k; }
  render({ g, side, seed, rows }) {
    const r = rng(seed * 7 + 3);
    return html`<svg class="gb-svg" viewBox=${`0 0 ${g.W} ${g.H}`} preserveAspectRatio="none" aria-hidden="true">${frame(g, side, seed)}${rows ? rows(r) : null}</svg>`;
  }
}

const pct = (v, of) => (v / of) * 100 + '%';
const textBox = (g) => ({ left: pct(g.x0 + 24, g.W), right: pct(g.W - g.x1 + 24, g.W), top: pct(g.y0 + g.head + 22, g.H), bottom: pct(g.H - g.y1 + 20, g.H) });
const Heading = ({ g, text }) => {
  const cx0 = g.x0 + (g.x1 - g.x0) * 0.065, cx1 = g.x1 - (g.x1 - g.x0) * 0.065, t = g.head * 0.7 * 0.62;
  return html`<svg class="gb-svg" viewBox=${`0 0 ${g.W} ${g.H}`} preserveAspectRatio="none" aria-hidden="true"><${GoldName} x=${(cx0 + cx1) / 2} y=${g.y0 + g.head / 2 + g.head * 0.14} w=${cx1 - cx0 - t * 1.3} text=${text} max=${32} /></svg>`;
};

class Guestbook extends Component {
  constructor() {
    super();
    this.state = { api: null, entries: null, failed: false, view: 'index', at: 0, wide: matchMedia('(min-width: 900px)').matches, now: Date.now(), name: '', place: '', message: '', website: '', sending: false, err: '', edit: null };
  }

  async componentDidMount() {
    this.mq = matchMedia('(min-width: 900px)');
    this.onMq = () => this.setState({ wide: this.mq.matches, at: 0 });
    this.mq.addEventListener('change', this.onMq);
    this.onKey = (e) => { if (e.target.closest && e.target.closest('input,textarea')) return; if (e.key === 'ArrowRight') this.turn(1); if (e.key === 'ArrowLeft') this.turn(-1); };
    addEventListener('keydown', this.onKey);
    this.tick = setInterval(() => { if (this.anyWet()) this.setState({ now: Date.now() }); }, 1000);
    try {
      const g = await fetch('content/guestbook.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null));
      if (!g || !g.api) throw new Error('no server yet');
      const api = g.api.replace(/\/$/, '');
      this.setState({ api });
      const r = await fetch(api + '/entries', { cache: 'no-store' });
      if (!r.ok) throw new Error('server');
      const d = await r.json();
      this.setState({ entries: d.entries || [] });
    } catch {
      this.setState({ failed: true, entries: [] });
    }
  }
  componentWillUnmount() { this.mq.removeEventListener('change', this.onMq); removeEventListener('keydown', this.onKey); clearInterval(this.tick); }

  anyWet() { const k = keys(); return (this.state.entries || []).some((e) => k[e.id] && Date.now() - e.created < WET + 1500); }
  step() { return this.state.wide ? 2 : 1; }
  // index: "at" is the first page of names shown; read: "at" is the first entry shown
  count() { const n = (this.state.entries || []).length; return this.state.view === 'index' ? Math.max(1, Math.ceil(n / PER_PAGE)) : n; }
  turn(d) {
    const { view, at } = this.state;
    if (view === 'write') return;
    const i = at + d * this.step();
    if (i < 0 || i >= this.count()) return;
    this.setState({ at: i, edit: null });
    this.top();
  }
  top() { const b = this.base && this.base.querySelector('.gb-book'); if (b && b.getBoundingClientRect().top < 0) b.scrollIntoView({ block: 'start' }); }
  read(i) { this.setState({ view: 'read', at: this.state.wide ? i - (i % 2) : i, edit: null }); this.top(); }
  write() { this.setState({ view: 'write', err: '' }); this.top(); }
  names() { const { wide, at, view } = this.state; const p = view === 'read' ? Math.floor(at / PER_PAGE) : 0; this.setState({ view: 'index', at: wide ? p - (p % 2) : p, edit: null }); this.top(); }

  async send(e) {
    e.preventDefault();
    const { api, name, place, message, website } = this.state;
    if (!name.trim() || !message.trim()) return this.setState({ err: 'a name and a few words, please' });
    this.setState({ sending: true, err: '' });
    try {
      const r = await fetch(api + '/entries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, place, message, website }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'the page would not take the ink; try again');
      if (d.token) keep(d.entry.id, d.token);
      // the first copy goes to yusuf's inbox
      fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: ACCESS_KEY, subject: 'a new page in the guestbook', from_name: name, name, place, message, page: location.origin + '/guestbook.html' }) }).catch(() => {});
      this.setState({ entries: [d.entry, ...this.state.entries], name: '', place: '', message: '', sending: false, view: 'read', at: 0, now: Date.now() });
      this.top();
    } catch (x) {
      this.setState({ sending: false, err: x.message });
    }
  }

  async change(entry) {
    const { api, edit } = this.state;
    try {
      const r = await fetch(api + '/entries/' + entry.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: keys()[entry.id], name: edit.name, place: edit.place, message: edit.message }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'could not change it');
      this.setState({ entries: this.state.entries.map((e) => (e.id === entry.id ? d.entry : e)), edit: null });
    } catch (x) { this.setState({ edit: { ...edit, err: x.message } }); }
  }

  // a page of names
  namesPage(p, side) {
    const entries = this.state.entries || [], g = IDX, list = entries.slice(p * PER_PAGE, p * PER_PAGE + PER_PAGE);
    const h = (g.y1 - g.y0) / PER_PAGE;
    const rows = (r) => {
      const out = [];
      for (let i = 0; i < PER_PAGE; i++) {
        const y0 = g.y0 + i * h;
        out.push(...band(g.x0, y0, g.x1, y0 + h, ORDER[(i + p * 2) % 3], r));
        if (i) out.push(html`<path d=${`M${g.x0} ${y0}H${g.x1}`} stroke="#E7C873" stroke-width="1.4" />`);
      }
      return out;
    };
    return html`<section class=${'gb-page ' + side}>
      <${Deco} k=${'idx' + p + side} g=${g} side=${side} seed=${p + 1} rows=${rows} />
      <svg class="gb-svg gb-names" viewBox=${`0 0 ${g.W} ${g.H}`} preserveAspectRatio="none">
        ${list.map((e, i) => {
          const y0 = g.y0 + i * h, cx0 = g.x0 + (g.x1 - g.x0) * 0.065, cx1 = g.x1 - (g.x1 - g.x0) * 0.065, cy0 = y0 + h * 0.15, cy1 = y0 + h * 0.85, t = (cy1 - cy0) * 0.62;
          const go = () => this.read(p * PER_PAGE + i);
          return html`<g class="gb-cart" role="link" tabindex="0" aria-label=${'read the page by ' + e.name} onClick=${go} onKeyDown=${(k) => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); go(); } }}>
            <path d=${cartPath(cx0, cy0, cx1, cy1)} fill="#fff" fill-opacity="0" />
            <${GoldName} x=${(cx0 + cx1) / 2} y=${(cy0 + cy1) / 2 + h * 0.13} w=${cx1 - cx0 - t * 1.3} text=${e.name} />
          </g>`;
        })}
      </svg>
      <span class="gb-folio">${fa(p + 1)}</span>
    </section>`;
  }

  // a written page
  entryPage(e, idx, side) {
    if (!e) return this.ornamentPage(side);
    const g = side === 'single' ? RDP : RD, { now, edit } = this.state;
    const token = keys()[e.id], left = e.created + WET - now, wet = token && left > 0, editing = wet && edit && edit.id === e.id;
    return html`<section class=${'gb-page ' + (side === 'single' ? 'taller ' : 'tall ') + side}>
      <${Deco} k=${'rd' + e.id + side} g=${g} side=${side} seed=${e.id + 50} rows=${leaf(g, ORDER[idx % 3])} />
      <${Heading} g=${g} text=${e.name} />
      <div class="gb-text" style=${textBox(g)}>
        ${editing
          ? html`<div class="gb-editing">
              <textarea dir="auto" maxlength="1500" rows="8" value=${edit.message} onInput=${(x) => this.setState({ edit: { ...edit, message: x.target.value } })}></textarea>
              <input value=${edit.name} maxlength="60" aria-label="your name" onInput=${(x) => this.setState({ edit: { ...edit, name: x.target.value } })} />
              <input value=${edit.place} maxlength="60" aria-label="where you’re writing from" placeholder="where you’re writing from" onInput=${(x) => this.setState({ edit: { ...edit, place: x.target.value } })} />
              ${edit.err ? html`<p class="gb-err">${edit.err}</p>` : null}
            </div>`
          : html`<p class=${'gb-words' + (e.message.length < 140 ? ' big' : e.message.length > 700 ? ' small' : '')} dir="auto">${e.message}</p>
            <p class="gb-sig" dir="auto">— ${e.name}${e.place ? html`<span>, ${e.place}</span>` : null}</p>
            <p class="gb-date">${when(e.created)}</p>`}
        ${wet
          ? html`<div class="gb-wet">
              <span class="gb-wet-l">the ink is still wet · ${clock(left)}</span>
              ${editing
                ? html`<button type="button" onClick=${() => this.change(e)}>keep</button><button type="button" onClick=${() => this.setState({ edit: null })}>never mind</button>`
                : html`<button type="button" onClick=${() => this.setState({ edit: { id: e.id, name: e.name, place: e.place, message: e.message } })}>change your words</button>`}
            </div>`
          : html`<p class="gb-remind">have you signed the guestbook? <button type="button" onClick=${() => this.write()}>sign it here</button></p>`}
      </div>
      <span class="gb-folio">${fa(idx + 1)}</span>
    </section>`;
  }

  // a page with only the sunburst, facing the page being written (or the last page)
  ornamentPage(side) {
    return html`<section class=${'gb-page tall ' + side}><${Deco} k=${'orn' + side} g=${RD} side=${side} seed=${901} rows=${() => shamsa(RD)} /></section>`;
  }

  // the page for writing
  writePage(side) {
    const g = side === 'single' ? RDP : RD, { name, place, message, website, sending, err, failed, api } = this.state, off = failed || !api;
    return html`<section class=${'gb-page ' + (side === 'single' ? 'taller ' : 'tall ') + side}>
      <${Deco} k=${'write' + side} g=${g} side=${side} seed=${777} rows=${leaf(g, 'yellow')} />
      <${Heading} g=${g} text="sign the guestbook" />
      <form class="gb-text gb-form" style=${textBox(g)} onSubmit=${(e) => this.send(e)}>
        <label><span>your name</span><input value=${name} maxlength="60" required disabled=${off} onInput=${(e) => this.setState({ name: e.target.value })} /></label>
        <label><span>where you’re writing from <i>(if you like)</i></span><input value=${place} maxlength="60" disabled=${off} onInput=${(e) => this.setState({ place: e.target.value })} /></label>
        <label class="gb-grow"><span>your words</span><textarea dir="auto" value=${message} maxlength="1500" required disabled=${off} onInput=${(e) => this.setState({ message: e.target.value })}></textarea></label>
        <label class="gb-hp" aria-hidden="true">leave this empty<input tabindex="-1" autocomplete="off" value=${website} onInput=${(e) => this.setState({ website: e.target.value })} /></label>
        <button type="submit" class="gb-btn" disabled=${sending || off}>${sending ? 'writing…' : 'write in the book'}</button>
        ${err ? html`<p class="gb-err">${err}</p>` : null}
        ${off ? html`<p class="gb-err">the book is being bound; back very soon.</p>` : html`<p class="gb-fine">your page appears for everyone straight away. the ink stays wet for five minutes, so you can change your words until it dries.</p>`}
      </form>
    </section>`;
  }

  render() {
    const { wide, view, at, entries, failed } = this.state;
    const n = (entries || []).length, total = this.count();
    let pages, label = '';
    if (view === 'write') {
      pages = wide ? [this.writePage('left'), this.ornamentPage('right')] : [this.writePage('single')];
    } else if (view === 'read') {
      pages = wide ? [this.entryPage(entries[at], at, 'left'), this.entryPage(entries[at + 1], at + 1, 'right')] : [this.entryPage(entries[at], at, 'single')];
      label = wide ? `pages ${at + 1}${at + 1 < n ? '–' + (at + 2) : ''} of ${n}` : `page ${at + 1} of ${n}`;
    } else {
      pages = wide ? [this.namesPage(at, 'left'), this.namesPage(at + 1, 'right')] : [this.namesPage(at, 'single')];
      label = entries == null ? 'opening the book…' : failed ? 'the book is being bound; back very soon.' : n === 0 ? 'no names yet. yours could be the first.' : n === 1 ? 'one name so far' : n + ' names so far';
    }
    const canBack = view !== 'write' && at > 0, canFwd = view !== 'write' && at + this.step() < total;
    return html`<div class="gb-pagewrap">
      <${Header} current="guestbook.html" />
      <${Defs} />
      <main class="gb-wrap">
        <div class=${'gb-book' + (wide ? ' spread' : ' single')}>${pages}</div>
        <nav class="gb-nav" aria-label="turn the pages">
          ${view === 'index' ? html`<button type="button" class="gb-turn" disabled=${!canBack} onClick=${() => this.turn(-1)}>‹ back</button>` : html`<button type="button" class="gb-turn" onClick=${() => this.names()}>‹ all the names</button>`}
          <span class="gb-mid">${label}</span>
          ${view === 'write' ? html`<span></span>` : html`<button type="button" class="gb-turn" disabled=${!canFwd} onClick=${() => this.turn(1)}>next ›</button>`}
        </nav>
        ${view !== 'write' ? html`<p class="gb-sign"><button type="button" class="gb-btn" onClick=${() => this.write()}>sign the guestbook</button></p>` : null}
      </main>
    </div>`;
  }
}

export const files = ['settings'];
export async function mount(el) {
  await loadContent(files);
  render(html`<${Guestbook} />`, el);
  return () => render(null, el);
}
