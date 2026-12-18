// the breath box: a small lapis menu box with no words. a drift of gold dust crosses it left to right, rising for
// two seconds (the in-breath) and falling for three (the out-breath), and a number on its right goes up by one each
// time: the visitor's own breaths on this site, counted at a calm resting pace of 11 a minute (about 5.5 s each,
// in-breath to out-breath 1:2),
// only while the site is open on screen. clicking it opens breath.html, where the secret is told.
// light by design: one tiny canvas, one shared animation loop that sleeps whenever the page is hidden,
// and the count kept in this browser only.
import { html, Component } from './vendor/preact-htm.js';

const KEY = 'ym-breaths', CYCLE = 60000 / 11, RISE = 1 / 3; // 11 breaths a minute; in-breath to out-breath 1:2
let count = 0;
try { count = Math.max(0, parseInt(localStorage.getItem(KEY) || '0', 10) || 0); } catch (e) {}
const boxes = new Set();
let last = 0, carry = 0, raf = 0, still = false;
try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

export const breaths = () => count;
function add() {
  count += 1;
  try { localStorage.setItem(KEY, String(count)); } catch (e) {}
  boxes.forEach((b) => b.tick());
  try { window.dispatchEvent(new CustomEvent('breath', { detail: count })); } catch (e) {}
}
// time only counts while the page is visible; a breath is added each time one breath's length has been spent here
function step(now) {
  raf = 0;
  if (document.hidden) { last = 0; return; }
  if (last) { carry += Math.min(1000, now - last); while (carry >= CYCLE) { carry -= CYCLE; add(); } }
  last = now;
  if (!still) boxes.forEach((b) => b.draw(carry / CYCLE));
  raf = requestAnimationFrame(step);
}
function wake() { if (!raf && boxes.size && !document.hidden) { last = 0; raf = requestAnimationFrame(step); } }
document.addEventListener('visibilitychange', wake);

// the dust: each speck trails a little behind the one before, with its own height, size and shimmer
const rnd = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const R = rnd(7919);
const DUST = Array.from({ length: 26 }, () => ({ lag: R() * 0.32, dy: (R() - 0.5) * 9, sz: 0.6 + R() * 1.6, tw: R() * 6.28, c: R() < 0.55 ? '227,196,126' : '214,178,94', streak: R() < 0.2 }));
const arc = (p) => (p < RISE ? Math.sin((p / RISE) * Math.PI / 2) : Math.cos(((p - RISE) / (1 - RISE)) * Math.PI / 2));

export class BreathBox extends Component {
  // the number is written straight into the page (not by the menu's own redraws, which would leave a second copy behind)
  shouldComponentUpdate(next) { return next.here !== this.props.here; }
  componentDidUpdate() { this.tick(); }
  componentDidMount() {
    this.cv = this.base.querySelector('canvas');
    this.tick();
    boxes.add(this);
    this.size();
    this.ro = window.ResizeObserver ? new ResizeObserver(() => this.size()) : null;
    if (this.ro) this.ro.observe(this.cv);
    if (still) this.draw(RISE); // reduced motion: the dust rests at the top of its arc
    if (still && !this.iv) this.iv = setInterval(() => { if (!document.hidden) add(); }, CYCLE);
    wake();
  }
  componentWillUnmount() { boxes.delete(this); if (this.ro) this.ro.disconnect(); clearInterval(this.iv); }
  tick() { const n = this.base && this.base.querySelector('.bb-n'); if (n) { n.textContent = count; this.nw = n.offsetWidth; } }
  size() {
    const c = this.cv, r = Math.min(window.devicePixelRatio || 1, 2);
    this.w = c.clientWidth; this.h = c.clientHeight;
    c.width = Math.round(this.w * r); c.height = Math.round(this.h * r);
    this.ctx = c.getContext('2d'); this.ctx.setTransform(r, 0, 0, r, 0, 0);
    const n = this.base.querySelector('.bb-n'); this.nw = n ? n.offsetWidth : 22;
    if (still) this.draw(RISE); // resizing wipes a canvas: put the resting dust back (the moving dust redraws itself)
  }
  draw(p) {
    const ctx = this.ctx, w = this.w, h = this.h;
    if (!ctx || !w) return;
    ctx.clearRect(0, 0, w, h);
    const x0 = 6, x1 = w - (this.nw || 22) - 14, top = 10, bot = h - 10; // the dust stays clear of the number
    for (const d of DUST) {
      let q = p - d.lag;
      if (q < 0) continue;
      const x = x0 + (x1 - x0) * q, y = bot - (bot - top) * arc(q) + d.dy * (0.4 + 0.6 * arc(q));
      const fade = Math.min(1, q * 8) * Math.min(1, (1 - q) * 6);
      const a = fade * (0.55 + 0.45 * Math.sin(d.tw + p * 18));
      ctx.fillStyle = 'rgba(' + d.c + ',' + a.toFixed(3) + ')';
      if (d.streak) { ctx.save(); ctx.translate(x, y); ctx.rotate(q < RISE ? -0.6 : 0.5); ctx.fillRect(-d.sz * 1.6, -d.sz * 0.35, d.sz * 3.2, d.sz * 0.7); ctx.restore(); }
      else { ctx.beginPath(); ctx.arc(x, y, d.sz, 0, 6.283); ctx.fill(); }
    }
  }
  render({ here }) {
    return html`<a href="breath.html" class="mi breathbox" aria-current=${here ? 'page' : 'false'} aria-label="a secret count">
      <span class="mbox"><canvas class="bb-dust" aria-hidden="true"></canvas><span class="bb-n" aria-hidden="true"></span></span>
    </a>`;
  }
}
