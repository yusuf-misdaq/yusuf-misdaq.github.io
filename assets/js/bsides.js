// the b-side player page: a big playa disc, a few words, the pink playlist, all in marker lettering on lapis.
// the music itself plays in the shell's player (bside.js), so it keeps going while visitors move around the site.
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { Header, Flecks, cachedFlecks } from './chrome.js';
import { discArt, runTitle } from './bside.js';

// the playlist as cassette j-cards: 7 tracks a side, 14 a tape. a new tape starts when one is full,
// each in its own colour: pink, then pastel green, gold, creme, then more pastels
// the polaroids beside the intro: each one set at its own angle and height, so a few together sprout like a little wall
const TILT = [4, -5, 2.5, -2, 6, -3.5, 1.5];
const LIFT = [0, 18, -10, 12, -4, 22, 6];
const TAPE = ['#DDA0B4', '#B9D9B5', '#E3C47E', '#F4EBD6', '#BFD3EA', '#D2C1E6', '#F3C9A6'];
const tapes = (list) => {
  const out = [];
  list.forEach((s, i) => {
    const v = Math.floor(i / 14), side = Math.floor((i % 14) / 7);
    if (!out[v]) out[v] = { name: 'yoshi b-sides mixtape' + (v ? ' vol. ' + (v + 1) : ''), sides: [[], []] };
    out[v].sides[side].push({ s, i });
  });
  return out;
};

const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

class BSides extends Component {
  componentDidMount() {
    this.up = () => this.forceUpdate();
    window.addEventListener('bside', this.up);
    if (!window.BSIDE) this.wait = setInterval(() => { if (window.BSIDE) { clearInterval(this.wait); this.up(); } }, 200);
    const again = () => { this._sk = null; this.spin(); };
    try { document.fonts.load('10px "Permanent Marker"').then(again); document.fonts.addEventListener('loadingdone', again); this._fa = again; } catch (e) {}
  }
  componentDidUpdate() { this.spin(); }
  componentWillUnmount() { window.removeEventListener('bside', this.up); clearInterval(this.wait); try { document.fonts.removeEventListener('loadingdone', this._fa); } catch (e) {} }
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
    const photos = (window.CONTENT['bside-photos'] || []).filter((x) => x && x.image);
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
          <div class="bsp-story">
            <p class="bsp-about">nothing official here - these are Yusuf’s b-sides, unreleased tracks, demos, sketches, half-finished songs, some live versions & collabs that close to no-one ever heard b4 - and no-one was meant to hear either, until right now. Enjoy the granular offerings / sonic scatterings and welcome to the alternative Yu-niverse where all timelines become one in sincere sound.</p>
            ${photos.length ? html`<div class="pola-wall" aria-label="old photos">${photos.map((ph, n) => html`<figure class="pola" style=${'--r:' + TILT[n % TILT.length] + 'deg;--y:' + LIFT[n % LIFT.length] + 'px'}><img src=${ph.image} alt=${ph.alt || ''} loading="lazy" /></figure>`)}</div>` : null}
          </div>
        </section>
        <div class="tapes">
          ${tapes(list).map((tape, v) => html`<section class="tape" style=${'--tape:' + TAPE[v % TAPE.length]} aria-label=${tape.name}>
            ${[0, 1].map((side) => html`${side === 1 ? html`<div class="spine" aria-hidden="true"><span>${tape.name}</span></div>` : null}
              <div class="side">
                <p class="side-h"><span class="sd">side</span><b class="sl">${side ? 'b' : 'a'}</b><i class="st" aria-hidden="true"></i></p>
                <ol class="side-l">
                  ${tape.sides[side].map(({ s, i }, n) => {
                    const on = i === now.i && (now.playing || now.t > 0);
                    return html`<li class=${on ? 'on' : ''}>
                      <button type="button" onClick=${() => { if (!P) return; on ? P.toggle() : P.playAt(i); }} aria-label=${(on && now.playing ? 'pause ' : 'play ') + s.title}>
                        <span class="bsp-n">${side * 7 + n + 1})</span><span class="bsp-t">${s.title}</span><span class="bsp-tm">${on ? (now.playing ? '♪ ' : '') + fmt(now.t) : ''}</span>
                      </button>
                    </li>`;
                  })}
                  ${Array.from({ length: 7 - tape.sides[side].length }, () => html`<li class="blank" aria-hidden="true"></li>`)}
                </ol>
              </div>`)}
          </section>`)}
        </div>
        <p class="bsp-big">b-side playa</p>
      </main>
    </div>`;
  }
}

export const files = ['settings', 'songs', 'bside-photos'];
export async function mount(el) {
  await loadContent(files);
  render(html`<${BSides} />`, el);
  return () => render(null, el);
}
