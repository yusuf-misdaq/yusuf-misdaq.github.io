// contact page: "what brings you here?", a "currently" note, his local time, and a letter that goes to his inbox via web3forms.
// words come from content/contact.json (editor: "Contact").
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { Header, Flecks, cachedFlecks } from './chrome.js';

const ACCESS_KEY = '091553a2-411b-4819-a5e1-5942a18e98d9'; // web3forms public key (safe to be in the page)
const TZ = 'America/Los_Angeles';

// extra fields for some reasons
const EXTRA = {
  press: [{ k: 'outlet', label: 'outlet ~ where will it appear?' }, { k: 'deadline', label: 'deadline' }],
  commission: [{ k: 'when', label: 'when' }, { k: 'where', label: 'where' }],
  collaboration: [{ k: 'work', label: 'a link to your work' }],
};

function localTime() {
  try {
    const now = new Date();
    const t = now.toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }).toLowerCase().replace(' ', '');
    const h = +now.toLocaleString('en-US', { timeZone: TZ, hour: 'numeric', hour12: false }) % 24;
    const day = now.toLocaleDateString('en-US', { timeZone: TZ, weekday: 'long' }).toLowerCase();
    const mood = h < 5 ? 'probably asleep, or writing.' : h < 9 ? 'early morning there.' : h < 17 ? 'daytime there.' : h < 21 ? 'evening there.' : 'late there.';
    return 'it’s ' + t + ' on a ' + day + ' in los angeles. ' + mood;
  } catch (e) { return ''; }
}

class Contact extends Component {
  constructor(p) {
    super(p);
    this.state = { reason: null, sending: false, sent: false, error: '', time: localTime() };
  }
  componentDidMount() { this.tick = setInterval(() => this.setState({ time: localTime() }), 30000); }
  componentWillUnmount() { clearInterval(this.tick); }
  async send(e) {
    e.preventDefault();
    const f = e.target;
    if (f.botcheck && f.botcheck.checked) return; // bots tick hidden boxes
    const reason = this.props.reasons.find((r) => r.key === this.state.reason);
    const data = {
      access_key: ACCESS_KEY,
      subject: '[' + (reason ? reason.label : 'letter') + '] from ' + f.name.value.trim(),
      from_name: f.name.value.trim(),
      name: f.name.value.trim(),
      reason: reason ? reason.label : '',
      message: f.message.value.trim(),
    };
    if (f.email.value.trim()) { data.email = f.email.value.trim(); data.replyto = f.email.value.trim(); }
    (EXTRA[this.state.reason] || []).forEach((x) => { if (f[x.k] && f[x.k].value.trim()) data[x.k] = f[x.k].value.trim(); });
    this.setState({ sending: true, error: '' });
    try {
      const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.success === false) throw new Error(j.message || 'not sent');
      this.setState({ sending: false, sent: true });
    } catch (err) {
      this.setState({ sending: false, error: 'the letter didn’t go through. please try again in a moment.' });
    }
  }
  render({ currently, reasons, intro, elsewhere }) {
    const { reason, sending, sent, error, time } = this.state;
    return html`<div class="page">
      <${Header} here="contact" />
      <main class="ct">
        ${intro ? html`<p class="ct-intro">${intro}</p>` : null}
        <section class="ct-now lapis">
          <${Flecks} list=${cachedFlecks('ctnow', 1)} />
          ${currently ? html`<p class="above ct-cur"><span class="ct-tag">currently</span>${currently}</p>` : null}
          ${time ? html`<p class="above ct-time">${time}</p>` : null}
        </section>

        ${sent
          ? html`<section class="ct-done"><p class="ct-done-1">your letter is on its way.</p><p class="ct-done-2">thank you. it will be read in human time.</p><button type="button" class="ct-again" onClick=${() => this.setState({ sent: false, reason: null })}>write another</button></section>`
          : html`<section class="ct-ask">
            <h2 class="ct-q">what brings you here?</h2>
            <p class="ct-sub">choose one if it fits, then write below.</p>
            <div class="ct-reasons" role="group" aria-label="what brings you here">
              ${reasons.map((r) => html`<button type="button" class=${'ct-r' + (reason === r.key ? ' on' : '')} aria-pressed=${reason === r.key ? 'true' : 'false'} onClick=${() => this.setState({ reason: r.key })}>${r.label}</button>`)}
            </div>
            ${true
              ? html`<form class="ct-letter" onSubmit=${(e) => this.send(e)}>
                  <label class="ct-dear" for="ct-msg">Dear Yusuf,</label>
                  <textarea id="ct-msg" name="message" required rows="9" placeholder=${(reasons.find((r) => r.key === reason) || {}).prompt || 'write your letter here…'}></textarea>
                  ${(EXTRA[reason] || []).map((x) => html`<label class="ct-f"><span>${x.label}</span><input name=${x.k} type="text" /></label>`)}
                  <label class="ct-f ct-sign"><span><b>Name</b> ~ accountability and courage, no more anonymity</span><input name="name" type="text" required autocomplete="name" /></label>
                  <label class="ct-f"><span><b>E-mail</b> ~ if you want a reply</span><input name="email" type="email" autocomplete="email" /></label>
                  <input type="checkbox" name="botcheck" class="ct-trap" tabindex="-1" autocomplete="off" aria-hidden="true" />
                  <p class="ct-human">responses will come in human time; please account for human time and the fact that I may not be able to respond to all messages</p>
                  ${error ? html`<p class="ct-err" role="alert">${error}</p>` : null}
                  <button type="submit" class="ct-send" disabled=${sending}>${sending ? 'sending…' : 'send the letter'}</button>
                </form>`
              : null}
          </section>`}

        ${elsewhere.length ? html`<nav class="ct-else" aria-label="elsewhere"><span class="ct-tag">elsewhere</span>${elsewhere.map((l) => html`<a href=${l.url}>${l.label}</a>`)}</nav>` : null}
      </main>
    </div>`;
  }
}

export const files = ['settings', 'contact'];
export async function mount(el) {
  await loadContent(files);
  const c = (window.CONTENT.contact && !Array.isArray(window.CONTENT.contact) ? window.CONTENT.contact : null) || {};
  const reasons = (c.reasons || []).filter((r) => r && r.label && !r.hidden).map((r, i) => ({ key: r.key || 'r' + i, label: r.label, prompt: r.prompt || '' }));
  const elsewhere = (c.elsewhere || []).filter((l) => l && l.label && l.url);
  render(html`<${Contact} currently=${c.currently || ''} intro=${c.intro || ''} reasons=${reasons} elsewhere=${elsewhere} />`, el);
  return () => render(null, el);
}
