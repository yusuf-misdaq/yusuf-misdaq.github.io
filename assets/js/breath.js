// breath: where the breath box's secret is told (the visitor's own breaths on this site), and a set of dhikr counters:
// one open count in an imperfect turquoise circle, then circles with the Arabic in the middle and a set number for a round.
// counts are kept in this browser only.
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { Header } from './chrome.js';
import { breaths } from './breathbox.js';

const KEY = 'ym-dhikr';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };

// a hand-drawn circle: the radius wanders a little, and the stroke overshoots where it began
function ring(seed) {
  let s = seed;
  const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const N = 40, a0 = r() * 6.283, over = 0.06 + r() * 0.08, k1 = r() * 6.283, k2 = r() * 6.283;
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const t = a0 + (i / N) * (6.283 * (1 + over));
    const rad = 86 * (1 + 0.035 * Math.sin(t * 2 + k1) + 0.02 * Math.sin(t * 3 + k2) + (i / N) * 0.025);
    pts.push([100 + rad * Math.cos(t), 100 + rad * Math.sin(t)]);
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${((pts[i][0] + pts[i + 1][0]) / 2).toFixed(1)} ${((pts[i][1] + pts[i + 1][1]) / 2).toFixed(1)}`;
  return d;
}

class Breath extends Component {
  constructor() { super(); this.state = { b: breaths(), s: load(), done: '', order: null, size: 0, started: false }; }
  componentDidMount() {
    this.up = (e) => this.setState({ b: e.detail }); window.addEventListener('breath', this.up);
    const box = this.base.querySelector('.ring');
    const fit = () => { const w = box.clientWidth; if (w !== this.state.size) this.setState({ size: w }); };
    fit(); this.ro = window.ResizeObserver ? new ResizeObserver(fit) : null; if (this.ro) this.ro.observe(box); else window.addEventListener('resize', fit);
  }
  componentWillUnmount() { window.removeEventListener('breath', this.up); clearTimeout(this.t); if (this.ro) this.ro.disconnect(); }
  list() {
    // before a dhikr is chosen, the middle circle only says 'select your dhikr'; once one is chosen it goes for good,
    // and a salawat circle takes the place on the edge that the chosen one left
    const first = this.state.started ? { id: 'salawat', open: true, salawat: true } : { id: 'select', select: true };
    return [first].concat(((window.CONTENT.breath || [])).filter((x) => x && !x.hidden && (x.arabic || x.words)).map((x) => ({ id: (x.arabic || x.words) + '|' + (x.target || 0), ...x })));
  }
  tap(x) {
    const target = x.open ? 0 : +x.target || 0;
    const s = { ...this.state.s }, c = { n: 0, r: 0, ...(s[x.id] || {}) };
    c.n += 1;
    let done = '';
    if (target && c.n >= target) { c.n = 0; c.r += 1; done = x.id; try { navigator.vibrate && navigator.vibrate(12); } catch (e) {} }
    s[x.id] = c; save(s);
    this.setState({ s, done: done || this.state.done });
    if (done) { clearTimeout(this.t); this.t = setTimeout(() => this.setState({ done: '' }), 1400); }
  }
  // an outer circle glides into the middle, and the one in the middle glides out to take its place
  centre(id, order) {
    const o = order.slice(), a = o.indexOf(id);
    if (o[0] === 'select') { o[0] = id; o[a] = 'salawat'; this.setState({ order: o, started: true }); return; }
    [o[0], o[a]] = [o[a], o[0]]; this.setState({ order: o });
  }
  reset(id) { const s = { ...this.state.s }; delete s[id]; save(s); this.setState({ s }); }
  render(_, { b, s, done, order, size }) {
    const list = this.list(), ids = list.map((x) => x.id);
    order = order && order.length === ids.length && order.every((id) => ids.includes(id)) ? order : ids;
    const D = size * 0.38, d = size * 0.2, R = size * 0.38, n = order.length - 1;
    const mid = list.find((x) => x.id === order[0]) || list[0], mc = s[mid.id] || { n: 0, r: 0 };
    return html`<div class="br-page">
      <${Header} here="breath" />
      <main class="br">
        <h1 class="br-title">breaths</h1>
        <div class="ring" style=${'--D:' + D.toFixed(1) + 'px'}>
          ${list.map((x, k) => {
            const slot = order.indexOf(x.id), inMid = slot === 0;
            const a = -Math.PI / 2 + ((slot - 1) / Math.max(1, n)) * Math.PI * 2;
            const cx = inMid ? size / 2 : size / 2 + R * Math.cos(a), cy = inMid ? size / 2 : size / 2 + R * Math.sin(a);
            const sc = inMid ? 1 : d / D;
            const c = s[x.id] || { n: 0, r: 0 }, frac = x.target ? c.n / x.target : 0, path = ring(1013 + [...x.id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 99991, 7)); // each circle keeps its own shape
            return html`<button type="button" key=${x.id} class=${'dk-btn' + (inMid ? ' mid' : '') + (done === x.id ? ' done' : '') + (x.salawat ? ' dk-new' : '')}
              style=${size ? 'transform:translate(' + (cx - D / 2).toFixed(1) + 'px,' + (cy - D / 2).toFixed(1) + 'px) scale(' + sc.toFixed(4) + ')' : 'visibility:hidden'}
              aria-label=${x.select ? 'select your dhikr from the circles around this one' : inMid ? (x.salawat ? 'salawat' : (x.words || x.arabic)) + ': ' + c.n + (x.target ? ' of ' + x.target : '') + '. press to count' : 'bring ' + (x.salawat ? 'salawat' : (x.words || x.arabic)) + ' to the centre'}
              onClick=${() => (x.select ? null : inMid ? this.tap(x) : this.centre(x.id, order))}>
              <svg viewBox="0 0 200 200" aria-hidden="true">
                <path class="dk-ring" d=${path} />
                ${x.target ? html`<path class="dk-prog" d=${path} pathLength="1" style=${'stroke-dasharray:' + Math.min(1, frac).toFixed(4) + ' 1'} />` : null}
              </svg>
              <span class="dk-mid">${x.select
                ? html`<span class="dk-sel">select your dhikr</span>`
                : x.salawat
                  ? (inMid ? html`<span class="dk-open"><span class="dk-sal">allahumma salli ‘ala Muhammadin wa ‘ala aali Muhammadin wa sallim</span><span class="dk-snum">${c.n}</span></span>` : html`<span class="dk-sel">salawat</span>`)
                  : html`<span class="dk-ar" lang="ar">${x.arabic || x.words}</span>`}</span>
            </button>`;
          })}
        </div>
        <div class="dk-cap">
          ${mid.select ? null : mid.salawat ? html`<p class="dk-w">salawat</p>` : mid.words ? html`<p class="dk-w">${mid.words}</p>` : null}
          ${mid.select ? null : html`<p class="dk-c">${mid.open ? (mc.n ? 'tap the centre to count' : 'tap the centre to begin') : mc.n + ' / ' + mid.target + (mc.r ? ' · rounds ' + mc.r : '')}</p>`}
          ${!mid.select && (mc.n || mc.r) ? html`<button type="button" class="dk-x" onClick=${() => this.reset(mid.id)}>reset</button>` : null}
          <p class="dk-hint">${mid.select ? 'tap a circle around the edge to begin' : 'tap a circle around the edge to bring it to the centre'}</p>
        </div>
        <section class="br-top">
          <p class="br-kick">the secret count</p>
          <p class="br-h">you have taken about <b>${b.toLocaleString()}</b> breaths here.</p>
          <p class="br-how">counted while this site is open on your screen, at the calm pace of a resting breath: ten a minute, each out-breath twice as long as the in-breath. the gold dust in the menu box rises for the in-breath and falls for the out-breath. the count lives only in your browser.</p>
          <a class="br-cert" href="certificate.html">certificate</a>
        </section>
        <figure class="br-q">
          <p>“This entire spiritual path is about breath. If you keep your breath safe, you’d be successful. If you forget your breath, you fail.”</p>
          <footer>— a teaching of the naqshbandi sufi order, from <a href="work.html?w=sufi-meditation-hindu-temple">sufism in the temple</a>, 2023</footer>
        </figure>
      </main>
    </div>`;
  }
}

export const files = ['settings', 'breath'];
export async function mount(el) {
  await loadContent(files);
  render(html`<${Breath} />`, el);
  return () => render(null, el);
}
