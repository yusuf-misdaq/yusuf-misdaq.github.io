// the guestbook: an open book, like an old illuminated manuscript (lapis and gold borders, a medallion in the margin),
// one visitor's page at a time. laptops see two facing pages; phones see one. a page appears for everyone the moment it
// is written, and the first copy goes to yusuf's inbox. while the ink is wet (five minutes) the writer can change their
// page or tear it out: their browser keeps a private key for it, and the server checks it.
// the pages live in a small Cloudflare database (guestbook-worker/); content/guestbook.json says where it is.
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { Header } from './chrome.js';

const ACCESS_KEY = '091553a2-411b-4819-a5e1-5942a18e98d9'; // web3forms public key (safe to be in the page)
const WET = 5 * 60 * 1000;
const FA = '۰۱۲۳۴۵۶۷۸۹';
const fa = (n) => String(n).replace(/\d/g, (d) => FA[d]);
const when = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).toLowerCase();
const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// the writer's private keys, kept in this browser only
const KEYS = 'gb-keys';
const keys = () => { try { return JSON.parse(localStorage.getItem(KEYS) || '{}'); } catch { return {}; } };
const keep = (id, token) => { try { const k = keys(); k[id] = token; localStorage.setItem(KEYS, JSON.stringify(k)); } catch {} };
const drop = (id) => { try { const k = keys(); delete k[id]; localStorage.setItem(KEYS, JSON.stringify(k)); } catch {} };

// an eight-pointed star medallion, gold on lapis
const Rosette = ({ size = 28, cls = '' }) => html`<svg class=${'gb-ros ' + cls} width=${size} height=${size} viewBox="-50 -50 100 100" aria-hidden="true">
  <g fill="#D6B25E" stroke="#8A6420" stroke-width="2"><rect x="-33" y="-33" width="66" height="66" /><rect x="-33" y="-33" width="66" height="66" transform="rotate(45)" /></g>
  <circle r="22" fill="#26478F" stroke="#F0D893" stroke-width="3" /><circle r="9" fill="#F0D893" /><circle r="4" fill="#26478F" />
</svg>`;

// the verse-marker style number at the top of each page
const Marker = ({ n }) => html`<span class="gb-mark" aria-label=${'page ' + n}><svg width="46" height="46" viewBox="-50 -50 100 100" aria-hidden="true">
  <circle r="44" fill="none" stroke="#C9A24A" stroke-width="3" /><circle r="37" fill="#F6EDD5" stroke="#26478F" stroke-width="5" /><circle r="31" fill="none" stroke="#C9A24A" stroke-width="2" />
  ${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => html`<circle cx=${Math.cos((a * Math.PI) / 180) * 44} cy=${Math.sin((a * Math.PI) / 180) * 44} r="4" fill="#D6B25E" />`)}
</svg><b>${fa(n)}</b></span>`;

const Corners = () => html`<span class="gb-c tl"><${Rosette} size=${30} /></span><span class="gb-c tr"><${Rosette} size=${30} /></span><span class="gb-c bl"><${Rosette} size=${30} /></span><span class="gb-c br"><${Rosette} size=${30} /></span>`;

class Guestbook extends Component {
  constructor() {
    super();
    this.state = { api: null, entries: null, failed: false, i: 0, wide: matchMedia('(min-width: 900px)').matches, now: Date.now(), name: '', place: '', message: '', website: '', sending: false, err: '', edit: null, tear: null };
  }

