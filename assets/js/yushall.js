// yushall: stills and sounds sent straight from yusuf's phone. no counts, no likes, no algorithm: newest first.
// posts come from content/yushall.json (made at publish time from media/yushall); the words from content/yushall-words.json.
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { Header } from './chrome.js';

const ACCESS_KEY = '091553a2-411b-4819-a5e1-5942a18e98d9'; // web3forms public key (replies go to the same inbox as the contact page for now)
const M = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const when = (id) => {
  const m = /^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})/.exec(id || '');
  if (!m) return '';
  const h = +m[4], ap = h < 12 ? 'am' : 'pm', h12 = h % 12 || 12;
  return M[+m[2] - 1] + ' ' + (+m[3]) + ', ' + m[1] + ' · ' + h12 + ':' + m[5] + ap;
};
const clock = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const quietStrip = () => { try { const b = document.querySelector('#strip .pp[aria-label="pause music"]'); if (b) b.click(); } catch (e) {} };

// one sound plays at a time across the page
let current = null;

class Post extends Component {
  constructor(p) { super(p); this.state = { playing: false, pos: 0, dur: 0, reply: false, sending: false, sent: false, error: '' }; }
  componentWillUnmount() { if (this.a) { this.a.pause(); this.a.src = ''; } }
  toggle() {
    const p = this.props.p;
    if (!this.a) {
      this.a = new Audio(p.audio);
      this.a.preload = 'auto';
      this.a.addEventListener('timeupdate', () => this.setState({ pos: this.a.currentTime, dur: this.a.duration || 0 }));
      this.a.addEventListener('loadedmetadata', () => this.setState({ dur: this.a.duration || 0 }));
      this.a.addEventListener('play', () => this.setState({ playing: true }));
      this.a.addEventListener('pause', () => this.setState({ playing: false }));
      this.a.addEventListener('ended', () => { this.setState({ playing: false, pos: 0 }); this.a.currentTime = 0; });
    }
    if (this.a.paused) {
      if (current && current !== this) current.stop();
      current = this; quietStrip();
      this.a.play().catch(() => {});
    } else this.a.pause();
  }
  stop() { if (this.a) this.a.pause(); }
  async send(e) {
    e.preventDefault();
    const f = e.target, p = this.props.p;
    if (f.botcheck && f.botcheck.checked) return;
    this.setState({ sending: true, error: '' });
    try {
      const r = await fetch('https://api.web3forms.com/submit', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: ACCESS_KEY,
          subject: 'yushall reply · ' + when(p.id) + ' · from ' + f.name.value.trim(),
          from_name: 'yushall',
          name: f.name.value.trim(), email: f.email.value.trim(), message: f.message.value,
          post: when(p.id) + (p.caption ? ' — ' + p.caption.slice(0, 80) : ''),
        }),
      });
      const j = await r.json();
      if (!j.success) throw new Error(j.message || 'failed');
      this.setState({ sending: false, sent: true });
    } catch (err) { this.setState({ sending: false, error: 'that didn’t send. please try again in a moment.' }); }
  }
  render({ p }) {
    const { playing, pos, dur, reply, sending, sent, error } = this.state;
    const pct = dur ? Math.min(100, (pos / dur) * 100) : 0;
    const play = p.audio ? html`<button class=${'ys-play' + (playing ? ' on' : '')} onClick=${() => this.toggle()} aria-label=${playing ? 'pause the sound' : 'play the sound'} style=${'--p:' + pct}>
        <svg viewBox="0 0 24 24" aria-hidden="true">${playing ? html`<rect x="7" y="6" width="3.5" height="12"/><rect x="13.5" y="6" width="3.5" height="12"/>` : html`<path d="M8 5.5l11 6.5-11 6.5z"/>`}</svg>
      </button>` : null;
    return html`<article class="ys-post" id=${'p' + p.id}>
      <div class=${'ys-still' + (p.img ? '' : ' ys-noimg') + (playing ? ' live' : '')}>
        ${p.img ? html`<img src=${p.img} alt=${p.caption || 'a still from yusuf misdaq'} loading="lazy" />` : html`<span class="ys-wave" aria-hidden="true">${[...Array(24)].map((_, i) => html`<i style=${'--i:' + i}></i>`)}</span>`}
        ${play}
        ${p.audio && (playing || pos) ? html`<span class="ys-time">${clock(pos)}${dur ? ' / ' + clock(dur) : ''}</span>` : null}
      </div>
      <div class="ys-meta">
        <p class="ys-when">${when(p.id)}${p.audio ? html` · <span class="ys-snd">with sound</span>` : null}</p>
        ${p.caption ? html`<p class="ys-cap">${p.caption}</p>` : null}
        ${sent ? html`<p class="ys-sent">your reply is on its way. thank you. it will be read in human time.</p>`
          : reply ? html`<form class="ys-reply" onSubmit=${(e) => this.send(e)}>
              <textarea name="message" required rows="3" placeholder="your reply…"></textarea>
              <label><span>name ~ accountability and courage, no more anonymity</span><input name="name" required autocomplete="name" /></label>
              <label><span>e-mail ~ if you want a reply</span><input name="email" type="email" autocomplete="email" /></label>
              <input type="checkbox" name="botcheck" class="ys-trap" tabindex="-1" autocomplete="off" aria-hidden="true" />
              <p class="ys-human">responses will come in human time; please account for human time and the fact that I may not be able to respond to all messages</p>
              ${error ? html`<p class="ys-err" role="alert">${error}</p>` : null}
              <button type="submit" disabled=${sending}>${sending ? 'sending…' : 'send'}</button>
            </form>`
          : html`<button class="ys-r" onClick=${() => this.setState({ reply: true })}>reply</button>`}
      </div>
    </article>`;
  }
}

