// the b-side player: b-sides, demos, sketches and unreleased tracks.
// a small pink disc pinned to the top-right corner; click it to open the bigger player.
// it lives in the shell, so the music keeps playing while visitors move between pages.
// kept light for phones: nothing moves unless music is playing, and only the current track's picture is loaded.
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';

const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const fine = () => { try { return matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) { return false; } };

// a few fixed lapis splashes on the pink disc
const SPLASH = [[22, 30, 2.2, 1.2, 20], [78, 26, 1.6, 0.9, -30], [84, 64, 2.4, 1, 50], [18, 70, 1.4, 0.8, 10], [66, 86, 1.8, 0.9, -15], [34, 14, 1, 0.6, 0], [90, 44, 0.9, 0.6, 0], [10, 50, 1.1, 0.6, 0]];

class BSide extends Component {
  constructor() {
    super();
    this.state = { open: false, playing: false, t: 0, d: 0, vol: 70 };
    this.fine = fine();
  }
  list() {
    return (window.CONTENT.songs || []).filter((x) => x.file).map((x) => ({ title: x.title || '', src: x.file, image: x.image || '' }));
  }
  idx() {
    const n = this.list().length;
    if (this._i === undefined || this._i >= n) this._i = Math.floor(Math.random() * Math.max(1, n)); // a random first track each visit
    return this._i;
  }
  audio() {
    if (!this._a) {
      const a = (this._a = new Audio());
      a.preload = 'none';
      a.volume = this.state.vol / 100;
      a.addEventListener('ended', () => this.next());
      a.addEventListener('loadedmetadata', () => this.setState({ d: a.duration || 0 }));
      a.addEventListener('timeupdate', () => { const t = Math.floor(a.currentTime); if (t !== this.state.t) this.setState({ t }); });
      a.addEventListener('pause', () => this.setState({ playing: false }));
      a.addEventListener('play', () => this.setState({ playing: true }));
    }
    return this._a;
  }
  play() {
    const a = this.audio(), s = this.list()[this.idx()];
    if (!s) return;
    if (!a.src) a.src = s.src;
    a.play().catch(() => {});
  }
  toggle() { const a = this.audio(); a.paused ? this.play() : a.pause(); }
  next() {
    const n = this.list().length;
    if (n > 1) { let k; do { k = Math.floor(Math.random() * n); } while (k === this._i); this._i = k; } // shuffle, never the same twice in a row
    const a = this.audio(), s = this.list()[this.idx()];
    this.setState({ t: 0, d: 0 });
    a.src = s.src;
    a.play().catch(() => {});
  }
  componentDidUpdate() { this.scroll(); }
  componentDidMount() { this.scroll(); }
  // the title runs along the top of the small disc: always on laptops, only while playing on phones
  scroll() {
    const tp = this.base && this.base.querySelector('.bs-title'), an = tp && tp.querySelector('animate');
    if (!tp || !an || !tp.getComputedTextLength) return;
    const run = this.state.playing || this.fine;
    const key = (this.list()[this.idx()] || {}).title + '|' + run;
    if (this._sk === key) return;
    this._sk = key;
    const L = tp.getComputedTextLength(), P = 113; // P: length of the top arc
    if (!run) { an.endElement && an.endElement(); tp.setAttribute('startOffset', '2'); return; }
    an.setAttribute('from', String(P));
    an.setAttribute('to', String(-L));
    an.setAttribute('dur', ((P + L) / 9).toFixed(1) + 's');
    try { an.beginElement(); } catch (e) {}
  }
  render(_, { open, playing, t, d, vol }) {
    const list = this.list();
    if (!list.length) return null;
    const s = list[this.idx()];
    const pic = (r) => s.image
      ? html`<image href=${s.image} x=${50 - r} y=${50 - r} width=${r * 2} height=${r * 2} preserveAspectRatio="xMidYMid slice" clip-path="url(#bsClip)" />`
      : html`<circle cx="50" cy="50" r=${r} fill="#1E2B55" /><circle cx="44" cy="45" r="1.6" fill="#D6B25E" /><circle cx="57" cy="55" r="1.1" fill="#D6B25E" /><circle cx="53" cy="41" r=".8" fill="#E3C47E" />`;
    return html`<div class=${'bside' + (open ? ' open' : '') + (playing ? ' on' : '')}>
      <button class="bs-disc" type="button" aria-expanded=${open ? 'true' : 'false'} aria-label=${'b-side player' + (playing ? ', playing ' + s.title : '') + (open ? ', close' : ', open')} onClick=${() => this.setState({ open: !open })}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <clipPath id="bsClip"><circle cx="50" cy="50" r="18" /></clipPath>
            <path id="bsTop" d="M 14 50 A 36 36 0 0 1 86 50" />
            <path id="bsBot" d="M 13 50 A 37 37 0 0 0 87 50" />
          </defs>
          <circle cx="50" cy="50" r="49" class="bs-bg" />
          ${SPLASH.map(([x, y, rx, ry, a]) => html`<ellipse cx=${x} cy=${y} rx=${rx} ry=${ry} transform=${'rotate(' + a + ' ' + x + ' ' + y + ')'} fill="#1E2B55" opacity=".8" />`)}
          ${pic(18)}
          <circle cx="50" cy="50" r="18" fill="none" stroke="#1E2B55" stroke-width="1.2" />
          <text class="bs-t"><textPath href="#bsTop" class="bs-title" startOffset="2">${s.title}<animate attributeName="startOffset" begin="indefinite" repeatCount="indefinite" from="116" to="-200" dur="20s" /></textPath></text>
          <text class="bs-b"><textPath href="#bsBot" startOffset="50%" text-anchor="middle">b-side player</textPath></text>
        </svg>
      </button>
      ${open ? html`<div class="bs-open" role="dialog" aria-label="b-side player">
        <button class="bs-x" type="button" aria-label="close the b-side player" onClick=${() => this.setState({ open: false })}>×</button>
        <svg class="bs-pic" viewBox="32 32 36 36" aria-hidden="true">${pic(18)}</svg>
        <p class="bs-name">${s.title}</p>
        <p class="bs-time">${fmt(t)} / ${d ? fmt(d) : '–:––'}</p>
        <div class="bs-ctl">
          <button class="bs-pp" type="button" aria-label=${playing ? 'pause' : 'play'} onClick=${() => this.toggle()}>
            ${playing ? html`<svg width="18" height="18" viewBox="0 0 14 14" aria-hidden="true"><rect x="2.5" y="1.5" width="3.2" height="11" rx=".6" fill="currentColor" /><rect x="8.3" y="1.5" width="3.2" height="11" rx=".6" fill="currentColor" /></svg>`
              : html`<svg width="18" height="18" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.6 1.6 L12.2 7 L3.6 12.4 Z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round" /></svg>`}
          </button>
          <button class="bs-nx" type="button" aria-label="next track" onClick=${() => this.next()}>
            <svg width="16" height="16" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2 L8.5 7 L2 12 Z" fill="currentColor" /><rect x="9.5" y="2" width="2.2" height="10" rx=".5" fill="currentColor" /></svg>
          </button>
        </div>
        ${this.fine ? html`<input class="bs-vol" type="range" min="0" max="100" step="1" value=${vol} aria-label="volume" onInput=${(e) => { const v = +e.target.value; this.audio().volume = v / 100; this.setState({ vol: v }); }} />` : null}
        <p class="bs-kind">b-sides · demos · sketches · unreleased</p>
      </div>` : null}
    </div>`;
  }
}

export async function mountBSide() {
  await loadContent(['songs']);
  if (document.getElementById('bside')) return;
  const el = document.createElement('div');
  el.id = 'bside';
  document.body.appendChild(el);
  render(html`<${BSide} />`, el);
}
