// the b-side player page: every track in the b-side playa, to pick from. the music itself plays in the shell's player (bside.js),
// so it keeps going while visitors move around the site. room to grow: notes, pictures and stories per track can come later.
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { Header, Flecks, cachedFlecks } from './chrome.js';

const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

class BSides extends Component {
  componentDidMount() {
    this.up = () => this.forceUpdate();
    window.addEventListener('bside', this.up);
    if (!window.BSIDE) this.wait = setInterval(() => { if (window.BSIDE) { clearInterval(this.wait); this.up(); } }, 200);
  }
  componentWillUnmount() { window.removeEventListener('bside', this.up); clearInterval(this.wait); }
  render() {
    const P = window.BSIDE;
    const list = P ? P.list() : (window.CONTENT.songs || []).filter((x) => x.file);
    const now = P ? P.now() : { i: -1, playing: false, t: 0, d: 0 };
    return html`<div style="--ink: #1E2B55; background: #F4EBD6; min-height: 100vh; display: flex; flex-direction: column; box-sizing: border-box; padding: 0 32px 28px">
      <${Header} here="b-side playa" />
      <main class="bsp">
        <section class="bsp-top lapis">
          <${Flecks} list=${cachedFlecks('bsp', 1)} />
          <h1 class="bsp-h above">b-side playa</h1>
          <p class="bsp-sub above">b-sides, demos, sketches and unreleased tracks.</p>
        </section>
        <ol class="bsp-list">
          ${list.map((s, i) => {
            const on = i === now.i && (now.playing || now.t > 0);
            return html`<li class=${'bsp-row' + (on ? ' on' : '')}>
              <button class="bsp-pp" type="button" aria-label=${(on && now.playing ? 'pause ' : 'play ') + s.title} onClick=${() => { if (!P) return; on ? P.toggle() : P.playAt(i); }}>
                ${on && now.playing ? html`<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="3" y="2" width="2.8" height="10" rx=".6" fill="currentColor" /><rect x="8.2" y="2" width="2.8" height="10" rx=".6" fill="currentColor" /></svg>`
                  : html`<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2 L12 7 L4 12 Z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round" /></svg>`}
              </button>
              <span class="bsp-n">${String(i + 1).padStart(2, '0')}</span>
              <span class="bsp-t">${s.title}</span>
              <span class="bsp-time">${on ? fmt(now.t) + ' / ' + (now.d ? fmt(now.d) : '–:––') : ''}</span>
            </li>`;
          })}
        </ol>
      </main>
    </div>`;
  }
}

export const files = ['settings', 'songs'];
export async function mount(el) {
  await loadContent(files);
  render(html`<${BSides} />`, el);
  return () => render(null, el);
}
