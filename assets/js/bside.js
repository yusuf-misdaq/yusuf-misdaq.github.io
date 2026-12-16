// the b-side player: b-sides, demos, sketches and unreleased tracks.
// a small pink disc pinned to the top-right corner. one click brings out floating buttons under its curve:
// play/pause, next, and "i", which opens the player page (bsides.html) in the same window.
// it lives in the shell, so the music keeps playing while visitors move between pages.
// kept light for phones: the title only runs while music plays, and nothing else moves.
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { flecks } from './chrome.js';

const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const fine = () => { try { return matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) { return false; } };

// light lapis flecks on the pink disc, the same recipe as the ticker and the project cards, new each visit
const SPECKS = flecks(Math.floor(Math.random() * 1e9), 0.8).filter((f) => { const dx = f.x - 50, dy = f.y - 50; return dx * dx + dy * dy < 44 * 44; });

// a hand-drawn play triangle and pause bars, slightly wobbly, like a pen sketch
const SKETCH_PLAY = 'M41.6 37.8 C 42.1 44.6 41.4 55.2 42.3 62.4 M42.3 62.4 C 48.6 58.7 55.9 54.3 61.2 50.6 M61.2 50.6 C 55.4 46.8 47.9 41.9 41.1 38.3 M43.4 40.6 C 44 47 43.1 54.9 43.9 60.1';
const SKETCH_PAUSE = 'M43.2 39.1 C 43.6 45.8 42.7 54.1 43.5 61.2 M45.1 38.6 C 45.3 46 44.6 53.9 45.4 60.8 M55.2 38.9 C 55.7 46.1 54.8 54.4 55.6 61.4 M57.1 39.4 C 57.2 46.3 56.6 53.8 57.4 60.6';

