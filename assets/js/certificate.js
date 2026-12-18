// the certificate of breath: an old parchment, drawn on a canvas (so it saves as a picture exactly as seen),
// with the visitor's name, their breaths on the site, and how many times they remembered God on the breath page.
import { html, render, Component } from './vendor/preact-htm.js';
import { loadContent } from './site.js';
import { Header } from './chrome.js';
import { breaths } from './breathbox.js';

const W = 1600, H = 1131, INK = '#4A3416', GOLD = '#A8782A';
const NAMEKEY = 'ym-cert-name';

// every tap on the breath page's circles: the open count, plus finished rounds and the count in progress
function remembered() {
  let n = 0;
  try {
    const s = JSON.parse(localStorage.getItem('ym-dhikr') || '{}') || {};
    for (const [id, c] of Object.entries(s)) {
      const target = id === 'open' ? 0 : +(id.split('|').pop()) || 0;
      n += (c.n || 0) + (c.r || 0) * target;
    }
  } catch (e) {}
  return n;
}
const ord = (d) => d + (d % 10 === 1 && d !== 11 ? 'st' : d % 10 === 2 && d !== 12 ? 'nd' : d % 10 === 3 && d !== 13 ? 'rd' : 'th');

function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

function paper(ctx) {
  const r = rng(4242);
  const g = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, W * 0.62);
  g.addColorStop(0, '#F5E9CC'); g.addColorStop(0.65, '#ECDAB2'); g.addColorStop(1, '#D3B47A');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // age: faint stains and a fine grain
  for (let i = 0; i < 14; i++) { const x = r() * W, y = r() * H, rad = 40 + r() * 160, s = ctx.createRadialGradient(x, y, 0, x, y, rad); s.addColorStop(0, 'rgba(150,105,40,' + (0.04 + r() * 0.06).toFixed(3) + ')'); s.addColorStop(1, 'rgba(150,105,40,0)'); ctx.fillStyle = s; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  for (let i = 0; i < 2600; i++) { ctx.fillStyle = 'rgba(90,60,20,' + (r() * 0.08).toFixed(3) + ')'; ctx.fillRect(r() * W, r() * H, 1.4, 1.4); }
  // borders: a heavy line, a fine line inside it, and curls at each corner
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.strokeRect(48, 48, W - 96, H - 96);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.strokeRect(66, 66, W - 132, H - 132);
  ctx.lineWidth = 1.2; ctx.strokeRect(74, 74, W - 148, H - 148);
  [[74, 74, 1, 1], [W - 74, 74, -1, 1], [74, H - 74, 1, -1], [W - 74, H - 74, -1, -1]].forEach(([x, y, sx, sy]) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy); ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, 70); ctx.bezierCurveTo(0, 20, 20, 0, 70, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, 58); ctx.bezierCurveTo(14, 30, 30, 14, 58, 18); ctx.bezierCurveTo(48, 30, 38, 28, 34, 38); ctx.bezierCurveTo(30, 46, 40, 52, 46, 46); ctx.stroke();
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(26, 26, 5, 0, 6.283); ctx.fill();
    ctx.restore();
  });
}

// a quick hand signature: loops and a long tail, the same every time
function signature(ctx, x, y) {
  const r = rng(77);
  ctx.save(); ctx.strokeStyle = '#2B1E0C'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x, y);
  let cx = x;
  for (let i = 0; i < 9; i++) {
    const w = 22 + r() * 26, up = 30 + r() * 40;
    ctx.bezierCurveTo(cx + w * 0.2, y - up, cx + w * 0.9, y - up * 0.8, cx + w * 0.5, y + 6 + r() * 8);
    ctx.bezierCurveTo(cx + w * 0.2, y + 18, cx + w * 1.1, y + 4, cx + w, y - 4);
    cx += w;
  }
  ctx.bezierCurveTo(cx + 60, y - 30, cx + 120, y + 30, cx + 210, y - 24);
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 20, y + 22); ctx.bezierCurveTo(x + 140, y + 40, cx, y + 28, cx + 160, y + 10); ctx.stroke();
  ctx.restore();
}

function centre(ctx, text, y, font, color) { ctx.font = font; ctx.fillStyle = color || INK; ctx.textAlign = 'center'; ctx.fillText(text, W / 2, y); }
// centred lines, wrapped to fit; returns the y below the last line
function wrapped(ctx, text, y, font, lh, maxW, color) {
  ctx.font = font; const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  lines.forEach((l, k) => centre(ctx, l, y + k * lh, font, color));
  return y + lines.length * lh;
}

