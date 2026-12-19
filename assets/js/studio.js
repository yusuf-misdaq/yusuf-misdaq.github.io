// studio: 25 years of rooms. one photo at a time on a clean white wall, in a fresh random order each visit, with a
// museum-style label beside it. the year sits large at the top right; tap it to jump to any year that has a photo.
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { Header } from './chrome.js';

const shuffle = (n) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

class Studio extends Component {
  constructor() {
    super();
    this.rooms = (window.CONTENT.studio || []).filter((r) => r && r.image && !r.hidden);
    this.state = { order: shuffle(this.rooms.length), at: 0, open: false };
    this.key = (e) => {
      if (e.target.closest && e.target.closest('input,textarea,select')) return;
      if (e.key === 'ArrowRight') this.go(1);
      else if (e.key === 'ArrowLeft') this.go(-1);
      else if (e.key === 'Escape' && this.state.open) this.setState({ open: false });
    };
    this.away = (e) => { if (this.state.open && !(e.target.closest && e.target.closest('.st-year'))) this.setState({ open: false }); };
  }
  componentDidMount() { document.addEventListener('keydown', this.key); document.addEventListener('pointerdown', this.away); this.preload(); }
  componentWillUnmount() { document.removeEventListener('keydown', this.key); document.removeEventListener('pointerdown', this.away); }
  componentDidUpdate() { this.preload(); }
  room(at) { const n = this.rooms.length; return this.rooms[this.state.order[((at % n) + n) % n]]; }
  preload() { if (this.rooms.length > 1) { const r = this.room(this.state.at + 1); if (r) { const im = new Image(); im.src = r.image; } } }
  go(d) { const n = this.rooms.length; if (n > 1) this.setState({ at: (((this.state.at + d) % n) + n) % n, open: false }); }
  // choosing a year shows a photo from it; choosing the same year again moves on to its next photo, if it has more
  pick(y) {
    const n = this.rooms.length, cur = this.state.at;
    let to = -1;
    for (let k = 1; k <= n; k++) { const at = (cur + (String(this.room(cur).year) === String(y) ? k : k - 1)) % n; if (String(this.room(at).year) === String(y)) { to = at; break; } }
    this.setState({ at: to < 0 ? cur : to, open: false });
  }
  render() {
    const n = this.rooms.length;
    if (!n) return html`<div class="st-page"><${Header} here="studio" /><main class="st"><p class="st-note">rooms coming soon.</p></main></div>`;
    const r = this.room(this.state.at);
    const years = {};
    this.rooms.forEach((x) => { if (x.year) years[x.year] = (years[x.year] || 0) + 1; });
    const list = Object.keys(years).sort((a, b) => a - b);
    let sx = null;
    return html`<div class="st-page">
      <${Header} here="studio" />
      <main class="st">
        <div class="st-top">
          <h1 class="st-h">studio<span>25 years of rooms</span></h1>
          ${r.year ? html`<div class="st-year">
            <button class="st-y" type="button" aria-haspopup="listbox" aria-expanded=${this.state.open ? 'true' : 'false'} aria-label=${'year ' + r.year + ': choose another year'} onClick=${() => this.setState({ open: !this.state.open })}>${r.year}<i aria-hidden="true">▾</i></button>
            ${this.state.open ? html`<ul class="st-years" role="listbox" aria-label="years">${list.map((y) => html`<li><button type="button" role="option" aria-current=${String(y) === String(r.year) ? 'true' : 'false'} onClick=${() => this.pick(y)}>${y}${years[y] > 1 ? html`<small>${years[y]} rooms</small>` : null}</button></li>`)}</ul>` : null}
          </div>` : null}
        </div>
        <figure class="st-room" key=${r.image}
          onTouchStart=${(e) => { sx = e.touches[0].clientX; }}
          onTouchEnd=${(e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 45) this.go(dx < 0 ? 1 : -1); }}>
          <button class="st-img" type="button" aria-label="next room" onClick=${() => this.go(1)}><img src=${r.image} alt=${[r.when, r.place, r.note].filter(Boolean).join(', ')} /></button>
          <figcaption class="st-label">
            ${r.when ? html`<p class="st-when">${r.when}</p>` : null}
            ${r.place ? html`<p class="st-place">${r.place}</p>` : null}
            ${r.note ? html`<p class="st-note">${r.note}</p>` : null}
            ${r.link ? html`<a class="st-link" href=${r.link}>→ ${r.linkLabel || 'the work made here'}</a>` : null}
          </figcaption>
        </figure>
        ${n > 1 ? html`<nav class="st-nav" aria-label="rooms"><button type="button" onClick=${() => this.go(-1)} aria-label="previous room">←</button><span>${this.state.at + 1} / ${n}</span><button type="button" onClick=${() => this.go(1)} aria-label="next room">→</button></nav>` : null}
      </main>
    </div>`;
  }
}

export const files = ['settings', 'studio'];
export async function mount(el) {
  await loadContent(files);
  render(html`<${Studio} />`, el);
  return () => render(null, el);
}
