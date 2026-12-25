// bio page: a slowly turning wheel of bio versions; choosing one spins it under the gold pointer and shows that text.
// content comes from content/bio.json (editor: "Bio"), in wheel order.
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { Header, Flecks, cachedFlecks } from './chrome.js';

const IDLE_SPEED = 4; // degrees per second while nobody has chosen yet
const slug = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

class Wheel extends Component {
  constructor(p) {
    super(p);
    this.angle = Math.random() * 360;
    this.hover = false;
    this.state = { hot: null, turning: false };
  }
  componentDidMount() {
    this.reduce = false;
    try { this.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    let last = 0;
    const step = (ts) => {
      this.raf = requestAnimationFrame(step);
      const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0;
      last = ts;
      if (this.spin) {
        const t = Math.min(1, (ts - this.spin.t0) / this.spin.dur);
        const e = 1 - Math.pow(1 - t, 3);
        this.angle = this.spin.from + (this.spin.to - this.spin.from) * e;
        // start the scroll down to the text just before the wheel settles, so there's no pause
        if (t >= 0.7 && !this.spin.told) { this.spin.told = true; if (this.props.onLanded) this.props.onLanded(); }
        if (t >= 1) this.spin = null;
      } else if (!this.props.settled && !this.hover && !this.reduce) {
        this.angle = (this.angle + IDLE_SPEED * dt) % 360;
      }
      this.apply();
    };
    this.raf = requestAnimationFrame(step);
    if (this.props.selected != null) this.landOn(this.props.selected, true);
  }
  componentWillUnmount() { cancelAnimationFrame(this.raf); }
  componentDidUpdate(prev) {
    if (prev.selected !== this.props.selected && this.props.selected != null) {
      // a pick made by turning the wheel by hand leaves the wheel where it was let go
      if (this.stay) { this.stay = false; if (this.props.onLanded) this.props.onLanded(); return; }
      this.landOn(this.props.selected, false);
    }
  }
  // phones: the wheel can be turned with a finger. the slice under the finger lights up; letting go shows that bio
  // (the wheel stays where it was left). a plain tap on a name still turns it to the pointer as before.
  fingerDeg(e) {
    const r = this.box.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
    return (Math.atan2(y, x) * 180) / Math.PI + 90; // 0 at the top, clockwise
  }
  under(deg) {
    const n = this.props.items.length, seg = 360 / n;
    return ((Math.round((((deg - this.angle) % 360) + 360) % 360 / seg) % n) + n) % n;
  }
  down(e) {
    if (e.pointerType === 'mouse' || !this.box) return;
    this.spin = null;
    this.drag = { id: e.pointerId, start: this.fingerDeg(e), from: this.angle, moved: false };
  }
  move(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    const now = this.fingerDeg(e);
    let delta = ((((now - d.start) % 360) + 540) % 360) - 180;
    if (!d.moved && Math.abs(delta) < 4) return;
    if (!d.moved) { d.moved = true; try { this.box.setPointerCapture(e.pointerId); } catch (x) {} }
    this.angle = d.from + delta;
    if (Math.abs(delta) > 120) { d.start = now; d.from = this.angle; }
    this.apply();
    const k = this.under(now);
    if (k !== this.state.hot) this.setState({ hot: k, turning: true });
  }
  up(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = null;
    if (!d.moved) return;
    this.angle = ((this.angle % 360) + 360) % 360;
    const k = this.state.hot;
    this.justTurned = true;
    setTimeout(() => { this.justTurned = false; }, 60);
    this.setState({ hot: null, turning: false });
    if (k != null) {
      if (k === this.props.selected) { if (this.props.onLanded) this.props.onLanded(); }
      else { this.stay = true; this.props.onPick(k); }
    }
  }
  apply() {
    if (this.disc) this.disc.style.transform = 'rotate(' + this.angle.toFixed(3) + 'deg)';
    if (this.labels) this.labels.forEach((l) => { if (l) l.style.transform = 'rotate(' + (-this.angle).toFixed(3) + 'deg)'; });
  }
  // turn so that segment i sits under the pointer at the top
  landOn(i, instant) {
    const n = this.props.items.length, seg = 360 / n;
    const target = -(i * seg);
    const from = this.angle;
    // the short way round: clockwise or anticlockwise, whichever is nearer (never more than half a turn)
    const delta = ((((target - from) % 360) + 540) % 360) - 180;
    const to = from + delta;
    if (instant || this.reduce || Math.abs(delta) < 0.5) { this.angle = ((to % 360) + 360) % 360; this.apply(); if (!instant && this.props.onLanded) this.props.onLanded(); return; }
    this.spin = { from, to, t0: performance.now(), dur: 380 + Math.abs(delta) * 2.4, told: false };
  }
  render({ items, selected, onPick }) {
    const n = items.length, seg = 360 / n;
    this.labels = [];
    const rad = (d) => (d - 90) * Math.PI / 180;
    const pt = (d, r) => (50 + r * Math.cos(rad(d))).toFixed(3) + ' ' + (50 + r * Math.sin(rad(d))).toFixed(3);
    const lit = this.state.hot != null ? this.state.hot : selected;
    return html`<div class=${'bwheel' + (this.state.turning ? ' turning' : '')} ref=${(el) => { this.box = el; }} onMouseEnter=${() => { this.hover = true; }} onMouseLeave=${() => { this.hover = false; }} onPointerDown=${(e) => this.down(e)} onPointerMove=${(e) => this.move(e)} onPointerUp=${(e) => this.up(e)} onPointerCancel=${(e) => this.up(e)}>
      <span class="bpoint" aria-hidden="true"></span>
      <div class="bdisc lapis" ref=${(el) => { this.disc = el; }}>
        <${Flecks} list=${cachedFlecks('biowheel', 2)} />
        <svg class="bsvg" viewBox="0 0 100 100" aria-hidden="true">
          ${items.map((it, k) => { const a0 = k * seg - seg / 2, a1 = a0 + seg; return html`<path class=${'bwedge' + (k === lit ? ' on' : '')} d=${'M50 50 L' + pt(a0, 50) + ' A50 50 0 0 1 ' + pt(a1, 50) + ' Z'}></path>`; })}
          ${items.map((it, k) => html`<line x1="50" y1="50" x2=${pt(k * seg - seg / 2, 50).split(' ')[0]} y2=${pt(k * seg - seg / 2, 50).split(' ')[1]}></line>`)}
        </svg>
        ${items.map((it, k) => html`<span class="bseg" style=${'--a: ' + (k * seg) + 'deg'}>
          <button type="button" class=${'blab' + (k === lit ? ' on' : '')} ref=${(el) => { this.labels[k] = el; }} aria-pressed=${k === selected ? 'true' : 'false'} onClick=${() => { if (!this.justTurned) onPick(k); }}>${it.name}</button>
        </span>`)}
      </div>
      <span class="bhub" aria-hidden="true"></span>
    </div>`;
  }
}

class Bio extends Component {
  constructor(p) {
    super(p);
    const want = slug(decodeURIComponent((location.hash || '').slice(1)));
    const k = p.items.findIndex((b) => slug(b.name) === want);
    let phone = false;
    try { phone = window.matchMedia('(max-width: 640px)').matches; } catch (e) {}
    // on phones the page opens with "main" chosen and its text showing
    this.state = { sel: k >= 0 ? k : phone ? 0 : null };
  }
  pick(k) {
    this.setState({ sel: k });
  }
  landed() {
    const el = this.article;
    if (!el) return;
    let reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 40);
    if (reduce) { window.scrollTo(0, top); return; }
    // a quick, even glide (about half a second), quicker than the browser's own smooth scroll
    const y0 = window.scrollY, dy = top - y0, t0 = performance.now(), dur = 450;
    const go = (ts) => { const t = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - t, 3); window.scrollTo(0, y0 + dy * e); if (t < 1) requestAnimationFrame(go); };
    requestAnimationFrame(go);
  }
  render({ items }) {
    const sel = this.state.sel;
    const show = items[sel == null ? 0 : sel] || { name: 'main', text: '' };
    return html`<div class="page">
      <${Header} here="bio" />
      <main class="bio">
        <p class="bhint">${sel == null ? 'choose a bio' : 'bio · ' + show.name.toLowerCase()}</p>
        <${Wheel} items=${items} selected=${sel} settled=${sel != null} onPick=${(k) => this.pick(k)} onLanded=${() => this.landed()} />
        <article class="btext" key=${sel == null ? 0 : sel} ref=${(el) => { this.article = el; }}>
          ${show.text && show.text.replace(/<[^>]*>/g, '').trim()
            ? html`<div class="prose" dangerouslySetInnerHTML=${{ __html: show.text }}></div>`
            : html`<p class="bsoon">this version is still being written.</p>`}
        </article>
      </main>
    </div>`;
  }
}

export const files = ['settings', 'bio'];
export async function mount(el) {
  await loadContent(files);
  const items = (window.CONTENT.bio || []).filter((b) => b && b.name && !b.hidden);
  if (!items.length) items.push({ name: 'main', text: '' });
  render(html`<${Bio} items=${items} />`, el);
  return () => render(null, el);
}
