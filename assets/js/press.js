// press page: one big rotating quote up top (the favourites), then every quote, short by default with "keep reading".
// tabs: all · music · poetry · fiction. some quotes carry a hand-made stamp with the publication or institution's name
// (our own drawn marks, never their logos). words come from content/press.json (editor: "Press").
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { Header, Flecks, cachedFlecks } from './chrome.js';

const TABS = ['all', 'music', 'poetry', 'fiction'];

// a tiny wobble so every stamp sits a little differently, the same on every visit
const tilt = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return ((h % 13) - 6) * 1.1; };
const INKS = ['#1E2B55', '#8E2A2A', '#2E4A8C'];
const NAMED = { lapis: '#1E2B55', burgundy: '#7A1F2B', blue: '#2E4A8C', red: '#8E2A2A' };
const ink = (s, named) => NAMED[named] || INKS[Math.abs(s.length * 7) % INKS.length];

// three stamp families: round postmark, boxed rubber stamp, wax-seal style
function Stamp({ name, style, place, k, inkName }) {
  const c = ink(name, inkName), r = tilt(name), id = 'st' + k;
  const rough = html`<filter id=${id + 'f'}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed=${k + 3} result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" /><feComponentTransfer><feFuncA type="discrete" tableValues="0 1 1 1 0.85 1" /></feComponentTransfer></filter>`;
  if (style === 'box') {
    return html`<svg class="stamp box" viewBox="0 0 180 96" style=${'--rot:' + r + 'deg;color:' + c} aria-hidden="true">
      <defs>${rough}</defs>
      <g filter=${'url(#' + id + 'f)'} fill="none" stroke="currentColor">
        <rect x="5" y="5" width="170" height="86" rx="4" stroke-width="3.2" /><rect x="11" y="11" width="158" height="74" rx="2" stroke-width="1.2" />
        <text x="90" y="54" text-anchor="middle" fill="currentColor" stroke="none" class="st-big" textLength=${name.length > 10 ? 140 : null} lengthAdjust="spacingAndGlyphs">${name}</text>
        <text x="90" y="74" text-anchor="middle" fill="currentColor" stroke="none" class="st-sm">${place}</text>
        <line x1="26" y1="28" x2="154" y2="28" stroke-width="1" />
      </g>
    </svg>`;
  }
  const seal = style === 'seal';
  return html`<svg class=${'stamp ' + (seal ? 'seal' : 'ring')} viewBox="0 0 120 120" style=${'--rot:' + r + 'deg;color:' + c} aria-hidden="true">
    <defs>${rough}<path id=${id + 'p'} d="M 60 60 m -44 0 a 44 44 0 1 1 88 0 a 44 44 0 1 1 -88 0" /></defs>
    <g filter=${'url(#' + id + 'f)'}>
      ${seal ? html`<path d="M60 4 C 74 6 80 2 92 10 C 104 18 112 24 114 40 C 118 54 112 62 116 76 C 112 92 102 98 92 108 C 80 116 70 112 58 116 C 44 116 36 112 26 106 C 14 96 8 88 6 74 C 2 60 8 50 6 38 C 12 22 22 14 34 8 C 44 4 50 6 60 4 Z" fill="currentColor" opacity=".12" />` : null}
      <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" stroke-width="3" />
      <circle cx="60" cy="60" r="35" fill="none" stroke="currentColor" stroke-width="1.3" />
      <text class="st-ring" fill="currentColor"><textPath href=${'#' + id + 'p'} startOffset="0" textLength="268" lengthAdjust="spacingAndGlyphs">${name.toUpperCase()} ★ </textPath></text>
      <text x="60" y="58" text-anchor="middle" class="st-mid" fill="currentColor">${seal ? '✶' : '★'}</text>
      <text x="60" y="74" text-anchor="middle" class="st-sm" fill="currentColor">${place}</text>
    </g>
  </svg>`;
}