  async componentDidMount() {
    this.mq = matchMedia('(min-width: 900px)');
    this.onMq = () => this.setState({ wide: this.mq.matches });
    this.mq.addEventListener('change', this.onMq);
    this.onKey = (e) => { if (e.target.closest && e.target.closest('input,textarea')) return; if (e.key === 'ArrowRight') this.turn(1); if (e.key === 'ArrowLeft') this.turn(-1); };
    addEventListener('keydown', this.onKey);
    this.tick = setInterval(() => { if (this.anyWet()) this.setState({ now: Date.now() }); }, 1000);
    try {
      const g = await fetch('content/guestbook.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null));
      if (!g || !g.api) throw new Error('no server yet');
      this.setState({ api: g.api.replace(/\/$/, '') });
      const r = await fetch(g.api.replace(/\/$/, '') + '/entries', { cache: 'no-store' });
      if (!r.ok) throw new Error('server');
      const d = await r.json();
      this.setState({ entries: d.entries || [] });
    } catch {
      this.setState({ failed: true, entries: [] });
    }
  }
  componentWillUnmount() { this.mq.removeEventListener('change', this.onMq); removeEventListener('keydown', this.onKey); clearInterval(this.tick); }

  anyWet() { const k = keys(); return (this.state.entries || []).some((e) => k[e.id] && Date.now() - e.created < WET + 1500); }
  pages() { return ['front', 'form', ...(this.state.entries || [])]; }
  turn(d) {
    const n = this.pages().length, step = this.state.wide ? 2 : 1;
    let i = this.state.i + d * step;
    if (this.state.wide) i -= i % 2;
    if (i < 0 || i >= n) return;
    this.setState({ i, edit: null, tear: null });
  }

  async write(e) {
    e.preventDefault();
    const { api, name, place, message, website } = this.state;
    if (!name.trim() || !message.trim()) return this.setState({ err: 'a name and a few words, please' });
    this.setState({ sending: true, err: '' });
    try {
      const r = await fetch(api + '/entries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, place, message, website }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'the page would not take the ink; try again');
      if (d.token) keep(d.entry.id, d.token);
      // the first copy goes to yusuf's inbox
      fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: ACCESS_KEY, subject: 'a new page in the guestbook', from_name: name, name, place, message, page: location.origin + '/guestbook.html' }) }).catch(() => {});
      this.setState({ entries: [d.entry, ...this.state.entries], name: '', place: '', message: '', sending: false, i: 2, now: Date.now() });
    } catch (x) {
      this.setState({ sending: false, err: x.message });
    }
  }

  async change(entry) {
    const { api, edit } = this.state;
    try {
      const r = await fetch(api + '/entries/' + entry.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: keys()[entry.id], ...edit }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'could not change it');
      this.setState({ entries: this.state.entries.map((e) => (e.id === entry.id ? d.entry : e)), edit: null });
    } catch (x) { this.setState({ edit: { ...edit, err: x.message } }); }
  }

  async tearOut(entry) {
    const { api } = this.state;
    try {
      const r = await fetch(api + '/entries/' + entry.id, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: keys()[entry.id] }) });
      if (!r.ok) throw new Error();
      drop(entry.id);
      this.setState({ entries: this.state.entries.filter((e) => e.id !== entry.id), tear: null, i: 0 });
    } catch { this.setState({ tear: null }); }
  }

  front() {
    const { entries, failed } = this.state, n = (entries || []).length;
    return html`<div class="gb-in gb-front">
      <div class="gb-cart"><span class="gb-cart-fa" lang="fa">دفتر یادبود</span><span class="gb-cart-en">guestbook</span></div>
      <p class="gb-lead">a book that stays open.<br />write a page; it joins the others.</p>
      <${Rosette} size=${54} cls="gb-mid" />
      <p class="gb-count">${failed ? 'the book is being bound; back very soon.' : entries == null ? 'opening the book…' : n === 0 ? 'no pages yet. yours could be the first.' : n === 1 ? 'one page so far' : n + ' pages so far'}</p>
    </div>`;
  }

  form() {
    const { name, place, message, website, sending, err, failed, api } = this.state;
    const off = failed || !api;
    return html`<form class="gb-in gb-form" onSubmit=${(e) => this.write(e)}>
      <h2 class="gb-h">write a page</h2>
      <label><span>your name</span><input value=${name} maxlength="60" required disabled=${off} onInput=${(e) => this.setState({ name: e.target.value })} /></label>
      <label><span>where you’re writing from <i>(if you like)</i></span><input value=${place} maxlength="60" disabled=${off} onInput=${(e) => this.setState({ place: e.target.value })} /></label>
      <label class="gb-words"><span>your words</span><textarea dir="auto" value=${message} maxlength="1500" rows="7" required disabled=${off} onInput=${(e) => this.setState({ message: e.target.value })}></textarea></label>
      <label class="gb-hp" aria-hidden="true">leave this empty<input tabindex="-1" autocomplete="off" value=${website} onInput=${(e) => this.setState({ website: e.target.value })} /></label>
      <button type="submit" class="gb-btn" disabled=${sending || off}>${sending ? 'writing…' : 'write in the book'}</button>
      ${err ? html`<p class="gb-err">${err}</p>` : null}
      <p class="gb-fine">your page appears for everyone straight away. the ink stays wet for five minutes: until it dries you can change your words, or tear the page out.</p>
    </form>`;
  }

  entry(e, n) {
    const { now, edit, tear } = this.state;
    const token = keys()[e.id], left = e.created + WET - now, wet = token && left > 0;
    const editing = wet && edit && edit.id === e.id;
    return html`<article class="gb-in gb-entry">
      <${Marker} n=${n} />
      ${editing
        ? html`<div class="gb-editing">
            <textarea dir="auto" maxlength="1500" rows="8" value=${edit.message} onInput=${(x) => this.setState({ edit: { ...edit, message: x.target.value } })}></textarea>
            <input value=${edit.name} maxlength="60" aria-label="your name" onInput=${(x) => this.setState({ edit: { ...edit, name: x.target.value } })} />
            <input value=${edit.place} maxlength="60" aria-label="where you’re writing from" placeholder="where you’re writing from" onInput=${(x) => this.setState({ edit: { ...edit, place: x.target.value } })} />
            ${edit.err ? html`<p class="gb-err">${edit.err}</p>` : null}
          </div>`
        : html`<p class="gb-words-out" dir="auto">${e.message}</p>
          <p class="gb-sig" dir="auto">— ${e.name}${e.place ? html`<span>, ${e.place}</span>` : null}</p>
          <p class="gb-date">${when(e.created)}</p>`}
      ${wet
        ? html`<div class="gb-wet">
            <span class="gb-wet-l">the ink is still wet · ${clock(left)}</span>
            ${editing
              ? html`<button type="button" onClick=${() => this.change(e)}>keep</button><button type="button" onClick=${() => this.setState({ edit: null })}>never mind</button>`
              : tear === e.id
                ? html`<button type="button" onClick=${() => this.tearOut(e)}>yes, tear it out</button><button type="button" onClick=${() => this.setState({ tear: null })}>no</button>`
                : html`<button type="button" onClick=${() => this.setState({ edit: { id: e.id, name: e.name, place: e.place, message: e.message }, tear: null })}>change</button><button type="button" onClick=${() => this.setState({ tear: e.id, edit: null })}>tear it out</button>`}
          </div>`
        : null}
    </article>`;
  }

  page(p, idx, side) {
    const total = this.pages().length;
    const inner = p === 'front' ? this.front() : p === 'form' ? this.form() : p ? this.entry(p, (this.state.entries || []).length - (idx - 2)) : html`<div class="gb-in gb-blank"><${Rosette} size=${70} cls="gb-mid gb-faint" /></div>`;
    return html`<section class=${'gb-page ' + side + (p && typeof p === 'object' ? ' is-entry' : '')}>
      <div class="gb-frame"><${Corners} /></div>
      ${p && typeof p === 'object' ? html`<span class="gb-margin"><${Rosette} size=${34} /></span>` : null}
      ${inner}
      ${p ? html`<span class="gb-folio">${fa(idx + 1)}</span>` : null}
    </section>`;
  }

  render() {
    const { wide, i, entries } = this.state;
    const pages = this.pages(), n = pages.length;
    const start = wide ? i - (i % 2) : i;
    const shown = wide ? [pages[start], pages[start + 1]] : [pages[start]];
    const canBack = start > 0, canFwd = start + (wide ? 2 : 1) < n;
    return html`<div class="gb-pagewrap">
      <${Header} current="guestbook.html" />
      <main class="gb-wrap">
        <div class=${'gb-book' + (wide ? ' spread' : ' single')}>
          ${wide ? html`${this.page(shown[0], start, 'left')}${this.page(shown[1], start + 1, 'right')}` : this.page(shown[0], start, 'single')}
        </div>
        <nav class="gb-nav" aria-label="turn the pages">
          <button type="button" disabled=${!canBack} onClick=${() => this.turn(-1)}>‹ back</button>
          <span>${entries == null ? '' : wide ? `pages ${start + 1}–${Math.min(start + 2, n)} of ${n}` : `page ${start + 1} of ${n}`}</span>
          <button type="button" disabled=${!canFwd} onClick=${() => this.turn(1)}>${start === 0 && n > 2 ? 'read the pages ›' : 'next ›'}</button>
        </nav>
      </main>
    </div>`;
  }
}

export const files = ['settings'];
export async function mount(el) {
  await loadContent(files);
  render(html`<${Guestbook} />`, el);
  return () => render(null, el);
}
