// "pay it forward": a small form under the grants list. visitors recommend an organisation they had a good experience
// with, or a specific grant. it goes to yusuf's inbox (web3forms, same key as the contact page); he adds what he likes.
import { html, Component } from './vendor/preact-htm.js';

const ACCESS_KEY = '091553a2-411b-4819-a5e1-5942a18e98d9'; // web3forms public key (safe to be in the page)
const FOR = ['writers', 'musicians', 'visual artists', 'dancers', 'artists of any discipline', 'anyone (general)'];

export class PayForward extends Component {
  constructor() { super(); this.state = { who: '', sending: false, sent: false, error: '' }; }
  async send(e) {
    e.preventDefault();
    const f = e.target;
    if (f.botcheck && f.botcheck.checked) return; // bots tick hidden boxes
    const who = this.state.who === 'other' ? (f.whoOther.value.trim() || 'other') : this.state.who;
    const what = f.what.value.trim();
    const data = {
      access_key: ACCESS_KEY,
      subject: 'pay it forward: ' + what + ' (from ' + f.name.value.trim() + ')',
      from_name: f.name.value.trim(),
      name: f.name.value.trim(),
      'organisation or grant': what,
      link: f.link.value.trim(),
      'who it is for': who,
      'their experience': f.note.value.trim(),
    };
    if (f.email.value.trim()) { data.email = f.email.value.trim(); data.replyto = f.email.value.trim(); }
    this.setState({ sending: true, error: '' });
    try {
      const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.success === false) throw new Error(j.message || 'not sent');
      this.setState({ sending: false, sent: true });
    } catch (err) {
      this.setState({ sending: false, error: 'that didn’t go through. please try again in a moment.' });
    }
  }
  render() {
    const { who, sending, sent, error } = this.state;
    return html`<section class="pf" aria-labelledby="pf-h">
      <h2 class="oph pf-h" id="pf-h">pay it forward</h2>
      <p class="pf-intro">did you have a good experience with an organisation you’d recommend to others? or do you know of a specific grant that fellow artists could benefit from? <span class="pf-flow">as D’Angelo said, “send it on”: pay it forward, be part of this positive flow.</span></p>
      ${sent ? html`<p class="pf-done">thank you. it goes to yusuf first, and he’ll add it to the list.</p>` : html`<form class="pf-form" onSubmit=${(e) => this.send(e)}>
        <label class="pf-f pf-wide"><span>the organisation or grant</span><input name="what" required maxlength="160" placeholder="e.g. a residency, a foundation, a fund" /></label>
        <label class="pf-f pf-wide"><span>a link, if you have one</span><input name="link" type="url" maxlength="300" placeholder="https://" /></label>
        <label class="pf-f"><span>who it’s for</span>
          <select name="who" required value=${who} onChange=${(e) => this.setState({ who: e.target.value })}>
            <option value="" disabled>choose…</option>
            ${FOR.map((x) => html`<option value=${x}>${x}</option>`)}
            <option value="other">other…</option>
          </select>
        </label>
        ${who === 'other' ? html`<label class="pf-f"><span>who, then?</span><input name="whoOther" maxlength="80" placeholder="e.g. filmmakers, ceramicists" /></label>` : html`<span class="pf-f pf-gap" aria-hidden="true"></span>`}
        <label class="pf-f pf-wide"><span>your experience with them, or why it’s worth knowing (optional)</span><textarea name="note" rows="3" maxlength="1500"></textarea></label>
        <label class="pf-f"><span>your name</span><input name="name" required maxlength="80" /></label>
        <label class="pf-f"><span>your email (optional, if you’d like a reply)</span><input name="email" type="email" maxlength="120" /></label>
        <input type="checkbox" name="botcheck" class="pf-trap" tabindex="-1" autocomplete="off" aria-hidden="true" />
        <div class="pf-go pf-wide">${error ? html`<p class="pf-err">${error}</p>` : null}<button type="submit" disabled=${sending}>${sending ? 'sending…' : 'send it'}</button></div>
      </form>`}
    </section>`;
  }
}