function draw(cv, name) {
  const ctx = cv.getContext('2d');
  paper(ctx);
  const b = breaths(), g = remembered(), d = new Date();
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  centre(ctx, 'Certificate of Breath', 200, '84px "UnifrakturMaguntia", "IM Fell English", serif');
  centre(ctx, 'This is to certify that', 282, 'italic 34px "IM Fell English", Georgia, serif');
  centre(ctx, name || 'a breathing soul', 392, '96px "Pinyon Script", "IM Fell English", cursive', '#2B1E0C');
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(W / 2 - 400, 420); ctx.lineTo(W / 2 + 400, 420); ctx.stroke();
  const body = 'breathed ' + b.toLocaleString() + ' breath' + (b === 1 ? '' : 's') + ' on yusufmisdaq.com and remembered God' + (g ? ' ' + g.toLocaleString() + (g === 1 ? ' time' : ' times') : '') + ' in the manner of the Naqshbandi mystics of Central Asia and beyond, “Hosh dar Dam” – mind through breath, or conscious breathing.';
  let y = wrapped(ctx, body, 492, '36px "IM Fell English", Georgia, serif', 48, 1180);
  y = wrapped(ctx, 'Hold on tight and be steadfast, the cure is within you, always.', y + 14, 'italic 36px "IM Fell English", Georgia, serif', 48, 1180);
  centre(ctx, 'Given this ' + ord(d.getDate()) + ' day of ' + months[d.getMonth()] + ', ' + d.getFullYear(), Math.max(y + 30, 770), 'italic 28px "IM Fell English", Georgia, serif');
  signature(ctx, W / 2 - 180, 895);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(W / 2 - 260, 920); ctx.lineTo(W / 2 + 260, 920); ctx.stroke();
  centre(ctx, 'Yusuf Misdaq', 958, '26px "IM Fell English", Georgia, serif');
  centre(ctx, 'This certificate is witnessed by the mighty unseen force that makes all things possible.', 1035, 'italic 24px "IM Fell English", Georgia, serif', '#6B5030');
}

class Cert extends Component {
  constructor() { super(); let n = ''; try { n = localStorage.getItem(NAMEKEY) || ''; } catch (e) {} this.state = { name: n }; }
  componentDidMount() {
    this.cv = this.base.querySelector('canvas.ct-paper'); // (not the breath box's little canvas in the menu above it)
    this.paint();
    try { Promise.all(['92px "UnifrakturMaguntia"', '38px "IM Fell English"', 'italic 38px "IM Fell English"', '108px "Pinyon Script"'].map((f) => document.fonts.load(f))).then(() => this.paint()); } catch (e) {}
    this.up = () => this.paint(); window.addEventListener('breath', this.up);
  }
  componentWillUnmount() { window.removeEventListener('breath', this.up); }
  paint() { if (!this.cv) return; try { draw(this.cv, this.state.name.trim()); } catch (e) { console.error('certificate', e); } }
  setName(v) { this.setState({ name: v }, () => this.paint()); try { localStorage.setItem(NAMEKEY, v); } catch (e) {} }
  blob() { return new Promise((res) => this.cv.toBlob(res, 'image/png')); }
  file() { return 'certificate-of-breath' + (this.state.name.trim() ? '-' + this.state.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') : '') + '.png'; }
  async save() { const b = await this.blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = this.file(); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  print() {
    const wide = this.base.querySelector('.ct-print .p-wide'), up = this.base.querySelector('.ct-print .p-up');
    wide.src = this.cv.toDataURL('image/png');
    // the same certificate turned a quarter, for upright paper (what phones usually print on)
    const t = document.createElement('canvas'); t.width = H; t.height = W;
    const c = t.getContext('2d'); c.translate(H, 0); c.rotate(Math.PI / 2); c.drawImage(this.cv, 0, 0);
    up.src = t.toDataURL('image/png');
    setTimeout(() => window.print(), 250);
  }
  // phones: hand the picture straight to mail / messages; computers: save it, then open an email ready for it
  async send() {
    const b = await this.blob(), f = new File([b], this.file(), { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'certificate of breath' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    await this.save();
    location.href = 'mailto:?subject=' + encodeURIComponent('my certificate of breath') + '&body=' + encodeURIComponent('my certificate of breath from yusufmisdaq.com is attached.\n\n(it has just been saved to your downloads; attach it to this email.)');
  }
  render(_, { name }) {
    return html`<div class="ct-page">
      <${Header} here="" />
      <main class="ct">
        <label class="ct-name">your name <input type="text" value=${name} maxlength="40" placeholder="as it should appear" onInput=${(e) => this.setName(e.currentTarget.value)} /></label>
        <canvas class="ct-paper" width=${W} height=${H} role="img" aria-label=${'certificate of breath for ' + (name || 'a breathing soul')}></canvas>
        <div class="ct-acts">
          <button type="button" onClick=${() => this.send()}>email it to yourself</button>
          <button type="button" onClick=${() => this.save()}>save as picture</button>
          <button type="button" onClick=${() => this.print()}>print</button>
        </div>
        <div class="ct-print" aria-hidden="true"><img class="p-wide" alt="" /><img class="p-up" alt="" /></div>
      </main>
    </div>`;
  }
}

export const files = ['settings'];
export async function mount(el) {
  await loadContent(files);
  render(html`<${Cert} />`, el);
  return () => render(null, el);
}