class Press extends Component {
  constructor(p) {
    super(p);
    let tab = 'all';
    try { const t = new URLSearchParams(location.search).get('t'); if (TABS.includes(t)) tab = t; } catch (e) {}
    this.state = { tab, hero: 0, open: {} };
  }
  componentDidMount() {
    let still = false;
    try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    this.touch = false;
    try { this.touch = matchMedia('(hover: none) and (pointer: coarse)').matches; } catch (e) {}
    // phones turn a little faster (every 5.5 s) than computers (8 s)
    if (!still) this.restart = () => { clearInterval(this.t); this.t = setInterval(() => { if (!this.hold && !document.hidden) this.next(); }, this.touch ? 5500 : 8000); };
    if (this.restart) this.restart();
  }
  next() { this.setState({ hero: (this.state.hero + 1) % Math.max(1, this.heroes().length) }); }
  // phones: holding a finger on the quote keeps it still; a quick tap anywhere on it moves on to the next one
  down() { if (!this.touch) return; this.hold = true; this.downAt = Date.now(); }
  up(e) {
    if (!this.touch) return;
    this.hold = false;
    const quick = Date.now() - (this.downAt || 0) < 400;
    if (quick && !(e.target.closest && e.target.closest('.pr-dots'))) { this.next(); if (this.restart) this.restart(); }
  }
  componentWillUnmount() { clearInterval(this.t); }
  // the rotating quotes, in their own order (heroOrder), whatever their place in the list below
  heroes() { return this.props.quotes.filter((q) => q.hero).map((q, i) => [q, +q.heroOrder || 100 + i]).sort((a, b) => a[1] - b[1]).map((x) => x[0]); }
  render({ quotes }, { tab, hero, open }) {
    const H = this.heroes(), h = H[hero % Math.max(1, H.length)];
    const list = quotes.filter((q) => tab === 'all' || q.group === tab);
    return html`<div style="--ink: #1E2B55; background: #F4EBD6; min-height: 100vh; display: flex; flex-direction: column; box-sizing: border-box; padding: 0 32px 28px">
      <${Header} here="press" />
      <main class="pr">
        ${h ? html`<section class="pr-hero lapis" onMouseEnter=${() => { if (!this.touch) this.hold = true; }} onMouseLeave=${() => { if (!this.touch) this.hold = false; }} onPointerDown=${() => this.down()} onPointerUp=${(e) => this.up(e)} onPointerCancel=${() => { this.hold = false; }} aria-live="polite">
          <${Flecks} list=${cachedFlecks('press-hero', 1)} />
          <blockquote class="pr-hq above" key=${'h' + hero}>
            <p class="pr-hq-t">“${h.heroText || h.short}”</p>
            <footer class="pr-hq-by">— ${h.by}<span>, ${h.heroRole || h.role}</span></footer>
          </blockquote>
          ${H.length > 1 ? html`<div class="pr-dots above">${H.map((_, i) => html`<button type="button" class=${i === hero % H.length ? 'on' : ''} aria-label=${'quote ' + (i + 1)} onClick=${() => { this.setState({ hero: i }); if (this.restart) this.restart(); }}></button>`)}</div>` : null}
        </section>` : null}
        <nav class="pr-tabs" aria-label="press by medium">
          ${TABS.map((t) => html`<button type="button" class=${t === tab ? 'on' : ''} aria-pressed=${t === tab ? 'true' : 'false'} onClick=${() => this.setState({ tab: t })}>${t}</button>`)}
        </nav>
        <div class="pr-list">
          ${list.map((q, i) => {
            const k = q.by + '|' + q.short, more = q.text && q.text.trim() && q.text.trim() !== q.short.trim(), isOpen = !!open[k];
            return html`<article class=${'pr-q' + (q.stamp ? ' has-stamp' : '')} key=${k}>
              ${q.logo ? html`<img class="pr-logo" src=${q.logo} alt=${q.role} loading="lazy" style=${'--rot:' + (tilt(q.by) * 0.35).toFixed(1) + 'deg'} />` : null}
              ${q.stamp ? html`<${Stamp} name=${q.stamp} style=${q.stampStyle || 'ring'} place=${q.stampPlace || ''} inkName=${q.stampInk} k=${quotes.indexOf(q)} />` : null}
              ${isOpen ? q.text.trim().split(/\n\s*\n/).map((para, n, all) => html`<p class="pr-full">${n === 0 ? '“' : ''}${para}${n === all.length - 1 ? '”' : ''}</p>`) : html`<p class="pr-short"><mark>“${q.short}”</mark></p>`}
              <p class="pr-by">— ${q.by}${q.role ? html`<span>, ${q.role}</span>` : null}</p>
              ${more ? html`<button type="button" class="pr-more" aria-expanded=${isOpen ? 'true' : 'false'} onClick=${() => this.setState({ open: Object.assign({}, open, { [k]: !isOpen }) })}>${isOpen ? 'up ↑' : 'keep reading'}</button>` : null}
            </article>`;
          })}
        </div>
      </main>
    </div>`;
  }
}

export const files = ['settings', 'press'];
export async function mount(el) {
  await loadContent(files);
  const quotes = (window.CONTENT.press || []).filter((q) => q && q.short && q.by && !q.hidden);
  render(html`<${Press} quotes=${quotes} />`, el);
  return () => render(null, el);
}
