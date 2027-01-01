// a single project page: work.html?w=<slug>. content comes from content/works/<slug>.json (written by the editor, prepared at publish time).
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { Header, Flecks, cachedFlecks } from './chrome.js';
import { Motif, motifWanted } from './motif.js';

const W = { text: 'w-text', wide: 'w-wide', small: 'w-wide w-small', compact: 'w-text w-compact', book: 'w-book', full: 'w-full', band: 'w-full' };
const width = (s, fallback) => W[s] || W[fallback] || 'w-text';
const focus = { top: 'center top', bottom: 'center bottom', left: 'left center', right: 'right center' };
const Rich = ({ body, cls }) => html`<div class=${'prose ' + (cls || '')} dangerouslySetInnerHTML=${{ __html: body || '' }}></div>`;
const Cap = ({ text }) => (text ? html`<p class="cap">${text}</p>` : null);

function videoSource(url) {
  const u = (url || '').trim();
  let m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
  if (m) return { embed: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1&rel=0&playsinline=1', thumb: 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg', watch: 'https://www.youtube.com/watch?v=' + m[1] };
  m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (m) return { embed: 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1&dnt=1', thumb: '' };
  m = u.match(/archive\.org\/(?:details|embed)\/([\w.-]+)/);
  if (m) return { embed: 'https://archive.org/embed/' + m[1] + '?autoplay=1', thumb: 'https://archive.org/services/img/' + m[1] };
  return null;
}

// a photo shown full size over the page; a click anywhere, or escape, closes it
function openZoom(src, cap, alt) {
  const box = document.createElement('div');
  box.className = 'zoombox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', cap || 'photo');
  const img = document.createElement('img');
  img.src = src; img.alt = alt || '';
  box.appendChild(img);
  if (cap) { const p = document.createElement('p'); p.textContent = cap; box.appendChild(p); }
  const x = document.createElement('button');
  x.type = 'button'; x.className = 'zoom-x'; x.setAttribute('aria-label', 'close'); x.textContent = '×';
  box.appendChild(x);
  const back = document.activeElement;
  const close = () => { box.remove(); document.removeEventListener('keydown', key); if (back && back.focus) back.focus(); };
  const key = (e) => { if (e.key === 'Escape') close(); };
  box.addEventListener('click', close);
  document.addEventListener('keydown', key);
  document.body.appendChild(box);
  x.focus();
}

const TOUCH = (() => { try { return matchMedia('(hover: none) and (pointer: coarse)').matches; } catch (e) { return false; } })();
class Video extends Component {
  render({ b }) {
    const src = videoSource(b.url);
    if (!src && !b.placeholder) return null;
    const thumb = b.poster || (src && src.thumb);
    return html`<figure class=${width(b.size, 'wide')}>
      ${b.format ? html`<p class="vformat">${b.format}</p>` : null}
      ${b.captionTop && b.caption ? html`<p class="cap cap-top">${b.caption}</p>` : null}
      ${TOUCH && src ? html`<div class="vframe lapis"><${Flecks} list=${cachedFlecks('vframe' + b.url, 1.5)} />${b.label ? html`<p class="vframe-l above">${b.label}</p>` : null}<div class="above">
      <div class="vid">
        ${!src ? html`<div class="lapis" style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center"><${Flecks} list=${cachedFlecks('vidph', 1.6)} /><span class="play above" style="opacity: .6"><svg width="28" height="28" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.8 1.8 L12 7 L3.8 12.2 Z" fill="#D6B25E"></path></svg></span></div>`
        : this.state.on || TOUCH
          // phones won't let a press on our own poster start the player inside the frame (it would need a second press),
          // so on phones the player itself is shown straight away and one press on it plays
          ? html`<iframe src=${TOUCH && !this.state.on ? src.embed.replace(/([?&])autoplay=1&?/, '$1').replace(/[?&]$/, '') : src.embed} title=${b.caption || 'video'} loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`
          : b.look === 'lapis'
            ? html`<button type="button" class="vlapis lapis" aria-label=${'play video' + (b.label ? ': ' + b.label : b.caption ? ': ' + b.caption : '')} onClick=${() => this.setState({ on: true })}>
                <${Flecks} list=${cachedFlecks('vid' + b.url, 1.6)} />
                ${b.label ? html`<span class="vlabel above">${b.label}</span>` : null}
                <svg class="vtri above" width="34" height="34" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.8 1.8 L12 7 L3.8 12.2 Z" fill="#D6B25E"></path></svg>
              </button>`
          : html`<button type="button" aria-label=${'play video' + (b.caption ? ': ' + b.caption : '')} onClick=${() => this.setState({ on: true })}>
              ${thumb ? html`<img class="poster-img" src=${thumb} alt="" loading="lazy" />` : html`<${Flecks} list=${cachedFlecks('vid' + b.url, 1.6)} />`}
              <span class="play"><svg width="28" height="28" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.8 1.8 L12 7 L3.8 12.2 Z" fill="#D6B25E" stroke="#D6B25E" stroke-width="1" stroke-linejoin="round"></path></svg></span>
            </button>`}
      </div>
      </div></div>` : html`
      <div class="vid">
        ${!src ? html`<div class="lapis" style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center"><${Flecks} list=${cachedFlecks('vidph', 1.6)} /><span class="play above" style="opacity: .6"><svg width="28" height="28" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.8 1.8 L12 7 L3.8 12.2 Z" fill="#D6B25E"></path></svg></span></div>`
        : this.state.on || TOUCH
          // phones won't let a press on our own poster start the player inside the frame (it would need a second press),
          // so on phones the player itself is shown straight away and one press on it plays
          ? html`<iframe src=${TOUCH && !this.state.on ? src.embed.replace(/([?&])autoplay=1&?/, '$1').replace(/[?&]$/, '') : src.embed} title=${b.caption || 'video'} loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`
          : b.look === 'lapis'
            ? html`<button type="button" class="vlapis lapis" aria-label=${'play video' + (b.label ? ': ' + b.label : b.caption ? ': ' + b.caption : '')} onClick=${() => this.setState({ on: true })}>
                <${Flecks} list=${cachedFlecks('vid' + b.url, 1.6)} />
                ${b.label ? html`<span class="vlabel above">${b.label}</span>` : null}
                <svg class="vtri above" width="34" height="34" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.8 1.8 L12 7 L3.8 12.2 Z" fill="#D6B25E"></path></svg>
              </button>`
          : html`<button type="button" aria-label=${'play video' + (b.caption ? ': ' + b.caption : '')} onClick=${() => this.setState({ on: true })}>
              ${thumb ? html`<img class="poster-img" src=${thumb} alt="" loading="lazy" />` : html`<${Flecks} list=${cachedFlecks('vid' + b.url, 1.6)} />`}
              <span class="play"><svg width="28" height="28" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.8 1.8 L12 7 L3.8 12.2 Z" fill="#D6B25E" stroke="#D6B25E" stroke-width="1" stroke-linejoin="round"></path></svg></span>
            </button>`}
      </div>
      `}
      ${b.captionTop ? null : b.captionRight && b.caption ? html`<p class="cap cap-right">${b.caption}</p>` : html`<${Cap} text=${b.caption} />`}
    </figure>`;
  }
}

// a strip of photos can be pulled sideways with a mouse as well as swiped (touch screens scroll it natively)
const dragStrip = {
  onPointerDown: (e) => { if (e.pointerType !== 'mouse') return; const el = e.currentTarget; el._d = { x: e.clientX, s: el.scrollLeft, moved: false }; el.style.scrollSnapType = 'none'; el.style.cursor = 'grabbing'; el.setPointerCapture(e.pointerId); },
  onPointerMove: (e) => { const el = e.currentTarget, d = el._d; if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 3) d.moved = true; el.scrollLeft = d.s - dx; },
  onPointerUp: (e) => { const el = e.currentTarget; if (!el._d) return; el._d = null; el.style.cursor = ''; el.style.scrollSnapType = ''; },
};
// a deck of plates you flip through: tap or drag the top one, arrows, or the keyboard. loops round.
class Deck extends Component {
  constructor(p) {
    super(p);
    this.state = { cur: 0 };
    const n = p.images.length;
    this.tilt = Array.from({ length: n }, (_, i) => (i === 0 ? 0 : ((i % 2 ? 1 : -1) * (1.2 + Math.random() * 2.6))));
  }
  go(d) {
    const n = this.props.images.length;
    this.setState({ cur: (this.state.cur + d + n) % n, dir: d });
  }
  down(e) { this.x0 = e.clientX; this.t0 = Date.now(); }
  up(e) {
    if (this.x0 == null) return;
    const dx = e.clientX - this.x0; this.x0 = null;
    if (Math.abs(dx) > 40) return this.go(dx < 0 ? 1 : -1);
    const r = e.currentTarget.getBoundingClientRect();
    this.go(e.clientX < r.left + r.width * 0.3 ? -1 : 1);
  }
  key(e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); this.go(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); this.go(-1); }
  }
  render({ images, caption, word }) {
    const n = images.length, cur = this.state.cur;
    return html`<figure class="w-wide deckwrap">
      <div class="deck" tabindex="0" role="group" aria-roledescription="carousel" aria-label=${'plate ' + (cur + 1) + ' of ' + n + '. use the arrow keys or tap to turn'}
        onPointerDown=${(e) => this.down(e)} onPointerUp=${(e) => this.up(e)} onPointerCancel=${() => { this.x0 = null; }} onKeyDown=${(e) => this.key(e)}>
        ${images.map((src, i) => {
          let d = (i - cur + n) % n; // 0 = on top, 1, 2 … underneath
          const gone = d === n - 1 && n > 2; // the one just turned away
          const t = this.tilt[i];
          let tf, z, op = 1;
          if (d === 0) { tf = 'translate(0,0) rotate(' + (t * 0.35).toFixed(2) + 'deg)'; z = n + 1; }
          else if (gone) { tf = 'translate(-118%, 4%) rotate(-14deg)'; z = n + 2; op = 0; }
          else { const k = Math.min(d, 3); tf = 'translate(' + (k * 12) + 'px,' + (k * -9) + 'px) rotate(' + t.toFixed(2) + 'deg) scale(' + (1 - k * 0.035).toFixed(3) + ')'; z = n - d; op = d > 3 ? 0 : 1; }
          return html`<div class=${'dcard' + (d === 0 ? ' top' : '')} style=${'transform:' + tf + ';z-index:' + z + ';opacity:' + op} aria-hidden=${d === 0 ? 'false' : 'true'}>
            <img src=${src} alt=${d === 0 ? 'plate ' + (i + 1) : ''} loading=${i < 3 ? 'eager' : 'lazy'} draggable="false" />
          </div>`;
        })}
      </div>
      <div class="dctl">
        <button type="button" aria-label="previous plate" onClick=${() => this.go(-1)}>←</button>
        <span class="dcount">${word ? word + ' ' : ''}${cur + 1} / ${n}</span>
        <button type="button" aria-label="next plate" onClick=${() => this.go(1)}>→</button>
      </div>
      <${Cap} text=${caption} />
    </figure>`;
  }
}

