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
  constructor() { super(); this.state = { b: breaths(), s: load(), done: '' }; }
  componentDidMount() { this.up = (e) => this.setState({ b: e.detail }); window.addEventListener('breath', this.up); }
  componentWillUnmount() { window.removeEventListener('breath', this.up); clearTimeout(this.t); }
  tap(id, target) {
    const s = { ...this.state.s }, c = { n: 0, r: 0, ...(s[id] || {}) };
    c.n += 1;
    let done = '';
    if (target && c.n >= target) { c.n = 0; c.r += 1; done = id; try { navigator.vibrate && navigator.vibrate(12); } catch (e) {} }
    s[id] = c; save(s);
    this.setState({ s, done: done || this.state.done });
    if (done) { clearTimeout(this.t); this.t = setTimeout(() => this.setState({ done: '' }), 1400); }
  }
  reset(id) { const s = { ...this.state.s }; delete s[id]; save(s); this.setState({ s }); }
  render(_, { b, s, done }) {
    const list = [{ id: 'open', open: true }].concat(((window.CONTENT.breath || [])).filter((x) => x && !x.hidden && (x.arabic || x.words)).map((x) => ({ id: (x.arabic || x.words) + '|' + (x.target || 0), ...x })));
    return html`<div class="br-page">
      <${Header} here="breath" />
      <main class="br">
        <section class="br-top">
          <p class="br-kick">the secret count</p>
          <h1 class="br-h">you have taken about <b>${b.toLocaleString()}</b> breaths here.</h1>
          <p class="br-how">counted while this site is open on your screen, at the calm pace of a resting breath: eleven a minute, each out-breath twice as long as the in-breath. the gold dust in the menu box rises for the in-breath and falls for the out-breath. the count lives only in your browser.</p>
          <a class="br-cert" href="certificate.html">certificate</a>
        </section>
        <figure class="br-q">
          <p>“This entire spiritual path is about breath. If you keep your breath safe, you’d be successful. If you forget your breath, you fail.”</p>
          <footer>— a teaching of the naqshbandi sufi order, from <a href="work.html?w=sufi-meditation-hindu-temple">sufism in the temple</a>, 2023</footer>
        </figure>
        <p class="br-dh">dhikr · remembrance</p>
        <div class="dz">
          ${list.map((x, k) => {
            const c = s[x.id] || { n: 0, r: 0 }, frac = x.target ? c.n / x.target : 0, d = ring(1013 + k * 7919);
            return html`<div class=${'dk' + (done === x.id ? ' done' : '')}>
              <button type="button" class="dk-btn" aria-label=${(x.open ? 'open count' : (x.words || x.arabic)) + ': ' + c.n + (x.target ? ' of ' + x.target : '') + '. press to count'} onClick=${() => this.tap(x.id, x.open ? 0 : +x.target || 0)}>
                <svg viewBox="0 0 200 200" aria-hidden="true">
                  <path class="dk-ring" d=${d} />
                  ${x.target ? html`<path class="dk-prog" d=${d} pathLength="1" style=${'stroke-dasharray:' + Math.min(1, frac).toFixed(4) + ' 1'} />` : null}
                </svg>
                <span class="dk-mid">${x.open ? html`<span class="dk-num">${c.n}</span>` : html`<span class="dk-ar" lang="ar">${x.arabic || x.words}</span>`}</span>
              </button>
              ${x.open ? html`<p class="dk-w">open count</p>` : x.words ? html`<p class="dk-w">${x.words}</p>` : null}
              <p class="dk-c">${x.open ? (c.n ? 'tap to count' : 'tap to begin') : c.n + ' / ' + x.target}${c.r ? html` · ${x.open ? '' : 'rounds '}${x.open ? '' : c.r}` : null}</p>
              ${c.n || c.r ? html`<button type="button" class="dk-x" onClick=${() => this.reset(x.id)}>reset</button>` : null}
            </div>`;
          })}
        </div>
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
