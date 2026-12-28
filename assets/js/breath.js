// breath: where the breath box's secret is told (the visitor's own breaths on this site), and a set of dhikr counters:
// one open count in an imperfect turquoise circle, then circles with the Arabic in the middle and a set number for a round.
// counts are kept in this browser only.
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { Header } from './chrome.js';
import { breaths, breatheWith, arc, RISE } from './breathbox.js';

// the big backdrop: the menu box's gold dust, many times larger, drifting across the whole page behind the circles
// in time with it. lighter on phones (fewer specks)
function backdrop(cv) {
  let s = 4049;
  const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const phone = window.innerWidth <= 760;
  const dust = Array.from({ length: phone ? 60 : 150 }, () => ({ lag: r() * 0.42, dy: (r() - 0.5) * (phone ? 70 : 150), sz: (phone ? 1 : 1.4) + r() * (phone ? 2.2 : 3.4), tw: r() * 6.28, c: r() < 0.55 ? '227,196,126' : '214,178,94', streak: r() < 0.22 }));
  let w = 0, h = 0, ctx = null;
  const size = () => { const k = Math.min(window.devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = Math.round(w * k); cv.height = Math.round(h * k); ctx = cv.getContext('2d'); ctx.setTransform(k, 0, 0, k, 0, 0); };
  size();
  const ro = window.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(cv);
  const stop = breatheWith({ draw(p) {
    if (!ctx || !w) return;
    ctx.clearRect(0, 0, w, h);
    const x0 = w * 0.04, x1 = w * 0.96, top = h * 0.12, bot = h * 0.88;
    for (const d of dust) {
      const q = p - d.lag; if (q < 0) continue;
      const x = x0 + (x1 - x0) * q, y = bot - (bot - top) * arc(q) + d.dy * (0.4 + 0.6 * arc(q));
      const a = Math.min(1, q * 8) * Math.min(1, (1 - q) * 6) * (0.28 + 0.27 * Math.sin(d.tw + p * 18));
      ctx.fillStyle = 'rgba(' + d.c + ',' + a.toFixed(3) + ')';
      if (d.streak) { ctx.save(); ctx.translate(x, y); ctx.rotate(q < RISE ? -0.6 : 0.5); ctx.fillRect(-d.sz * 1.6, -d.sz * 0.35, d.sz * 3.2, d.sz * 0.7); ctx.restore(); }
      else { ctx.beginPath(); ctx.arc(x, y, d.sz, 0, 6.283); ctx.fill(); }
    }
  } });
  return () => { stop(); if (ro) ro.disconnect(); };
}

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
    this.bd = backdrop(this.base.querySelector('.br-dust'));
  }
  componentWillUnmount() { window.removeEventListener('breath', this.up); clearTimeout(this.t); if (this.ro) this.ro.disconnect(); if (this.bd) this.bd(); }
  list() {
    // before a dhikr is chosen, the middle circle only says 'select your dhikr'; once one is chosen it goes for good,
    // and a salawat circle takes the place on the edge that the chosen one left
    const first = this.state.started ? { id: 'salawat', salawat: true, target: 300 } : { id: 'select', select: true };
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
        <div class="br-stage">
        <canvas class="br-dust" aria-hidden="true"></canvas>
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
              aria-label=${x.select ? 'remember your creator: choose a dhikr from the circles around this one' : inMid ? (x.salawat ? 'salawat' : (x.words || x.arabic)) + ': ' + c.n + (x.target ? ' of ' + x.target : '') + '. press to count' : 'bring ' + (x.salawat ? 'salawat' : (x.words || x.arabic)) + ' to the centre'}
              onClick=${() => (x.select ? null : inMid ? this.tap(x) : this.centre(x.id, order))}>
              <svg viewBox="0 0 200 200" aria-hidden="true">
                <path class="dk-ring" d=${path} />
                ${x.target ? html`<path class="dk-prog" d=${path} pathLength="1" style=${'stroke-dasharray:' + Math.min(1, frac).toFixed(4) + ' 1'} />` : null}
              </svg>
              <span class="dk-mid">${x.select
                ? html`<span class="dk-sel">remember your<br />creator</span>`
                : x.salawat
                  ? (inMid ? html`<span class="dk-open"><span class="dk-sal">allahumma salli ‘ala Muhammadin wa ‘ala aali Muhammadin wa sallim</span><span class="dk-ct">${c.n} / ${x.target}${c.r ? html`<br />rounds ${c.r}` : null}</span></span>` : html`<span class="dk-ar" lang="ar">صَلَوَات</span>`)
                  : inMid
                    ? html`<span class="dk-open"><span class="dk-ar" lang="ar">${x.arabic || x.words}</span>${x.words && x.arabic ? html`<span class="dk-tr">${x.words}${x.meaning ? ' – ' + x.meaning : ''}</span>` : null}<span class="dk-ct">${x.target ? c.n + ' / ' + x.target : c.n}${c.r ? html`<br />rounds ${c.r}` : null}</span></span>`
                    : html`<span class="dk-ar" lang="ar">${x.arabic || x.words}</span>`}</span>
            </button>`;
          })}
          ${!mid.select && (mc.n || mc.r) && size ? html`<button type="button" class="dk-x" style=${'top:' + (size / 2 + D / 2 + 6).toFixed(0) + 'px'} onClick=${() => this.reset(mid.id)}>reset</button>` : null}
        </div>
        </div>
        <section class="br-top">
          <p class="br-kick">the secret count</p>
          <p class="br-h">you have taken about <b>${b.toLocaleString()}</b> breaths here.</p>
          <span class="br-certw">
            <svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><filter id="brpix" filterUnits="userSpaceOnUse" x="0" y="0" width="70" height="100"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="1" result="n"><animate attributeName="seed" values="1;5;9;3" dur="0.44s" calcMode="discrete" repeatCount="indefinite" /></feTurbulence><feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G" result="b" /><feFlood x="3" y="3" width="1" height="1" flood-color="#000" /><feComposite width="7" height="7" /><feTile result="grid" /><feComposite in="b" in2="grid" operator="in" /><feComponentTransfer><feFuncA type="discrete" tableValues="0 1 1 1" /></feComponentTransfer><feMorphology operator="dilate" radius="3.5" /></filter></defs></svg>
            <svg class="br-rays br-rays-l" viewBox="0 0 70 100" aria-hidden="true"><line class="br-ray" x1="60" y1="28" x2="18" y2="6" /><line class="br-ray" x1="58" y1="50" x2="8" y2="50" /><line class="br-ray" x1="60" y1="72" x2="18" y2="94" /></svg>
            <a class="br-cert" href="certificate.html">certificate</a>
            <svg class="br-rays br-rays-r" viewBox="0 0 70 100" aria-hidden="true"><line class="br-ray" x1="10" y1="28" x2="52" y2="6" /><line class="br-ray" x1="12" y1="50" x2="62" y2="50" /><line class="br-ray" x1="10" y1="72" x2="52" y2="94" /></svg>
          </span>
        </section>
        <figure class="br-q">
          <p>“This entire spiritual path is about breath. If you keep your breath safe, you’d be successful. If you forget your breath, you fail.”</p>
          <footer>— yusuf paraphrasing the maxim of the great sufi saint<br /><span class="br-nm">Shah Naqshband Muhammad al-Uwaisi al-Bukhari</span>, taken from <a href="work.html?w=sufi-meditation-hindu-temple">a talk on sufism</a></footer>
        </figure>
        <figure class="br-q br-q2">
          <p>“Chant in the Names of the Lord and you’ll be Free!”</p>
          <footer>— <span class="br-nm">George Harrison</span>, <i class="br-nm">Awaiting on You All</i></footer>
        </figure>
        <figure class="br-q br-q2">
          <p>“The only fame is the light that comes from God, and the joy you get to say His name.”</p>
          <footer>— <span class="br-nm">Prince</span></footer>
        </figure>
      </main>
    </div>`;
  }
}

export const files = ['settings', 'breath'];
export async function mount(el) {
  await loadContent(files);
  render(html`<${Breath} />`, el);
  if (matchMedia('(max-width: 760px)').matches && !location.hash) setTimeout(() => { const t = el.querySelector('.br-title'); if (t && window.scrollY < 10) window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - 12); }, 60);
  return () => render(null, el);
}