// photos that crossfade one into the next on the page; they hold still while the mouse is over them
class Slides extends Component {
  // with "arrows" set, the photos change only when a visitor presses the blue arrows (or the arrow keys);
  // otherwise they crossfade on their own and hold still while the mouse is over them
  componentDidMount() {
    if (this.props.b.arrows) return;
    let still = false;
    try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    const ms = Math.max(2, +this.props.b.seconds || 5) * 1000;
    if (!still) this.t = setInterval(() => { if (!document.hidden && !this.hold) this.setState({ i: ((this.state.i || 0) + 1) % this.list().length }); }, ms);
  }
  componentWillUnmount() { clearInterval(this.t); }
  list() { return (this.props.b.images || []).map((x) => (x && typeof x === 'object') ? x.image : x).filter(Boolean); }
  go(d) { const n = this.list().length; this.setState({ i: (((this.state.i || 0) + d) % n + n) % n }); }
  // the frame takes the shape of the widest photo, so a taller photo never leaves a gap above and below the others
  seen(ev) { const im = ev.target, r = im.naturalWidth / im.naturalHeight; if (r && r > (this.state.ar || 0)) this.setState({ ar: r }); }
  render({ b }, { i = 0, ar }) {
    const list = this.list();
    if (!list.length) return null;
    const arrows = !!b.arrows && list.length > 1;
    const key = (e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); this.go(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); this.go(1); } };
    return html`<figure class=${'w-text slides' + (arrows ? ' arrows' : '') + (b.tight ? ' tight' : '')} onMouseEnter=${() => { this.hold = true; }} onMouseLeave=${() => { this.hold = false; }} onKeyDown=${arrows ? key : null} aria-roledescription=${arrows ? 'carousel' : null}>
      <div class="sl-stack" style=${ar ? 'aspect-ratio: ' + ar.toFixed(4) : ''}>${list.map((src, k) => html`<img class=${k === i ? 'on' : ''} src=${src} alt=${k === i ? (b.alt || '') : ''} onLoad=${(e) => this.seen(e)} />`)}</div>
      ${arrows ? html`<button type="button" class="sl-arr sl-prev" aria-label="previous photo" onClick=${() => this.go(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 L7 12 L15 20" /></svg></button>
        <button type="button" class="sl-arr sl-next" aria-label="next photo" onClick=${() => this.go(1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 L17 12 L9 20" /></svg></button>
        <p class="sl-count" aria-live="polite">${i + 1} / ${list.length}</p>` : null}
      <${Cap} text=${b.caption} />
    </figure>`;
  }
}

// a black bar with a white waveform that keeps moving like a live current (moving on laptops; a still trace on phones)
class Wave extends Component {
  componentDidMount() {
    const c = this.base.querySelector('canvas'), ctx = c.getContext('2d');
    const seed = Math.random() * 1000, live = motifWanted();
    let w = 0, h = 0, seen = true;
    const size = () => { const r = Math.min(window.devicePixelRatio || 1, 1.5); w = c.clientWidth; h = c.clientHeight; c.width = w * r; c.height = h * r; ctx.setTransform(r, 0, 0, r, 0, 0); };
    const y = (x, t, k) => {
      const u = x / w;
      const env = 0.55 + 0.45 * Math.sin(u * 5.3 + t * 0.9 + seed) * Math.sin(u * 2.1 - t * 0.37 + k);
      // pointed (triangle) waves, cubed, so the peaks and troughs come to sharp spikes
      const sp = (v) => { const tr = (2 / Math.PI) * Math.asin(Math.sin(v)); return tr * tr * tr; };
      const raw = 0.5 * sp(u * 38 - t * 6.1 + k) + 0.3 * sp(u * 91 + t * 9.7 + seed) + 0.2 * sp(u * 211 - t * 15.3 + k * 2);
      return h / 2 + (h * 0.48) * env * Math.tanh(raw * 2.8);
    };
    const draw = (t) => {
      ctx.clearRect(0, 0, w, h);
      [[0.18, 3.2, 1.7], [0.95, 1.4, 0]].forEach(([a, lw, k]) => {
        ctx.beginPath(); ctx.strokeStyle = 'rgba(255,255,255,' + a + ')'; ctx.lineWidth = lw;
        for (let x = 0; x <= w; x += 1.5) { const v = y(x, t, k); x ? ctx.lineTo(x, v) : ctx.moveTo(x, v); }
        ctx.stroke();
      });
    };
    size(); draw(0);
    this.onResize = () => { size(); draw((performance.now() / 1000)); };
    window.addEventListener('resize', this.onResize);
    if (!live) return;
    this.io = new IntersectionObserver((e) => { seen = e[0].isIntersecting; }); this.io.observe(c);
    const loop = (ms) => { if (seen && !document.hidden) draw(ms / 1000); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  }
  componentWillUnmount() { cancelAnimationFrame(this.raf); if (this.io) this.io.disconnect(); window.removeEventListener('resize', this.onResize); }
  render({ b }) { return html`<div class=${'w-full wavebar' + (b.tight ? ' tight' : '')} aria-hidden="true"><canvas></canvas></div>`; }
}

// "scene" blocks: a full-width photo or looping clip that stays behind the blocks after it while they scroll past,
// until the next scene takes over
function scenes(blocks) {
  const out = [{ scene: null, items: [] }];
  blocks.forEach((b, i) => { if (b.type === 'scene') out.push({ scene: b, items: [] }); else out[out.length - 1].items.push([b, i]); });
  return out.filter((g) => g.scene || g.items.length);
}
// a block marked "beside" sits to the right of the block before it on laptops (stacked on phones)
const prevType = (out, items, k) => (items[k - 1] && items[k - 1][0].type) || '';
const seq = (items) => items.reduce((out, it, k) => {
  const last = out[out.length - 1];
  if (it[0].beside && k > 0 && last && !last.duo) { const prev = out.pop(); out.push({ duo: true, parts: [prev.el, one(it)], el: html`<div class=${'duo' + (it[0].type === 'bandcamp' || it[0].type === 'image' ? ' fix-r' : '') + (prevType(out, items, k) === 'image' ? ' img-l' : '') + (it[0].spread ? ' spread' : '')}>${prev.el}${one(it)}</div>` }); }
  // a third block marked "beside" joins them: a column either side of the middle one (stacked on phones)
  else if (it[0].beside && last && last.duo && last.parts && last.parts.length === 2) { out.pop(); const p = [...last.parts, one(it)]; out.push({ duo: true, parts: p, el: html`<div class="duo trio">${p}</div>` }); }
  else out.push({ el: one(it) });
  return out;
}, []).map((x) => x.el);
const one = ([b, i]) => b.anchor ? html`<div class="anchor" id=${b.anchor}><${Block} b=${b} i=${i} /></div>` : html`<${Block} b=${b} i=${i} />`;
// phones (iPhones especially) only autoplay a clip that is muted as an attribute, so it is set by hand
// Safari is fussier: it only autoplays a clip that is already muted and inline when it starts loading, and calling
// play() too early (before the clip is on the page) can switch its autoplay off. so: mute first, then try to play
// once it is on the page and has something to show, and again on the visitor's first touch, scroll or key
// (iPhones in Low Power Mode allow it then)
const QUIET = new Set();
// if the browser refuses to autoplay at all (Safari's low power mode, or autoplay turned off for the site), a muted
// video would sit there with a play button: swap it for its still picture instead, so there's never a button to press
const stillFor = (el) => {
  if (!el.poster || !el.isConnected || el._still) return;
  el._still = true;
  const img = document.createElement('img');
  img.src = el.poster; img.alt = ''; img.className = el.className; img.setAttribute('aria-hidden', 'true');
  const st = el.getAttribute('style'); if (st) img.setAttribute('style', st);
  QUIET.delete(el); el.replaceWith(img);
};
const tryPlay = (el) => { if (el && el.isConnected && el.paused) { const p = el.play(); if (p && p.catch) p.catch((e) => { if (e && e.name === 'NotAllowedError') stillFor(el); }); } };
const wake = () => QUIET.forEach((el) => { if (!el.isConnected) QUIET.delete(el); else tryPlay(el); });
['touchstart', 'pointerdown', 'scroll', 'keydown'].forEach((ev) => window.addEventListener(ev, wake, { passive: true }));
const quietPlay = (el) => {
  if (!el || el._quiet) return;
  el._quiet = true;
  el.muted = true; el.defaultMuted = true; el.playsInline = true;
  el.setAttribute('muted', ''); el.setAttribute('playsinline', ''); el.setAttribute('webkit-playsinline', '');
  QUIET.add(el);
  ['loadeddata', 'canplay'].forEach((ev) => el.addEventListener(ev, () => tryPlay(el)));
  requestAnimationFrame(() => requestAnimationFrame(() => tryPlay(el)));
  setTimeout(() => tryPlay(el), 600);
};
function Scene({ s, top, children }) {
  return html`<section class=${'scene w-full' + (top ? ' top' : '')}>
    <div class="scene-bg" aria-hidden="true">${s.video ? html`<video ref=${quietPlay} src=${s.video} poster=${s.image || ''} autoplay muted loop playsinline preload="auto"></video>` : s.image ? html`<img src=${s.image} alt="" loading=${top ? 'eager' : 'lazy'} />` : null}</div>
    <div class="scene-in">${children}</div>
  </section>`;
}

// a video inside half of a split block: its thumbnail first, the player after a press
class HalfVideo extends Component {
  render({ url, title }) {
    const src = videoSource(url);
    return html`<div class="above hvid">${this.state.on
      ? html`<iframe src=${src.embed} title=${title || 'video'} allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`
      : html`<button type="button" aria-label=${'play video' + (title ? ': ' + title : '')} onClick=${() => this.setState({ on: true })}>
          ${src.thumb ? html`<img src=${src.thumb} alt="" loading="lazy" />` : null}
          <span class="play"><svg width="24" height="24" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.8 1.8 L12 7 L3.8 12.2 Z" fill="#D6B25E"></path></svg></span>
        </button>`}</div>`;
  }
}

// lines that start misted and come into focus when they scroll into view
// lyrics shown one verse at a time over a photo: verses are separated by a blank line; it moves on by itself
// (slowly) until the reader taps, then follows the taps / dots / arrow keys
class Verses extends Component {
  constructor(p) { super(p); this.state = { k: 0, held: false }; }
  componentDidMount() {
    this.io = new IntersectionObserver((es) => { this.seen = es.some((e) => e.isIntersecting); }, { threshold: 0.4 });
    if (this.el) this.io.observe(this.el);
    this.t = setInterval(() => { if (this.seen && !this.state.held && !document.hidden) this.go(1, false); }, (this.props.b.seconds || 9) * 1000);
  }
  componentWillUnmount() { clearInterval(this.t); if (this.io) this.io.disconnect(); }
  verses() { return String(this.props.b.text || '').split(/\r?\n\s*\r?\n/).map((v) => v.trim()).filter(Boolean); }
  go(d, user) { const n = this.verses().length; if (!n) return; this.setState({ k: (this.state.k + d + n) % n, held: this.state.held || user }); }
  render({ b }) {
    const vs = this.verses(); if (!vs.length) return null;
    const { k } = this.state;
    return html`<figure class=${'w-full verses' + (b.image ? '' : ' noimg') + (b.tight ? ' tight' : '')} ref=${(el) => { this.el = el; }}>
      ${b.image ? html`<img class="vs-img" src=${b.image} alt="" loading="lazy" style=${'object-position: ' + (focus[b.focus] || 'center')} />` : html`<${Flecks} list=${cachedFlecks('verses', 1)} />`}
      <button class="vs-stage" type="button" onClick=${() => this.go(1, true)} onKeyDown=${(e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); this.go(-1, true); } if (e.key === 'ArrowRight') { e.preventDefault(); this.go(1, true); } }} aria-label="next verse">
        ${vs.map((v, j) => html`<p class=${'vs-v' + (j === k ? ' on' : '')} aria-hidden=${j === k ? 'false' : 'true'}>${v}</p>`)}
      </button>
      <div class="vs-dots">${vs.map((v, j) => html`<button type="button" class=${j === k ? 'on' : ''} aria-label=${'verse ' + (j + 1)} onClick=${() => this.setState({ k: j, held: true })}></button>`)}</div>
      ${b.by ? html`<figcaption class="vs-by">${b.by}</figcaption>` : null}
    </figure>`;
  }
}
class Mist extends Component {
  // checked on every scroll (not an observer), so it behaves the same on every phone and browser:
  // the mist lifts gradually as the lyric approaches the centre of the screen, and returns as it leaves
  componentDidMount() {
    const el = this.base;
    let queued = false;
    this.check = () => {
      queued = false;
      const r = el.getBoundingClientRect(), h = window.innerHeight || document.documentElement.clientHeight;
      // gradual: fully clear only near the centre of the screen, thickening smoothly towards the edges
      const d = Math.abs(r.top + r.height / 2 - h / 2) / h; // 0 at the centre, 0.5 at the top or bottom edge
      const k = Math.min(1, Math.max(0, (d - 0.07) / 0.33)); // clear within ~7% of centre, full mist by ~40%
      const e = k * k * (3 - 2 * k); // ease
      el.style.filter = el.style.webkitFilter = 'blur(' + (e * 9).toFixed(2) + 'px)';
      el.style.opacity = (1 - e * 0.72).toFixed(3);
    };
    this.onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(this.check); } };
    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('resize', this.onScroll);
    this.check();
  }
  componentWillUnmount() {
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('resize', this.onScroll);
  }
  render({ text }) { return html`<p class="mist">“${text}”</p>`; }
}

// a falling of small almonds behind a closing line
const ALMONDS = Array.from({ length: 22 }, (_, k) => ({ x: (k * 37 + 11) % 100, d: 7 + ((k * 13) % 9), delay: -((k * 5.3) % 14), s: 0.6 + ((k * 7) % 6) / 10, r: (k * 47) % 360 }));

// a letter from a listener: long ones fold, with "keep reading" (and "up ↑" to fold again)
class Letter extends Component {
  render({ v }) {
    const long = (v.text || '').length > 420;
    const open = this.state.open || !long;
    return html`<figure class=${'vletter' + (open ? '' : ' folded')}>
      <blockquote class="vtext">“${v.text}”</blockquote>
      ${long ? html`<button type="button" class="vmore" aria-expanded=${open ? 'true' : 'false'} onClick=${() => this.setState({ open: !this.state.open })}>${open ? 'up \u2191' : 'keep reading'}</button>` : null}
      <figcaption class="vwho"><b>${v.by}</b>${v.where ? html`, ${v.where}` : null}</figcaption>
    </figure>`;
  }
}

// --- talks: an audio player with chapters and a transcript that follows along ---
const toSec = (t) => {
  const p = String(t || '').trim().replace(',', '.').split(':').map(Number);
  if (p.some(isNaN)) return null;
  return p.reduce((a, x) => a * 60 + x, 0);
};
const clock = (sec) => {
  sec = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, x = String(sec % 60).padStart(2, '0');
  return h ? h + ':' + String(m).padStart(2, '0') + ':' + x : m + ':' + x;
};
// a talk starting pauses the music strip, so the two don't play over each other
const quietStrip = () => { const b = document.querySelector('#strip .pp[aria-label="pause music"]'); if (b) b.click(); };
// reads .vtt or .srt subtitles (what Whisper / MacWhisper export) into timed lines
function parseCues(txt) {
  const out = [];
  String(txt || '').replace(/\r/g, '').split(/\n\s*\n/).forEach((block) => {
    const lines = block.split('\n').filter((l) => l.trim() !== '');
    const k = lines.findIndex((l) => l.includes('-->'));
    if (k < 0) return;
    const [a, z] = lines[k].split('-->').map((t) => toSec(t.trim().split(/\s+/)[0]));
    const text = lines.slice(k + 1).join(' ').replace(/<[^>]+>/g, '').trim();
    if (a != null && text) out.push({ a, z: z == null ? a : z, text });
  });
  return out;
}
class Listen extends Component {
  constructor(p) {
    super(p);
    this.state = { cues: null, open: true, cur: -1, ch: -1 };
  }
  componentDidMount() {
    const b = this.props.b;
    // a timed transcript (.srt / .vtt) follows along; plain text (e.g. copied from Voice Memos) is simply shown to read
    if (b.cues && !/-->/.test(b.cues)) this.setState({ plain: String(b.cues).trim().split(/\n\s*\n|\n/).filter((x) => x.trim()) });
    else if (b.cues) this.setState({ cues: parseCues(b.cues) });
    else if (b.transcript) fetch(b.transcript).then((r) => (r.ok ? r.text() : '')).then((t) => this.setState({ cues: parseCues(t) })).catch(() => {});
  }
  chapters() {
    return (this.props.b.chapters || []).map((c) => ({ at: toSec(c.time), label: c.label })).filter((c) => c.at != null && c.label).sort((x, y) => x.at - y.at);
  }
  seek(t) {
    const a = this.audio; if (!a) return;
    const go = () => { try { a.currentTime = t; } catch (e) {} this.tick(); };
    if (a.readyState >= 1) go(); else a.addEventListener('loadedmetadata', go, { once: true });
    const p = a.play(); if (p && p.catch) p.catch(() => {});
  }
  tick() {
    const a = this.audio; if (!a) return;
    const t = a.currentTime;
    const cues = this.state.cues || [];
    let cur = -1;
    for (let i = 0; i < cues.length; i++) { if (cues[i].a <= t + 0.05) cur = i; else break; }
    const chs = this.chapters();
    let ch = -1;
    for (let i = 0; i < chs.length; i++) { if (chs[i].at <= t + 0.05) ch = i; else break; }
    if (cur !== this.state.cur || ch !== this.state.ch) this.setState({ cur, ch }, () => this.follow());
  }
  follow() {
    // keep the spoken line in view inside the transcript box only (the page itself never jumps)
    const box = this.box; if (!box || !this.state.open || Date.now() < (this.hold || 0)) return;
    const el = box.querySelector('.tl.on'); if (!el) return;
    const top = el.offsetTop - box.clientHeight * 0.35;
    box.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }
  render({ b }) {
    const { cues, open, cur, ch } = this.state;
    const chs = this.chapters();
    return html`<div class="w-text listen">
      ${chs.length ? html`<ol class="chap">${chs.map((c, i) => html`<li><button type="button" class=${i === ch ? 'on' : ''} onClick=${() => this.seek(c.at)}><span class="ct">${clock(c.at)}</span>${c.label}</button></li>`)}</ol>` : null}
      <div class="aud">${b.title ? html`<span>${b.title}</span>` : null}<audio ref=${(el) => { this.audio = el; }} src=${b.file || b.url} controls preload="metadata" onPlay=${quietStrip} onTimeUpdate=${() => this.tick()} onSeeked=${() => this.tick()}></audio></div>
      ${open && this.state.plain ? html`<div class="tbox plain">${this.state.plain.map((t) => html`<p>${t}</p>`)}</div>` : null}
      ${open && cues ? html`<div class="tbox" ref=${(el) => { this.box = el; }} onWheel=${() => { this.hold = Date.now() + 4000; }} onTouchMove=${() => { this.hold = Date.now() + 4000; }}>
          ${cues.map((c, i) => html`<button type="button" class=${'tl' + (i === cur ? ' on' : i < cur ? ' past' : '')} onClick=${() => this.seek(c.a)}><span class="ct">${clock(c.a)}</span>${c.text}</button>`)}
        </div>` : null}
      ${this.state.plain ? html`<button type="button" class="tbtn" aria-expanded=${open ? 'true' : 'false'} onClick=${() => this.setState({ open: !open })}>${open ? 'hide the words' : 'read the words'}</button>` : null}
      ${cues && cues.length ? html`<button type="button" class="tbtn" aria-expanded=${open ? 'true' : 'false'} onClick=${() => this.setState({ open: !open }, () => this.follow())}>${open ? 'hide the words' : 'follow along'}</button>` : null}
    </div>`;
  }
}

// ---- the record crate: sleeves you pull out and play; SoundCloud plays the sound underneath, behind the site's own controls ----
const scTrack = (u) => { const m = String(u || '').match(/https:\/\/(?:www\.|m\.)?soundcloud\.com\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+/); return m ? m[0].replace(/\/\/(www|m)\./, '//') : ''; };
const mixSlug = (t) => String(t || '').toLowerCase().replace(/\[[^\]]*\]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
let scApi = null;
const loadSC = () => scApi || (scApi = new Promise((ok, no) => {
  if (window.SC && window.SC.Widget) return ok(window.SC);
  const s = document.createElement('script'); s.src = 'https://w.soundcloud.com/player/api.js';
  s.onload = () => ok(window.SC); s.onerror = () => { scApi = null; no(); }; document.head.appendChild(s);
}));
const mixName = (t) => String(t || '').replace(/\s*\[[^\]]*\]\s*/g, ' ').trim(); // the date in [brackets] is shown on its own, so not in the name
const SLEEVE = ['#1E2B55', '#DDA0B4', '#E3C47E', '#A8D5BA', '#2E4A8C'];
class Crate extends Component {
  constructor(p) {
    super(p); this.state = { sel: -1, peek: -1, playing: false, pos: 0, dur: 0, ready: false, fallback: false, give: false, giveIn: false };
    // the support note only appears after five minutes of listening (and stays for that listener on later visits)
    try { if (localStorage.getItem('ym-crate-give') === '1') this.state.give = this.state.giveIn = true; } catch (e) {}
    this.heard = 0;
    // a fresh order every time the page loads, like flicking through a bin
    const list = (p.b.items || []).filter((m) => m && scTrack(m.url));
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    this.order = list;
    // on phones and tablets every tap plays straight away (browsing while listening is a laptop thing)
    // (a laptop with a touch screen still has a trackpad or mouse, so it counts as a laptop)
    try { this.touch = window.matchMedia('(hover: none) and (pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches; } catch (e) { this.touch = false; }
  }
  componentDidMount() {
    this.ear = setInterval(() => { this.listenTick(); if ((this.tick = (this.tick || 0) + 1) % 2 === 0) this.syncState(); }, 1000);
    const h = decodeURIComponent((location.hash || '').slice(1));
    const i = this.mixes().findIndex((m) => mixSlug(m.title) === h);
    if (i >= 0) { this.fromLink = true; this.pick(i, false); setTimeout(() => { const el = this.base && this.base.querySelector('.crate-deck'); if (el) el.scrollIntoView({ block: 'center' }); }, 300); }
  }
  componentDidUpdate(_, prev) {
    // bring the pulled-out sleeve to the middle of the crate row (sideways only, so the page itself doesn't jump)
    if (prev.sel !== this.state.sel && this.base) {
      const row = this.base.querySelector('.crate-row'), el = row && row.querySelectorAll('.sleeve')[this.state.sel];
      if (row && el) {
        // the record slides out where it stands; the row only moves if the sleeve or its vinyl would be cut off at an edge
        const left = el.offsetLeft - 12, right = el.offsetLeft + el.offsetWidth * 1.42 + 12;
        const view0 = row.scrollLeft, view1 = view0 + row.clientWidth;
        let to = null;
        if (this.fromLink) { to = el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2; this.fromLink = false; }
        else if (right > view1) to = Math.min(left, right - row.clientWidth);
        else if (left < view0) to = left;
        if (to !== null) row.scrollTo({ left: to, behavior: 'smooth' });
      }
    }
  }
  componentWillUnmount() { try { this.w && this.w.pause(); } catch (e) {} clearTimeout(this.guard); clearTimeout(this.guard2); clearInterval(this.ear); }
  listenTick() {
    if (!this.state.playing || this.state.give) return;
    this.heard += 1;
    if (this.heard >= 300) {
      this.setState({ give: true });
      try { localStorage.setItem('ym-crate-give', '1'); } catch (e) {}
      requestAnimationFrame(() => requestAnimationFrame(() => this.setState({ giveIn: true }))); // start hidden, then fade in
    }
  }
  mixes() { return this.order; }
  pick(i, play) {
    const m = this.mixes()[i]; if (!m) return;
    if (i === this.state.sel) { this.setState({ peek: -1 }); if (play) this.toggle(); return; }
    try { this.w && this.w.pause(); } catch (e) {}
    this.w = null; this.wantPlay = !!play && !this.touch; // phones: the record comes out paused, and the listener presses play
    this.setState({ sel: i, peek: -1, playing: false, pos: 0, dur: 0, ready: false, fallback: false });
    try { history.replaceState(history.state, '', '#' + mixSlug(m.title)); } catch (e) {}
  }
  // laptops and phones: while a record is playing, tapping another only lets you look at it
  // (a see-through vinyl appears in its sleeve and its notes show, paused) while the first keeps playing.
  // tap it again, or press play, and it slides out and plays.
  tap(i) {
    const { sel, peek } = this.state;
    if (sel < 0 || !this.started || !this.state.playing) return this.pick(i, true);
    if (i === sel) { if (peek >= 0) this.setState({ peek: -1 }); else this.toggle(); return; }
    if (i === peek) return this.pick(i, true);
    this.setState({ peek: i });
  }
  frame(el) {
    if (!el || el === this.iframe) return;
    this.iframe = el;
    loadSC().then((SC) => {
      const w = SC.Widget(el); this.w = w; const E = SC.Widget.Events;
      w.bind(E.READY, () => { w.getDuration((d) => this.setState({ dur: d / 1000, ready: true })); if (this.wantPlay) { this.wantPlay = false; this.play(); } });
      w.bind(E.PLAY, () => { clearTimeout(this.guard); quietStrip(); this.started = true; this.setState({ playing: true }); });
      w.bind(E.PAUSE, () => this.setState({ playing: false }));
      w.bind(E.FINISH, () => this.setState({ playing: false, pos: 0 }));
      w.bind(E.PLAY_PROGRESS, (e) => { this.started = true; if (!this.dragging) this.setState({ pos: e.currentPosition / 1000, playing: true }); });
    }).catch(() => this.setState({ fallback: true }));
  }
  play() {
    if (!this.w) { this.wantPlay = true; return; }
    const w = this.w;
    w.play();
    // phones can be slow to start, or ignore the first request: check, ask once more, and only then show SoundCloud's own player
    clearTimeout(this.guard); clearTimeout(this.guard2);
    this.guard = setTimeout(() => { if (this.w === w) w.isPaused((p) => { if (p) w.play(); }); }, 1500);
    if (!this.touch) this.guard2 = setTimeout(() => { if (this.w === w) w.isPaused((p) => { if (p && !this.state.playing) this.setState({ fallback: true }); }); }, 6000); // phones never show SoundCloud's own player
  }
  // ask the player itself whether it's playing, rather than trusting our last guess (phones sometimes drop the pause/play messages)
  toggle() {
    const w = this.w;
    if (!w) { this.play(); return; }
    w.isPaused((p) => { if (p) this.play(); else { clearTimeout(this.guard); clearTimeout(this.guard2); w.pause(); this.setState({ playing: false }); } });
  }
  syncState() {
    const w = this.w;
    if (!w || this.state.fallback) return;
    w.isPaused((p) => { if (this.w === w && p === this.state.playing) this.setState({ playing: !p }); });
  }
  seek(v) { const s = +v; this.setState({ pos: s }); try { this.w && this.w.seekTo(s * 1000); } catch (e) {} }
  render({ b }) {
    const mixes = this.mixes(); if (!mixes.length) return null;
    const { sel, peek, playing, pos, dur, ready, fallback } = this.state;
    const m = mixes[sel];
    const looking = peek >= 0 && peek !== sel;
    const shown = looking ? mixes[peek] : m; // the notes under the crate: the record you're looking at, or the one playing
    const src = m ? 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(scTrack(m.url)) + '&auto_play=false&color=%231e2b55&hide_related=true&show_comments=false&show_user=false&show_reposts=false&show_teaser=false&visual=false' : '';
    return html`<div class="w-wide crate">
      <p class="crate-hint">pick a record (slide right/left for more)</p>
      <div class="crate-row" role="list">${mixes.map((x, i) => html`<button role="listitem" class=${'sleeve' + (i === sel ? ' out' : '') + (i === sel && playing && !this.touch ? ' spin' : '') + (looking && i === peek ? ' peek' : '')} style=${'--r:' + ((i % 3) - 1) * 2.2 + 'deg;--c:' + SLEEVE[i % SLEEVE.length]} onClick=${() => this.tap(i)} aria-pressed=${i === sel ? 'true' : 'false'} aria-label=${(sel >= 0 && this.started && i !== sel && i !== peek ? 'look at ' : 'play ') + mixName(x.title)}>
        <span class="disc" aria-hidden="true"><i></i></span>
        <span class="cover">${x.art ? html`<img src=${x.art} alt="" loading="lazy" />` : html`<span class="ctitle">${mixName(x.title)}</span>`}<span class="ghost" aria-hidden="true"></span></span>
      </button>`)}</div>
      ${m ? html`<div class="crate-deck">
        <div class="cd-head"><p class="cd-t">${mixName(shown.title)}</p><p class="cd-d">${[shown.date, shown.length].filter(Boolean).join(' · ')}</p></div>
        ${shown.line ? html`<p class="cd-l">${shown.line}</p>` : null}
        ${shown.credit ? html`<p class="cd-cr">${shown.credit}</p>` : null}
        ${looking ? html`<div class="cd-play">
          <button class="cd-btn" onClick=${() => this.pick(peek, true)} aria-label=${'play ' + mixName(shown.title)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg></button>
          <input class="cd-bar" type="range" min="0" max="1" value="0" disabled aria-hidden="true" style="--p:0%" />
        </div>` : null}
        <div class=${'cd-play' + (fallback || looking ? ' hide' : '')}>
          <button class="cd-btn" onClick=${() => this.toggle()} aria-label=${playing ? 'pause' : 'play'}>${playing ? html`<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>` : html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>`}</button>
          <input class="cd-bar" type="range" min="0" max=${dur || 1} step="1" value=${pos} disabled=${!ready} aria-label="position in the mix" style=${'--p:' + (dur ? (pos / dur) * 100 : 0) + '%'} onPointerDown=${() => { this.dragging = true; }} onPointerUp=${() => { this.dragging = false; }} onInput=${(e) => this.setState({ pos: +e.target.value })} onChange=${(e) => { this.dragging = false; this.seek(e.target.value); }} />
          <span class="cd-time">${clock(Math.floor(pos))}${dur ? ' / ' + clock(Math.floor(dur)) : ''}</span>
        </div>
        <iframe key=${m.url} ref=${(el) => this.frame(el)} class=${'cd-sc' + (fallback && !looking ? ' show' : '')} src=${src} title=${m.title} allow="autoplay" tabindex=${fallback ? 0 : -1} aria-hidden=${fallback ? 'false' : 'true'}></iframe>
        <p class="cd-src">DJ Set by Yusuf Misdaq</p>
      </div>` : null}
      ${b.support && this.state.give ? html`<div class=${'crate-give' + (this.state.giveIn ? ' in' : '')}>
        ${b.support.title ? html`<p class="cg-t">${b.support.title}</p>` : null}
        ${b.support.text ? html`<p class="cg-x">${b.support.text}</p>` : null}
        <div class="cg-ways">
          ${b.support.venmo ? html`<a class="cg-v" href=${'https://venmo.com/u/' + String(b.support.venmo).replace(/^@/, '')} target="_blank" rel="noopener">venmo <b>@${String(b.support.venmo).replace(/^@/, '')}</b></a>` : null}
          ${b.support.eth ? html`<button class="cg-e" onClick=${() => { try { navigator.clipboard.writeText(b.support.eth); this.setState({ copied: true }); setTimeout(() => this.setState({ copied: false }), 2200); } catch (e) {} }} aria-label="copy the ethereum address"><span>eth</span><code>${b.support.eth}</code><em>${this.state.copied ? 'copied ✓' : 'tap to copy'}</em></button>` : null}
        </div>
      </div>` : null}
    </div>`;
  }
}
// --- the timeline: one chunky hand-drawn cream line down the page, an arrow out to each moment,
// and the quotes, photos and flyers pinned beside it as cards and post-its of different sizes ---
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const f1 = (n) => n.toFixed(1);
// a smooth closed ribbon through points down each edge, with rounded ends: a marker line, thick and thin
function ribbon(h, cx, hw, seed) {
  const r = rng(seed), L = [], R = [], mid = [];
  let wob = 0;
  for (let y = hw; ; y += 44) {
    const yy = Math.min(y, h - hw);
    wob = wob * 0.55 + (r() - 0.5) * hw * 0.55;
    const w = hw * (0.8 + r() * 0.38);
    L.push([cx + wob - w, yy]); R.push([cx + wob + w, yy]); mid.push([cx + wob, yy, w]);
    if (yy >= h - hw) break;
  }
  const run = (pts) => { let d = ''; for (let k = 1; k < pts.length - 1; k++) d += ` Q${f1(pts[k][0])} ${f1(pts[k][1])} ${f1((pts[k][0] + pts[k + 1][0]) / 2)} ${f1((pts[k][1] + pts[k + 1][1]) / 2)}`; const e = pts[pts.length - 1]; return d + ` L${f1(e[0])} ${f1(e[1])}`; };
  const Rr = R.slice().reverse(), lb = L[L.length - 1], rb = R[R.length - 1], lt = L[0], rt = R[0];
  const d = `M${f1(lt[0])} ${f1(lt[1])}` + run(L)
    + ` C${f1(lb[0])} ${f1(lb[1] + hw * 1.3)} ${f1(rb[0])} ${f1(rb[1] + hw * 1.1)} ${f1(rb[0])} ${f1(rb[1])}`
    + run(Rr) + ` C${f1(rt[0])} ${f1(rt[1] - hw * 1.2)} ${f1(lt[0])} ${f1(lt[1] - hw * 1.3)} ${f1(lt[0])} ${f1(lt[1])} Z`;
  return { d, mid };
}
// sharp little apostrophe-ish specks of light gold inside the line, like the spots on a cartoon animal
const SPECK = 'M0 -5 C2.8 -5.2 3.6 -1.4 1.9 1.6 L-0.6 7.6 L0.1 2.3 C-2.6 1.5 -2.8 -4.8 0 -5 Z';
function specks(mid, every, seed) {
  const r = rng(seed), out = [];
  if (mid.length < 2) return out;
  const top = mid[0][1], bot = mid[mid.length - 1][1];
  for (let y = top + 10; y < bot - 10; y += every * (0.6 + r() * 0.8)) {
    const k = Math.min(mid.length - 2, Math.floor((y - top) / 44)), a = mid[k], b = mid[k + 1], t = (y - a[1]) / (b[1] - a[1] || 1);
    const cx = a[0] + (b[0] - a[0]) * t, w = a[2] + (b[2] - a[2]) * t;
    out.push({ x: cx + (r() * 2 - 1) * w * 0.62, y, s: 0.75 + r() * 0.9, a: (r() * 80 - 40) + (r() < 0.3 ? 180 : 0), c: r() < 0.6 ? '#E3C47E' : '#D6B25E' });
  }
  return out;
}
// a vine growing out of the line to each moment, like a pothos: a tapering stem that dips and lifts,
// a couple of heart-shaped leaves, and a curled tendril at the tip. its outline merges with the line's.
const LEAF = 'M0 0 C-4.5 -9 4 -16.5 13 -14.5 C21.5 -12.5 29 -4.5 34 1.5 C27 5.5 20.5 13.5 11.5 13 C3 12.5 -3.8 7 0 0 Z';
function vine(x0, y0, x1, y1, w0, seed, leaves) {
  const r = rng(seed), dir = x1 > x0 ? 1 : -1, L = Math.abs(x1 - x0);
  const c1 = [x0 + dir * L * 0.3, y0 + 18 + r() * 26], c2 = [x0 + dir * L * 0.66, y1 - 26 - r() * 22];
  const P = (t) => { const u = 1 - t; return [u * u * u * x0 + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * x1, u * u * u * y0 + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * y1]; };
  const tan = (t) => { const a = P(Math.max(0, t - 0.01)), b = P(Math.min(1, t + 0.01)); const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const A = [], B = [], N = 20;
  for (let k = 0; k <= N; k++) { const t = k / N, p = P(t), [dx, dy] = tan(t), w = w0 * Math.pow(1 - t, 0.85) + 1.4; A.push([p[0] - dy * w, p[1] + dx * w]); B.push([p[0] + dy * w, p[1] - dx * w]); }
  const run = (pts) => { let d = ''; for (let k = 1; k < pts.length - 1; k++) d += ` Q${f1(pts[k][0])} ${f1(pts[k][1])} ${f1((pts[k][0] + pts[k + 1][0]) / 2)} ${f1((pts[k][1] + pts[k + 1][1]) / 2)}`; const e = pts[pts.length - 1]; return d + ` L${f1(e[0])} ${f1(e[1])}`; };
  const stem = `M${f1(A[0][0])} ${f1(A[0][1])}` + run(A) + ` L${f1(B[N][0])} ${f1(B[N][1])}` + run(B.slice().reverse()) + ' Z';
  // the tendril: a little spiral off the tip, winding up or down
  const [tx, ty] = tan(1), a0 = Math.atan2(ty, tx), turn = (r() < 0.5 ? 1 : -1) * dir, R0 = (L < 60 ? 5 : 9) + r() * 5;
  let curl = `M${f1(x1)} ${f1(y1)}`;
  for (let k = 1; k <= 22; k++) { const f = k / 22, ang = a0 + turn * f * Math.PI * 1.9, rad = R0 * (1 - f * 0.78); const cx = x1 + Math.cos(a0 + turn * Math.PI / 2) * R0, cy = y1 + Math.sin(a0 + turn * Math.PI / 2) * R0; curl += ` L${f1(cx + Math.cos(ang - turn * Math.PI / 2) * rad)} ${f1(cy + Math.sin(ang - turn * Math.PI / 2) * rad)}`; }
  // a second, smaller tendril partway along, sometimes
  const tails = [curl];
  if (r() < 0.6) { const t = 0.45 + r() * 0.2, p = P(t), [dx, dy] = tan(t), s = r() < 0.5 ? 1 : -1, nx = -dy * s, ny = dx * s; let d = `M${f1(p[0])} ${f1(p[1])} Q${f1(p[0] + nx * 10 + dx * 6)} ${f1(p[1] + ny * 10 + dy * 6)} ${f1(p[0] + nx * 14 + dx * 14)} ${f1(p[1] + ny * 12 + dy * 14)}`; const ex = p[0] + nx * 14 + dx * 14, ey = p[1] + ny * 12 + dy * 14; d += ` q${f1(nx * 5 + dx * 4)} ${f1(ny * 5 + dy * 4)} ${f1(dx * 2 - nx * 1)} ${f1(dy * 2 - ny * 1)}`; tails.push(d); }
  const lv = [];
  for (let k = 0; k < leaves; k++) {
    const t = leaves === 1 ? 0.5 : 0.2 + k * (0.62 / Math.max(1, leaves - 1)) + r() * 0.06, p = P(t), [dx, dy] = tan(t), side = k % 2 ? 1 : -1;
    const ang = Math.atan2(dy, dx) * 180 / Math.PI + side * (38 + r() * 26), sc = (leaves === 1 ? 0.72 : 1.05) + r() * 0.4;
    lv.push(`translate(${f1(p[0])} ${f1(p[1])}) rotate(${f1(ang)}) scale(${sc.toFixed(2)})`);
  }
  return { stem, tails, lv };
}
const POSTIT = ['#F3E3A0', '#F2C9D4', '#CFE6CF', '#FBF3DC', '#D9E4F2'];
const PAPER = { yellow: '#F3E3A0', pink: '#F2C9D4', mint: '#CFE6CF', cream: '#FBF3DC', blue: '#D9E4F2' };
// a post-it keeps its colour when cards are moved around: chosen, or else picked from its own words
const paperFor = (c) => PAPER[c.colour] || POSTIT[[...String(c.text || '')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % POSTIT.length];
function TlCard({ c, seed }) {
  const r = rng(seed), rot = (r() * 6 - 3).toFixed(2), nudge = Math.round(r() * 18 - 9);
  const size = ' tc-' + (c.size || 'medium');
  const st = `--rot:${rot}deg;--nx:${nudge}%`;
  const by = c.by ? html`<p class="tc-by">— ${c.byLink ? html`<a href=${c.byLink} target="_blank" rel="noopener">${c.by}</a>` : c.by}</p>` : null;
  if (c.kind === 'photo' && c.image) {
    // a series: the first picture big, the rest in a row beneath it; each opens full size
    const more = (c.images || []).filter(Boolean);
    const cap = c.caption ? (c.pull ? html`<blockquote class="tc-pull">${c.caption}</blockquote>` : html`<figcaption>${c.caption}</figcaption>`) : null;
    return html`<figure class=${'tcard tc-photo' + size + (c.pull ? ' has-pull' : '')} style=${st}>
      <button type="button" class="zoom-btn" aria-label=${'see full size' + (c.caption && !c.pull ? ': ' + c.caption : '')} onClick=${() => openZoom(c.image, c.pull ? '' : c.caption, c.alt)}><img src=${c.image} alt=${c.alt || ''} loading="lazy" /></button>
      ${more.length ? html`<div class="tc-series">${more.map((m) => html`<button type="button" class="zoom-btn" aria-label="see full size" onClick=${() => openZoom(m, '', '')}><img src=${m} alt="" loading="lazy" /></button>`)}</div>` : null}
      ${cap}
      ${c.link ? html`<p class="tc-url">${c.linkText ? c.linkText + ': ' : ''}${c.link.replace(/^https?:\/\/(www\.)?/, '')}</p>` : null}
    </figure>`;
  }
  // a flyer: just the printed thing, no polaroid frame
  if (c.kind === 'flyer' && c.image) return html`<figure class=${'tcard tc-flyer' + size} style=${st}>
      <button type="button" class="zoom-btn" aria-label=${'see full size' + (c.caption ? ': ' + c.caption : '')} onClick=${() => openZoom(c.image, c.caption, c.alt)}><img src=${c.image} alt=${c.alt || ''} loading="lazy" /></button>
      ${(c.images || []).filter(Boolean).length ? html`<div class="tc-flyers">${c.images.filter(Boolean).map((m) => html`<button type="button" class="zoom-btn" aria-label="see full size" onClick=${() => openZoom(m, '', '')}><img src=${m} alt="" loading="lazy" /></button>`)}</div>` : null}
      ${c.caption ? html`<figcaption>${c.caption}</figcaption>` : null}
    </figure>`;
  if (c.kind === 'clip' && c.file) return html`<figure class=${'tcard tc-photo' + size} style=${st}><video ref=${quietPlay} src=${c.file} autoplay muted loop playsinline preload="metadata"></video>${c.caption ? html`<figcaption>${c.caption}</figcaption>` : null}</figure>`;
  if (c.kind === 'poster') return html`<figure class=${'tcard tc-poster' + size} style=${st}><p>${c.text}</p>${by}${c.link ? html`<a class="tc-link" href=${c.link} target="_blank" rel="noopener">${c.linkText || 'see more'}</a>` : null}</figure>`;
  return html`<figure class=${'tcard tc-note' + size + (c.loud ? ' tc-loud' : '')} style=${st + ';--paper:' + paperFor(c)}><p>${c.text}</p>${by}</figure>`;
}
class Timeline extends Component {
  componentDidMount() {
    const sec = this.base, rows = sec.querySelector('.tl-rows');
    const measure = () => {
      const S = sec.getBoundingClientRect(), phone = window.innerWidth <= 760;
      const marks = [...sec.querySelectorAll('.tl-row')].map((row) => {
        const w = row.querySelector('.tl-when') || row.querySelector('.tl-title');
        if (!w) return null;
        const R = w.getBoundingClientRect(), left = row.classList.contains('tl-l') && !phone;
        return { y: Math.round(R.top - S.top + Math.min(R.height, 70) * 0.5), x: Math.round(left ? R.right - S.left + 16 : R.left - S.left - 16) };
      });
      const st = { w: Math.round(S.width), h: Math.round(S.height), phone, marks };
      if (JSON.stringify(st) !== JSON.stringify(this.lastM)) { this.lastM = st; this.setState(st); }
    };
    measure();
    this.m = measure;
    if (window.ResizeObserver) { this.ro = new ResizeObserver(measure); this.ro.observe(rows); this.ro.observe(sec); } else window.addEventListener('resize', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  }
  componentWillUnmount() { if (this.ro) this.ro.disconnect(); }
  render({ b }, { w = 0, h = 0, phone = false, marks = [] }) {
    const entries = (b.entries || []).filter((e) => e && (e.title || e.when));
    if (!entries.length) return null;
    const top = phone ? 26 : 40, hw = phone ? 11 : 24, cx = phone ? 30 : w / 2;
    const rib = h ? ribbon(h - top * 2, cx, hw, 7) : null;
    const dots = rib ? specks(rib.mid, phone ? 46 : 20, 11) : [];
    const vines = rib ? marks.map((m, n) => m && vine(cx, m.y + (phone ? 6 : 16), m.x, m.y, phone ? 6.5 : 13, n * 31 + 5, phone ? 1 : 3)).filter(Boolean) : [];
    return html`<section class="w-full tline" aria-label=${b.label || 'timeline'}>
      ${rib ? html`<svg class="tl-line" width=${w} height=${h} viewBox=${'0 0 ' + w + ' ' + h} aria-hidden="true">
        <g class="tl-out">
          <path d=${rib.d} transform=${'translate(0 ' + top + ')'} />
          ${vines.map((v) => html`<path d=${v.stem} />${v.lv.map((t) => html`<path d=${LEAF} transform=${t} />`)}${v.tails.map((d) => html`<path class="tl-tail" d=${d} />`)}`)}
        </g>
        <g class="tl-in">
          <path d=${rib.d} transform=${'translate(0 ' + top + ')'} />
          ${vines.map((v) => html`<path d=${v.stem} />${v.lv.map((t) => html`<path d=${LEAF} transform=${t} />`)}${v.tails.map((d) => html`<path class="tl-tail" d=${d} />`)}`)}
        </g>
        <g transform=${'translate(0 ' + top + ')'}>${dots.map((p) => html`<path d=${SPECK} fill=${p.c} transform=${`translate(${f1(p.x)} ${f1(p.y)}) rotate(${f1(p.a)}) scale(${p.s.toFixed(2)})`} />`)}</g>
        <g class="tl-ribs">${vines.map((v) => v.lv.map((t) => html`<path d="M1.5 0.2 Q15 -1.2 31.5 1.4" transform=${t} />`))}</g>
      </svg>` : null}
      <ol class="tl-rows">
        ${entries.map((e, n) => {
          const left = n % 2 === 0;
          const cards = (e.cards || []).filter(Boolean);
          // a card marked "beside" sits next to the one before it, as a pair
          const units = [];
          cards.forEach((c, k) => { const u = { c, k }; if (c.beside && units.length && units[units.length - 1].length < 3) units[units.length - 1].push(u); else units.push([u]); });
          const unit = (u) => u.length === 1 ? html`<${TlCard} c=${u[0].c} seed=${n * 97 + u[0].k * 13 + 3} />` : html`<div class="tc-pair">${u.map((x) => html`<${TlCard} c=${x.c} seed=${n * 97 + x.k * 13 + 3} />`)}</div>`;
          // laptops: cards spread over both sides of the vine, taking turns, unless a card is pinned to a side;
          // phones keep the real order in one column
          const headSide = left ? 'left' : 'right';
          let turn = 0;
          units.forEach((u) => { const s = u[0].c.side; u.b = (s === 'left' || s === 'right') ? s === headSide : (turn++ % 2 === 1); });
          const split = units.length > 1 && e.spread !== false;
          return html`<li class=${'tl-row ' + (left ? 'tl-l' : 'tl-r') + ''}>
            <div class="tl-head">
              ${e.when ? html`<p class="tl-when">${e.when}</p>` : null}
              ${e.title ? html`<h3 class="tl-title">${e.title}</h3>` : null}
              ${e.text ? html`<p class="tl-text">${e.text}</p>` : null}
              ${split ? html`<div class="tl-cards tl-cards-b">${units.map((u) => u.b ? unit(u) : null)}</div>` : null}
            </div>
            ${units.length ? html`<div class="tl-cards">${units.map((u) => (split && u.b) ? html`<div class="tl-alt">${unit(u)}</div>` : unit(u))}</div>` : null}
          </li>`;
        })}
      </ol>
    </section>`;
  }
}

// a playlist: one player that plays a set of short recordings one after another, each with its own picture,
// and a list to jump between them. it pauses the b-side playa when it starts, and stops if the b-side starts.
const mmss = (t) => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
class Playlist extends Component {
  constructor() { super(); this.state = { i: 0, playing: false, t: 0, d: 0 }; }
  componentDidMount() {
    this.a = this.base.querySelector('audio');
    this.bs = () => { try { if (window.BSIDE && window.BSIDE.now().playing && this.state.playing) this.a.pause(); } catch (e) {} };
    window.addEventListener('bside', this.bs);
  }
  componentWillUnmount() { window.removeEventListener('bside', this.bs); if (this.a) this.a.pause(); }
  items() { return (this.props.b.items || []).filter((x) => x && x.url); }
  hushBside() { try { if (window.BSIDE && window.BSIDE.now().playing) window.BSIDE.toggle(); } catch (e) {} }
  go(i, play) {
    const n = this.items().length; if (!n) return;
    i = (i + n) % n;
    if (i !== this.state.i) { this.a.src = this.items()[i].url; this.setState({ i, t: 0, d: 0 }); }
    if (play) { this.hushBside(); const p = this.a.play(); if (p && p.catch) p.catch(() => {}); }
  }
  toggle() { if (this.a.paused) this.go(this.state.i, true); else this.a.pause(); }
  seek(e) { const r = e.currentTarget.getBoundingClientRect(), d = this.a.duration; if (d) this.a.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * d; }
  render({ b }, { i, playing, t, d }) {
    const L = this.items(); if (!L.length) return null;
    const cur = L[i] || L[0];
    return html`<section class="w-wide plist">
      <div class="pl-now">
        ${cur.image ? html`<img class="pl-art" src=${cur.image} alt="" />` : null}
        <div class="pl-side">
          ${b.title ? html`<p class="pl-k">${b.title}</p>` : null}
          <p class="pl-t"><span>${String(i + 1).padStart(2, '0')}</span> ${cur.title}</p>
          <div class="pl-ctl">
            <button type="button" class="pl-play" aria-label=${playing ? 'pause' : 'play'} onClick=${() => this.toggle()}>${playing ? '❚❚' : '▶\uFE0E'}</button>
            <button type="button" class="pl-next" aria-label="next" onClick=${() => this.go(i + 1, true)}>next →</button>
          </div>
          <div class="pl-bar" role="slider" aria-label="position" aria-valuemin="0" aria-valuemax=${Math.round(d)} aria-valuenow=${Math.round(t)} onClick=${(e) => this.seek(e)}><span style=${'width:' + (d ? (100 * t / d).toFixed(2) : 0) + '%'}></span></div>
          <p class="pl-time">${mmss(t)}${d ? ' / ' + mmss(d) : ''}</p>
        </div>
      </div>
      <ol class="pl-list">
        ${L.map((x, k) => html`<li><button type="button" class=${k === i ? 'on' : ''} aria-current=${k === i ? 'true' : 'false'} onClick=${() => this.go(k, true)}>
          ${x.image ? html`<img src=${x.image} alt="" loading="lazy" />` : null}<span class="pl-n">${String(k + 1).padStart(2, '0')}</span><span class="pl-lt">${x.title}</span>
        </button></li>`)}
      </ol>
      <audio preload="metadata" src=${L[0].url}
        onPlay=${() => this.setState({ playing: true })} onPause=${() => this.setState({ playing: false })}
        onTimeUpdate=${(e) => this.setState({ t: e.currentTarget.currentTime })} onLoadedMetadata=${(e) => this.setState({ d: e.currentTarget.duration })}
        onEnded=${() => { if (this.state.i < L.length - 1) this.go(this.state.i + 1, true); else this.setState({ playing: false }); }}></audio>
    </section>`;
  }
}

function Block({ b, i }) {
  const tight = b.tight ? ' tight' : '';
  switch (b.type) {
    case 'text':
      // with a background photo: the text sits on a darkened, grainy band across the page (bgCredit = the photo's credit line, bgLink = its source)
      if (b.bg) return html`<div class=${'w-full bgtext' + tight}>
        <img class="bg-img" src=${b.bg} alt="" loading="lazy" style=${'object-position: ' + (focus[b.focus] || 'center')} />
        <div class="w-text"><${Rich} body=${b.body} cls=${b.dropcap ? 'dropcap' : ''} /></div>
        ${b.bgCredit ? html`<p class="bg-credit">${b.bgLink ? html`<a href=${b.bgLink} target="_blank" rel="noopener">${b.bgCredit}</a>` : b.bgCredit}</p>` : null}
      </div>`;
      return html`<div class=${'w-text' + (b.italic ? ' itx' : '') + (b.dropcapColour ? ' dc-' + b.dropcapColour : '') + tight}>${b.heading ? html`<h3 class="w-head">${b.heading}</h3>` : null}${b.pull ? html`<blockquote class="w-pull">“${b.pull}”</blockquote>` : null}<${Rich} body=${b.body} cls=${b.dropcap ? 'dropcap' : ''} /></div>`;
    case 'wrap':
      return html`<div class=${'w-text wrapbox' + (b.italic ? ' itx' : '') + tight}>
        ${b.image ? html`<figure class=${'wrapfig ' + (b.side === 'right' ? 'right' : 'left') + (b.small ? ' third' : '')}><img src=${b.image} alt=${b.alt || ''} loading="lazy" /><${Cap} text=${b.caption} /></figure>` : null}
        <${Rich} body=${b.body} />
      </div>`;
    case 'image':
      if (!b.image) return null;
      return html`<figure class=${width(b.size, 'wide') + ' img' + (b.size === 'band' ? ' band' : '') + (b.tilt ? ' snap' : '') + (b.zoom ? ' zoom' : '') + (b.larger ? ' larger' : '') + (b.capCentre ? ' cap-c' : '') + tight}>
        ${b.zoom
          ? html`<button type="button" class="zoom-btn" aria-label=${'see full size' + (b.caption ? ': ' + b.caption : '')} onClick=${() => openZoom(b.image, b.caption, b.alt)}><img src=${b.image} alt=${b.alt || ''} loading="lazy" /></button>`
          : html`<img src=${b.image} alt=${b.alt || ''} loading="lazy" style=${'object-position: ' + (focus[b.focus] || 'center')} />`}
        <${Cap} text=${b.caption} />
      </figure>`;
    case 'poster': {
      const photo = !!b.image;
      // long quotes (over ~150 letters) at medium come down a touch so they sit in the box
      const long = (b.size || 'large') === 'medium' && (b.text || '').replace(/\s+/g, ' ').length > 150 ? ' long' : '';
      return html`<div class=${width(b.width, 'wide') + tight}>
        <div class=${'poster ' + (b.size || 'large') + long + ' c-' + (b.colour || 'lapis') + (photo ? ' photo' : '') + (b.colour === 'flash' && motifWanted() ? ' flashing' : '')} style=${photo ? '--pimg: url(' + JSON.stringify(b.image) + ')' : ''}>
          ${!photo && ['lapis', 'lapispink'].includes(b.colour || 'lapis') ? html`<${Flecks} list=${cachedFlecks('poster' + i, 1)} />` : null}
          ${!photo && b.colour === 'mint' ? html`<${Flecks} list=${cachedFlecks('mint' + i, 2.6)} recolor="#E58FAE" />` : null}
          <p class="pt">${b.text}</p>
          ${b.by ? html`<p class="pby">— ${b.by}</p>` : null}
        </div>
      </div>`;
    }
    case 'split': {
      // panel: cream | ink | gold | lapis | pink ; text: indigo | gold | cream | pink ; image shape: square | portrait | landscape | whole
      const panel = b.panel || (b.style === 'lapis' ? 'lapis' : 'cream');
      const text = b.text || (panel === 'ink' || panel === 'lapis' ? 'cream' : 'indigo');
      const shape = b.shape || 'square';
      const half = (h, side) => {
        if (!h) return html`<div></div>`;
        const inner = html`${panel === 'lapis' ? html`<${Flecks} list=${cachedFlecks('split' + i + side, 0.9)} />` : null}
          ${h.video && videoSource(h.video) ? html`<${HalfVideo} url=${h.video} title=${h.title} />`
            : h.image ? html`<img class=${'above s-' + shape} src=${h.image} alt=${h.title || ''} loading="lazy" style=${'object-position: ' + (focus[h.focus] || 'center')} />` : null}
          ${h.title ? html`<h3 class="above">${h.title}</h3>` : null}${h.line ? html`<p class="above">${h.line}</p>` : null}${h.link ? html`<span class="go above">${h.linkText || 'more'} →</span>` : null}`;
        const cls = 'half p-' + panel + ' t-' + text;
        return h.link && !h.video ? html`<a class=${cls} href=${h.link}>${inner}</a>` : html`<div class=${cls}>${inner}</div>`;
      };
      return html`<div class=${'w-wide split' + tight}>${half(b.left, 'l')}${half(b.right, 'r')}</div>`;
    }
    case 'quote':
      return html`<figure class=${(b.style === 'poster' ? 'w-wide q-poster' : 'w-text q-quiet') + tight}><p>${b.text}</p>${b.by ? html`<figcaption class="q-by">— ${b.byLink ? html`<a href=${b.byLink} target="_blank" rel="noopener">${b.by}</a>` : b.by}</figcaption>` : null}</figure>`;
    case 'poem':
      return html`<div class=${'w-text poem-b' + (b.colour && b.colour !== 'none' ? ' pbox pc-' + b.colour : '') + tight}>${b.title ? html`<h3>${b.title}</h3>` : null}${b.by ? html`<p class="pmby">${b.by}</p>` : null}<pre>${b.text}</pre>${b.place ? html`<p class="pmplace">${b.place}</p>` : null}</div>`;
    case 'gallery': {
      const imgs = (b.images || []).filter(Boolean);
      if (!imgs.length) return null;
      if (b.style === 'carousel') return html`<${Deck} images=${imgs} caption=${b.caption} word=${b.counter || ''} />`;
      if (b.style === 'triptych') {
        // side by side at one height, each as wide as its own shape; stacked on phones
        const fit = (e) => { const im = e.currentTarget; if (im.naturalWidth) im.style.flexGrow = (im.naturalWidth / im.naturalHeight).toFixed(4); };
        return html`<figure class=${'w-wide' + tight}>
          <div class="trip" aria-label="triptych">${imgs.map((src) => html`<img src=${src} alt="" loading="lazy" onLoad=${fit} />`)}</div>
          <${Cap} text=${b.caption} />
        </figure>`;
      }
      return html`<figure class=${(b.style === 'grid' ? 'w-wide' : 'w-full') + tight}>
        <div class=${b.style === 'grid' ? 'grid' : 'strip'} tabindex="0" aria-label="gallery" ...${b.style === 'grid' ? {} : dragStrip}>${imgs.map((src) => html`<img src=${src} alt="" loading="lazy" draggable="false" />`)}</div>
        <${Cap} text=${b.caption} />
      </figure>`;
    }
    case 'playlist':
      return html`<${Playlist} b=${b} />`;
    case 'timeline':
      return html`<${Timeline} b=${b} />`;
    case 'video':
      return html`<${Video} b=${b} />`;
    case 'clip':
      if (!b.file) return null;
      return html`<figure class=${width(b.size, 'wide') + ' clip' + tight}><video ref=${quietPlay} src=${b.file} autoplay muted loop playsinline preload="metadata"></video><${Cap} text=${b.caption} /></figure>`;
    case 'audio':
      if (!b.file && !b.url) return null;
      if ((b.chapters && b.chapters.length) || b.transcript || b.cues) return html`<${Listen} b=${b} />`;
      return html`<div class=${'w-text' + tight}><div class="aud"><span>${b.title}</span><audio src=${b.file || b.url} controls preload="none"></audio></div></div>`;
    case 'links': {
      const btns = (b.items || []).filter((l) => l && l.url).map((l) => html`<a href=${l.url} target=${/^https?:/.test(l.url) ? '_blank' : '_self'} rel="noopener">${l.label || l.url}</a>`);
      // an optional document (e.g. the original press release): a small preview at the right edge on laptops, below the buttons on phones
      if (!b.doc) return html`<nav class=${'w-wide links' + tight} aria-label="links">${btns}</nav>`;
      const name = b.docLabel || 'original document';
      return html`<div class=${'w-wide links-doc' + tight}><nav class="links" aria-label="links">${btns}</nav>
        <a class="ldoc" href=${b.doc} target="_blank" rel="noopener" aria-label=${name}>${b.docImage ? html`<img src=${b.docImage} alt="" loading="lazy" />` : null}<span>${name}</span></a></div>`;
    }
    case 'pinned':
      return html`<div class=${'w-wide pinned ' + (b.side === 'right' ? 'right' : 'left') + tight}>
        <figure class="pin" style="margin: 0">${b.image ? html`<img src=${b.image} alt=${b.alt || ''} loading="lazy" />` : null}<${Cap} text=${b.caption} /></figure>
        <${Rich} body=${b.body} />
      </div>`;
    case 'divider':
      if (b.style === 'band') return html`<div class="w-full lapisband"><${Flecks} list=${cachedFlecks('band' + i, 0.8)} /></div>`;
      return html`<div class="divider" aria-hidden="true"><svg width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="17" fill="none" stroke="#1E2B55" stroke-width="3"></circle><circle cx="22" cy="22" r="7" fill="#D6B25E"></circle></svg></div>`;
    case 'verse': {
      // a long verse kept compact: two balanced centred columns on wide screens; on phones the lines run on, split by small marks
      const lines = String(b.text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (!lines.length) return null;
      return html`<figure class=${'w-wide verse v-' + (b.colour || 'turquoise') + (b.frame === 'woodblock' ? ' f-wood' : '') + tight}>
        <div class="vlines">${lines.map((l, k) => html`<span class="vl">${l}</span>${k < lines.length - 1 ? html`<span class="vsep" aria-hidden="true"> / </span>` : null}`)}</div>
        ${b.by ? html`<figcaption class="vby">— ${b.by}</figcaption>` : null}
      </figure>`;
    }
    case 'leaf': {
      // the album as a booklet: song by song, a picture beside a misted lyric, alternating sides
      const items = (b.items || []).filter((x) => x && (x.title || x.lines));
      return html`<div class=${'w-wide leaf' + tight}>${items.map((x, k) => html`<section class=${'lf' + (k % 2 ? ' flip' : '') + (x.image ? '' : ' noimg')}>
          ${x.image ? html`<img class="lfimg" src=${x.image} alt="" loading="lazy" />` : null}
          <div class="lftext">
            <p class="lfno">${String(k + 1).padStart(2, '0')}${x.length ? html` · ${x.length}` : null}</p>
            <h3 class="lftitle">${x.link ? html`<a href=${x.link}>${x.title}</a>` : x.title}</h3>
            ${x.lines ? html`<${Mist} text=${x.lines} />` : null}
            ${x.credits ? html`<p class="lfcred">${x.credits}</p>` : null}
          </div>
        </section>`)}</div>`;
    }
    case 'ensemble': {
      const ms = (b.members || []).filter((m) => m && m.name);
      return html`<div class=${'w-wide ens' + tight}>
        ${b.title ? html`<h3 class="enstitle">${b.title}</h3>` : null}
        <ul class="enslist">${ms.map((m) => html`<li tabindex="0"><span class="ensname">${m.name}</span><span class="ensplays">${m.plays}${m.on ? html`<em> · ${m.on}</em>` : null}</span></li>`)}</ul>
      </div>`;
    }
    case 'almonds':
      return html`<figure class=${'w-wide almonds' + tight}>
        <div class="alm-fall" aria-hidden="true">${ALMONDS.map((a) => html`<i style=${'left:' + a.x + '%;animation-duration:' + a.d + 's;animation-delay:' + a.delay + 's;--s:' + a.s + ';--r:' + a.r + 'deg'}></i>`)}</div>
        <p class="alm-text">“${b.text}”</p>
        ${b.by ? html`<figcaption class="alm-by">— ${b.by}</figcaption>` : null}
      </figure>`;
    case 'voices': {
      const vs = (b.items || []).filter((v) => v && v.text);
      if (!vs.length) return null;
      if (b.style === 'people') {
        return html`<section class=${'w-wide voices people' + tight}>
          ${b.title ? html`<h2 class="vhead">${b.title}</h2>` : null}
          <div class="vcols">${vs.map((v) => html`<${Letter} v=${v} />`)}</div>
        </section>`;
      }
      return html`<section class=${'w-wide voices press' + tight}>
        ${b.title ? html`<h2 class="vhead">${b.title}</h2>` : null}
        ${vs.map((v) => html`<figure class="vpress"><figcaption class="vout">${v.by}</figcaption><blockquote class="vtext">“${v.text}”</blockquote></figure>`)}
      </section>`;
    }
    case 'bandcamp': {
      // a Bandcamp player: paste Bandcamp's embed code (or its player link); only bandcamp.com players are shown
      const m = String(b.code || '').match(/https:\/\/bandcamp\.com\/EmbeddedPlayer\/[A-Za-z0-9=\/_.-]+/);
      if (!m) return null;
      // a whole album pasted as Bandcamp's "large" player keeps its artwork and tracklist; everything else shows as the slim bar
      const album = /size=large/.test(m[0]) && /album=/.test(m[0]) && !/track=/.test(m[0]);
      const src = album ? m[0] : m[0].replace(/size=large/, 'size=small');
      const hm = album && String(b.code || '').match(/height:\s*(\d+)px/); // keep the height Bandcamp's code asked for (it depends on the tracklist)
      return html`<div class=${'w-text bcamp' + (album ? ' album' : '') + tight}><iframe src=${src} title=${b.title || 'Bandcamp player'} loading="lazy" seamless style=${hm ? 'height:' + hm[1] + 'px' : null}></iframe></div>`;
    }
    case 'wave':
      return html`<${Wave} b=${b} />`;
    case 'slides':
      return html`<${Slides} b=${b} />`;
    case 'verses':
      return html`<${Verses} b=${b} />`;
    case 'crate':
      return html`<${Crate} b=${b} />`;
    case 'mixcloud': {
      // a Mixcloud player: paste the show's Mixcloud address; only mixcloud.com shows are shown
      const m = String(b.url || '').match(/https:\/\/(?:www\.|m\.)?mixcloud\.com(\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/?)/);
      if (!m) return null;
      const feed = m[1].endsWith('/') ? m[1] : m[1] + '/';
      const src = 'https://player-widget.mixcloud.com/widget/iframe/?hide_cover=1&light=1&feed=' + encodeURIComponent(feed);
      return html`<div class=${'w-text mcloud' + tight}>${b.title ? html`<p class="sc-t">${b.title}</p>` : null}<iframe src=${src} title=${b.title || 'Mixcloud player'} loading="lazy" allow="autoplay"></iframe></div>`;
    }
    case 'soundcloud': {
      // a SoundCloud player: paste the track's address (or its share link); only soundcloud.com tracks are shown
      const m = String(b.url || '').match(/https:\/\/(?:www\.|m\.)?soundcloud\.com\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+/);
      if (!m) return null;
      const src = 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(m[0].replace(/\/\/(www|m)\./, '//')) + '&color=%231e2b55&auto_play=false&hide_related=true&show_comments=false&show_user=false&show_reposts=false&show_teaser=false&visual=false';
      return html`<div class=${'w-text scloud' + tight}>${b.title ? html`<p class="sc-t">${b.title}</p>` : null}<iframe src=${src} title=${b.title || 'SoundCloud player'} loading="lazy" allow="autoplay"></iframe></div>`;
    }
    case 'credits':
      // one line never splits across the two columns
      // short credits (up to 3 lines) stay in one column
      return html`<div class=${'w-text credits' + tight}><pre class=${String(b.text || '').split(/\r?\n/).filter((l) => l.trim()).length <= 3 ? 'one' : ''}>${String(b.text || '').split(/\r?\n/).map((l) => html`<span class="cl">${l || '\u00a0'}</span>`)}</pre></div>`;
    default:
      return null;
  }
}

// "jump to" links under the header, one per block that has an anchor and a jump label
function jumps(work) {
  const list = (work.blocks || []).filter((b) => b && b.anchor && b.jump);
  if (!list.length) return null;
  const go = (e, id) => { const t = document.getElementById(id); if (!t) return; e.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'start' }); try { history.replaceState(history.state, '', '#' + id); } catch (er) {} };
  return html`<nav class="wk-jump" aria-label="on this page"><span>jump to</span>${list.map((b) => html`<a href=${'#' + b.anchor} onClick=${(e) => go(e, b.anchor)}>${b.jump}</a>`)}</nav>`;
}
class Work extends Component {
  render({ work, prev, next }) {
    if (!work) {
      return html`<div class="page"><${Header} here="selected works" /><main class="wk"><p class="wk-missing">this work isn't here. <a href="works.html">back to selected works</a></p></main></div>`;
    }
    const hasCover = !!work.cover && !work.hideCover && ((work.form !== 'talk' && work.form !== 'painting') || work.coverOnTop); // talks and paintings keep a text-only header (a painting is shown in full below), unless the cover is asked for on top (e.g. a podcast's own artwork)
    return html`<div class=${'page' + (work.page && work.page !== 'cream' ? ' pg-' + work.page : '')}>
      ${work.motif && work.motif !== 'none' && motifWanted() ? html`<${Motif} key=${work.motif} kind=${work.motif} />` : null}
      <${Header} here="selected works" />
      <main class="wk">
        ${(() => {
          const heroEl = html`<section class=${'wk-hero lapis' + (hasCover || work.coverVideo || work.coverLoop ? '' : ' nocover') + (work.coverVideo || work.coverLoop ? ' hasvid' : '')}>
          <${Flecks} list=${cachedFlecks('hero', 1)} />
          <div class="above">
            <h1 class="wk-title">${work.title}</h1>
            ${work.details ? html`<p class="wk-meta">${work.details.replace(/\s+[-\u2013|]\s+/g, ' \u00b7 ')}</p>` : null}
            ${work.line ? html`<p class="wk-line">${work.line}</p>` : null}
          </div>
          ${work.coverLoop ? html`<img class="wk-cover wk-vid above" src=${work.coverLoop} alt="" aria-hidden="true" style=${'--tilt: ' + TILT + 'deg'} />` : work.coverVideo ? html`<video ref=${quietPlay} class="wk-cover wk-vid above" src=${work.coverVideo} poster=${work.coverPoster || ''} autoplay muted loop playsinline preload="auto" aria-hidden="true" style=${'--tilt: ' + TILT + 'deg'}></video>` : hasCover ? html`<img class=${'wk-cover above' + (work.coverWhole ? ' whole' : '') + (work.coverSmall ? ' small' : '')} src=${work.cover} alt=${work.title + ' cover'} style=${'--tilt: ' + TILT + 'deg'} />` : null}
        </section>`;
          const tagsEl = html`${jumps(work)}<p class="wk-tags" aria-label="filed under">${[work.form || 'music', ...(Array.isArray(work.tags) ? work.tags : [])].filter((t, k, a) => t && a.indexOf(t) === k).map((t) => html`<a href=${'works.html?cat=' + encodeURIComponent(t)}>${t}</a>`)}</p>`;
          const groups = scenes(work.blocks || []);
          // a scene placed first starts at the very top: its photo or clip sits behind the title card too
          const top = (work.blocks || []).length && work.blocks[0].type === 'scene' ? groups.shift() : null;
          return html`${top ? html`<${Scene} s=${top.scene} top=${true}><div class="scene-head">${heroEl}${tagsEl}</div>${seq(top.items)}</${Scene}>` : html`${heroEl}${tagsEl}`}
            ${groups.length ? html`<div class="blocks">${groups.map((g) => g.scene ? html`<${Scene} s=${g.scene}>${seq(g.items)}</${Scene}>` : seq(g.items))}</div>` : top ? null : html`<p class="wk-soon">Yusuf is working on bringing the details to life</p>`}`;
        })()}
        <nav class="wk-nav" aria-label="more works">
          ${prev ? html`<a href=${'work.html?w=' + encodeURIComponent(prev.slug)}>← ${prev.title}</a>` : html`<span></span>`}
          ${next ? html`<a href=${'work.html?w=' + encodeURIComponent(next.slug)} style="text-align: right">${next.title} →</a>` : null}
        </nav>
      </main>
      
    </div>`;
  }
}

let TILT = 0;
export const files = ['settings', 'works'];
export async function mount(el) {
  const slug = new URLSearchParams(location.search).get('w') || '';
  // a new gentle tilt for the cover on every visit
  TILT = ((Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 1.9)).toFixed(2);
  await loadContent(files);
  let work = null;
  try {
    const r = await fetch('content/works/' + encodeURIComponent(slug) + '.json', { cache: 'no-cache' });
    if (r.ok) work = await r.json();
  } catch (e) {}
  // a hidden work stays off the site; a hidden one marked "draft" can still be opened by its own link, to preview
  if (work && work.hidden && !work.draft) work = null;
  // previous / next: newest first, matching "newest" on the selected works page
  const list = (window.CONTENT.works || []).filter((w) => !w.hidden).sort((a, b) => (+b.year || 0) - (+a.year || 0) || String(a.title).localeCompare(b.title));
  const at = list.findIndex((w) => w.slug === slug);
  document.title = work ? work.title.toLowerCase() + ' · yusuf misdaq' : 'yusuf misdaq';
  render(html`<${Work} work=${work} prev=${at > 0 ? list[at - 1] : null} next=${at >= 0 && at < list.length - 1 ? list[at + 1] : null} />`, el);
  // a project can colour the whole page (e.g. bright yellow); the shell behind it follows, and goes back after
  const shell = document.getElementById('shell');
  const PG = { yellow: '#F7D648', pink: '#EFC3D0', mint: '#D3ECD8' };
  if (shell) shell.style.background = (work && PG[work.page]) || '';
  return () => { if (shell) shell.style.background = ''; render(null, el); };
}
