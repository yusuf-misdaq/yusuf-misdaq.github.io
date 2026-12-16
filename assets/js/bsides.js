// the b-side player page: a big playa disc, a few words, the pink playlist, all in marker lettering on lapis.
// the music itself plays in the shell's player (bside.js), so it keeps going while visitors move around the site.
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { Header, Flecks, cachedFlecks } from './chrome.js';
import { discArt, runTitle } from './bside.js';

const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

class BSides extends Component {
  componentDidMount() {
    this.up = () => this.forceUpdate();
    window.addEventListener('bside', this.up);
    if (!window.BSIDE) this.wait = setInterval(() => { if (window.BSIDE) { clearInterval(this.wait); this.up(); } }, 200);
    try { document.fonts.ready.then(() => { this._sk = null; this.spin(); }); } catch (e) {}
  }
  componentDidUpdate() { this.spin(); }
  componentWillUnmount() { window.removeEventListener('bside', this.up); clearInterval(this.wait); }
  spin() {
    const P = window.BSIDE, el = this.base && this.base.querySelector('.bsp-disc');
    if (!P || !el) return;
    const s = P.list()[P.now().i] || {}, key = s.title;
    if (this._sk === key) return;
    this._sk = key;
    runTitle(el, true);
  }
  render() {
    const P = window.BSIDE;
    const list = P ? P.list() : (window.CONTENT.songs || []).filter((x) => x.file);
    const now = P ? P.now() : { i: 0, playing: false, t: 0, d: 0 };
    const cur = list[now.i] || list[0] || { title: '' };
    return html`<div class="bsp-page" style="--ink: #1E2B55; background: #1E2B55; min-height: 100vh; display: flex; flex-direction: column; box-sizing: border-box; padding: 0 32px 28px">
      <${Header} here="b-side playa" />
      <main class="bsp">
        <section class="bsp-top">
          <${Flecks} list=${cachedFlecks('bsp-hero', 1.2)} recolor="#1E2B55" />
          <h1 class="bsp-h above">b-side playa</h1>
        </section>
        <section class="bsp-player">
          <button class="bsp-disc" type="button" aria-label=${(now.playing ? 'pause ' : 'play ') + cur.title} onClick=${() => P && P.toggle()}>${discArt('bsp', cur.title, now.playing)}</button>
          <div class="bsp-ctl">
            <span class="bsp-time">${fmt(now.t)} / ${now.d ? fmt(now.d) : '–:––'}</span>
            <button class="bsp-next" type="button" aria-label="next track" onClick=${() => P && P.next()}>next →</button>
          </div>
          <p class="bsp-about">a media player for Yusuf’s b-sides, unreleased tracks, demos, sketches and live versions, enjoy ;)</p>
        </section>
        <ol class="bsp-list">
          ${list.map((s, i) => {
            const on = i === now.i && (now.playing || now.t > 0);
            return html`<li class=${on ? 'on' : ''}>
              <button type="button" onClick=${() => { if (!P) return; on ? P.toggle() : P.playAt(i); }} aria-label=${(on && now.playing ? 'pause ' : 'play ') + s.title}>
                <span class="bsp-n">${i + 1}.</span><span class="bsp-t">${s.title}</span><span class="bsp-tm">${on ? (now.playing ? '♪ ' : '') + fmt(now.t) : ''}</span>
              </button>
            </li>`;
          })}
        </ol>
        <p class="bsp-big">b-side playa</p>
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
