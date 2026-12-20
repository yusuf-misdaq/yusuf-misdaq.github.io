// studio: 25 years of rooms. one photo at a time on a clean white wall, starting on a random room each visit, with a
// museum-style label beside it. the year sits large at the top right; tap it to jump to any year that has a photo.
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { Header } from './chrome.js';

// a year can be written as a span (2000s, 2001–08, ’09–’13, c. 2004): it sorts by the first year in it
const yr = (y) => { const t = String(y == null ? '' : y), m = t.match(/\d{4}/); if (m) return +m[0]; const s2 = t.match(/['’‘](\d{2})/); return s2 ? (+s2[1] < 50 ? 2000 : 1900) + +s2[1] : 0; }; // also ’09–’13
const shuffle = (n) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

class Studio extends Component {
  constructor() {
    super();
    this.rooms = (window.CONTENT.studio || []).filter((r) => r && r.image && !r.hidden);
    // the arrows walk through the years in order; each visit starts on a random room, and the shuffle button jumps anywhere
    const order = this.rooms.map((_, i) => i).sort((a, b) => yr(this.rooms[a].year) - yr(this.rooms[b].year) || a - b);
    this.state = { order, at: this.rooms.length ? Math.floor(Math.random() * this.rooms.length) : 0, open: false, k: 0 };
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
  preload() {
    const cur = this.room(this.state.at), p = cur ? this.pics(cur) : [];
    if (p.length > 1) { const im = new Image(); im.src = p[(this.state.k + 1) % p.length]; }
    if (this.rooms.length > 1) { const r = this.room(this.state.at + 1); if (r) { const im = new Image(); im.src = r.image; } }
  }
  go(d) { const n = this.rooms.length; if (n > 1) this.setState({ at: (((this.state.at + d) % n) + n) % n, open: false, k: 0 }); }
  lucky() { const n = this.rooms.length; if (n < 2) return; let to = this.state.at; while (to === this.state.at) to = Math.floor(Math.random() * n); this.setState({ at: to, open: false, k: 0 }); }
  pics(r) { return [r.image].concat((r.more || []).filter(Boolean)); }
  // choosing a year shows a photo from it; choosing the same year again moves on to its next photo, if it has more
  pick(y) {
    const n = this.rooms.length, cur = this.state.at;
    let to = -1;
    for (let k = 1; k <= n; k++) { const at = (cur + (String(this.room(cur).year) === String(y) ? k : k - 1)) % n; if (String(this.room(at).year) === String(y)) { to = at; break; } }
    this.setState({ at: to < 0 ? cur : to, open: false, k: 0 });
  }
  render() {
    const n = this.rooms.length;
    if (!n) return html`<div class="st-page"><${Header} here="studio" /><main class="st"><p class="st-note">rooms coming soon.</p></main></div>`;
    const r = this.room(this.state.at), p = this.pics(r), k = Math.min(this.state.k, p.length - 1);
    const years = {};
    this.rooms.forEach((x) => { if (x.year) years[x.year] = (years[x.year] || 0) + 1; });
    const list = Object.keys(years).sort((a, b) => yr(a) - yr(b) || (a < b ? -1 : 1));
    let sx = null, sy = 0; // only a clear sideways swipe changes room; scrolling up and down never does
    return html`<div class="st-page">
      <${Header} here="studio" />
      <main class="st">
        <div class="st-top">
          <h1 class="st-h">studio<span>25 years of rooms</span></h1>
          <div class="st-right">
            ${r.year ? html`<div class="st-year">
              <button class="st-y" type="button" aria-haspopup="listbox" aria-expanded=${this.state.open ? 'true' : 'false'} aria-label=${'year ' + r.year + ': choose another year'} onClick=${() => this.setState({ open: !this.state.open })}>${r.year}<i aria-hidden="true">▾</i></button>
              ${this.state.open ? html`<ul class="st-years" role="listbox" aria-label="years">${list.map((y) => html`<li><button type="button" role="option" aria-current=${String(y) === String(r.year) ? 'true' : 'false'} onClick=${() => this.pick(y)}>${y}</button></li>`)}</ul>` : null}
            </div>` : null}
            ${n > 1 ? html`<nav class="st-ctl" aria-label="rooms">
              <button type="button" onClick=${() => this.go(-1)} aria-label="previous room">←</button>
              <button type="button" onClick=${() => this.go(1)} aria-label="next room">→</button>
              <button type="button" class="st-rnd" onClick=${() => this.lucky()} aria-label="a random room"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M3 7h3.5c2.2 0 3.6 1 4.8 2.9l2.4 4.2c1.2 1.9 2.6 2.9 4.8 2.9H21M3 17h3.5c1.4 0 2.5-.4 3.4-1.2M14.1 8.2c.9-.8 2-1.2 3.4-1.2H21M18 4l3 3-3 3M18 14l3 3-3 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
            </nav>` : null}
          </div>
        </div>
        <figure class=${'st-room' + (p.length > 1 ? ' multi' : '')} key=${r.image}
          onTouchStart=${(e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }}
          onTouchEnd=${(e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2.5) this.go(dx < 0 ? 1 : -1); }}>
          <div class="st-shot">
            <div class="st-img" onClick=${p.length > 1 ? () => this.setState({ k: (k + 1) % p.length }) : null}><img key=${p[k]} src=${p[k]} alt=${[r.when, r.place, r.note].filter(Boolean).join(', ') + (p.length > 1 ? ' (' + (k + 1) + ' of ' + p.length + ')' : '')} /></div>
            ${p.length > 1 ? html`<div class="st-more"><button type="button" aria-label="next photo of this room" onClick=${() => this.setState({ k: (k + 1) % p.length })}>→</button><span>${k + 1} / ${p.length}</span></div>` : null}
          </div>
          <figcaption class="st-label">
            ${r.when ? html`<p class="st-when">${r.when}</p>` : null}
            ${r.place ? html`<p class="st-place">${r.place}</p>` : null}
            ${r.note ? html`<p class="st-note">${r.note}</p>` : null}
            ${r.link ? html`<a class="st-link" href=${r.link}>→ ${r.linkLabel || 'the work made here'}</a>` : null}
          </figcaption>
        </figure>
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