class BSide extends Component {
  constructor() {
    super();
    this.state = { open: false, playing: false, t: 0, d: 0 };
    this.fine = fine();
    // the player page talks to the player through this
    window.BSIDE = {
      list: () => this.list(),
      now: () => ({ i: this.idx(), playing: this.state.playing, t: this.state.t, d: this.state.d }),
      playAt: (i) => this.playAt(i),
      toggle: () => this.toggle(),
      next: () => this.next()
    };
  }
  list() {
    return (window.CONTENT.songs || []).filter((x) => x.file).map((x) => ({ title: x.title || '', src: x.file }));
  }
  idx() {
    const n = this.list().length;
    if (this._i === undefined || this._i >= n) this._i = Math.floor(Math.random() * Math.max(1, n)); // a random first track each visit
    return this._i;
  }
  tell() { try { window.dispatchEvent(new CustomEvent('bside')); } catch (e) {} }
  audio() {
    if (!this._a) {
      const a = (this._a = new Audio());
      a.preload = 'none';
      a.addEventListener('ended', () => this.next());
      a.addEventListener('loadedmetadata', () => this.setState({ d: a.duration || 0 }, () => this.tell()));
      a.addEventListener('timeupdate', () => { const t = Math.floor(a.currentTime); if (t !== this.state.t) this.setState({ t }, () => this.tell()); });
      a.addEventListener('pause', () => this.setState({ playing: false }, () => this.tell()));
      a.addEventListener('play', () => this.setState({ playing: true }, () => this.tell()));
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
  playAt(i) {
    const a = this.audio(), s = this.list()[i];
    if (!s) return;
    this._i = i;
    this.setState({ t: 0, d: 0 });
    a.src = s.src;
    a.play().catch(() => {});
    this.tell();
  }
  next() {
    const n = this.list().length;
    let k = this.idx();
    if (n > 1) { do { k = Math.floor(Math.random() * n); } while (k === this._i); } // shuffle, never the same twice in a row
    this.playAt(k);
  }
  componentDidUpdate() { this.scroll(); }
  componentDidMount() { this.scroll(); }
  // the title runs left to right along the top of the disc: always on laptops, only while playing on phones
  scroll() {
    const tp = this.base && this.base.querySelector('.bs-title'), an = tp && tp.querySelector('animate');
    if (!tp || !an || !tp.getComputedTextLength) return;
    const run = this.state.playing || this.fine;
    const key = (this.list()[this.idx()] || {}).title + '|' + run;
    if (this._sk === key) return;
    this._sk = key;
    const L = tp.getComputedTextLength(), P = 113; // P: length of the top arc
    if (!run) { try { an.endElement(); } catch (e) {} tp.setAttribute('startOffset', '2'); return; }
    an.setAttribute('from', String(-L));
    an.setAttribute('to', String(P));
    an.setAttribute('dur', ((P + L) / 9).toFixed(1) + 's');
    try { an.beginElement(); } catch (e) {}
  }
  render(_, { open, playing, t, d }) {
    const list = this.list();
    if (!list.length) return null;
    const s = list[this.idx()];
    // the "i" is an ordinary link to the player page, so the site's page changer opens it in this same window
    const go = () => this.setState({ open: false });
    return html`<div class=${'bside' + (open ? ' open' : '') + (playing ? ' on' : '')}>
      <button class="bs-disc" type="button" aria-expanded=${open ? 'true' : 'false'} aria-label=${'b-side playa' + (playing ? ', playing ' + s.title : '') + (open ? ', hide buttons' : ', show buttons')} onClick=${() => this.setState({ open: !open })}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <path id="bsTop" d="M 14 50 A 36 36 0 0 1 86 50" />
            <path id="bsBot" d="M 13 50 A 37 37 0 0 0 87 50" />
          </defs>
          <circle cx="50" cy="50" r="49" class="bs-bg" />
          ${SPECKS.map((f) => html`<ellipse cx=${f.x} cy=${f.y} rx=${(f.w * 0.48).toFixed(2)} ry=${(f.h * 0.48).toFixed(2)} transform=${'rotate(' + f.r + ' ' + f.x + ' ' + f.y + ')'} fill="#1E2B55" opacity=${(f.o * 0.8).toFixed(2)} />`)}
          <path class="bs-sk" d=${playing ? SKETCH_PAUSE : SKETCH_PLAY} />
          <text class="bs-t"><textPath href="#bsTop" class="bs-title" startOffset="2">${s.title}<animate attributeName="startOffset" begin="indefinite" repeatCount="indefinite" from="-200" to="113" dur="20s" /></textPath></text>
          <text class="bs-b"><textPath href="#bsBot" startOffset="50%" text-anchor="middle">b-side playa</textPath></text>
        </svg>
      </button>
      ${open ? html`<div class="bs-float">
        <button class="bs-f bs-f1" type="button" aria-label=${playing ? 'pause' : 'play'} onClick=${() => this.toggle()}>
          ${playing ? html`<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="3" y="2" width="2.8" height="10" rx=".6" fill="currentColor" /><rect x="8.2" y="2" width="2.8" height="10" rx=".6" fill="currentColor" /></svg>`
            : html`<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2 L12 7 L4 12 Z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round" /></svg>`}
        </button>
        <button class="bs-f bs-f2" type="button" aria-label="next track" onClick=${() => this.next()}>
          <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 2.5 L8.5 7 L2.5 11.5 Z" fill="currentColor" /><rect x="9.4" y="2.5" width="2.1" height="9" rx=".5" fill="currentColor" /></svg>
        </button>
        <a class="bs-f bs-f3" href="bsides.html" aria-label="open the b-side player page" onClick=${go}>i</a>
        <span class="bs-time" aria-label="time">${fmt(t)} / ${d ? fmt(d) : '–:––'}</span>
      </div>` : null}
    </div>`;
  }
}

export async function mountBSide() {
  await loadContent(['songs', 'settings']);
  if (document.getElementById('bside')) return;
  const el = document.createElement('div');
  el.id = 'bside';
  document.body.appendChild(el);
  render(html`<${BSide} />`, el);
}