class Yushall extends Component {
  constructor(p) { super(p); this.state = { open: false }; }
  render({ words, posts }) {
    const w = words || {};
    return html`<div class="page">
      <${Header} here="yushall" />
      <main class="ys">
        <section class="ys-head">
          <h1 class="ys-title">${w.title || 'yushall'}</h1>
          ${w.intro ? html`<p class="ys-intro" dangerouslySetInnerHTML=${{ __html: w.intro }}></p>` : null}
          <button class="ys-fold" aria-expanded=${this.state.open ? 'true' : 'false'} onClick=${() => this.setState({ open: !this.state.open })}>you shall, ${this.state.open ? '−' : '+'}</button>
          ${this.state.open ? html`<div class="ys-law">
            <div><p class="ys-lh">you shall not…</p><ol>${(w.nots || []).map((x) => html`<li dangerouslySetInnerHTML=${{ __html: x }}></li>`)}</ol></div>
            <div><p class="ys-lh">you shall…</p><ol>${(w.shalls || []).map((x) => html`<li dangerouslySetInnerHTML=${{ __html: x }}></li>`)}</ol></div>
          </div>` : null}
        </section>
        <section class="ys-feed">
          ${posts.length ? posts.map((p) => html`<${Post} key=${p.id} p=${p} />`) : html`<p class="ys-none">nothing yet. the first still is on its way.</p>`}
        </section>
      </main>
    </div>`;
  }
}

export const files = ['settings', 'yushall-words', 'yushall'];
export async function mount(el) {
  await loadContent(files);
  const C = window.CONTENT || {};
  const raw = C.yushall, posts = (Array.isArray(raw) ? raw : (raw && raw.items) || []).filter((p) => p && (p.img || p.audio));
  const words = C['yushall-words'] && !Array.isArray(C['yushall-words']) ? C['yushall-words'] : {};
  render(html`<${Yushall} words=${words} posts=${posts} />`, el);
  return () => { if (current) current.stop(); current = null; render(null, el); };
}
