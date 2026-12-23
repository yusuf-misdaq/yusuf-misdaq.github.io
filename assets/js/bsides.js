// the b-side player page: a big playa disc, a few words, the pink playlist, all in marker lettering on lapis.
// the music itself plays in the shell's player (bside.js), so it keeps going while visitors move around the site.
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { Header, Flecks, cachedFlecks } from './chrome.js';
import { discArt, runTitle } from './bside.js';

// the playlist as cassette j-cards. tape 1 (pink, 7 a side) holds the first b-sides; everything marked tape 2 goes on
// the white 90-minute tape (9 a side). a tape that fills up carries on onto another of its kind
// the polaroids beside the intro: each one set at its own angle and height, so a few together sprout like a little wall
const TILT = [4, -5, 2.5, -2, 6, -3.5, 1.5];
const LIFT = [0, 18, -10, 12, -4, 22, 6];
const TAPE = ['#DDA0B4', '#B9D9B5', '#E3C47E', '#F4EBD6', '#BFD3EA', '#D2C1E6', '#F3C9A6'];
const tapes = (list) => {
  const out = [];
  const lay = (items, per, kind, first) => {
    const made = [];
    items.forEach(({ s, i }, k) => {
      const v = Math.floor(k / (per * 2)), side = Math.floor((k % (per * 2)) / per);
      if (!made[v]) made[v] = { kind, per, sides: [[], []] };
      made[v].sides[side].push({ s, i });
    });
    if (!made.length && kind === 'c90') made.push({ kind, per, sides: [[], []] });
    made.forEach((t) => { const n = out.length; t.name = kind === 'c90' ? 'yoshi b-sides mix #' + (n + 1) : 'yoshi b-sides mixtape' + (n ? ' vol. ' + (n + 1) : ''); t.colour = kind === 'c90' ? '#F7F3EA' : TAPE[n % TAPE.length]; out.push(t); });
  };
  // the player's list only carries title + file, so each track's cassette comes from the songs themselves (same order)
  const raw = (window.CONTENT.songs || []).filter((x) => x.file);
  const on2 = (i) => String((raw[i] || {}).tape || '1') === '2';
  const all = list.map((s, i) => ({ s, i }));
  lay(all.filter(({ i }) => !on2(i)), 7, 'c60');
  lay(all.filter(({ i }) => on2(i)), 9, 'c90');
  return out;
};
// each title is written a little differently: a touch of slant, a little high or low, so the hand ignores the ruled lines
const hand = (i) => '--hr:' + (((i * 37) % 7) - 3) * 0.4 + 'deg;--hy:' + (((i * 53) % 9) - 4) + 'px;--hx:' + ((i * 29) % 5) * 2 + 'px';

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
            <button class="bsp-next" type="button" aria-label="next track" onClick=${() => P && P.next()}><svg viewBox="0 0 64 48" aria-hidden="true"><path d="M8.5 11.5C14.5 3.5 31 1.8 45.5 4.6 56.8 6.8 62.4 14.2 60.6 25.4 59 35.6 51.6 44.2 37.2 44.6 22.6 45.1 8.2 42.6 4.3 32.4 1.6 25.2 3.4 18.2 8.5 11.5Z" /></svg><span>${'>>'}</span></button>
          </div>
          <div class="bsp-story">
            <p class="bsp-about">nothing official here - these are Yusuf’s b-sides, unreleased tracks, demos, sketches, half-finished songs, some live versions & collabs that close to no-one ever heard b4 - and no-one was meant to hear either, until right now. Enjoy the granular offerings / sonic scatterings and welcome to the alternative Yu-niverse where all timelines become one in sincere sound.</p>
            ${photos.length ? html`<div class="pola-wall" aria-label="old photos">${photos.map((ph, n) => ph.plain
              ? html`<figure class="snap" style=${'--r:' + TILT[n % TILT.length] * 0.5 + 'deg'}><img src=${ph.image} alt=${ph.alt || ph.note || ''} loading="lazy" />${ph.note ? html`<figcaption class="postit">${ph.note}</figcaption>` : null}</figure>`
              : html`<figure class=${'pola' + (ph.phoneBetweenTapes ? ' laptop-only' : '')} style=${'--r:' + TILT[n % TILT.length] + 'deg;--y:' + LIFT[n % LIFT.length] + 'px'}><img src=${ph.image} alt=${ph.alt || ''} loading="lazy" /></figure>`)}</div>` : null}
          </div>
        </section>
        <div class="tapes">
          ${tapes(list).map((tape, ti) => html`${ti === 1 ? photos.filter((ph) => ph.phoneBetweenTapes && !ph.plain).map((ph, j) => html`<figure class="pola phone-only between" style=${'--r:' + TILT[(j + 2) % TILT.length] + 'deg;--y:0px'}><img src=${ph.image} alt=${ph.alt || ''} loading="lazy" /></figure>`) : null}<section class=${'tape ' + tape.kind} style=${'--tape:' + tape.colour} aria-label=${tape.name}>
            ${[0, 1].map((side) => html`${side === 1 ? html`<div class="spine" aria-hidden="true">${tape.kind === 'c90' ? html`<b class="c90"><i>90</i><small>min</small></b>` : null}<span>${tape.name}</span></div>` : null}
              <div class="side">
                ${tape.kind === 'c90' ? html`<p class="side-h h90"><b class="sl">${side ? 'b' : 'a'}</b><span class="sd">side</span><i class="st" aria-hidden="true"><u></u><u></u><u></u></i></p>` : html`<p class="side-h"><span class="sd">side</span><b class="sl">${side ? 'b' : 'a'}</b><i class="st" aria-hidden="true"></i></p>`}
                <ol class="side-l">
                  ${tape.sides[side].map(({ s, i }, n) => {
                    const on = i === now.i && (now.playing || now.t > 0);
                    return html`<li class=${on ? 'on' : ''} style=${hand(i)}>
                      <button type="button" onClick=${() => { if (!P) return; on ? P.toggle() : P.playAt(i); }} aria-label=${(on && now.playing ? 'pause ' : 'play ') + s.title}>
                        <span class="bsp-n">${side * tape.per + n + 1})</span><span class="bsp-t">${s.title}</span><span class="bsp-tm">${on ? (now.playing ? '♪ ' : '') + fmt(now.t) : ''}</span>
                      </button>
                    </li>`;
                  })}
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
